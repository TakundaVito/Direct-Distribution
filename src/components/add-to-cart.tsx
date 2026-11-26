'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ShoppingBag,ArrowRight,Check } from 'lucide-react';
import { useCart } from './cart-provider';
export function AddToCart({slug}:{slug:string}){const {add}=useCart(),[quantity,setQuantity]=useState(1),[added,setAdded]=useState(false);return <div className="purchase-box"><div className="purchase-row"><label className="field">Quantity<select aria-label="Quantity" value={quantity} onChange={e=>{setQuantity(Number(e.target.value));setAdded(false);}}>{Array.from({length:20},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label><button className="button" onClick={()=>{add(slug,quantity);setAdded(true);}}>{added?<Check size={17}/>:<ShoppingBag size={17}/>} {added?'Added to your bag':'Add to bag'}</button></div>{added&&<Link href="/cart" className="text-link">View bag & checkout<ArrowRight size={16}/></Link>}<p className="form-status">Delivery options and estimated arrival dates are calculated from your address at checkout.</p></div>;}
