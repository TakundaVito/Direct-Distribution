import { z } from 'zod';
import { and,eq,ne } from 'drizzle-orm';
import { accessibleOrder,beginCapture } from '@/lib/checkout-store';
import { currentUser } from '@/lib/auth';
import { capturePayPalOrder } from '@/lib/paypal';
import { checkOrigin,readJson,errorResponse } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
import { db } from '@/lib/db';
import { orderAccess } from '@/db/schema';
import { env } from '@/lib/env';
export async function POST(request:Request){try{
 checkOrigin(request);if(env().CATALOG_MODE==='preview')throw new CommerceError(503,'Preview mode cannot capture payments.');const body=await readJson(request,z.object({orderId:z.uuid(),accessToken:z.string().regex(/^[a-f0-9]{64}$/)}).strict());
 const user=await currentUser();const {order}=await accessibleOrder(body.orderId,body.accessToken,user?.id);if(!order.paypalOrderId)throw new CommerceError(409,'PayPal order is not ready.');
 await beginCapture(order.id);await capturePayPalOrder({...order,paypalOrderId:order.paypalOrderId});
 // The verified webhook alone marks the order paid; capture response is never proof of fulfilment.
 await db().update(orderAccess).set({paymentStage:'captured'}).where(and(eq(orderAccess.orderId,order.id),ne(orderAccess.paymentStage,'completed')));
 return Response.json({orderId:order.id,message:'Payment captured. Waiting for PayPal’s verified confirmation.'},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return errorResponse(error);}}
