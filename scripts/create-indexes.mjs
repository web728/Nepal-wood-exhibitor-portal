/**
 * Create all MongoDB indexes. Safe to run repeatedly (idempotent).
 *   npm run db:indexes   (loads .env.local)
 */
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const dbName = process.env.MONGODB_DB || 'nepalwood_portal';

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);

await db.collection('users').createIndex({ email: 1 }, { unique: true });
await db.collection('users').createIndex({ exhibitorId: 1 });
await db.collection('exhibitors').createIndex({ email: 1 }, { unique: true });
await db.collection('exhibitors').createIndex({ scheme: 1 });
await db.collection('exhibitors').createIndex({ updatedAt: -1 });
await db.collection('exhibitors').createIndex({ 'stalls.hall': 1, 'stalls.stall': 1 });
await db.collection('sessions').createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
await db.collection('sessions').createIndex({ userId: 1 });
await db.collection('accessLinks').createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
await db.collection('accessLinks').createIndex({ userId: 1 });
await db.collection('rateLimits').createIndex({ resetAt: 1 }, { expireAfterSeconds: 0 });
await db.collection('emailLog').createIndex({ at: -1 });
await db.collection('emailLog').createIndex({ batchId: 1 });

console.log('Indexes created on database:', dbName);
await client.close();
process.exit(0);
