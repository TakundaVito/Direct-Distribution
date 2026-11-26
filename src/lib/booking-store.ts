import 'server-only';
import { createHash } from 'node:crypto';
import { and,eq,sql } from 'drizzle-orm';
import { db } from './db';
import { rentalBookings,rentalItems,photoBookings,photoPackages,outbox } from '@/db/schema';
import type { BookingInput } from './booking-input';
import { BookingError } from './booking-input';
export async function saveBooking(input:BookingInput){
 const hash=createHash('sha256').update(JSON.stringify(input)).digest('hex');
 return db().transaction(async tx=>{
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${input.idempotencyKey},0))`);
  const dedupeKey=`booking:${input.idempotencyKey}`;
  const [prior]=await tx.select().from(outbox).where(eq(outbox.dedupeKey,dedupeKey));
  if(prior){const payload=prior.payload as {hash:string;reference:string};if(payload.hash!==hash)throw new BookingError(409,'This request key was already used. Refresh the page to send a different request.');return {reference:payload.reference,replayed:true};}
  let reference:string;
  if(input.type==='rental'){
   const [item]=await tx.select().from(rentalItems).where(and(eq(rentalItems.slug,input.item!),eq(rentalItems.published,true))).for('update');
   if(!item)throw new BookingError(404,'Rental piece is not available.');
   const conflict=await tx.execute(sql`select 1 from rental_bookings where item_id=${item.id} and (status='confirmed' or (status='held' and hold_expires_at>now())) and during && daterange(${input.start}::date,${input.end}::date+1+${item.bufferDays}::integer,'[)') limit 1`);
   if(conflict.length)throw new BookingError(409,'Those dates are already reserved. Please choose different dates.');
   const [saved]=await tx.insert(rentalBookings).values({itemId:item.id,startDate:input.start,endDate:input.end,bufferDays:item.bufferDays,status:'requested',name:input.name,email:input.email,phone:input.phone,notes:input.notes,marketingOptIn:input.marketingOptIn,idempotencyKey:input.idempotencyKey}).returning({id:rentalBookings.id});reference=saved.id;
  }else{
   let packageId:string|undefined;
   if(input.item){const [p]=await tx.select({id:photoPackages.id}).from(photoPackages).where(and(eq(photoPackages.slug,input.item),eq(photoPackages.published,true)));if(!p)throw new BookingError(404,'Photography package is not available.');packageId=p.id;}
   const [saved]=await tx.insert(photoBookings).values({packageId,date:input.start,time:input.time,location:input.location,name:input.name,email:input.email,phone:input.phone,notes:input.notes,marketingOptIn:input.marketingOptIn,idempotencyKey:input.idempotencyKey}).returning({id:photoBookings.id});reference=saved.id;
  }
  await tx.insert(outbox).values({kind:'booking_request_received',dedupeKey,payload:{reference,hash,type:input.type}});
  return {reference,replayed:false};
 });
}
