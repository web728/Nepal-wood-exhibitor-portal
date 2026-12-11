import { type NextRequest } from 'next/server';
import { COLLECTIONS, getDb } from '@/lib/db';
import { handle, json, requireAdmin } from '@/lib/http';
import { getSettings } from '@/lib/settings';
import { pendingTasks } from '@/lib/requirements';
import { brandingAvailability } from '@/lib/branding';
import type { EmailLogDoc, ExhibitorDoc } from '@/lib/types';

export const runtime = 'nodejs';

export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  const db = await getDb();
  const [exhibitors, settings, failedEmails, branding] = await Promise.all([
    db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors).find({}).toArray(),
    getSettings(),
    db.collection<EmailLogDoc>(COLLECTIONS.emailLog).countDocuments({ status: 'failed' }),
    brandingAvailability(),
  ]);

  const allocated = exhibitors.filter((e) => e.scheme && e.stalls?.length);
  const pendingApprovals = exhibitors.filter((e) => e.scheme === 'Bare' && e.r?.designId && e.approval === 'Pending');
  const changesRequired = exhibitors.filter((e) => e.approval === 'Changes required');
  const paymentsPending = exhibitors.filter((e) => e.payment === 'Pending');
  const withPending = exhibitors.filter((e) => e.active && pendingTasks(e, settings).length > 0);

  const recent = [...exhibitors]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 8)
    .map((e) => ({ id: String(e._id), company: e.company || e.email, approval: e.approval, updatedAt: e.updatedAt }));

  return json({
    totals: {
      exhibitors: exhibitors.length,
      active: exhibitors.filter((e) => e.active).length,
      allocated: allocated.length,
      unallocated: exhibitors.filter((e) => !e.scheme || !e.stalls?.length).length,
    },
    actions: {
      pendingApprovals: pendingApprovals.map((e) => ({ id: String(e._id), company: e.company || e.email })),
      changesRequired: changesRequired.length,
      paymentsPending: paymentsPending.length,
      withPending: withPending.length,
      failedEmails,
    },
    deadlines: settings.deadlines,
    event: settings.event,
    branding,
    recent,
  });
});
