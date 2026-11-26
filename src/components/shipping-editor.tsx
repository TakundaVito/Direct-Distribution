'use client';
import { useState } from 'react';
import { Plus,Trash2 } from 'lucide-react';
import type { CommerceSettings } from '@/lib/shipping';
import { settingsSchema } from '@/lib/commerce-input';

type Props={initial:CommerceSettings;disabled:boolean;save:(settings:CommerceSettings)=>Promise<void>};
function NumberField({label,value,change,min=0,max=10000000}:{label:string;value:number;change:(n:number)=>void;min?:number;max?:number}){
 return <label className="field">{label}<input type="number" required min={min} max={max} value={value} onChange={e=>change(Number(e.target.value))}/></label>;
}
export function ShippingEditor({initial,disabled,save}:Props){
 const [value,setValue]=useState(initial),[taxRegion,setTaxRegion]=useState('CA:ON'),[error,setError]=useState('');
 function patchZone(index:number,patch:Partial<CommerceSettings['zones'][number]>){setValue(v=>({...v,zones:v.zones.map((z,i)=>i===index?{...z,...patch}:z)}));}
 function patchTax(key:string,patch:Partial<CommerceSettings['taxRules'][string]>){setValue(v=>({...v,taxRules:{...v.taxRules,[key]:{...v.taxRules[key],...patch}}}));}
 return <form className="shipping-editor" onSubmit={async e=>{
  e.preventDefault();setError('');const parsed=settingsSchema.safeParse(value);
  if(!parsed.success){setError(parsed.error.issues[0]?.message??'Check your settings.');return;}
  try{await save(parsed.data);}catch(e){setError(e instanceof Error?e.message:'Changes could not be saved.');}
 }}>
  <div className="admin-section-heading"><h2>Shipping &amp; checkout settings</h2><p>Dispatch is from Canada. Set only the destinations, rates and service times your business offers.</p></div>
  <section className="form-panel">
   <div className="fields">
    <label className="field">Dispatch city · optional<input value={value.originCity} maxLength={100} onChange={e=>setValue({...value,originCity:e.target.value})}/></label>
    <label className="field">Dispatch country<input value="Canada" readOnly/></label>
    <NumberField label="Minimum handling business days" value={value.handlingMinDays} max={30} change={n=>setValue({...value,handlingMinDays:n})}/>
    <NumberField label="Maximum handling business days" value={value.handlingMaxDays} max={30} change={n=>setValue({...value,handlingMaxDays:n})}/>
   </div>
  </section>
  <section className="form-panel">
   <div className="section-heading"><h2>Delivery services</h2><button type="button" className="button secondary small" onClick={()=>setValue({...value,zones:[...value.zones,{id:'service-'+crypto.randomUUID().slice(0,8),name:'',country:'CA',regions:[],postalPrefixes:[],rateCents:0,freeAtCents:null,minBusinessDays:1,maxBusinessDays:1}]})}><Plus size={15}/> Add service</button></div>
   {!value.zones.length&&<p className="notice">No rates or delivery promises are configured. Add the services you actually offer.</p>}
   {value.zones.map((zone,index)=><div className="zone-editor" key={zone.id}>
    <div className="fields">
     <label className="field">Service name<input value={zone.name} required maxLength={80} onChange={e=>patchZone(index,{name:e.target.value})}/></label>
     <label className="field">Country code<input value={zone.country} required minLength={2} maxLength={2} onChange={e=>patchZone(index,{country:e.target.value.toUpperCase()})}/></label>
     <label className="field">Province / region codes<small>Comma-separated; empty means all regions</small><input value={zone.regions.join(',')} onChange={e=>patchZone(index,{regions:e.target.value.toUpperCase().split(',').map(s=>s.trim()).filter(Boolean)})}/></label>
     <label className="field">Postal code prefixes<small>Comma-separated; empty means all postal areas</small><input value={zone.postalPrefixes.join(',')} onChange={e=>patchZone(index,{postalPrefixes:e.target.value.toUpperCase().split(',').map(s=>s.trim()).filter(Boolean)})}/></label>
     <NumberField label="Shipping rate · CAD cents" value={zone.rateCents} max={100000} change={n=>patchZone(index,{rateCents:n})}/>
     <label className="field">Free shipping from · CAD cents<small>Leave empty for no threshold</small><input type="number" min={0} value={zone.freeAtCents??''} onChange={e=>patchZone(index,{freeAtCents:e.target.value===''?null:Number(e.target.value)})}/></label>
     <NumberField label="Minimum transit business days" value={zone.minBusinessDays} min={1} max={90} change={n=>patchZone(index,{minBusinessDays:n})}/>
     <NumberField label="Maximum transit business days" value={zone.maxBusinessDays} min={1} max={90} change={n=>patchZone(index,{maxBusinessDays:n})}/>
    </div>
    <button className="plain-button danger" type="button" onClick={()=>setValue({...value,zones:value.zones.filter((_,i)=>i!==index)})}><Trash2 size={14}/>Remove service</button>
   </div>)}
  </section>
  <section className="form-panel">
   <h2>Approved tax rules</h2><p className="form-status">Confirm rates and tax registration with your accountant. Missing rules block payment. Use zero only for an approved no-tax destination.</p>
   <div className="actions"><label className="field">Destination key<input value={taxRegion} maxLength={80} placeholder="CA:ON" onChange={e=>setTaxRegion(e.target.value.toUpperCase())}/></label><button type="button" className="button secondary small" onClick={()=>{if(/^[A-Z]{2}:[A-Z0-9 -]+$/.test(taxRegion)&&!value.taxRules[taxRegion])setValue({...value,taxRules:{...value.taxRules,[taxRegion]:{gstBps:0,pstBps:0,hstBps:0,qstBps:0,taxShipping:false}}});}}>Add destination rule</button></div>
   {Object.entries(value.taxRules).map(([key,rule])=><div className="zone-editor" key={key}>
    <h3>{key}</h3><div className="fields">{(['gstBps','pstBps','hstBps','qstBps'] as const).map(component=><NumberField key={component} label={component.replace('Bps','').toUpperCase()+' basis points'} value={rule[component]} max={10000} change={n=>patchTax(key,{[component]:n})}/>)}</div>
    <label className="checkbox"><input type="checkbox" checked={rule.taxShipping} onChange={e=>patchTax(key,{taxShipping:e.target.checked})}/>Shipping is taxable for this destination</label>
    <button className="plain-button danger" type="button" onClick={()=>setValue({...value,taxRules:Object.fromEntries(Object.entries(value.taxRules).filter(([k])=>k!==key))})}>Remove tax rule</button>
   </div>)}
  </section>
  <section className="form-panel"><label className="checkbox"><input type="checkbox" checked={value.checkoutEnabled} onChange={e=>setValue({...value,checkoutEnabled:e.target.checked})}/><span>Enable checkout after shipping, tax, inventory and policies are approved. PayPal credentials and webhook verification must also be configured.</span></label><button className="button" disabled={disabled}>{disabled?'Owner access required to save':'Save shipping & checkout settings'}</button>{error&&<p className="availability error" role="alert">{error}</p>}</section>
 </form>;
}
