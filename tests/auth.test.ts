import { beforeEach,describe,it,expect,vi } from 'vitest';
vi.mock('server-only',()=>({}));
const mocks=vi.hoisted(()=>({user:null as {id:string}|null,role:[] as {role:string}[],level:'aal1'}));
vi.mock('../src/lib/env',()=>({env:()=>({SUPABASE_URL:'https://test.supabase.co',SUPABASE_ANON_KEY:'anon',CATALOG_MODE:'database'})}));
vi.mock('../src/lib/supabase/session',()=>({sessionClient:async()=>({auth:{getUser:async()=>({data:{user:mocks.user},error:null}),mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:mocks.level},error:null})}}})}));
vi.mock('../src/lib/db',()=>({db:()=>({select:()=>({from:()=>({where:async()=>mocks.role})})})}));
import { requireAdmin } from '../src/lib/auth';
import { GET } from '../src/app/api/admin/route';
describe('administrator authorization',()=>{
 beforeEach(()=>{mocks.user=null;mocks.role=[];mocks.level='aal1';});
 it('rejects an unauthenticated user and returns no admin data',async()=>{await expect(requireAdmin()).rejects.toMatchObject({status:401});const response=await GET();expect(response.status).toBe(401);expect(await response.json()).not.toHaveProperty('orders');});
 it('rejects a customer who has no admin role',async()=>{mocks.user={id:crypto.randomUUID()};await expect(requireAdmin()).rejects.toMatchObject({status:403});});
 it('rejects an administrator without TOTP assurance',async()=>{mocks.user={id:crypto.randomUUID()};mocks.role=[{role:'owner'}];await expect(requireAdmin()).rejects.toMatchObject({status:403});});
 it('accepts a verified session with a database admin role',async()=>{mocks.user={id:crypto.randomUUID()};mocks.role=[{role:'owner'}];mocks.level='aal2';expect((await requireAdmin()).role).toBe('owner');});
});
