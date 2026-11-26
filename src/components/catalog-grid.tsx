'use client';
import { useState } from 'react';
import type { CatalogItem } from '@/lib/catalog-types';
import { CatalogCard } from './catalog-card';
export function CatalogGrid({items}:{items:CatalogItem[]}){
 const [category,setCategory]=useState('All'),[search,setSearch]=useState('');
 const categories=['All',...new Set(items.map(i=>i.category))];
 const filtered=items.filter(i=>(category==='All'||i.category===category)&&i.name.toLowerCase().includes(search.toLowerCase()));
 return <><div className="toolbar"><div className="tabs" aria-label="Filter collection">{categories.map(c=><button type="button" className={'tab'+(c===category?' active':'')} key={c} onClick={()=>setCategory(c)} aria-pressed={c===category}>{c}</button>)}</div><input className="search" type="search" aria-label="Search collection" placeholder="Search the collection…" value={search} onChange={e=>setSearch(e.target.value)}/></div><div aria-live="polite"><p className="eyebrow">{filtered.length} PIECES IN THE COLLECTION</p>{filtered.length?<div className="grid">{filtered.map(i=><CatalogCard key={i.id} item={i}/>)}</div>:<div className="empty"><p>No matching pieces. Try another search.</p></div>}</div></>;
}
