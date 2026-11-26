import { currentUser } from '@/lib/auth';
import { AuthForm } from '@/components/auth-form';
export const metadata={title:'Update password',robots:{index:false,follow:false}};
export default async function Password(){return <main id="main" className="auth-page"><AuthForm configured={!!await currentUser()} initialMode="updatePassword"/></main>;}
