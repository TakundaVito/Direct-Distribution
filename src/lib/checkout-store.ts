import 'server-only';
import { createHash,timingSafeEqual } from 'node:crypto';
import { and,eq,sql } from 'drizzle-orm';
import { db } from './db';
import { orders,orderItems,orderAccess,products,outbox,customerProfiles } from '@/db/schema';
import { CommerceError,type CheckoutInput } from './commerce-input';
import { quoteCart } from './quote';
export const tokenHash=(token:string)=>createHash('sha256').update(token).digest('hex');
export function validToken(token:string,hash:string){if(!/^[a-f0-9]{64}$/.test(token)||!/^[a-f0-9]{64}$/.test(hash))return false;return timingSafeEqual(Buffer.from(tokenHash(token),'hex'),Buffer.from(hash,'hex'));}
export async function createCheckout(input:CheckoutInput,customerId?:string){
 const requestHash=tokenHash(JSON.stringify({...input,customerId:customerId??null}));
 return db().transaction(async tx=>{
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${input.idempotencyKey},0))`);
  const [prior]=await tx.select({order:orders,access:orderAccess}).from(orders).innerJoin(orderAccess,eq(orderAccess.orderId,orders.id)).where(eq(orders.idempotencyKey,input.idempotencyKey));
  if(prior){if(prior.access.requestHash!==requestHash||!validToken(input.accessToken,prior.access.tokenHash))throw new CommerceError(409,'This checkout changed. Review your details and start again.');if(prior.access.paymentStage==='expired')throw new CommerceError(409,'This checkout expired. Please start a new checkout.');return prior.order;}
  // Lock product rows in stable slug order before checking prices/stock, preventing overselling.
  for(const line of [...input.lines].sort((a,b)=>a.slug.localeCompare(b.slug)))await tx.select({id:products.id}).from(products).where(eq(products.slug,line.slug)).for('update');
  const quote=await quoteCart(input,tx);if(!quote.ready||quote.totalCents===null||quote.shippingCents===null||quote.taxCents===null||!quote.estimate||!quote.service)throw new CommerceError(409,quote.message??'Checkout is not configured for this address.');
  if(quote.revision!==input.quoteRevision)throw new CommerceError(409,'Price, delivery estimate or shipping rules changed. Review a new quote before paying.');
  // Re-read locked rows through this transaction; the browser supplies identifiers and quantities only.
  for(const line of quote.lines){const [reserved]=await tx.update(products).set({stock:sql`${products.stock}-${line.quantity}`}).where(and(eq(products.slug,line.slug),eq(products.published,true),sql`${products.stock} >= ${line.quantity}`,eq(products.priceCents,line.unitCents))).returning({id:products.id});if(!reserved)throw new CommerceError(409,'Price or stock changed. Please refresh your quote.');}
  const [order]=await tx.insert(orders).values({email:input.email,name:input.address.recipient,phone:input.phone,shippingAddress:input.address,province:input.address.region,subtotalCents:quote.subtotalCents,shippingCents:quote.shippingCents,taxCents:quote.taxCents,totalCents:quote.totalCents,depositCents:0,currency:'CAD',status:'pending',idempotencyKey:input.idempotencyKey}).returning();
  for(const line of quote.lines){const [product]=await tx.select({id:products.id}).from(products).where(eq(products.slug,line.slug));await tx.insert(orderItems).values({orderId:order.id,productId:product.id,label:line.name,quantity:line.quantity,unitCents:line.unitCents,kind:'product'});}
  await tx.insert(orderAccess).values({orderId:order.id,customerId,tokenHash:tokenHash(input.accessToken),requestHash,shippingService:quote.service,shippingEstimate:quote.estimate,reservationExpiresAt:new Date(Date.now()+30*60*1000)});
  await tx.insert(outbox).values({kind:'order_created',dedupeKey:`order-created:${order.id}`,payload:{orderId:order.id}});
  if(customerId&&input.saveAddress)await tx.insert(customerProfiles).values({id:customerId,name:input.address.recipient,phone:input.phone,address:input.address}).onConflictDoUpdate({target:customerProfiles.id,set:{name:input.address.recipient,phone:input.phone,address:input.address,updatedAt:new Date()}});
  return order;
 });
}
export async function accessibleOrder(id:string,token:string|undefined,customerId?:string){
 const [result]=await db().select({order:orders,access:orderAccess}).from(orders).innerJoin(orderAccess,eq(orderAccess.orderId,orders.id)).where(eq(orders.id,id));
 if(!result||!(customerId&&result.access.customerId===customerId)&&!(token&&validToken(token,result.access.tokenHash)))throw new CommerceError(404,'Order not found. Sign in to its account or use the browser where you checked out.');return result;
}
export async function beginCapture(orderId:string){return db().transaction(async tx=>{
 const [access]=await tx.select().from(orderAccess).where(eq(orderAccess.orderId,orderId)).for('update');
 if(!access||access.paymentStage==='expired'||access.paymentStage==='created'&&(!access.reservationExpiresAt||access.reservationExpiresAt<=new Date()))throw new CommerceError(409,'Your checkout reservation expired. Please start again.');
 if(access.paymentStage==='created')await tx.update(orderAccess).set({paymentStage:'capturing',reservationExpiresAt:null}).where(eq(orderAccess.orderId,orderId));
});}
export async function expireCheckoutReservations(){return db().transaction(async tx=>{
 const expired=await tx.select().from(orderAccess).where(and(eq(orderAccess.paymentStage,'created'),sql`${orderAccess.reservationExpiresAt}<now()`)).for('update',{skipLocked:true});
 for(const access of expired){
  const items=await tx.select().from(orderItems).where(eq(orderItems.orderId,access.orderId));
  for(const item of items)if(item.productId)await tx.update(products).set({stock:sql`${products.stock}+${item.quantity}`}).where(eq(products.id,item.productId));
  await tx.update(orderAccess).set({paymentStage:'expired',reservationExpiresAt:null}).where(eq(orderAccess.orderId,access.orderId));
  await tx.update(orders).set({status:'cancelled'}).where(and(eq(orders.id,access.orderId),eq(orders.status,'pending')));
 }
 return expired.length;
});}
