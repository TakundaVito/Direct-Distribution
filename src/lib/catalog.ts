import 'server-only';
import { and,eq,asc } from 'drizzle-orm';
import snapshot from '@/data/catalog.json';
import { db } from './db';
import { env } from './env';
import { products,productImages,rentalItems,photoPackages } from '@/db/schema';
import type { CatalogItem } from './catalog-types';
export async function getCatalog(kind?:'product'|'rental'):Promise<CatalogItem[]>{
 if(env().CATALOG_MODE==='preview')return snapshot.filter(i=>!kind||i.kind===kind).map(i=>({...i,id:i.slug,kind:i.kind as 'product'|'rental',depositCents:null,rateUnit:null,bufferDays:0,preview:true}));
 const output:CatalogItem[]=[];
 if(kind!=='rental'){
  const rows=await db().select({product:products,image:productImages}).from(products).leftJoin(productImages,and(eq(productImages.productId,products.id),eq(productImages.position,0))).where(eq(products.published,true)).orderBy(asc(products.name));
  output.push(...rows.map(({product:p,image})=>({id:p.id,slug:p.slug,name:p.name,description:p.description,priceCents:p.priceCents,kind:'product' as const,category:p.category,image:image?.url??'/logo.jpg',imageAlt:image?.alt??p.name,depositCents:null,rateUnit:null,bufferDays:0,preview:false})));
 }
 if(kind!=='product'){
  const rows=await db().select().from(rentalItems).where(eq(rentalItems.published,true)).orderBy(asc(rentalItems.name));
  output.push(...rows.map(p=>({id:p.id,slug:p.slug,name:p.name,description:p.description,priceCents:p.priceCents,kind:'rental' as const,category:p.category,image:p.imageUrl,imageAlt:p.imageAlt,depositCents:p.depositCents,rateUnit:p.rateUnit,bufferDays:p.bufferDays,preview:false})));
 }
 return output;
}
export async function getItem(kind:'product'|'rental',slug:string){return (await getCatalog(kind)).find(i=>i.slug===slug);}
export async function getPhotoPackages(){return env().CATALOG_MODE==='preview'?[]:db().select().from(photoPackages).where(eq(photoPackages.published,true));}
