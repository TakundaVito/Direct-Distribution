import 'server-only';
import { createHash } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { db } from './db';
const buckets=new Map<string,{count:number;reset:number}>();
export async function allowRequest(request:Request,preview:boolean,scope='booking',limit=20){
 // Render provides x-render-client-ip; never trust arbitrary x-forwarded-for as a production identity.
 const identity=process.env.NODE_ENV==='production'?(request.headers.get('x-render-client-ip')??'shared'):'local';
 const key=createHash('sha256').update(scope+':'+identity).digest('hex');
 if(preview){const now=Date.now();for(const [k,v] of buckets)if(v.reset<now)buckets.delete(k);const b=buckets.get(key)??{count:0,reset:now+3600000};b.count++;buckets.set(key,b);return b.count<=limit;}
 const result=await db().execute(sql`insert into rate_limits(key,hits,reset_at) values(${key},1,now()+interval '1 hour') on conflict(key) do update set hits=case when rate_limits.reset_at<=now() then 1 else rate_limits.hits+1 end, reset_at=case when rate_limits.reset_at<=now() then now()+interval '1 hour' else rate_limits.reset_at end returning hits`);
 return Number(result[0]?.hits)<=limit;
}
