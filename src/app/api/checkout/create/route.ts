import { eq } from 'drizzle-orm';
import { checkoutInput,CommerceError } from '@/lib/commerce-input';
import { checkOrigin,readJson,errorResponse } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { createCheckout,expireCheckoutReservations } from '@/lib/checkout-store';
import { createPayPalOrder,paypalConfigured } from '@/lib/paypal';
import { env } from '@/lib/env';
import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { allowRequest } from '@/lib/rate-limit';
export async function POST(request:Request){try{
 checkOrigin(request);if(env().CATALOG_MODE==='preview')throw new CommerceError(503,'This is a preview. Connect the business database and PayPal sandbox to place test orders.');
 if(!paypalConfigured())throw new CommerceError(503,'PayPal sandbox is awaiting connection.');
 if(!await allowRequest(request,false,'checkout',30))throw new CommerceError(429,'Too many checkouts. Please try again later.');
 const body=await readJson(request,checkoutInput),user=await currentUser();await expireCheckoutReservations();
 const order=await createCheckout(body,user?.id);
 const paypalOrderId=order.paypalOrderId??await createPayPalOrder(order);
 await db().update(orders).set({paypalOrderId}).where(eq(orders.id,order.id));
 return Response.json({orderId:order.id,paypalOrderId},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return errorResponse(error);}}
