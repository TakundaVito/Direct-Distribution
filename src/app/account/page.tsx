import { authConfigured,currentUser } from '@/lib/auth';
import { AuthForm } from '@/components/auth-form';
import { AccountDashboard } from '@/components/account-dashboard';
export const metadata={title:'Your account',robots:{index:false,follow:false}};
export default async function Account(){const user=await currentUser();return user?<AccountDashboard email={user.email??''}/>:<main id="main" className="auth-page"><AuthForm configured={authConfigured()}/></main>;}
