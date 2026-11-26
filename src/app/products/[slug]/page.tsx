import { notFound } from 'next/navigation';
import { getItem } from '@/lib/catalog';
import { ItemDetail } from '@/components/item-detail';
import { metadata } from '@/lib/seo';
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){const item=await getItem('product',(await params).slug);return item?metadata(item.name,item.description,`/products/${item.slug}`):{title:'Product not found'};}
export default async function Product({params}:Props){const item=await getItem('product',(await params).slug);if(!item)notFound();return <ItemDetail item={item}/>;}
