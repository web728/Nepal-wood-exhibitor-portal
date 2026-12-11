import { type NextRequest } from 'next/server';
import { COLLECTIONS, getDb } from '@/lib/db';
import { handle, json, requireAdmin } from '@/lib/http';
import type { EmailLogDoc } from '@/lib/types';

export const runtime = 'nodejs';

export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  const db = await getDb();
  const logs = await db.collection<EmailLogDoc>(COLLECTIONS.emailLog).find({}).sort({ at: -1 }).limit(200).toArray();
  const failed = await db.collection<EmailLogDoc>(COLLECTIONS.emailLog).countDocuments({ status: 'failed' });
  return json({
    logs: logs.map((l) => ({ id: String(l._id), to: l.to, subject: l.subject, template: l.template, status: l.status, transport: l.transport, error: l.error, at: l.at, batchId: l.batchId })),
    failedCount: failed,
  });
});
