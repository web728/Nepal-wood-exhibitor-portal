/**
 * Real MongoDB integration tests using mongodb-memory-server (isolated, no
 * external services). These validate the database design and the concurrency
 * algorithms exactly as used in production (unique identity, atomic branding
 * reservation, single-use access links, TTL indexes, restart persistence).
 *
 * Requires a mongod binary; mongodb-memory-server downloads one on first run.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';

let mongod;
let client;
let db;

before(async () => {
  mongod = await MongoMemoryServer.create();
  client = new MongoClient(mongod.getUri());
  await client.connect();
  db = client.db('nepalwood_test');
});

after(async () => {
  await client?.close();
  await mongod?.stop();
});

test('unique email index prevents duplicate exhibitor identity', async () => {
  const col = db.collection('exhibitors');
  await col.createIndex({ email: 1 }, { unique: true });
  await col.insertOne({ email: 'dup@x.com', company: 'A' });
  await assert.rejects(() => col.insertOne({ email: 'dup@x.com', company: 'B' }), /duplicate key/i);
  assert.equal(await col.countDocuments({ email: 'dup@x.com' }), 1);
});

test('atomic branding reservation never oversells under concurrency', async () => {
  const inv = db.collection('brandingInventory');
  await inv.insertOne({ _id: 'main_road', capacity: 6, reserved: 0 });
  // 12 concurrent requests each try to reserve 1 space from a capacity of 6.
  const attempts = Array.from({ length: 12 }, () =>
    inv.findOneAndUpdate(
      { _id: 'main_road', $expr: { $lte: [{ $add: ['$reserved', 1] }, '$capacity'] } },
      { $inc: { reserved: 1 } },
    ),
  );
  const results = await Promise.all(attempts);
  const granted = results.filter((r) => r).length;
  const doc = await inv.findOne({ _id: 'main_road' });
  assert.equal(granted, 6, 'exactly capacity granted');
  assert.equal(doc.reserved, 6, 'reserved never exceeds capacity');
});

test('single-use access link: concurrent redemptions, only one wins (replay protection)', async () => {
  const links = db.collection('accessLinks');
  await links.insertOne({ _id: 'tokenhash', userId: 'u1', expires: new Date(Date.now() + 1e6) });
  const [a, b] = await Promise.all([
    links.findOneAndDelete({ _id: 'tokenhash', expires: { $gt: new Date() } }),
    links.findOneAndDelete({ _id: 'tokenhash', expires: { $gt: new Date() } }),
  ]);
  const wins = [a, b].filter((r) => r).length;
  assert.equal(wins, 1);
  assert.equal(await links.countDocuments({ _id: 'tokenhash' }), 0);
});

test('TTL index configuration on sessions', async () => {
  const sessions = db.collection('sessions');
  await sessions.createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  const idx = await sessions.indexes();
  const ttl = idx.find((i) => i.key && i.key.expires === 1);
  assert.ok(ttl, 'TTL index exists');
  assert.equal(ttl.expireAfterSeconds, 0);
});

test('writes persist across a server restart (same dbPath)', async () => {
  const dbPath = path.join(os.tmpdir(), `nw-persist-${Date.now()}`);
  const fs = await import('node:fs/promises');
  await fs.mkdir(dbPath, { recursive: true });
  const srv1 = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger' } });
  const port = srv1.instanceInfo.port;
  const c1 = new MongoClient(srv1.getUri());
  await c1.connect();
  await c1.db('persist').collection('t').insertOne({ _id: 'keep', v: 42 });
  await c1.close();
  await srv1.stop({ doCleanup: false });

  const srv2 = await MongoMemoryServer.create({ instance: { dbPath, port, storageEngine: 'wiredTiger' } });
  const c2 = new MongoClient(srv2.getUri());
  await c2.connect();
  const found = await c2.db('persist').collection('t').findOne({ _id: 'keep' });
  assert.equal(found?.v, 42);
  await c2.close();
  await srv2.stop({ doCleanup: true });
  await fs.rm(dbPath, { recursive: true, force: true });
});
