import type { NextConfig } from 'next';
import { legacyRedirects } from './src/lib/redirects';
const host=process.env.SUPABASE_URL?new URL(process.env.SUPABASE_URL).hostname:undefined;
const config:NextConfig={poweredByHeader:false,images:{remotePatterns:host?[{protocol:'https',hostname:host,pathname:'/storage/v1/object/public/product-images/**'}]:[]},async redirects(){return legacyRedirects;},async headers(){return [{source:'/(.*)',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'X-Frame-Options',value:'DENY'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},{key:'Strict-Transport-Security',value:'max-age=31536000; includeSubDomains'}]}];}};
export default config;
