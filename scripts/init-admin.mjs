/**
 * Initialize (or re-assert) the first organizer/admin account from env.
 *   npm run db:init-admin   (loads .env.local)
 * Never hardcodes credentials; refuses weak passwords.
 */
import { MongoClient } from 'mongodb';
import { randomBytes, scryptSync } from 'node:crypto';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const dbName = process.env.MONGODB_DB || 'nepalwood_portal';
const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
const password = process.env.ADMIN_PASSWORD || '';

if (!email || !password || password.length < 7) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (>= 7 characters) in .env.local.');
  process.exit(1);
}

function hashPassword(pw) {
  const salt = randomBytes(16);
  const derived = scryptSync(pw.normalize('NFKC'), salt, 64, { N: 16384 });
  return `scrypt$16384$${salt.toString('hex')}$${derived.toString('hex')}`;
}

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);
await db.collection('users').createIndex({ email: 1 }, { unique: true });

const existing = await db.collection('users').findOne({ email });
if (existing && existing.role !== 'admin') { await client.close(); throw new Error('Email already belongs to an exhibitor. Choose another admin email.'); }
const res = await db.collection('users').updateOne(
  { email, role: 'admin' },
  { $set: { role: 'admin', passwordHash: hashPassword(password) }, $setOnInsert: { createdAt: new Date() } },
  { upsert: true },
);
const admin = await db.collection('users').findOne({ email, role: 'admin' });
await db.collection('sessions').deleteMany({ userId: admin._id });
console.log(res.upsertedCount ? `Admin created: ${email}` : `Admin password updated: ${email}`);
await client.close();
process.exit(0);
