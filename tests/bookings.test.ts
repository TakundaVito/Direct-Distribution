import { describe,it,expect,vi } from 'vitest';
import { bookingInput } from '../src/lib/booking-input';
import { submitBooking } from '../src/lib/booking-service';
const request={type:'rental',item:'arch-rental',start:'2090-01-01',end:'2090-01-02',name:'Test Customer',email:'TEST@example.com',idempotencyKey:'eaec14b7-834b-4f48-a256-945a24875f75'};
describe('booking request validation',()=>{
 it('keeps optional details optional and opt-in unchecked',()=>{const v=bookingInput.parse(request);expect(v.marketingOptIn).toBe(false);expect(v.phone).toBeUndefined();expect(v.email).toBe('test@example.com');});
 it('rejects browser-supplied prices',()=>expect(bookingInput.safeParse({...request,price:1}).success).toBe(false));
 it('requires a rental item',()=>expect(bookingInput.safeParse({...request,item:undefined}).success).toBe(false));
 it('allows photography without selecting a package',()=>expect(bookingInput.safeParse({...request,type:'photography',item:undefined,end:request.start}).success).toBe(true));
 it('rejects backwards, invalid, past and overlong ranges',()=>{for(const dates of [{start:'2090-01-03',end:'2090-01-01'},{start:'2090-02-30',end:'2090-03-01'},{start:'2000-01-01',end:'2000-01-01'},{start:'2090-01-01',end:'2091-01-01'}])expect(bookingInput.safeParse({...request,...dates}).success).toBe(false);});
});
describe('booking workflow',()=>{
 const input=bookingInput.parse(request);
 function deps(){return {preview:false,enabled:true,limit:vi.fn(async()=>true),exists:vi.fn(async()=>true),save:vi.fn(async()=>({reference:'private-id',replayed:false}))};}
 it('never saves or sends a preview',async()=>{const d={...deps(),preview:true};expect((await submitBooking(input,d)).preview).toBe(true);expect(d.save).not.toHaveBeenCalled();});
 it('refuses submissions until explicitly enabled',async()=>{const d={...deps(),enabled:false};await expect(submitBooking(input,d)).rejects.toMatchObject({status:503});expect(d.save).not.toHaveBeenCalled();});
 it('persists a request and returns its reference',async()=>{const d=deps();expect(await submitBooking(input,d)).toMatchObject({reference:'private-id',preview:false});expect(d.save).toHaveBeenCalledWith(input);});
 it('limits requests before saving',async()=>{const d={...deps(),limit:vi.fn(async()=>false)};await expect(submitBooking(input,d)).rejects.toMatchObject({status:429});expect(d.save).not.toHaveBeenCalled();});
 it('rejects spam honeypot submissions',async()=>{const d=deps();await expect(submitBooking({...input,website:'spam'},d)).rejects.toMatchObject({status:400});expect(d.save).not.toHaveBeenCalled();});
 it('rejects unpublished selections',async()=>{const d={...deps(),exists:vi.fn(async()=>false)};await expect(submitBooking(input,d)).rejects.toMatchObject({status:404});expect(d.save).not.toHaveBeenCalled();});
 it('propagates availability conflict without acknowledging success',async()=>{const d={...deps(),save:vi.fn(async()=>{throw Object.assign(new Error('Reserved'),{status:409});})};await expect(submitBooking(input,d)).rejects.toMatchObject({status:409});});
});
