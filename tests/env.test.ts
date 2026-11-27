import { describe,it,expect } from 'vitest';
import { parseEnv } from '../src/lib/env';
describe('configuration',()=>{
 it('blocks live production demo payments',()=>expect(()=>parseEnv({NODE_ENV:'production',PAYPAL_ENV:'live',DEMO_MODE:'true'})).toThrow());
 it('requires a database when selected',()=>expect(()=>parseEnv({CATALOG_MODE:'database'})).toThrow());
 it('accepts credential-free catalog preview',()=>expect(parseEnv({}).CATALOG_MODE).toBe('preview'));
 it('uses the assigned Render origin instead of localhost after deployment',()=>expect(parseEnv({RENDER_EXTERNAL_URL:'https://fixture.onrender.com'}).NEXT_PUBLIC_SITE_URL).toBe('https://fixture.onrender.com'));
 it('preserves an explicit custom-domain origin',()=>expect(parseEnv({NEXT_PUBLIC_SITE_URL:'https://shop.example.com',RENDER_EXTERNAL_URL:'https://fixture.onrender.com'}).NEXT_PUBLIC_SITE_URL).toBe('https://shop.example.com'));
});
