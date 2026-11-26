'use client';
import { useEffect,useState } from 'react';
import { AdminDashboard } from './admin-dashboard';
import type { AdminData } from '@/lib/admin-types';
export function AdminLoader(){const [data,setData]=useState<AdminData|null>(null),[error,setError]=useState('');useEffect(()=>{fetch('/api/admin',{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.message);setData(d);}).catch(e=>setError(e.message));},[]);return data?<AdminDashboard initial={data}/>:<main id="main" className="section"><p role={error?'alert':'status'}>{error||'Loading your business desk…'}</p></main>;}
