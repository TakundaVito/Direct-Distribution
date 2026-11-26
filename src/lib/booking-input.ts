import { z } from 'zod';
import { rangeSchema } from './availability';
export const bookingInput=z.object({
 type:z.enum(['rental','photography']),item:z.string().regex(/^[a-z0-9-]+$/).max(150).optional(),
 start:z.iso.date(),end:z.iso.date(),name:z.string().trim().min(2).max(100),email:z.email().max(254).transform(v=>v.toLowerCase()),
 phone:z.string().trim().max(30).optional(),time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),location:z.string().trim().max(200).optional(),notes:z.string().trim().max(2000).optional(),
 marketingOptIn:z.boolean().default(false),website:z.string().max(200).default(''),idempotencyKey:z.uuid()
}).strict().superRefine((v,c)=>{
 if(v.type==='rental'&&!v.item)c.addIssue({code:'custom',message:'Choose a rental piece.'});
 if(!rangeSchema.safeParse({start:v.start,end:v.end}).success)c.addIssue({code:'custom',message:'Choose a valid date range.'});
 if(v.start<new Date().toISOString().slice(0,10))c.addIssue({code:'custom',message:'Choose today or a future date.'});
 if(Date.parse(v.end)-Date.parse(v.start)>90*86400000)c.addIssue({code:'custom',message:'For rentals over 90 days, contact the business.'});
 if(v.type==='photography'&&v.start!==v.end)c.addIssue({code:'custom',message:'Photography requests use one preferred date.'});
});
export type BookingInput=z.infer<typeof bookingInput>;
export class BookingError extends Error{constructor(public status:number,message:string){super(message);}}
