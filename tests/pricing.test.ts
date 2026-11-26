import { describe,it,expect } from 'vitest';
import { calculateTax,priceCart } from '../src/lib/money';
import { overlaps,blocksAvailability,dateRange } from '../src/lib/availability';
const rule={gstBps:500,pstBps:0,hstBps:0,qstBps:0,taxShipping:true};
describe('integer-cent pricing with explicit fixture tax rules',()=>{
 it('rounds each configured component to cents',()=>expect(calculateTax(1199,0,rule)).toBe(60));
 it('excludes damage deposits from tax and shipping thresholds',()=>{const result=priceCart([{unitCents:1199,quantity:2}],5000,'FIXTURE',{taxByProvince:{FIXTURE:rule},shippingCents:1000,freeShippingAtCents:3000});expect(result).toEqual({subtotalCents:2398,depositCents:5000,shippingCents:1000,taxCents:170,totalCents:8568,currency:'CAD'});});
 it('applies a free-shipping threshold inclusively',()=>expect(priceCart([{unitCents:1000,quantity:3}],0,'TEST',{taxByProvince:{TEST:rule},shippingCents:1000,freeShippingAtCents:3000}).shippingCents).toBe(0));
 it('refuses missing tax configuration',()=>expect(()=>priceCart([{unitCents:100,quantity:1}],0,'ON',{taxByProvince:{},shippingCents:0,freeShippingAtCents:null})).toThrow());
 it.each([-1,1.5,NaN])('rejects invalid money %s',amount=>expect(()=>calculateTax(amount,0,rule)).toThrow());
 it('rejects fractional quantities',()=>expect(()=>priceCart([{unitCents:100,quantity:1.5}],0,'TEST',{taxByProvince:{TEST:rule},shippingCents:0,freeShippingAtCents:null})).toThrow());
});
describe('rental date ranges',()=>{
 it('includes selected end date and post-rental buffer',()=>expect(dateRange('2028-02-28','2028-02-29',1)).toEqual({start:'2028-02-28',endExclusive:'2028-03-02'}));
 it('blocks same-day overlap',()=>expect(overlaps({start:'2027-01-01',end:'2027-01-02'},{start:'2027-01-02',end:'2027-01-03'})).toBe(true));
 it('allows adjacent ranges without buffer',()=>expect(overlaps({start:'2027-01-01',end:'2027-01-02'},{start:'2027-01-03',end:'2027-01-03'})).toBe(false));
 it('blocks turnaround buffer',()=>expect(overlaps({start:'2027-01-01',end:'2027-01-02',bufferDays:1},{start:'2027-01-03',end:'2027-01-03'})).toBe(true));
 it('rejects impossible dates',()=>expect(()=>dateRange('2027-02-29','2027-03-01')).toThrow());
 it('rejects reversed ranges',()=>expect(()=>dateRange('2027-01-02','2027-01-01')).toThrow());
 it('does not block on a request or expired hold',()=>{const now=new Date();expect(blocksAvailability('requested',null,now)).toBe(false);expect(blocksAvailability('held',new Date(now.getTime()-1),now)).toBe(false);expect(blocksAvailability('confirmed',null,now)).toBe(true);});
});
