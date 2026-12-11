import { type NextRequest } from 'next/server';
import { assertSameOrigin, error, handle, json, requireAdmin } from '@/lib/http';
import { getSettings } from '@/lib/settings';
import { previewRow, resolveTargets } from '@/lib/reminders';

export const runtime = 'nodejs';

export const POST = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  await requireAdmin(req);
  const body = await req.json().catch(() => ({}));
  const targets = await resolveTargets({ ids: body.ids, scope: body.scope });
  const s = await getSettings();
  const rows = targets.map((e) => previewRow(e, s));
  const tpl = s.emailTemplates[body.kind as string] ?? s.emailTemplates.reminder;
  return json({
    count: rows.length,
    recipients: rows.slice(0, 500),
    sampleSubject: body.subject || tpl.subject,
    sampleBody: body.body || tpl.body,
  });
});
