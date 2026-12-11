// Run only against a disposable local test database, with the app using the same env.
import assert from 'node:assert/strict';
import { randomBytes, createHmac, scryptSync } from 'node:crypto';
import { MongoClient, ObjectId } from 'mongodb';
const base=(process.env.PORTAL_BASE_URL || 'http://localhost:3000').replace(/\/$/,'');
const dbName=process.env.MONGODB_DB || '';
if (!['localhost','127.0.0.1'].includes(new URL(base).hostname) || !dbName.endsWith('_test')) throw new Error('Use a local server and a disposable MONGODB_DB ending in _test.');
const secret=process.env.SESSION_SECRET || '';if(secret.length<32)throw new Error('SESSION_SECRET required');
const digest=s=>createHmac('sha256',secret).update(s).digest('hex');
const client=new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017');
await client.connect();const db=client.db(dbName);const userId=new ObjectId(), exhibitorId=new ObjectId(), email=`auth-${userId}@example.invalid`;
const adminId=new ObjectId(), adminEmail=`admin-${adminId}@example.invalid`;
let cookie='';
async function call(path,body, session=cookie) {const res=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{Origin:base,'Content-Type':'application/json',...(session?{Cookie:session}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:res.status,data:await res.json(),cookie:res.headers.getSetCookie().map(x=>x.split(';')[0]).find(x=>x.startsWith('nw_session=')) || ''};}
async function mint(hash){const token=randomBytes(32).toString('hex');await db.collection('accessLinks').insertOne({_id:digest(token),userId,passwordVersion:hash?digest('password-version:'+hash):'',expires:new Date(Date.now()+600000),createdAt:new Date()});return token;}
try {
 await db.collection('exhibitors').insertOne({_id:exhibitorId,email,active:true});await db.collection('users').insertOne({_id:userId,email,role:'exhibitor',exhibitorId,createdAt:new Date()});
 const token=await mint();const reveal=await call('/api/auth/access',{token,action:'reveal'});assert.equal(reveal.status,200);assert.equal(reveal.data.email,email);assert.match(reveal.data.temporaryPassword,/^[a-f0-9]{24}$/);assert.equal(reveal.cookie,'');
 assert.equal((await call('/api/auth/access',{token})).status,400);
 assert.equal((await call('/api/auth/access',{token,action:'setup',temporaryPassword:'wrong',password:'New-password-123!'})).status,400);
 assert.equal((await call('/api/auth/access',{token,action:'setup',temporaryPassword:reveal.data.temporaryPassword,password:'short'})).status,400);
 const setup=await call('/api/auth/access',{token,action:'setup',temporaryPassword:reveal.data.temporaryPassword,password:'New-password-123!'});assert.equal(setup.status,200);assert.ok(setup.cookie);cookie=setup.cookie;
 assert.equal((await call('/api/auth/me')).data.role,'exhibitor');assert.equal((await call('/api/dashboard')).status,403);assert.equal((await call('/api/auth/access',{token,action:'reveal'})).status,401);
 const oldCookie=cookie;const login=await call('/api/auth/login',{email,password:'New-password-123!'},'');assert.equal(login.data.role,'exhibitor');assert.ok(login.cookie);
 const hash=(await db.collection('users').findOne({_id:userId})).passwordHash;const reset=await mint(hash);const second=await call('/api/auth/access',{token:reset,action:'reveal'});assert.equal(second.status,200);
 const changed=await call('/api/auth/access',{token:reset,action:'setup',temporaryPassword:second.data.temporaryPassword,password:'Six!42'},'');assert.equal(changed.status,200);assert.equal((await call('/api/auth/me',undefined,oldCookie)).data.authenticated,false);
 assert.equal((await call('/api/auth/login',{email,password:'New-password-123!'},'')).status,401);assert.equal((await call('/api/auth/login',{email,password:'Six!42'},'')).status,200);
 const salt=randomBytes(16);const adminHash=`scrypt$16384$${salt.toString('hex')}$${scryptSync('Admin-test-42',salt,64,{N:16384}).toString('hex')}`;
 await db.collection('users').insertOne({_id:adminId,email:adminEmail,role:'admin',passwordHash:adminHash,createdAt:new Date()});
 const adminLogin=await call('/api/auth/login',{email:adminEmail,password:'Admin-test-42'},'');assert.equal(adminLogin.status,200);
 const path=`/api/exhibitors/${exhibitorId}/temporary-password`;
 assert.equal((await call(path,{},changed.cookie)).status,403);
 const manual=await call(path,{},adminLogin.cookie);assert.equal(manual.status,200);assert.match(manual.data.temporaryPassword,/^[a-f0-9]{24}$/);
 const temp=manual.data.temporaryPassword;
 const first=await call('/api/auth/login',{email,password:temp},'');assert.equal(first.data.requiresPassword,true);assert.equal(first.cookie,'');
 assert.equal((await call('/api/auth/login',{email,password:temp,newPassword:'short'},'')).status,400);
 const finish=await call('/api/auth/login',{email,password:temp,newPassword:'New!42'},'');assert.equal(finish.status,200);assert.ok(finish.cookie);
 assert.equal((await call('/api/auth/login',{email,password:temp},'')).status,401);
 assert.equal((await call('/api/auth/login',{email,password:'New!42'},'')).status,200);
 await db.collection('exhibitors').updateOne({_id:exhibitorId},{$set:{active:false}});assert.equal((await call('/api/auth/login',{email,password:'New!42'},'')).status,403);
 console.log('PASS: onboarding, temporary password, role isolation, replay rejection, password reset, session revocation and inactive account checks. No email sent.');
}finally{await Promise.all([db.collection('users').deleteMany({_id:{$in:[userId,adminId]}}),db.collection('exhibitors').deleteOne({_id:exhibitorId}),db.collection('sessions').deleteMany({userId:{$in:[userId,adminId]}}),db.collection('accessLinks').deleteMany({userId})]);await client.close();}
