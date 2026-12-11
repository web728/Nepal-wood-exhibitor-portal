import { type NextRequest } from 'next/server';
import { ObjectId } from 'mongodb';
import { assertSameOrigin, error, handle, json, requireAdmin } from '@/lib/http';
import { resolveTargets } from '@/lib/reminders';
import { notifyExhibitor } from '@/lib/invitations';
import { env } from '@/lib/env';

export const runtime = 'nodejs';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Send a personalized reminder/announcement to each resolved recipient, one
 * message per recipient (never exposing recipients to each other), batched and
 * throttled. Every attempt is written to the email log. A single failure never
 * aborts the batch or loses any exhibitor record.
 */
export const POST = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  await requireAdmin(req);
  const body = await req.json().catch(() => ({}));
  const kind = ['welcome', 'reminder', 'renewal', 'approval', 'announcement'].includes(body.kind) ? body.kind : 'reminder';
  const targets = await resolveTargets({ ids: body.ids, scope: body.scope });
  if (!targets.length) return error('No recipients matched.', 400);
  if (targets.length > 2000) return error('Batch too large (max 2000).', 400);

  const batchId = new ObjectId().toHexString();
  const extra: Record<string, string> = {};
  if (body.subject) extra.subject = String(body.subject).slice(0, 200);
  if (body.body) extra.body = String(body.body).slice(0, 5000);
  if (kind === 'announcement') extra.message = String(body.message ?? body.body ?? '').slice(0, 5000);

  let accepted = 0;
  const failures: { email: string; error?: string }[] = [];
  const concurrency = Math.max(1, Math.min(3, env.reminderBatchSize || 3));
  for (let i = 0; i < targets.length; i += concurrency) {
    const results = await Promise.all(targets.slice(i, i + concurrency).map(target => notifyExhibitor(target, kind, extra, batchId).catch(e => ({ status: 'failed' as const, to: target.email, error: String(e) }))));
    for (const res of results) {
      if (res.status === 'accepted') accepted++;
      else failures.push({ email: res.to, error: res.error });
    }
    if (i + concurrency < targets.length && env.reminderThrottleMs > 0) await sleep(env.reminderThrottleMs);
  }
  return json({ batchId, total: targets.length, accepted, failed: failures.length, failures: failures.slice(0, 100), transport: env.emailTransport });
});
