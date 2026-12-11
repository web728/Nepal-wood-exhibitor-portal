import { MongoClient, type Db } from 'mongodb';
import { env } from './env';

// Cache the client across hot-reloads / serverless invocations.
const globalForMongo = globalThis as unknown as {
  _mongoClient?: MongoClient;
  _mongoClientPromise?: Promise<MongoClient>;
};

function clientPromise(): Promise<MongoClient> {
  if (!globalForMongo._mongoClientPromise) {
    const client = new MongoClient(env.mongoUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
    globalForMongo._mongoClient = client;
    globalForMongo._mongoClientPromise = client.connect().catch(async (err) => { delete globalForMongo._mongoClientPromise; delete globalForMongo._mongoClient; await client.close().catch(() => undefined); throw err; });
  }
  return globalForMongo._mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await clientPromise();
  return client.db(env.mongoDb);
}

// Collection name constants (single source of truth).
export const COLLECTIONS = {
  users: 'users',
  exhibitors: 'exhibitors',
  sessions: 'sessions',
  accessLinks: 'accessLinks',
  settings: 'settings',
  brandingInventory: 'brandingInventory',
  emailLog: 'emailLog',
  rateLimits: 'rateLimits',
  uploads: 'uploads',
} as const;
