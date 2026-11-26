import { notFound } from 'next/navigation';
import { getItem } from '@/lib/catalog';
import { ItemDetail } from '@/components/item-detail';
import { metadata } from '@/lib/seo';
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){const item=await getItem('rental',(await params).slug);return item?metadata(item.name,item.description,`/rentals/${item.slug}`):{title:'Rental not found'};}
export default async function Rental({params}:Props){const item=await getItem('rental',(await params).slug);if(!item)notFound();return <ItemDetail item={item}/>;}
