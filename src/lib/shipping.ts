import type { z } from 'zod';
import type { Address } from './commerce-input';
import { settingsSchema,shippingZoneSchema } from './commerce-input';
export type CommerceSettings=z.infer<typeof settingsSchema>;
type Zone=z.infer<typeof shippingZoneSchema>;
export const emptySettings:CommerceSettings={originCountry:'CA',originCity:'',handlingMinDays:0,handlingMaxDays:0,zones:[],taxRules:{},checkoutEnabled:false};
const normalize=(value:string)=>value.toUpperCase().replace(/\s|-/g,'');
export function matchingServices(address:Address,settings:CommerceSettings){return settings.zones.filter(zone=>zone.country===address.country&&(!zone.regions.length||zone.regions.includes(address.region))&&(!zone.postalPrefixes.length||zone.postalPrefixes.some(prefix=>normalize(address.postalCode).startsWith(normalize(prefix)))));}
export function addBusinessDays(date:Date,count:number){const result=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()));for(let added=0;added<count;){result.setUTCDate(result.getUTCDate()+1);if(result.getUTCDay()!==0&&result.getUTCDay()!==6)added++;}return result;}
export function estimateDelivery(settings:CommerceSettings,zone:Zone,now=new Date()){
 const min=settings.handlingMinDays+zone.minBusinessDays,max=settings.handlingMaxDays+zone.maxBusinessDays;
 return {earliest:addBusinessDays(now,min).toISOString().slice(0,10),latest:addBusinessDays(now,max).toISOString().slice(0,10),minDays:min,maxDays:max,note:`Estimated ${min}–${max} business days after payment confirmation, including handling. Weekends excluded; public holidays and carrier delays may extend delivery.`};
}
