import { z } from 'zod';
import { adminIdentity } from '@/lib/auth';
import { sessionClient } from '@/lib/supabase/session';
import { allowRequest } from '@/lib/rate-limit';
import { checkOrigin,readJson,errorResponse } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
const input=z.discriminatedUnion('action',[z.object({action:z.literal('status')}).strict(),z.object({action:z.literal('enroll')}).strict(),z.object({action:z.literal('verify'),factorId:z.uuid(),code:z.string().regex(/^\d{6}$/)}).strict()]);
export async function POST(request:Request){try{
 checkOrigin(request);await adminIdentity();if(!await allowRequest(request,false,'mfa',20))throw new CommerceError(429,'Too many verification attempts. Try again later.');
 const body=await readJson(request,input),client=await sessionClient();const {data:factors,error}=await client.auth.mfa.listFactors();if(error)throw new CommerceError(503,'Authenticator setup is unavailable.');
 const verified=factors.totp.filter(f=>f.status==='verified');
 if(body.action==='status')return Response.json({factors:verified.map(f=>({id:f.id})),enrolled:verified.length>0});
 if(body.action==='enroll'){
  const {data:assurance}=await client.auth.mfa.getAuthenticatorAssuranceLevel();if(verified.length&&assurance?.currentLevel!=='aal2')throw new CommerceError(403,'Verify your existing authenticator before adding another.');
  for(const factor of factors.all.filter(f=>f.factor_type==='totp'&&f.status==='unverified'))await client.auth.mfa.unenroll({factorId:factor.id});
  const {data,error}=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'SupplyNest administrator'});if(error)throw new CommerceError(400,'Could not create an authenticator.');
  return Response.json({factorId:data.id,qr:data.totp.qr_code,secret:data.totp.secret},{headers:{'Cache-Control':'no-store'}});
 }
 if(!factors.all.some(f=>f.factor_type==='totp'&&f.id===body.factorId))throw new CommerceError(403,'Authenticator not found.');
 const {error:verifyError}=await client.auth.mfa.challengeAndVerify({factorId:body.factorId,code:body.code});if(verifyError)throw new CommerceError(401,'That code was not accepted. Try the next authenticator code.');
 return Response.json({message:'Authenticator verified. You can open administration.'});
 }catch(error){return errorResponse(error);}}
