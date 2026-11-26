import { describe,it,expect } from 'vitest';
import { parseEnv } from '../src/lib/env';
describe('configuration',()=>{
 it('blocks live production demo payments',()=>expect(()=>parseEnv({NODE_ENV:'production',PAYPAL_ENV:'live',DEMO_MODE:'true'})).toThrow());
 it('requires a database when selected',()=>expect(()=>parseEnv({CATALOG_MODE:'database'})).toThrow());
 it('accepts credential-free catalog preview',()=>expect(parseEnv({}).CATALOG_MODE).toBe('preview'));
});
