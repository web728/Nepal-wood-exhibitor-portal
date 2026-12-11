import { type NextRequest } from 'next/server';
import { COLLECTIONS, getDb } from '@/lib/db';
import { assertSameOrigin, error, handle, json, requireAdmin } from '@/lib/http';
import { approvalSchema } from '@/lib/validation';
import { getExhibitor, historyEntry } from '@/lib/exhibitors';
import { notifyExhibitor } from '@/lib/invitations';
import { getSettings } from '@/lib/settings';
import { viewExhibitor } from '@/lib/serialize';
import type { ExhibitorDoc } from '@/lib/types';

export const runtime = 'nodejs';

export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const e = await getExhibitor(id);
  if (!e) return error('Exhibitor not found.', 404);

  const body = await req.json().catch(() => ({}));
  const parsed = approvalSchema.safeParse(body);
  if (!parsed.success) return error('Invalid status values.', 400);
  const { approval, payment, remarks, depositPaid, powerSettlement } = parsed.data;

  const db = await getDb();
  const set: Record<string, unknown> = { approval, payment, remarks, updatedAt: new Date() };
  if (powerSettlement !== undefined) set.powerSettlement = powerSettlement;
  if (depositPaid !== undefined) set['r.depositPaid'] = depositPaid;

  await db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors).updateOne(
    { _id: e._id },
    { $set: set, $push: { history: historyEntry(admin.email, 'review', `approval=${approval} payment=${payment}`) } },
  );

  // Notify the exhibitor on a decision (not on plain "Pending").
  let emailStatus: string | undefined;
  if ((approval !== e.approval || remarks !== e.remarks) && (approval === 'Approved' || approval === 'Changes required')) {
    const updated = await getExhibitor(id);
    const send = await notifyExhibitor(updated!, 'approval', { remarks: remarks || '' }).catch(() => ({ status: 'failed' as const }));
    emailStatus = send.status;
  }

  const updated = await getExhibitor(id);
  const s = await getSettings();
  return json({ exhibitor: viewExhibitor(updated!, s, { admin: true }), emailStatus });
});
