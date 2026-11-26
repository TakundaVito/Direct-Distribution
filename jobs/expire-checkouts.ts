import 'server-only';
import { config } from 'dotenv';
import { expireCheckoutReservations } from '../src/lib/checkout-store';
config({path:'.env.local'});
await expireCheckoutReservations();
process.exit(0);
