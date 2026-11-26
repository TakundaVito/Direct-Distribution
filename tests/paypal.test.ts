import { beforeEach,afterEach,describe,it,expect,vi } from 'vitest';
vi.mock('server-only',()=>({}));
import { verifyPayPalWebhook,capturePayPalOrder } from '../src/lib/paypal';
describe('PayPal provider verification',()=>{
 beforeEach(()=>{vi.stubEnv('PAYPAL_CLIENT_ID','test-client');vi.stubEnv('PAYPAL_CLIENT_SECRET','test-secret');vi.stubEnv('PAYPAL_WEBHOOK_ID','test-webhook');vi.stubEnv('PAYPAL_ENV','sandbox');});
 afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
 it('rejects a failed provider signature verification',async()=>{vi.stubGlobal('fetch',vi.fn(async(url:string)=>new Response(JSON.stringify(url.includes('oauth2')?{access_token:'test-token',expires_in:3600}:{verification_status:'FAILURE'}),{status:200})));const headers=Object.fromEntries(['auth-algo','cert-url','transmission-id','transmission-sig','transmission-time'].map(key=>['paypal-'+key,'fixture']));await expect(verifyPayPalWebhook(new Request('http://localhost',{headers}),{id:'test'})).rejects.toMatchObject({status:401});});
 it('rejects captures with a mismatched amount',async()=>{vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({id:'PAYPAL123',status:'COMPLETED',purchase_units:[{custom_id:'local-id',payments:{captures:[{id:'CAPTURE',status:'COMPLETED',amount:{value:'0.01',currency_code:'CAD'}}]}}]}),{status:200})));await expect(capturePayPalOrder({id:'local-id',paypalOrderId:'PAYPAL123',totalCents:1199,currency:'CAD'})).rejects.toThrow();});
});
