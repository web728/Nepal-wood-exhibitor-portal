import { type NextRequest } from 'next/server';
import { ObjectId } from 'mongodb';
import { COLLECTIONS, getDb } from '@/lib/db';
import { assertSameOrigin, error, handle, json, requireExhibitor } from '@/lib/http';
import { requirementsSchema } from '@/lib/validation';
import { historyEntry } from '@/lib/exhibitors';
import { applyBrandingReservation } from '@/lib/branding';
import { getSettings } from '@/lib/settings';
import { viewExhibitor } from '@/lib/serialize';
import { EMPTY_REQUIREMENTS } from '@/lib/requirements';
import type { ExhibitorDoc, Requirements } from '@/lib/types';

export const runtime = 'nodejs';

async function ownsUpload(db: Awaited<ReturnType<typeof getDb>>, exhibitorId: ObjectId, id: string): Promise<boolean> {
  if (!id) return true;
  if (!ObjectId.isValid(id)) return false;
  const f = await db.collection('uploads.files').findOne({ _id: new ObjectId(id), 'metadata.exhibitor': exhibitorId });
  return Boolean(f);
}

export const PATCH = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  const u = await requireExhibitor(req);
  const body = await req.json().catch(() => ({}));
  const parsed = requirementsSchema.safeParse(body);
  if (!parsed.success) return error('Some values are invalid. Please review the form.', 400);
  const input = parsed.data;

  const db = await getDb();
  const col = db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors);
  const _id = new ObjectId(u.exhibitorId);
  const e = await col.findOne({ _id });
  if (!e) return error('Account not found.', 404);
  const s = await getSettings();

  // Normalise into a full Requirements object (idempotent, no double-count).
  const prev = e.r ?? EMPTY_REQUIREMENTS;
  const next: Requirements = {
    ...EMPTY_REQUIREMENTS,
    ...prev,
    ...input,
    fascia: e.scheme === 'Shell' ? (input.fascia ?? '').slice(0, s.rules.fasciaMaxChars) : '',
    extras: {},
    branding: {},
    fabricator: { ...EMPTY_REQUIREMENTS.fabricator, ...(input.fabricator ?? {}) },
    artworkIds: input.artworkIds ?? [],
    depositPaid: prev.depositPaid, // only admin changes this
  } as Requirements;

  delete next.badges; // separately saved by the badge endpoint
  // Clamp item quantities to known keys only.
  if (input.extraChoice === 'yes') for (const item of s.extras) next.extras[item.key] = Number(input.extras?.[item.key] ?? 0) || 0;
  if (input.brandChoice === 'yes') for (const opt of s.branding) next.branding[opt.key] = Number(input.branding?.[opt.key] ?? 0) || 0;
  if (input.powerChoice !== 'yes') { next.buildKw = 0; next.showKw = 0; next.generator = 'none'; next.phase = ''; next.buildPhase = ''; next.showPhase = ''; next.lightingConnections = 0; }
  if (!s.generators.some((g) => g.key === next.generator)) next.generator = 'none';

  // Verify uploaded attachments belong to this exhibitor.
  const uploadIds = [next.designId, next.electricalId, ...next.artworkIds].filter(Boolean);
  for (const id of uploadIds) {
    if (!(await ownsUpload(db, _id, id))) return error('An attachment reference is invalid.', 400);
  }

  // Concurrency-safe branding inventory adjustment.
  try {
    await applyBrandingReservation(prev.branding ?? {}, next.branding);
  } catch (err) {
    return error(err instanceof Error ? err.message : 'Branding reservation failed.', 409);
  }

  // Re-review Bare designs when design-affecting fields change.
  const designKeys: (keyof Requirements)[] = ['designId', 'electricalId', 'designLink', 'electricalLink', 'materials', 'heightM'];
  const fabChanged = JSON.stringify(prev.fabricator) !== JSON.stringify(next.fabricator);
  const designChanged = fabChanged || designKeys.some((k) => JSON.stringify((prev as any)[k]) !== JSON.stringify((next as any)[k]));
  const approval = e.scheme === 'Bare' && designChanged && e.approval === 'Approved' ? 'Pending' : e.approval;

  await col.updateOne(
    { _id },
    { $set: { ...Object.fromEntries(Object.entries(next).map(([k,v])=>[`r.${k}`,v])), approval, updatedAt: new Date() }, $push: { history: historyEntry(u.email, 'requirements-update') } },
  );
  const updated = await col.findOne({ _id });
  return json({ exhibitor: viewExhibitor(updated!, s) });
});
