import 'server-only';
import { z } from 'zod';
import { env } from './env';
import { CommerceError,type Address } from './commerce-input';
import { centsToPayPal,captureSchema,verifyCaptureAmount } from './paypal-values';
const api=()=>env().PAYPAL_ENV==='live'?'https://api-m.paypal.com':'https://api-m.sandbox.paypal.com';
export function paypalConfigured(){env();return !!(process.env.PAYPAL_CLIENT_ID&&process.env.PAYPAL_CLIENT_SECRET&&process.env.PAYPAL_WEBHOOK_ID);}
let cached:{token:string;expires:number;environment:string}|undefined;
async function accessToken(){
 const environment=api();if(cached&&cached.environment===environment&&cached.expires>Date.now())return cached.token;
 const id=process.env.PAYPAL_CLIENT_ID,secret=process.env.PAYPAL_CLIENT_SECRET;if(!id||!secret)throw new CommerceError(503,'PayPal sandbox has not been connected yet.');
 const response=await fetch(`${environment}/v1/oauth2/token`,{method:'POST',headers:{Authorization:`Basic ${Buffer.from(id+':'+secret).toString('base64')}`,'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials',signal:AbortSignal.timeout(15000),cache:'no-store'});
 if(!response.ok)throw new CommerceError(503,'PayPal is temporarily unavailable.');
 const result=z.object({access_token:z.string(),expires_in:z.number()}).parse(await response.json());cached={token:result.access_token,expires:Date.now()+Math.max(0,result.expires_in-60)*1000,environment};return cached.token;
}
async function paypalFetch(path:string,options:{method?:string;body?:unknown;requestId?:string}={}){
 const response=await fetch(api()+path,{method:options.method??'GET',headers:{Authorization:`Bearer ${await accessToken()}`,'Content-Type':'application/json',...(options.requestId?{'PayPal-Request-Id':options.requestId}:{}),'Prefer':'return=representation'},body:options.body===undefined?undefined:JSON.stringify(options.body),signal:AbortSignal.timeout(20000),cache:'no-store'});
 if(!response.ok)throw new CommerceError(503,'PayPal could not complete this step. Please retry using the same checkout.');return response.json();
}
export async function createPayPalOrder(order:{id:string;totalCents:number;shippingAddress:unknown}){
 const address=order.shippingAddress as Address;
 const raw=await paypalFetch('/v2/checkout/orders',{method:'POST',requestId:order.id,body:{intent:'CAPTURE',purchase_units:[{custom_id:order.id,invoice_id:order.id,amount:{currency_code:'CAD',value:centsToPayPal(order.totalCents)},shipping:{name:{full_name:address.recipient},address:{address_line_1:address.line1,address_line_2:address.line2||undefined,admin_area_2:address.city,admin_area_1:address.region,postal_code:address.postalCode,country_code:address.country}}}],payment_source:{paypal:{experience_context:{shipping_preference:'SET_PROVIDED_ADDRESS',user_action:'PAY_NOW',brand_name:'Direct Distribution SupplyNest'}}}}});
 return z.object({id:z.string().regex(/^[A-Z0-9]+$/).max(100)}).parse(raw).id;
}
const payPalOrderSchema=z.object({id:z.string(),status:z.string(),purchase_units:z.array(z.object({custom_id:z.string().optional(),payments:z.object({captures:z.array(captureSchema)}).optional()}))});
export async function verifyPayPalWebhook(request:Request,event:unknown){
 const webhookId=process.env.PAYPAL_WEBHOOK_ID;if(!webhookId)throw new CommerceError(503,'PayPal webhook verification is not configured.');
 const header=(name:string)=>{const value=request.headers.get(name);if(!value||value.length>4096)throw new CommerceError(400,'PayPal signature headers are missing.');return value;};
 const result=await paypalFetch('/v1/notifications/verify-webhook-signature',{method:'POST',body:{auth_algo:header('paypal-auth-algo'),cert_url:header('paypal-cert-url'),transmission_id:header('paypal-transmission-id'),transmission_sig:header('paypal-transmission-sig'),transmission_time:header('paypal-transmission-time'),webhook_id:webhookId,webhook_event:event}});
 if(z.object({verification_status:z.string()}).parse(result).verification_status!=='SUCCESS')throw new CommerceError(401,'The PayPal signature could not be verified.');
}
export async function capturePayPalOrder(order:{id:string;paypalOrderId:string;totalCents:number;currency:string}){
 let raw:unknown;try{raw=await paypalFetch(`/v2/checkout/orders/${encodeURIComponent(order.paypalOrderId)}/capture`,{method:'POST',requestId:`capture-${order.id}`,body:{}});}catch{raw=await paypalFetch(`/v2/checkout/orders/${encodeURIComponent(order.paypalOrderId)}`);}
 const result=payPalOrderSchema.parse(raw);if(result.id!==order.paypalOrderId||result.status!=='COMPLETED'||result.purchase_units.length!==1||result.purchase_units[0].custom_id!==order.id)throw new CommerceError(409,'Payment has not completed. Retry or contact the business.');
 const captures=result.purchase_units[0].payments?.captures??[];if(captures.length!==1)throw new CommerceError(409,'Payment needs verification by the business.');verifyCaptureAmount(captures[0],order.totalCents,order.currency);return captures[0];
}
