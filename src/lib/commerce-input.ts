import { z } from 'zod';
export const addressSchema=z.object({
 recipient:z.string().trim().min(2).max(100),line1:z.string().trim().min(3).max(150),
 line2:z.string().trim().max(100).default(''),city:z.string().trim().min(2).max(100),
 region:z.string().trim().min(2).max(100),postalCode:z.string().trim().min(2).max(20),
 country:z.string().regex(/^[A-Z]{2}$/)
}).strict().superRefine((v,c)=>{
 if(v.country==='CA'&&!/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][ -]?\d[ABCEGHJ-NPRSTV-Z]\d$/i.test(v.postalCode))c.addIssue({code:'custom',path:['postalCode'],message:'Enter a valid Canadian postal code.'});
 if(v.country==='CA'&&!['AB','BC','MB','NB','NL','NS','NT','NU','ON','PE','QC','SK','YT'].includes(v.region))c.addIssue({code:'custom',path:['region'],message:'Choose a Canadian province or territory.'});
});
export type Address=z.infer<typeof addressSchema>;
export const cartSchema=z.array(z.object({slug:z.string().regex(/^[a-z0-9-]+$/).max(150),quantity:z.number().int().min(1).max(20)}).strict()).min(1).max(30).refine(lines=>new Set(lines.map(l=>l.slug)).size===lines.length,'Each product must appear only once.');
export const quoteInput=z.object({lines:cartSchema,address:addressSchema,service:z.string().min(1).max(80).optional()}).strict();
export const checkoutInput=quoteInput.extend({email:z.email().max(254),phone:z.string().trim().max(30).optional(),saveAddress:z.boolean().default(false),idempotencyKey:z.uuid(),accessToken:z.string().regex(/^[a-f0-9]{64}$/),quoteRevision:z.string().regex(/^[a-f0-9]{64}$/)}).strict();
export type CheckoutInput=z.infer<typeof checkoutInput>;
export const taxRuleSchema=z.object({gstBps:z.number().int().min(0).max(10000),pstBps:z.number().int().min(0).max(10000),hstBps:z.number().int().min(0).max(10000),qstBps:z.number().int().min(0).max(10000),taxShipping:z.boolean()}).strict();
export const shippingZoneSchema=z.object({
 id:z.string().regex(/^[a-z0-9-]+$/).max(80),name:z.string().trim().min(1).max(80),country:z.string().regex(/^[A-Z]{2}$/),
 regions:z.array(z.string().min(2).max(100)).max(50),postalPrefixes:z.array(z.string().min(1).max(10)).max(100),
 rateCents:z.number().int().min(0).max(100000),freeAtCents:z.number().int().min(0).max(10000000).nullable(),
 minBusinessDays:z.number().int().min(1).max(90),maxBusinessDays:z.number().int().min(1).max(90),
}).strict().refine(v=>v.maxBusinessDays>=v.minBusinessDays,'Maximum delivery days must be at least the minimum.');
export const settingsSchema=z.object({
 originCountry:z.literal('CA'),originCity:z.string().trim().max(100),handlingMinDays:z.number().int().min(0).max(30),handlingMaxDays:z.number().int().min(0).max(30),
 zones:z.array(shippingZoneSchema).max(50),taxRules:z.record(z.string().regex(/^[A-Z]{2}:[A-Za-z0-9 -]+$/),taxRuleSchema),
 checkoutEnabled:z.boolean(),
}).strict().superRefine((v,c)=>{
 if(v.handlingMaxDays<v.handlingMinDays)c.addIssue({code:'custom',message:'Maximum handling days must be at least the minimum.'});
 if(new Set(v.zones.map(z=>z.id)).size!==v.zones.length)c.addIssue({code:'custom',message:'Shipping service IDs must be unique.'});
});
export type CommerceSettings=z.infer<typeof settingsSchema>;
export const emptySettings:CommerceSettings={originCountry:'CA',originCity:'',handlingMinDays:0,handlingMaxDays:0,zones:[],taxRules:{},checkoutEnabled:false};
export class CommerceError extends Error{constructor(public status:number,message:string){super(message);}}
