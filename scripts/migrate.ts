import { config } from 'dotenv';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
config({path:'.env.local'});
const url=process.env.DIRECT_DATABASE_URL;
if(!url)throw new Error('DIRECT_DATABASE_URL is required for migrations.');
const client=postgres(url,{max:1,prepare:false});
try{await migrate(drizzle(client),{migrationsFolder:'./drizzle'});}finally{await client.end();}
