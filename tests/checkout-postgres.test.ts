import { describe,it,expect,beforeAll,beforeEach,afterAll,vi } from 'vitest';
import postgres from 'postgres';
import { randomUUID } from 'node:crypto';
vi.mock('server-only',()=>({}));
import { quoteCart } from '../src/lib/quote';
import { createCheckout,accessibleOrder,beginCapture,expireCheckoutReservations } from '../src/lib/checkout-store';
import { checkoutInput } from '../src/lib/commerce-input';
import { processVerifiedWebhook } from '../src/lib/payment-store';
const url=process.env.POSTGRES_TEST_URL;
if(url&&!new URL(url).pathname.endsWith('_test'))throw new Error('Use a disposable _test database.');
if(url){process.env.DATABASE_URL=url;process.env.CATALOG_MODE='database';}
describe.skipIf(!url)('checkout database integration',()=>{
 const client=postgres(url!,{max:4,prepare:false}),productId=randomUUID(),slug='checkout-fixture-'+productId,customerId=randomUUID();
 const ids:string[]=[],events:string[]=[];let previous:unknown;
 const address={recipient:'Checkout Fixture',line1:'123 Fixture Street',line2:'',city:'Toronto',region:'ON',postalCode:'M5V 2T6',country:'CA'};
 const settings={originCountry:'CA',originCity:'',handlingMinDays:1,handlingMaxDays:2,zones:[{id:'fixture',name:'Fixture shipping',country:'CA',regions:['ON'],postalPrefixes:[],rateCents:1000,freeAtCents:null,minBusinessDays:2,maxBusinessDays:4}],taxRules:{'CA:ON':{gstBps:500,pstBps:0,hstBps:0,qstBps:0,taxShipping:true}},checkoutEnabled:true};
 beforeAll(async()=>{
  previous=(await client`select value from commerce_settings where key='checkout'`)[0]?.value;
  await client`insert into auth.users(id) values(${customerId})`;
  await client`insert into products(id,name,slug,description,published,price_cents,category,stock) values(${productId},'Checkout Fixture',${slug},'Test',true,1199,'Test',2)`;
  await client`insert into commerce_settings(key,value) values('checkout',${client.json(settings)}) on conflict(key) do update set value=excluded.value`;
 });
 beforeEach(async()=>{await client`update products set stock=2,price_cents=1199 where id=${productId}`;});
 afterAll(async()=>{
  for(const id of ids){await client`delete from payments where order_id=${id}`;await client`delete from outbox where payload->>'orderId'=${id}`;await client`delete from order_access where order_id=${id}`;await client`delete from order_items where order_id=${id}`;await client`delete from orders where id=${id}`;}
  for(const event of events)await client`delete from webhook_events where id=${event}`;
  await client`delete from customer_profiles where id=${customerId}`;await client`delete from auth.users where id=${customerId}`;await client`delete from products where id=${productId}`;
  if(previous)await client`update commerce_settings set value=${client.json(previous as postgres.JSONValue)} where key='checkout'`;else await client`delete from commerce_settings where key='checkout'`;
  await client.end();
 });
 async function input(extra:Record<string,unknown>={}){const base={lines:[{slug,quantity:1}],address,service:'fixture'};const quote=await quoteCart(base);return checkoutInput.parse({...base,email:'fixture@example.com',idempotencyKey:randomUUID(),accessToken:'ab'.repeat(32),quoteRevision:quote.revision,...extra});}
 async function create(data=undefined as Awaited<ReturnType<typeof input>>|undefined,userId?:string){const order=await createCheckout(data??await input(),userId);if(!ids.includes(order.id))ids.push(order.id);return order;}
 function webhook(paypalId:string,total:string){const id='fixture-'+randomUUID();events.push(id);return {id,event_type:'PAYMENT.CAPTURE.COMPLETED',resource:{id:'capture-'+id,status:'COMPLETED',amount:{value:total,currency_code:'CAD'},supplementary_data:{related_ids:{order_id:paypalId}}}};}
 it('reprices from the database, stores the destination and creates an outbox job in one order',async()=>{const order=await create();expect(order.totalCents).toBe(2309);expect(order.shippingAddress).toEqual(address);expect((await client`select stock from products where id=${productId}`)[0].stock).toBe(1);expect(await client`select id from outbox where dedupe_key=${'order-created:'+order.id}`).toHaveLength(1);});
 it('replays a simultaneous checkout once without reserving stock twice',async()=>{const data=await input();const [a,b]=await Promise.all([create(data),create(data)]);expect(a.id).toBe(b.id);expect((await client`select stock from products where id=${productId}`)[0].stock).toBe(1);});
 it('does not oversell stock under concurrent purchases',async()=>{const a=await input({lines:[{slug,quantity:2}]}),b=await input({lines:[{slug,quantity:2}]});const quote=await quoteCart({lines:[{slug,quantity:2}],address,service:'fixture'});a.quoteRevision=quote.revision!;b.quoteRevision=quote.revision!;const outcomes=await Promise.allSettled([create(a),create(b)]);expect(outcomes.filter(o=>o.status==='fulfilled')).toHaveLength(1);expect((await client`select stock from products where id=${productId}`)[0].stock).toBe(0);});
 it('rejects stale reviewed prices without creating an order',async()=>{const data=await input();await client`update products set price_cents=1399 where id=${productId}`;await expect(createCheckout(data)).rejects.toMatchObject({status:409});expect(await client`select id from orders where idempotency_key=${data.idempotencyKey}`).toHaveLength(0);});
 it('protects guest orders and account ownership',async()=>{const order=await create();await expect(accessibleOrder(order.id,'wrong')).rejects.toMatchObject({status:404});await expect(accessibleOrder(order.id,undefined,randomUUID())).rejects.toMatchObject({status:404});expect((await accessibleOrder(order.id,'ab'.repeat(32))).order.id).toBe(order.id);});
 it('saves delivery details only for a signed-in customer who opts in',async()=>{const order=await create(await input({saveAddress:true}),customerId);expect((await client`select address from customer_profiles where id=${customerId}`)[0].address).toEqual(address);expect((await accessibleOrder(order.id,undefined,customerId)).order.id).toBe(order.id);});
 it('expires an abandoned checkout and restores stock exactly once',async()=>{const order=await create();await client`update order_access set reservation_expires_at=now()-interval '1 minute' where order_id=${order.id}`;await expireCheckoutReservations();await expireCheckoutReservations();expect((await client`select stock from products where id=${productId}`)[0].stock).toBe(2);await expect(beginCapture(order.id)).rejects.toMatchObject({status:409});});
 it('does not release stock for an in-flight capture',async()=>{const order=await create();await beginCapture(order.id);await expireCheckoutReservations();expect((await client`select stock from products where id=${productId}`)[0].stock).toBe(1);expect((await client`select status from orders where id=${order.id}`)[0].status).toBe('pending');});
 it('marks paid only through a verified webhook and handles replay idempotently',async()=>{const order=await create(),paypalId='FIXTURE'+randomUUID().replaceAll('-','');await client`update orders set paypal_order_id=${paypalId} where id=${order.id}`;const event=webhook(paypalId,'23.09');expect((await processVerifiedWebhook(event)).duplicate).toBe(false);expect((await processVerifiedWebhook(event)).duplicate).toBe(true);expect((await client`select status from orders where id=${order.id}`)[0].status).toBe('paid');expect(await client`select id from payments where order_id=${order.id}`).toHaveLength(1);expect(await client`select id from outbox where dedupe_key=${'order-paid:'+order.id}`).toHaveLength(1);});
 it('rejects a mismatched capture and rolls the inbox back for a retry',async()=>{const order=await create(),paypalId='FIXTURE'+randomUUID().replaceAll('-','');await client`update orders set paypal_order_id=${paypalId} where id=${order.id}`;const event=webhook(paypalId,'0.01');await expect(processVerifiedWebhook(event)).rejects.toMatchObject({status:409});expect(await client`select id from webhook_events where id=${event.id}`).toHaveLength(0);expect((await client`select status from orders where id=${order.id}`)[0].status).toBe('pending');});
 it('keeps customer profiles, order access tokens and settings private to the server',async()=>{await client.begin(async tx=>{await tx`set local role anon`;expect(await tx`select * from customer_profiles`).toHaveLength(0);expect(await tx`select * from order_access`).toHaveLength(0);expect(await tx`select * from commerce_settings`).toHaveLength(0);});});
});
