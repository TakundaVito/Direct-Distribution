import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { env } from '../env';
export function serviceClient(){const e=env(); if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_ROLE_KEY)throw new Error('Supabase service is not configured.');return createClient(e.SUPABASE_URL,e.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});}
