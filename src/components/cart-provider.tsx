'use client';
import { createContext,useContext,useSyncExternalStore,type ReactNode } from 'react';
import Link from 'next/link';
import { ShoppingBag,UserRound } from 'lucide-react';
export type CartLine={slug:string;quantity:number};
type CartContextType={lines:CartLine[];loaded:boolean;add:(slug:string,quantity:number)=>void;setQuantity:(slug:string,quantity:number)=>void;clear:()=>void};
const Context=createContext<CartContextType|null>(null),empty:CartLine[]=[];
let snapshot:CartLine[]=empty,initialized=false;
const listeners=new Set<()=>void>();
function validLines(value:unknown):value is CartLine[]{return Array.isArray(value)&&value.length<=30&&value.every(l=>typeof l?.slug==='string'&&/^[a-z0-9-]{1,150}$/.test(l.slug)&&Number.isInteger(l.quantity)&&l.quantity>0&&l.quantity<=20)&&new Set(value.map(l=>l.slug)).size===value.length;}
function readStorage(){try{const value=JSON.parse(localStorage.getItem('supplynest-cart')??'[]');return validLines(value)?value:empty;}catch{return empty;}}
function getSnapshot(){if(!initialized){snapshot=readStorage();initialized=true;}return snapshot;}
function update(lines:CartLine[]){snapshot=lines;initialized=true;try{localStorage.setItem('supplynest-cart',JSON.stringify(lines));}catch{}listeners.forEach(fn=>fn());}
function subscribe(listener:()=>void){listeners.add(listener);const changed=(e:StorageEvent)=>{if(e.key==='supplynest-cart'){snapshot=readStorage();listeners.forEach(fn=>fn());}};window.addEventListener('storage',changed);return()=>{listeners.delete(listener);window.removeEventListener('storage',changed);};}
const subscribeLoaded=()=>()=>{};
export function CartProvider({children}:{children:ReactNode}){
 const lines=useSyncExternalStore(subscribe,getSnapshot,()=>empty),loaded=useSyncExternalStore(subscribeLoaded,()=>true,()=>false);
 function add(slug:string,quantity:number){const current=getSnapshot(),existing=current.find(l=>l.slug===slug);if(!existing&&current.length>=30)return;update(existing?current.map(l=>l.slug===slug?{...l,quantity:Math.min(20,l.quantity+quantity)}:l):[...current,{slug,quantity:Math.min(20,quantity)}]);}
 function setQuantity(slug:string,quantity:number){const current=getSnapshot();update(quantity<=0?current.filter(l=>l.slug!==slug):current.map(l=>l.slug===slug?{...l,quantity:Math.min(20,quantity)}:l));}
 return <Context.Provider value={{lines,loaded,add,setQuantity,clear:()=>update([])}}>{children}</Context.Provider>;
}
export function useCart(){const context=useContext(Context);if(!context)throw new Error('CartProvider is required.');return context;}
export function AccountCartLinks(){const {lines}=useCart();const count=lines.reduce((n,l)=>n+l.quantity,0);return <div className="account-cart"><Link href="/account" aria-label="Your account"><UserRound size={19}/></Link><Link href="/cart" className="cart-nav" aria-label={`Shopping bag, ${count} items`}><ShoppingBag size={19}/><span>{count}</span></Link></div>;}
