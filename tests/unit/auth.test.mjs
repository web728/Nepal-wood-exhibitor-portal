import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digest, newToken, isToken, temporaryPassword, passwordVersion, hashPassword, hashPasswordAsync, verifyPasswordAsync } from '../../src/lib/auth.ts';
import { env } from '../../src/lib/env.ts';
process.env.SESSION_SECRET='unit-test-secret-not-for-production-0123456789';
test('invitation code is deterministic for one link and different for other links',()=>{
 const token=newToken(), other=newToken(); assert.ok(isToken(token)); assert.equal(token.length,64); assert.match(temporaryPassword(token),/^[a-f0-9]{24}$/); assert.equal(temporaryPassword(token),temporaryPassword(token)); assert.notEqual(temporaryPassword(token),temporaryPassword(other)); assert.notEqual(digest(token),token); assert.equal(isToken('bad'),false);
});
test('async password hashing remains compatible with existing organizer hashes',async()=>{
 const password='Example-only-password-123'; const old=hashPassword(password), hashed=await hashPasswordAsync(password);
 assert.notEqual(old,hashed); assert.ok(await verifyPasswordAsync(password,old)); assert.ok(await verifyPasswordAsync(password,hashed)); assert.equal(await verifyPasswordAsync('wrong',hashed),false); assert.equal(await verifyPasswordAsync(password,undefined),false); assert.equal(await verifyPasswordAsync(password,hashed+'$junk'),false);
});
test('password versions invalidate previous links and session versions',async()=>{
 const a=await hashPasswordAsync('First-example-password'),b=await hashPasswordAsync('Second-example-password');assert.equal(passwordVersion(undefined),'');assert.notEqual(passwordVersion(a),passwordVersion(b));assert.notEqual(passwordVersion(a),a);
});
test('legacy outbox config cannot silently simulate a delivery',()=>{
 const old=process.env.EMAIL_TRANSPORT;process.env.EMAIL_TRANSPORT='outbox';assert.equal(env.emailTransport,'smtp');if(old===undefined)delete process.env.EMAIL_TRANSPORT;else process.env.EMAIL_TRANSPORT=old;
});
