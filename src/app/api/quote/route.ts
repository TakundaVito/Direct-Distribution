import { quoteInput,CommerceError } from '@/lib/commerce-input';
import { checkOrigin,readJson,errorResponse } from '@/lib/http';
import { quoteCart } from '@/lib/quote';
import { allowRequest } from '@/lib/rate-limit';
import { env } from '@/lib/env';
export async function POST(request:Request){try{checkOrigin(request);if(!await allowRequest(request,env().CATALOG_MODE==='preview','quote',120))throw new CommerceError(429,'Too many quote requests. Please try again later.');return Response.json(await quoteCart(await readJson(request,quoteInput)),{headers:{'Cache-Control':'no-store'}});}catch(error){return errorResponse(error);}}
