import { describe,it,expect,afterAll } from 'vitest';
import { config } from 'dotenv';
import postgres from 'postgres';
import { randomUUID } from 'node:crypto';
config({path:'.env.local',quiet:true});
const enabled=process.env.RLS_TESTS==='true';
describe.skipIf(!enabled)('live Supabase RLS (requires disposable migrated test project)',()=>{
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_ANON_KEY;
 const connection=process.env.DIRECT_DATABASE_URL;
 const client=connection?postgres(connection,{max:1,prepare:false}):null;
 const ids:string[]=[];
 afterAll(async()=>{if(client){for(const id of ids)await client`delete from products where id=${id}`;await client.end();}});
 it('has all test credentials',()=>{expect(url).toBeTruthy();expect(key).toBeTruthy();expect(connection).toBeTruthy();});
 const privateTables=['orders','order_items','payments','rental_bookings','photo_bookings','wholesale_applications','outbox','audit_log','webhook_events','admin_users','rate_limits','customer_profiles','order_access','commerce_settings'];
 it.each(privateTables)('anon cannot read or write %s',async table=>{
  if(!url||!key||!client)throw new Error('Missing live RLS test configuration.');
  const headers={apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'};
  const result=await fetch(`${url}/rest/v1/${table}?select=*`,{headers});expect(result.ok).toBe(true);expect(await result.json()).toEqual([]);
  const write=await fetch(`${url}/rest/v1/${table}`,{method:'POST',headers,body:'{}'});expect(write.ok).toBe(false);
  const update=await fetch(`${url}/rest/v1/${table}?id=eq.${randomUUID()}`,{method:'PATCH',headers,body:'{}'});expect(update.ok).toBe(false);
  const deletion=await fetch(`${url}/rest/v1/${table}?id=eq.${randomUUID()}`,{method:'DELETE',headers});expect(deletion.ok).toBe(false);
 });
 it('allows a published product and hides an unpublished product',async()=>{
  if(!client||!url||!key)throw new Error('Missing live RLS test configuration.');
  const published=randomUUID(),hidden=randomUUID();ids.push(published,hidden);
  await client`insert into products(id,name,slug,description,published,price_cents,category) values (${published},'RLS fixture',${published},'Test',true,100,'Test'),(${hidden},'Hidden fixture',${hidden},'Test',false,100,'Test')`;
  const result=await fetch(`${url}/rest/v1/products?id=in.(${published},${hidden})&select=id`,{headers:{apikey:key,Authorization:`Bearer ${key}`}});expect(result.ok).toBe(true);expect(await result.json()).toEqual([{id:published}]);
 });
 it('enforces the exclusion constraint under a concurrent reservation race',async()=>{
  if(!connection)throw new Error('Missing DIRECT_DATABASE_URL.');
  const c=postgres(connection,{max:2,prepare:false});const id=randomUUID();
  try{
   await c`insert into rental_items(id,name,slug,description,price_cents,image_url,image_alt,category) values(${id},'Test rental',${id},'Test',100,'/test.jpg','Test','Test')`;
   const results=await Promise.allSettled([1,2].map(()=>c`insert into rental_bookings(item_id,start_date,end_date,status) values(${id},'2090-01-01','2090-01-02','confirmed')`));
   expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
   const failure=results.find(r=>r.status==='rejected');expect(failure?.status==='rejected'&&failure.reason.code).toBe('23P01');
  }finally{await c`delete from rental_bookings where item_id=${id}`;await c`delete from rental_items where id=${id}`;await c.end();}
 });
});
