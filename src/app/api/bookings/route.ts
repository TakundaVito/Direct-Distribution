import { bookingInput,BookingError } from '@/lib/booking-input';
import { submitBooking } from '@/lib/booking-service';
import { saveBooking } from '@/lib/booking-store';
import { allowRequest } from '@/lib/rate-limit';
import { env } from '@/lib/env';
import { getItem,getPhotoPackages } from '@/lib/catalog';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 try{
  const e=env();const expected=new URL(e.NEXT_PUBLIC_SITE_URL).origin;
  if(request.headers.get('origin')!==expected)return Response.json({message:'This request must come from the booking form.'},{status:403});
  if(!request.headers.get('content-type')?.startsWith('application/json'))return Response.json({message:'Use the booking form.'},{status:415});
  // Bound the actual streamed body; Content-Length is not trusted.
  const reader=request.body?.getReader();if(!reader)return Response.json({message:'Missing request.'},{status:400});
  let bytes=0;const chunks:Uint8Array[]=[];
  while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>12000){await reader.cancel();return Response.json({message:'Request is too large.'},{status:413});}chunks.push(value);}
  let raw:unknown;try{raw=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return Response.json({message:'Invalid request format.'},{status:400});}
  const parsed=bookingInput.safeParse(raw);if(!parsed.success)return Response.json({message:parsed.error.issues[0]?.message??'Check your request details.'},{status:400});
  const preview=e.CATALOG_MODE==='preview';
  const result=await submitBooking(parsed.data,{preview,enabled:process.env.BOOKING_REQUESTS_ENABLED==='true',limit:()=>allowRequest(request,preview),exists:async(type,slug)=>type==='rental'?!!(slug&&await getItem('rental',slug)):!slug||(await getPhotoPackages()).some(p=>p.slug===slug),save:saveBooking});
  return Response.json(result,{status:result.preview?200:201,headers:{'Cache-Control':'no-store'}});
 }catch(error){if(error instanceof BookingError)return Response.json({message:error.message},{status:error.status,headers:error.status===429?{'Retry-After':'3600'}:undefined});return Response.json({message:'Requests are temporarily unavailable. Please try again later.'},{status:503});}
}
