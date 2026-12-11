/**
 * Local development MongoDB using mongodb-memory-server on a FIXED port with a
 * persistent dbPath, so data survives restarts during development/testing.
 * This is a convenience for environments without a system MongoDB install.
 *
 *   node scripts/dev-db.mjs            (keeps running; Ctrl-C to stop)
 *
 * For production, point MONGODB_URI at a real MongoDB instead.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import path from 'node:path';
import fs from 'node:fs';

const port = Number(process.env.DEV_DB_PORT || 47017);
const dbPath = path.resolve(process.cwd(), '.mongo-memory');
fs.mkdirSync(dbPath, { recursive: true });

const server = await MongoMemoryServer.create({ instance: { port, dbPath, storageEngine: 'wiredTiger' } });
console.log(`DEV MongoDB ready at ${server.getUri()} (fixed port ${port}, dbPath ${dbPath})`);
console.log('Leave this process running. Press Ctrl-C to stop.');

const shutdown = async () => { await server.stop({ doCleanup: false }); process.exit(0); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
