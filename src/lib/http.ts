import 'server-only';
import { z } from 'zod';
import { env } from './env';
import { CommerceError } from './commerce-input';
import { BookingError } from './booking-input';
export function checkOrigin(request:Request){if(request.headers.get('origin')!==new URL(env().NEXT_PUBLIC_SITE_URL).origin)throw new CommerceError(403,'Use the form on this website to make changes.');}
export async function readJson<T>(request:Request,schema:z.ZodType<T>,limit=32768):Promise<T>{
 if(!request.headers.get('content-type')?.startsWith('application/json'))throw new CommerceError(415,'Expected a JSON request.');
 const reader=request.body?.getReader();if(!reader)throw new CommerceError(400,'Request body is missing.');
 let length=0;const chunks:Uint8Array[]=[];while(true){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>limit){await reader.cancel();throw new CommerceError(413,'Request is too large.');}chunks.push(value);}
 let input:unknown;try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new CommerceError(400,'Invalid request format.');}
 const result=schema.safeParse(input);if(!result.success)throw new CommerceError(400,result.error.issues[0]?.message??'Check your details.');return result.data;
}
export function errorResponse(error:unknown){const known=error instanceof CommerceError||error instanceof BookingError;return Response.json({message:known?error.message:'This service is temporarily unavailable. Please try again.'},{status:known?error.status:503,headers:{'Cache-Control':'no-store'}});}
