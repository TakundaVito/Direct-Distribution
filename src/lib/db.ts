import 'server-only';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { env } from './env';
let instance:ReturnType<typeof drizzle>|undefined;
export function db(){
 const url=env().DATABASE_URL;
 if(!url) throw new Error('Database is not configured.');
 return instance??=drizzle(postgres(url,{prepare:false,max:5,connect_timeout:10,idle_timeout:20}));
}
