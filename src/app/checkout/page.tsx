import { getCatalog } from '@/lib/catalog';
import { getCommerceSettings } from '@/lib/commerce-settings';
import { CheckoutForm } from '@/components/checkout-form';
import { env } from '@/lib/env';
import { paypalConfigured } from '@/lib/paypal';
export const metadata={title:'Checkout',robots:{index:false,follow:false}};
export default async function Checkout(){const settings=await getCommerceSettings();return <CheckoutForm catalog={await getCatalog('product')} countries={[...new Set(settings.zones.map(z=>z.country))]} clientId={paypalConfigured()?process.env.PAYPAL_CLIENT_ID!:null} paypalEnvironment={env().PAYPAL_ENV}/>;}
