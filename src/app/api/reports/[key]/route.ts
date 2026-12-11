import { type NextRequest } from 'next/server';
import { COLLECTIONS, getDb } from '@/lib/db';
import { error, handle, requireAdmin } from '@/lib/http';
import { getSettings } from '@/lib/settings';
import { REPORTS, buildWorkbook } from '@/lib/reports';
import type { EmailLogDoc, ExhibitorDoc } from '@/lib/types';

export const runtime = 'nodejs';

export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ key: string }> }) => {
  await requireAdmin(req);
  const { key } = await ctx.params;
  if (key !== 'master' && !REPORTS.some((r) => r.key === key)) return error('Unknown report.', 404);

  const db = await getDb();
  const [exhibitors, settings, emailLog] = await Promise.all([
    db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors).find({}).sort({ company: 1 }).toArray(),
    getSettings(),
    db.collection<EmailLogDoc>(COLLECTIONS.emailLog).find({}).sort({ at: -1 }).limit(5000).toArray(),
  ]);

  const buffer = await buildWorkbook(key, { exhibitors, settings, emailLog });
  const filename = `nepalwood-2027-${key}.xlsx`;
  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});
