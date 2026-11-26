import 'server-only';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { env } from './env';
export function siteUrl(path=''){return new URL(path,env().NEXT_PUBLIC_SITE_URL).toString();}
export function metadata(title:string,description:string,path:string):Metadata{return {title,description,alternates:{canonical:siteUrl(path)},openGraph:{title,description,url:siteUrl(path),siteName:'Direct Distribution SupplyNest',locale:'en_CA',type:'website',images:[{url:siteUrl('/logo.jpg'),width:970,height:970,alt:'Direct Distribution Inc.'}]},robots:env().CATALOG_MODE==='preview'?{index:false,follow:false}:undefined};}
export async function JsonLd({value}:{value:unknown}){return <script nonce={(await headers()).get('x-nonce')??undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(value).replace(/</g,'\\u003c')}}/>;}
export function breadcrumbs(items:{name:string;path:string}[]){return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map((i,index)=>({'@type':'ListItem',position:index+1,name:i.name,item:siteUrl(i.path)}))};}
