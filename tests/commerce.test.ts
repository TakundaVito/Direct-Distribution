import { describe,it,expect } from 'vitest';
import { addressSchema,cartSchema,checkoutInput,settingsSchema } from '../src/lib/commerce-input';
import { addBusinessDays,matchingServices,estimateDelivery,emptySettings } from '../src/lib/shipping';
import { centsToPayPal,payPalToCents,verifyCaptureAmount } from '../src/lib/paypal-values';
import { validOrderTransition,adminAction } from '../src/lib/admin-input';
const address={recipient:'Test Customer',line1:'123 Fixture Street',line2:'',city:'Toronto',region:'ON',postalCode:'M5V 2T6',country:'CA'};
const zone={id:'test',name:'Fixture service',country:'CA',regions:['ON'],postalPrefixes:['M5V'],rateCents:1000,freeAtCents:null,minBusinessDays:2,maxBusinessDays:4};
describe('delivery details and estimates',()=>{
 it('requires a real postal-code format and a province code for Canada',()=>{expect(addressSchema.safeParse(address).success).toBe(true);expect(addressSchema.safeParse({...address,postalCode:'12345'}).success).toBe(false);expect(addressSchema.safeParse({...address,region:'wrong'}).success).toBe(false);});
 it('requires street/city/country and rejects extra location data',()=>{expect(addressSchema.safeParse({...address,line1:''}).success).toBe(false);expect(addressSchema.safeParse({...address,latitude:0}).success).toBe(false);});
 it('matches country, province and normalized postal prefixes',()=>{const settings={...emptySettings,zones:[zone]};expect(matchingServices(address,settings)).toHaveLength(1);expect(matchingServices({...address,postalCode:'K1A 0B1'},settings)).toHaveLength(0);expect(matchingServices({...address,country:'US'},settings)).toHaveLength(0);});
 it('skips weekends and handles year boundaries',()=>expect(addBusinessDays(new Date('2027-12-31T12:00:00Z'),1).toISOString().slice(0,10)).toBe('2028-01-03'));
 it('adds handling time to carrier business days',()=>{const estimate=estimateDelivery({...emptySettings,handlingMinDays:1,handlingMaxDays:2},zone,new Date('2027-01-08T12:00:00Z'));expect(estimate.minDays).toBe(3);expect(estimate.maxDays).toBe(6);expect(estimate.earliest).toBe('2027-01-13');expect(estimate.latest).toBe('2027-01-18');});
 it('rejects impossible delivery ranges and duplicate shipping identifiers',()=>{expect(settingsSchema.safeParse({...emptySettings,zones:[{...zone,minBusinessDays:5,maxBusinessDays:2}]}).success).toBe(false);expect(settingsSchema.safeParse({...emptySettings,zones:[zone,zone]}).success).toBe(false);});
});
describe('checkout trust boundary',()=>{
 it('rejects client-supplied prices and duplicate product lines',()=>{expect(cartSchema.safeParse([{slug:'binder',quantity:1,priceCents:1}]).success).toBe(false);expect(cartSchema.safeParse([{slug:'binder',quantity:1},{slug:'binder',quantity:1}]).success).toBe(false);});
 it('rejects cart quantity overflow and negative quantities',()=>{for(const quantity of [-1,0,1.5,21])expect(cartSchema.safeParse([{slug:'binder',quantity}]).success).toBe(false);});
 it('rejects arbitrary user-role flags at checkout',()=>expect(checkoutInput.safeParse({lines:[{slug:'binder',quantity:1}],address,email:'test@example.com',idempotencyKey:crypto.randomUUID(),accessToken:'a'.repeat(64),quoteRevision:'b'.repeat(64),role:'owner'}).success).toBe(false));
 it('does not permit an admin to mark an order paid or fulfil an unpaid order',()=>{expect(validOrderTransition('pending','shipped')).toBe(false);expect(validOrderTransition('paid','fulfilling')).toBe(true);expect(adminAction.safeParse({action:'order',id:crypto.randomUUID(),status:'paid'}).success).toBe(false);});
});
describe('PayPal value verification',()=>{
 it('converts cents without floating point rounding',()=>{expect(centsToPayPal(1199)).toBe('11.99');expect(payPalToCents('11.99')).toBe(1199);});
 it.each(['1.001','1','-1.00','NaN','01.00'])('rejects invalid PayPal amount %s',amount=>expect(()=>payPalToCents(amount)).toThrow());
 it('rejects wrong amounts, currencies and capture states',()=>{const value={id:'CAPTURE',status:'COMPLETED',amount:{value:'11.99',currency_code:'CAD'}};expect(()=>verifyCaptureAmount(value,1199,'CAD')).not.toThrow();expect(()=>verifyCaptureAmount(value,1200,'CAD')).toThrow();expect(()=>verifyCaptureAmount(value,1199,'USD')).toThrow();expect(()=>verifyCaptureAmount({...value,status:'PENDING'},1199,'CAD')).toThrow();});
});
