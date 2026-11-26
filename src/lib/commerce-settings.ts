import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { env } from './env';
import { commerceSettings } from '@/db/schema';
import { emptySettings,settingsSchema } from './commerce-input';
export async function getCommerceSettings(reader?:Pick<ReturnType<typeof db>,'select'>){
 if(env().CATALOG_MODE==='preview')return emptySettings;
 const [row]=await (reader??db()).select().from(commerceSettings).where(eq(commerceSettings.key,'checkout'));
 return row?settingsSchema.parse(row.value):emptySettings;
}
