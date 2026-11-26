import 'server-only';
import { eq } from 'drizzle-orm';
import { sessionClient } from './supabase/session';
import { env } from './env';
import { db } from './db';
import { adminUsers } from '@/db/schema';
import { CommerceError } from './commerce-input';
export function authConfigured(){const e=env();return !!(e.SUPABASE_URL&&e.SUPABASE_ANON_KEY);}
export async function currentUser(){if(!authConfigured())return null;const client=await sessionClient();const {data,error}=await client.auth.getUser();return error?null:data.user;}
export async function requireUser(){const user=await currentUser();if(!user)throw new CommerceError(401,'Please sign in to continue.');return user;}
export async function adminIdentity(){
 const user=await requireUser();if(env().CATALOG_MODE!=='database')throw new CommerceError(503,'Connect the business database to use administration.');
 const [admin]=await db().select().from(adminUsers).where(eq(adminUsers.id,user.id));
 if(!admin||!['owner','staff'].includes(admin.role))throw new CommerceError(403,'This account does not have administrator access.');
 return {user,role:admin.role};
}
export async function requireAdmin(){const identity=await adminIdentity();const client=await sessionClient();const {data,error}=await client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data.currentLevel!=='aal2')throw new CommerceError(403,'Verify your authenticator code to access administration.');return identity;}
