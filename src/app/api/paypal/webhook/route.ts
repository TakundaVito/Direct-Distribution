import { readJson,errorResponse } from '@/lib/http';
import { verifyPayPalWebhook } from '@/lib/paypal';
import { webhookSchema,processVerifiedWebhook } from '@/lib/payment-store';
import { env } from '@/lib/env';
import { CommerceError } from '@/lib/commerce-input';
export async function POST(request:Request){try{if(env().CATALOG_MODE==='preview')throw new CommerceError(503,'Payment webhooks require database mode.');const event=await readJson(request,webhookSchema,262144);await verifyPayPalWebhook(request,event);return Response.json(await processVerifiedWebhook(event));}catch(error){return errorResponse(error);}}
