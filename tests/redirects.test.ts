import { it,expect } from 'vitest';
import { legacyRedirects } from '../src/lib/redirects';
import catalog from '../src/data/catalog.json';
it('preserves every known moved Shopify product URL with a 301',()=>{
 for(const item of catalog){
  const source=`/products/${item.legacySlug}`,destination=`/${item.kind==='rental'?'rentals':'products'}/${item.slug}`;
  if(source!==destination)expect(legacyRedirects).toContainEqual({source,destination,statusCode:301});
 }
});
it('does not redirect a current product URL to itself',()=>{for(const r of legacyRedirects)expect(r.source).not.toBe(r.destination);});
