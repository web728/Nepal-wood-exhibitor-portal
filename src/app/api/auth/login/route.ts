import { type NextRequest } from 'next/server';
import { COLLECTIONS, getDb } from '@/lib/db';
import { verifyPasswordAsync } from '@/lib/auth';
import { createSession, SESSION_COOKIE, sessionCookieOptions } from '@/lib/session';
import { assertSameOrigin, error, handle, json } from '@/lib/http';
import { rateLimit, clientKey } from '@/lib/ratelimit';
import { emailSchema } from '@/lib/validation';
import type { UserDoc } from '@/lib/types';

export const runtime = 'nodejs';

export const POST = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  if (!(await rateLimit(clientKey(req, 'login'), 100, 15 * 60 * 1000))) {
    return error('Too many attempts. Please try again later.', 429);
  }
  const body = await req.json().catch(() => ({}));
  const parsedEmail = emailSchema.safeParse(body.email);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!parsedEmail.success || !password || password.length > 256) return error('Enter your email and password.', 400);

  if (!await rateLimit(`login-account:${parsedEmail.data}`, 10, 15 * 60 * 1000)) return error('Too many attempts. Please try again later.', 429);
  const db = await getDb();
  const user = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ email: parsedEmail.data });
  // Constant-ish failure path (verifyPassword handles undefined).
  if (!user || !(await verifyPasswordAsync(password, user.passwordHash))) {
    return error('Invalid email or password.', 401);
  }
  if (user.role === 'exhibitor' && (!user.exhibitorId || !await db.collection(COLLECTIONS.exhibitors).findOne({ _id: user.exhibitorId, active: { $ne: false } }))) return error('Account unavailable.', 403);
  const token = await createSession(user._id, user.role, user.passwordHash!);
  const res = json({ ok: true, role: user.role });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
});
