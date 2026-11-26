import type { MetadataRoute } from 'next';
import { env } from '@/lib/env';
import { siteUrl } from '@/lib/seo';
export const dynamic='force-dynamic';
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',...(env().CATALOG_MODE==='preview'?{disallow:'/'}:{allow:'/',disallow:['/admin','/api/','/order/']})},sitemap:siteUrl('/sitemap.xml')};}
