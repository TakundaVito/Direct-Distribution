import { NextResponse } from 'next/server';
import { sessionClient } from '@/lib/supabase/session';
import { env } from '@/lib/env';
export async function GET(request:Request){
 const url=new URL(request.url),code=url.searchParams.get('code');
 const next=url.searchParams.get('next')==='/account/password'?'/account/password':'/account';
 try{if(code){const client=await sessionClient();const {error}=await client.auth.exchangeCodeForSession(code);if(!error)return NextResponse.redirect(new URL(next,env().NEXT_PUBLIC_SITE_URL));}}catch{}
 return NextResponse.redirect(new URL('/account?error=confirmation',env().NEXT_PUBLIC_SITE_URL));
}
