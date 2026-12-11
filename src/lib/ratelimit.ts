import { COLLECTIONS, getDb } from './db';

interface RateDoc {
  _id: string;
  count: number;
  resetAt: Date;
}

/**
 * Fixed-window rate limiter backed by MongoDB (works across serverless
 * instances). Returns true when the action is allowed.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const db = await getDb();
  const col = db.collection<RateDoc>(COLLECTIONS.rateLimits);
  const now = new Date();
  const expired = { $lte: [{ $ifNull: ['$resetAt', new Date(0)] }, now] };
  const pipeline = [{ $set: {
    count: { $cond: [expired, 1, { $add: [{ $ifNull: ['$count', 0] }, 1] }] },
    resetAt: { $cond: [expired, new Date(now.getTime() + windowMs), '$resetAt'] },
  } }];
  let updated;
  try { updated = await col.findOneAndUpdate({ _id: key }, pipeline, { upsert: true, returnDocument: 'after' }); }
  catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    updated = await col.findOneAndUpdate({ _id: key }, pipeline, { returnDocument: 'after' });
  }
  return Boolean(updated && updated.count <= limit);
}

export function clientKey(req: Request, scope: string): string {
  const fwd = req.headers.get('x-forwarded-for') ?? '';
  const ip = fwd.split(',')[0].trim() || 'local';
  return `${scope}:${ip}`;
}
