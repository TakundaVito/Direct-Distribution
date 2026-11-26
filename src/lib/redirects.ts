// Verify real legacy slugs against a Shopify export before launch. Product routes retain their paths.
export const legacyRedirects=[
 {source:'/collections/all',destination:'/products',permanent:true},
 {source:'/collections/money-saving-binders',destination:'/products',permanent:true},
 {source:'/collections/rentals',destination:'/rentals',permanent:true},
 {source:'/pages/contact',destination:'/contact',permanent:true},
 {source:'/policies/:policy',destination:'/legal/:policy',permanent:true}
];
// TODO(client): Supply the blog URL export; do not redirect unknown articles to unrelated pages.
