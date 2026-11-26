import { z } from 'zod';
const cents=z.number().int().nonnegative().max(100_000_000);
export function money(amount:number){cents.parse(amount);return new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'}).format(amount/100);}
export type TaxRule={gstBps:number;pstBps:number;hstBps:number;qstBps:number;taxShipping:boolean};
export function calculateTax(taxableCents:number,shippingCents:number,rule:TaxRule){
 cents.parse(taxableCents);cents.parse(shippingCents);
 const bps=z.number().int().min(0).max(10000);
 const base=taxableCents+(rule.taxShipping?shippingCents:0);
 return [rule.gstBps,rule.pstBps,rule.hstBps,rule.qstBps].reduce((sum,rate)=>sum+Math.floor((base*bps.parse(rate)+5000)/10000),0);
}
export function priceCart(lines:{unitCents:number;quantity:number}[],depositCents:number,province:string,config:{taxByProvince:Record<string,TaxRule>;shippingCents:number;freeShippingAtCents:number|null}){
 if(!lines.length)throw new Error('Cart is empty.');
 const rule=config.taxByProvince[province];if(!rule)throw new Error('An approved tax rule is required for this province.');
 const subtotalCents=lines.reduce((total,line)=>total+cents.parse(line.unitCents)*z.number().int().min(1).max(100).parse(line.quantity),0);
 cents.parse(subtotalCents);cents.parse(depositCents);cents.parse(config.shippingCents);if(config.freeShippingAtCents!==null)cents.parse(config.freeShippingAtCents);
 const shippingCents=config.freeShippingAtCents!==null&&subtotalCents>=config.freeShippingAtCents?0:config.shippingCents;
 const taxCents=calculateTax(subtotalCents,shippingCents,rule);
 const totalCents=subtotalCents+depositCents+shippingCents+taxCents;cents.parse(totalCents);
 return {subtotalCents,depositCents,shippingCents,taxCents,totalCents,currency:'CAD' as const};
}
