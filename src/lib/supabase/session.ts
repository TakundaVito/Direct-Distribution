import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { env } from '../env';
export async function sessionClient(){
 const e=env(),store=await cookies(); if(!e.SUPABASE_URL||!e.SUPABASE_ANON_KEY)throw new Error('Supabase session is not configured.');
 return createServerClient(e.SUPABASE_URL,e.SUPABASE_ANON_KEY,{cookieOptions:{httpOnly:true,secure:e.NODE_ENV==='production',sameSite:'lax',path:'/'},cookies:{getAll(){return store.getAll();},setAll(values){try{values.forEach(({name,value,options})=>store.set(name,value,options));}catch{/* Server Components are read-only; refresh in a route handler when admin is implemented. */}}}});
}
