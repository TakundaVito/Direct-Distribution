import { z } from 'zod';
import { settingsSchema } from './commerce-input';
const tracking=z.string().max(500).refine(v=>v===''||(/^https:\/\//.test(v)&&URL.canParse(v)),'Use an HTTPS tracking URL.');
export const adminAction=z.discriminatedUnion('action',[
 z.object({action:z.literal('settings'),settings:settingsSchema}).strict(),
 z.object({action:z.literal('product'),id:z.uuid(),priceCents:z.number().int().min(1).max(100_000_000),stock:z.number().int().min(0).max(100000),published:z.boolean()}).strict(),
 z.object({action:z.literal('order'),id:z.uuid(),status:z.enum(['fulfilling','shipped','delivered']),trackingNumber:z.string().trim().max(100).default(''),trackingUrl:tracking.default('')}).strict(),
 z.object({action:z.literal('rental'),id:z.uuid(),status:z.enum(['confirmed','declined','cancelled'])}).strict(),
 z.object({action:z.literal('photography'),id:z.uuid(),status:z.enum(['approved','declined','cancelled'])}).strict()
]);
export function validOrderTransition(current:string,next:string){return ({paid:['fulfilling','shipped'],fulfilling:['shipped'],shipped:['delivered']} as Record<string,string[]>)[current]?.includes(next)??false;}
export function validBookingTransition(current:string,next:string){return ({requested:['confirmed','approved','declined','cancelled'],confirmed:['cancelled'],approved:['cancelled'],held:['confirmed','cancelled']} as Record<string,string[]>)[current]?.includes(next)??false;}
