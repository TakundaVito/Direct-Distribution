import { z } from 'zod';
const schema = z.object({
  NODE_ENV:z.enum(['development','production','test']).default('development'),
  CATALOG_MODE:z.enum(['preview','database']).default('preview'),
  NEXT_PUBLIC_SITE_URL:z.url().default('http://localhost:3000'),
  SUPABASE_URL:z.url().optional(), SUPABASE_ANON_KEY:z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY:z.string().min(1).optional(), DATABASE_URL:z.string().min(1).optional(),
  PAYPAL_ENV:z.enum(['sandbox','live']).default('sandbox'),
  DEMO_MODE:z.enum(['true','false']).default('false')
}).superRefine((v,c)=>{
  if(v.NODE_ENV==='production'&&v.PAYPAL_ENV==='live'&&v.DEMO_MODE==='true') c.addIssue({code:'custom',message:'Demo payments cannot run in production with live PayPal.'});
  if(v.CATALOG_MODE==='database'&&!v.DATABASE_URL) c.addIssue({code:'custom',message:'DATABASE_URL is required in database mode.'});
});
export function parseEnv(input:Record<string,string|undefined>) {
  const values=Object.fromEntries(Object.entries(input).filter(([,v])=>v!==''));
  // Render supplies the actual HTTPS origin after provisioning. An explicit custom domain wins.
  if(!values.NEXT_PUBLIC_SITE_URL&&values.RENDER_EXTERNAL_URL)values.NEXT_PUBLIC_SITE_URL=values.RENDER_EXTERNAL_URL;
  return schema.parse(values);
}
export function env(){return parseEnv(process.env);}
