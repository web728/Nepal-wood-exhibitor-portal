import { type NextRequest } from 'next/server';
import { ObjectId } from 'mongodb';
import { COLLECTIONS, getDb } from '@/lib/db';
import { assertSameOrigin, error, handle, json, requireExhibitor } from '@/lib/http';
import { profileSchema } from '@/lib/validation';
import { historyEntry } from '@/lib/exhibitors';
import { getSettings } from '@/lib/settings';
import { viewExhibitor } from '@/lib/serialize';
import type { ExhibitorDoc } from '@/lib/types';

export const runtime = 'nodejs';

export const PATCH = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  const u = await requireExhibitor(req);
  const body = await req.json().catch(() => ({}));
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return error('Complete company, contact, phone and country.', 400);

  const db = await getDb();
  const col = db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors);
  const _id = new ObjectId(u.exhibitorId);
  await col.updateOne(
    { _id },
    { $set: { ...parsed.data, updatedAt: new Date() }, $push: { history: historyEntry(u.email, 'profile-update') } },
  );
  const e = await col.findOne({ _id });
  const s = await getSettings();
  return json({ exhibitor: viewExhibitor(e!, s) });
});
