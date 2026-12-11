import { type NextRequest } from 'next/server';
import { COLLECTIONS, getDb } from '@/lib/db';
import { assertSameOrigin, error, handle, json, requireAdmin, requireUser } from '@/lib/http';
import { getSettings } from '@/lib/settings';
import { allocationSchema } from '@/lib/validation';
import { getExhibitor, historyEntry } from '@/lib/exhibitors';
import { viewExhibitor } from '@/lib/serialize';
import type { ExhibitorDoc } from '@/lib/types';

export const runtime = 'nodejs';

export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const u = await requireUser(req);
  const { id } = await ctx.params;
  const e = await getExhibitor(id);
  if (!e) return error('Exhibitor not found.', 404);
  if (u.role !== 'admin' && u.exhibitorId !== String(e._id)) return error('Not found.', 404);
  const s = await getSettings();
  return json({ exhibitor: viewExhibitor(e, s, { admin: u.role === 'admin' }) });
});

/** Admin: update allocation (scheme/area/stalls/active). Exhibitor identity (email) is immutable here. */
export const PATCH = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const e = await getExhibitor(id);
  if (!e) return error('Exhibitor not found.', 404);

  const body = await req.json().catch(() => ({}));
  const parsed = allocationSchema.safeParse(body);
  if (!parsed.success) return error('Invalid allocation data.', 400);
  const patch = parsed.data;

  const db = await getDb();
  const col = db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors);

  // Enforce unique stall numbers across exhibitors (no double-booking).
  if (patch.stalls && patch.stalls.length) {
    const labels = patch.stalls.map((st) => `${st.hall}/${st.stall}`.toLowerCase());
    if (new Set(labels).size !== labels.length) return error('Duplicate stall entries in this allocation.', 400);
    const clash = await col.findOne({
      _id: { $ne: e._id },
      $or: patch.stalls.map((st) => ({ stalls: { $elemMatch: { hall: st.hall, stall: st.stall } } })),
    });
    if (clash) return error(`A stall in this allocation is already assigned to ${clash.company || clash.email}.`, 409);
  }

  const set: Partial<ExhibitorDoc> = { updatedAt: new Date() };
  const changes: string[] = [];
  if (patch.scheme !== undefined) { set.scheme = patch.scheme; changes.push(`scheme=${patch.scheme ?? 'none'}`); }
  if (patch.area !== undefined) { set.area = patch.area; changes.push(`area=${patch.area}`); }
  if (patch.stalls !== undefined) { set.stalls = patch.stalls; changes.push(`stalls=${patch.stalls.map((s) => s.hall + '/' + s.stall).join(',') || 'none'}`); }
  if (patch.active !== undefined) { set.active = patch.active; changes.push(`active=${patch.active}`); }

  await col.updateOne(
    { _id: e._id },
    { $set: set, $push: { history: historyEntry(admin.email, 'allocation', changes.join(' ')) } },
  );
  const updated = await getExhibitor(id);
  const s = await getSettings();
  return json({ exhibitor: viewExhibitor(updated!, s, { admin: true }) });
});
