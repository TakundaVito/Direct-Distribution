import 'server-only';
import { config } from 'dotenv';
import { eq } from 'drizzle-orm';
import { serviceClient } from '../src/lib/supabase/service';
import { db } from '../src/lib/db';
import { adminUsers,auditLog } from '../src/db/schema';
import { z } from 'zod';
config({path:'.env.local'});
const email=z.email().parse(process.argv[2]).toLowerCase();
const service=serviceClient();let userId:string|undefined;
for(let page=1;page<=100;page++){const {data,error}=await service.auth.admin.listUsers({page,perPage:100});if(error)throw new Error('Could not look up the confirmed account.');const user=data.users.find(u=>u.email?.toLowerCase()===email);if(user){if(!user.email_confirmed_at)throw new Error('Confirm the account email before granting owner access.');userId=user.id;break;}if(data.users.length<100)break;}
if(!userId)throw new Error('Create and confirm the customer account first.');
const id=userId;
await db().transaction(async tx=>{
 await tx.execute((await import('drizzle-orm')).sql`select pg_advisory_xact_lock(71391234)`);
 const existing=await tx.select().from(adminUsers).where(eq(adminUsers.role,'owner'));if(existing.length)throw new Error('An owner already exists. This one-time bootstrap cannot grant more accounts.');
 await tx.insert(adminUsers).values({id,role:'owner'});
 await tx.insert(auditLog).values({actorId:id,action:'admin.owner_bootstrapped',entityType:'admin_user',entityId:id,details:{source:'operator-cli'}});
});
process.stdout.write('Initial owner provisioned. Sign in and verify TOTP before using administration.\n');
process.exit(0);
