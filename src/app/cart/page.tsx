import { getCatalog } from '@/lib/catalog';
import { CartPage } from '@/components/cart-page';
import { metadata } from '@/lib/seo';
export const generateMetadata=()=>({...metadata('Your shopping bag','Review your products and continue to delivery details.','/cart'),robots:{index:false,follow:false}});
export default async function Cart(){return <CartPage catalog={await getCatalog('product')}/>;}
