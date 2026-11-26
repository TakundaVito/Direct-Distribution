'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { CatalogItem } from '@/lib/catalog-types';
export function DateRequest({item}:{item:CatalogItem}){
 const [start,setStart]=useState(''),[end,setEnd]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[available,setAvailable]=useState(false);
 const today=new Date().toISOString().slice(0,10);
 async function check(){setBusy(true);setAvailable(false);setStatus('');try{const r=await fetch(`/api/availability?item=${encodeURIComponent(item.slug)}&start=${start}&end=${end}`,{cache:'no-store'});const data=await r.json();setStatus(data.message);setAvailable(r.ok&&data.available!==false);}catch{setStatus('Availability could not be checked. Please try again.');}finally{setBusy(false);}}
 function change(which:'start'|'end',value:string){if(which==='start')setStart(value);else setEnd(value);setAvailable(false);setStatus('');}
 return <div className="form-panel"><h2>Make it part of your day.</h2><p>Choose your event dates. We’ll confirm the details together.</p><div className="fields"><label className="field">Start date<input type="date" value={start} min={today} onInput={e=>change('start',e.currentTarget.value)} onChange={e=>change('start',e.target.value)}/></label><label className="field">End date<input type="date" value={end} min={start||today} onInput={e=>change('end',e.currentTarget.value)} onChange={e=>change('end',e.target.value)}/></label></div><button className="button secondary full" onClick={check} disabled={!start||!end||end<start||busy}>{busy?'Checking…':'Check dates'}</button>{status&&<p role="status" className={'availability'+(!available?' error':'')}>{status}</p>}{available&&<Link className="button full" href={`/bookings?type=rental&item=${encodeURIComponent(item.slug)}&start=${start}&end=${end}`}>Request these dates<ArrowUpRight size={16}/></Link>}<p className="form-status">No payment required to request. Rates, deposits and delivery options are confirmed before approval.</p></div>;
}
