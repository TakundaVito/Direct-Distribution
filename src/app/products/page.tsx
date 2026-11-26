import { getCatalog } from '@/lib/catalog';
import { CatalogGrid } from '@/components/catalog-grid';
import { metadata } from '@/lib/seo';
export const generateMetadata=()=>metadata('Money-saving binders','Explore money-saving binders and envelope challenge essentials from Direct Distribution SupplyNest.','/products');
export default async function Products(){return <main id="main"><div className="page-heading"><p className="eyebrow"><span className="dot"/> THE EVERYDAY COLLECTION</p><h1>Small steps.<br/>Bigger possibilities.</h1><p>Give your savings a place to grow. Explore binders and envelope challenges in colours that feel like you.</p></div><section className="section"><CatalogGrid items={await getCatalog('product')}/></section></main>;}
