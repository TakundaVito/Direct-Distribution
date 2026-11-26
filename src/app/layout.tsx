import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { copy } from '@/lib/copy';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:{default:'Direct Distribution · SupplyNest',template:'%s | SupplyNest'},description:'Explore money-saving binders, event rentals and photography at Direct Distribution SupplyNest.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en-CA"><body><a href="#main" className="skip">Skip to content</a><div className="announcement">{copy.preview}</div><header className="header"><Link href="/" className="brand" aria-label={copy.brand+' home'}><Image src="/logo.jpg" width={970} height={970} alt="Direct Distribution Inc." priority/><span>{copy.brand}<small>{copy.subbrand}</small></span></Link><nav aria-label="Main navigation"><Link href="/rentals">{copy.nav.rentals}</Link><Link href="/products">{copy.nav.products}</Link><Link href="/photography">{copy.nav.photography}</Link></nav><Link href="/bookings" className="button small">{copy.nav.bookings}<ArrowUpRight size={16}/></Link></header>{children}<footer><div><p className="eyebrow">DIRECT DISTRIBUTION · SUPPLYNEST</p><h2>{copy.footer}</h2></div><div className="footer-links"><Link href="/rentals">Event rentals</Link><Link href="/products">The shop</Link><Link href="/bookings">Booking requests</Link><Link href="/contact">Contact</Link></div><div className="footer-bottom"><span>© {new Date().getUTCFullYear()} {copy.copyright}</span><div><Link href="/legal/privacy-policy">Privacy</Link><Link href="/legal/terms-of-service">Terms</Link></div></div></footer></body></html>;}
