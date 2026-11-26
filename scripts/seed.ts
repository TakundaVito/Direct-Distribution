import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { eq } from 'drizzle-orm';
import data from '../src/data/catalog.json';
import { products,productImages,rentalItems } from '../src/db/schema';
config({path:'.env.local'});
if(!process.env.DIRECT_DATABASE_URL)throw new Error('DIRECT_DATABASE_URL is required.');
const client=postgres(process.env.DIRECT_DATABASE_URL,{max:1,prepare:false}),db=drizzle(client);
try{
 await db.transaction(async tx=>{
  for(const item of data){
   if(item.kind==='rental')await tx.insert(rentalItems).values({name:item.name,slug:item.slug,description:item.description,priceCents:item.priceCents,category:item.category,imageUrl:item.image,imageAlt:item.imageAlt,published:false,rateUnit:null,depositCents:null}).onConflictDoNothing({target:rentalItems.slug});
   else{
    const [product]=await tx.insert(products).values({name:item.name,slug:item.slug,description:item.description,priceCents:item.priceCents,category:item.category,published:false,stock:0}).onConflictDoNothing({target:products.slug}).returning();
    if(product){await tx.insert(productImages).values({productId:product.id,url:item.image,alt:item.imageAlt,width:1000,height:1000,position:0});}
    else {await tx.select({id:products.id}).from(products).where(eq(products.slug,item.slug));}
   }
  }
 });
}finally{await client.end();}
// Seed deliberately leaves all rows unpublished and does not override approved catalog edits.
