import { type NextRequest } from 'next/server';
import { COLLECTIONS, getDb } from '@/lib/db';
import { assertSameOrigin, error, handle, json, requireAdmin, requireUser } from '@/lib/http';
import { getSettings } from '@/lib/settings';
import { exhibitorCreateSchema } from '@/lib/validation';
import { createExhibitor } from '@/lib/exhibitors';
import { notifyExhibitor } from '@/lib/invitations';
import { nextAction, pendingTasks, progress } from '@/lib/requirements';
import { ObjectId, type Filter } from 'mongodb';
import type { ExhibitorDoc } from '@/lib/types';

export const runtime = 'nodejs';

function summary(e: ExhibitorDoc, s: Awaited<ReturnType<typeof getSettings>>) {
  const pending = pendingTasks(e, s);
  const na = nextAction(e, s);
  return {
    id: String(e._id),
    company: e.company,
    email: e.email,
    contactName: e.contactName,
    country: e.country,
    scheme: e.scheme,
    area: e.area,
    stalls: e.stalls ?? [],
    active: e.active,
    approval: e.approval,
    payment: e.payment,
    progress: progress(e, s),
    pendingCount: pending.length,
    nextAction: na?.label ?? null,
    allocated: Boolean(e.scheme && e.stalls?.length),
    updatedAt: e.updatedAt,
  };
}

export const GET = handle(async (req: NextRequest) => {
  const u = await requireUser(req);
  const db = await getDb();
  const col = db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors);
  const s = await getSettings();

  if (u.role === 'exhibitor') {
    const e = await col.findOne({ _id: new ObjectId(u.exhibitorId) });
    return json({ exhibitors: e ? [summary(e, s)] : [] });
  }

  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') ?? '').trim();
  const scheme = sp.get('scheme');
  const status = sp.get('status'); // pending | complete | unallocated | inactive
  const filter: Filter<ExhibitorDoc> = {};
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ company: rx }, { email: rx }, { contactName: rx }, { 'stalls.stall': rx }];
  }
  if (scheme === 'Shell' || scheme === 'Bare') filter.scheme = scheme;
  if (status === 'unallocated') filter.scheme = null;
  if (status === 'inactive') filter.active = false;

  const rows = await col.find(filter).sort({ updatedAt: -1 }).limit(1000).toArray();
  let views = rows.map((e) => summary(e, s));
  if (status === 'pending') views = views.filter((v) => v.pendingCount > 0 && v.active);
  if (status === 'complete') views = views.filter((v) => v.pendingCount === 0);
  return json({ exhibitors: views, total: views.length });
});

export const POST = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  const admin = await requireAdmin(req);
  const body = await req.json().catch(() => ({}));
  const parsed = exhibitorCreateSchema.safeParse(body);
  if (!parsed.success) return error('A valid email is required.', 400);

  let result;
  try {
    result = await createExhibitor(parsed.data, admin.email);
  } catch (e) {
    return error(e instanceof Error ? e.message : 'Could not create exhibitor.', 409);
  }
  if (!result.created) {
    return json({ created: false, id: String(result.exhibitor._id), message: 'An exhibitor with this email already exists.' }, 200);
  }
  if (body.sendInvitation === false) return json({ created: true, id: String(result.exhibitor._id), emailStatus: "skipped" });
  // Send the welcome invitation; failure must not lose the record.
  const send = await notifyExhibitor(result.exhibitor, 'welcome').catch((e) => ({ status: 'failed' as const, to: parsed.data.email, error: String(e) }));
  return json({ created: true, id: String(result.exhibitor._id), emailStatus: send.status });
});
