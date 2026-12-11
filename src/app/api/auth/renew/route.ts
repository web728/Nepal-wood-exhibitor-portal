import { type NextRequest } from 'next/server';
import { COLLECTIONS, getDb } from '@/lib/db';
import { assertSameOrigin, error, handle, json } from '@/lib/http';
import { rateLimit, clientKey } from '@/lib/ratelimit';
import { emailSchema } from '@/lib/validation';
import { env } from '@/lib/env';
import { notifyExhibitor } from '@/lib/invitations';
import type { ExhibitorDoc } from '@/lib/types';

export const runtime = 'nodejs';

/**
 * Self-service renewal: an exhibitor whose link expired can request a new one
 * by email. Always returns ok (never reveals whether an account exists).
 */
export const POST = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  if (!(await rateLimit(clientKey(req, 'renew'), 5, 15 * 60 * 1000))) {
    return error('Too many requests. Please try again later.', 429);
  }
  if (!env.smtp.user || !env.smtp.pass) return error('Email service is not configured. Contact the organizer.', 503);
  const body = await req.json().catch(() => ({}));
  const parsed = emailSchema.safeParse(body.email);
  if (!parsed.success) return error('Enter a valid email.', 400);
  if (parsed.success && await rateLimit(`renew-account:${parsed.data}`, 3, 15 * 60 * 1000)) {
    const db = await getDb();
    const exhibitor = await db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors).findOne({ email: parsed.data });
    if (exhibitor && exhibitor.active !== false) {
      await notifyExhibitor(exhibitor, 'renewal').catch(() => undefined);
    }
  }
  return json({ ok: true, message: 'If this email is registered, check your inbox for a password setup link. If no email arrives, contact the organizer.' });
});
