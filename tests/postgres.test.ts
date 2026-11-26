import { describe,it,expect,beforeAll,afterAll,vi } from 'vitest';
import postgres from 'postgres';
import { randomUUID } from 'node:crypto';
vi.mock('server-only',()=>({}));
import { saveBooking } from '../src/lib/booking-store';
import { bookingInput } from '../src/lib/booking-input';
const url=process.env.POSTGRES_TEST_URL;
if(url&&!new URL(url).pathname.endsWith('_test'))throw new Error('POSTGRES_TEST_URL must target a disposable database ending in _test.');
if(url)process.env.DATABASE_URL=url;
describe.skipIf(!url)('isolated PostgreSQL integration',()=>{
 const c=postgres(url!,{max:3,prepare:false});const itemId=randomUUID(),slug='integration-'+itemId;
 const keys:string[]=[];
 beforeAll(async()=>{await c`insert into rental_items(id,name,slug,description,published,price_cents,image_url,image_alt,category,buffer_days) values(${itemId},'Integration rental',${slug},'Test fixture',true,2500,'/test.jpg','Test fixture','Test',1)`;});
 afterAll(async()=>{for(const key of keys){await c`delete from outbox where dedupe_key=${'booking:'+key}`;await c`delete from photo_bookings where idempotency_key=${key}`;}await c`delete from rental_bookings where item_id=${itemId}`;await c`delete from rental_items where id=${itemId}`;await c.end();});
 function input(extra:Record<string,unknown>={}){const key=randomUUID();keys.push(key);return bookingInput.parse({type:'rental',item:slug,start:'2090-02-01',end:'2090-02-02',name:'Integration Fixture',email:'integration@example.com',idempotencyKey:key,...extra});}
 it('writes booking and outbox atomically and replays a concurrent duplicate once',async()=>{
  const data=input();const [a,b]=await Promise.all([saveBooking(data),saveBooking(data)]);expect(a.reference).toBe(b.reference);expect([a.replayed,b.replayed].sort()).toEqual([false,true]);
  const bookings=await c`select id,status from rental_bookings where idempotency_key=${data.idempotencyKey}`;expect(bookings).toHaveLength(1);expect(bookings[0].status).toBe('requested');
  const events=await c`select id from outbox where dedupe_key=${'booking:'+data.idempotencyKey}`;expect(events).toHaveLength(1);
 });
 it('rejects a changed payload under an existing key',async()=>{const data=input();await saveBooking(data);await expect(saveBooking({...data,name:'Different Fixture'})).rejects.toMatchObject({status:409});});
 it('rejects confirmed overlap including turnaround buffer without writing an event',async()=>{
  const confirmed=randomUUID();await c`insert into rental_bookings(id,item_id,start_date,end_date,buffer_days,status) values(${confirmed},${itemId},'2090-03-01','2090-03-02',1,'confirmed')`;
  try{const data=input({start:'2090-03-03',end:'2090-03-03'});await expect(saveBooking(data)).rejects.toMatchObject({status:409});expect(await c`select id from outbox where dedupe_key=${'booking:'+data.idempotencyKey}`).toHaveLength(0);}finally{await c`delete from rental_bookings where id=${confirmed}`;}
 });
 it('rolls back a booking if its outbox write fails',async()=>{
  // Inject a database-side outbox failure for this fixture only.
  const data=input();await c`alter table outbox add constraint integration_reject_event check(kind<>'booking_request_received') NOT VALID`;
  try{await expect(saveBooking(data)).rejects.toThrow();expect(await c`select id from rental_bookings where idempotency_key=${data.idempotencyKey}`).toHaveLength(0);}finally{await c`alter table outbox drop constraint integration_reject_event`;}
 });
 it('accepts a photography request without a package',async()=>{const data=input({type:'photography',item:undefined,start:'2090-04-01',end:'2090-04-01'});const result=await saveBooking(data);expect(await c`select id from photo_bookings where id=${result.reference}`).toHaveLength(1);});
 it('does not accept an unpublished rental',async()=>{await c`update rental_items set published=false where id=${itemId}`;try{await expect(saveBooking(input())).rejects.toMatchObject({status:404});}finally{await c`update rental_items set published=true where id=${itemId}`;}});
 it('the exclusion constraint permits only one concurrent confirmation',async()=>{
  const outcomes=await Promise.allSettled([1,2].map(()=>c`insert into rental_bookings(item_id,start_date,end_date,status) values(${itemId},'2090-06-01','2090-06-02','confirmed')`));expect(outcomes.filter(o=>o.status==='fulfilled')).toHaveLength(1);const failure=outcomes.find(o=>o.status==='rejected');expect(failure?.status==='rejected'&&failure.reason.code).toBe('23P01');
 });
 it('all application tables enable RLS and private tables expose no read policy',async()=>{
  const names=['products','product_images','rental_items','photo_packages','orders','order_items','rental_bookings','photo_bookings','payments','outbox','audit_log','wholesale_applications','webhook_events','admin_users','rate_limits','customer_profiles','order_access','commerce_settings'];
  const rows=await c`select relname,relrowsecurity from pg_class where relnamespace='public'::regnamespace and relname=any(${names})`;expect(rows).toHaveLength(names.length);expect(rows.every(r=>r.relrowsecurity)).toBe(true);
  const privateNames=names.filter(n=>!['products','product_images','rental_items','photo_packages'].includes(n));expect(await c`select tablename from pg_policies where schemaname='public' and tablename=any(${privateNames})`).toHaveLength(0);
 });
 it('anon sees published catalog but no persisted booking or outbox event',async()=>{
  await saveBooking(input());await c.begin(async tx=>{await tx`set local role anon`;expect(await tx`select id from rental_items where id=${itemId}`).toHaveLength(1);expect(await tx`select id from rental_bookings where item_id=${itemId}`).toHaveLength(0);expect(await tx`select id from outbox`).toHaveLength(0);});
 });
 it('the database admits only one simultaneous confirmed reservation',async()=>{
  const results=await Promise.allSettled([1,2].map(()=>c`insert into rental_bookings(item_id,start_date,end_date,status) values(${itemId},'2091-01-01','2091-01-02','confirmed')`));
  expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
  const failure=results.find(r=>r.status==='rejected');expect(failure?.status==='rejected'&&failure.reason.code).toBe('23P01');
 });
 it('anon has no direct mutation privileges',async()=>{await expect(c.begin(async tx=>{await tx`set local role anon`;await tx`update rental_items set name='Forbidden' where id=${itemId}`;})).rejects.toMatchObject({code:'42501'});});
});
