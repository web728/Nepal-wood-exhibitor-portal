import { type NextRequest } from 'next/server';
import { handle, json, requireAdmin } from '@/lib/http';
import { REPORTS } from '@/lib/reports';

export const runtime = 'nodejs';

export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  return json({ reports: REPORTS.map((r) => ({ key: r.key, label: r.label })) });
});
