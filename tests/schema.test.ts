import { it,expect } from 'vitest';
import { getTableConfig } from 'drizzle-orm/pg-core';
import { products,rentalItems,photoPackages } from '../src/db/schema';
it('catalog tables own separate column builders and unique constraint names',()=>{
 const names=[products,rentalItems,photoPackages].map(t=>getTableConfig(t).columns.find(c=>c.name==='slug')!.uniqueName);
 expect(new Set(names).size).toBe(3);
 expect(names).toEqual(['products_slug_unique','rental_items_slug_unique','photo_packages_slug_unique']);
});
