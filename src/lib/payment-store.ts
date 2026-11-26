import 'server-only';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { orders,orderAccess,payments,webhookEvents,outbox } from '@/db/schema';
import { captureSchema,verifyCaptureAmount } from './paypal-values';
import { CommerceError } from './commerce-input';
import { addBusinessDays } from './shipping';
import type { ShippingEstimate } from './commerce-types';
export const webhookSchema=z.object({id:z.string().min(1).max(150),event_type:z.string().max(100),resource:z.unknown()}).passthrough();
export async function processVerifiedWebhook(event:z.infer<typeof webhookSchema>){
 return db().transaction(async tx=>{
  const [inserted]=await tx.insert(webhookEvents).values({id:event.id,rawEvent:event}).onConflictDoNothing().returning();if(!inserted)return {duplicate:true};
  if(event.event_type==='PAYMENT.CAPTURE.COMPLETED'){
   const capture=captureSchema.parse(event.resource),paypalId=capture.supplementary_data?.related_ids.order_id;if(!paypalId)throw new CommerceError(400,'Webhook is missing an order reference.');
   const [order]=await tx.select().from(orders).where(eq(orders.paypalOrderId,paypalId)).for('update');if(!order)throw new CommerceError(503,'The matching order is not available yet. Retry this event.');
   try{verifyCaptureAmount(capture,order.totalCents,order.currency);}catch{throw new CommerceError(409,'Payment amount or currency does not match the order.');}
   const [access]=await tx.select().from(orderAccess).where(eq(orderAccess.orderId,order.id));if(!access||access.paymentStage==='expired'||order.status==='cancelled')throw new CommerceError(409,'This payment requires manual review.');
   const [prior]=await tx.select().from(payments).where(eq(payments.providerId,capture.id));
   if(prior&&prior.orderId!==order.id)throw new CommerceError(409,'This payment is linked to another order.');
   await tx.insert(payments).values({orderId:order.id,providerId:capture.id,amountCents:order.totalCents,currency:order.currency,status:'completed'}).onConflictDoNothing();
   if(order.status==='pending'){
    await tx.update(orders).set({status:'paid'}).where(eq(orders.id,order.id));
    const estimate=access.shippingEstimate as ShippingEstimate;
    await tx.update(orderAccess).set({shippingEstimate:{...estimate,earliest:addBusinessDays(new Date(),estimate.minDays).toISOString().slice(0,10),latest:addBusinessDays(new Date(),estimate.maxDays).toISOString().slice(0,10)}}).where(eq(orderAccess.orderId,order.id));
   }
   await tx.update(orderAccess).set({paymentStage:'completed',reservationExpiresAt:null}).where(eq(orderAccess.orderId,order.id));
   await tx.insert(outbox).values({kind:'order_paid',dedupeKey:`order-paid:${order.id}`,payload:{orderId:order.id}}).onConflictDoNothing();
  }
  await tx.update(webhookEvents).set({processedAt:new Date()}).where(eq(webhookEvents.id,event.id));return {duplicate:false};
 });
}
