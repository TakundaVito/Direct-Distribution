import snapshot from '../data/catalog.json';
// Exact old product URLs from the existing storefront catalog, retrieved 26 November 2026.
export const legacyRedirects=[
 ...snapshot.filter(i=>i.kind==='rental'||i.legacySlug!==i.slug).map(i=>({source:`/products/${i.legacySlug}`,destination:`/${i.kind==='rental'?'rentals':'products'}/${i.slug}`,statusCode:301 as const})),
 {source:'/collections/all',destination:'/products',statusCode:301 as const},
 {source:'/collections/money-saving-binders',destination:'/products',statusCode:301 as const},
 {source:'/collections/rentals',destination:'/rentals',statusCode:301 as const},
 {source:'/pages/contact',destination:'/contact',statusCode:301 as const},
 {source:'/policies/:policy',destination:'/legal/:policy',statusCode:301 as const}
];
// TODO(client): Supply the blog URL export; do not redirect unknown articles to unrelated pages.
