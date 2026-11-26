import { z } from 'zod';
export const isoDate=z.iso.date();
export const rangeSchema=z.object({start:isoDate,end:isoDate}).refine(v=>v.end>=v.start,{message:'End date must be on or after start date.'});
const day=86400000;
export function dayAfter(date:string,days=1){isoDate.parse(date);z.number().int().min(0).max(365).parse(days);return new Date(Date.parse(date+'T00:00:00Z')+days*day).toISOString().slice(0,10);}
export function dateRange(start:string,end:string,bufferDays=0){rangeSchema.parse({start,end});z.number().int().min(0).max(364).parse(bufferDays);return {start,endExclusive:dayAfter(end,1+bufferDays)};}
export function overlaps(a:{start:string;end:string;bufferDays?:number},b:{start:string;end:string;bufferDays?:number}){const x=dateRange(a.start,a.end,a.bufferDays),y=dateRange(b.start,b.end,b.bufferDays);return x.start<y.endExclusive&&y.start<x.endExclusive;}
export function blocksAvailability(status:string,holdExpiresAt:Date|null,now:Date){return status==='confirmed'||status==='held'&&holdExpiresAt!==null&&holdExpiresAt>now;}
