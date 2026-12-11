import { type NextRequest } from 'next/server';
import { COLLECTIONS, getDb } from '@/lib/db';
import { verifyPasswordAsync, hashPasswordAsync } from '@/lib/auth';
import { createSession, SESSION_COOKIE, sessionCookieOptions } from '@/lib/session';
import { assertSameOrigin, error, handle, json } from '@/lib/http';
import { rateLimit, clientKey } from '@/lib/ratelimit';
import { emailSchema } from '@/lib/validation';
import type { UserDoc } from '@/lib/types';

export const runtime = 'nodejs';

export const POST = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  const body = await req.json().catch(() => ({}));
  const parsedEmail = emailSchema.safeParse(body.email);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!parsedEmail.success || !password || password.length > 256) return error('Enter your email and password.', 400);
  const db = await getDb();
  const [ipAllowed, accountAllowed, user] = await Promise.all([
    rateLimit(clientKey(req, 'login'), 100, 15 * 60 * 1000),
    rateLimit(`login-account:${parsedEmail.data}`, 10, 15 * 60 * 1000),
    db.collection<UserDoc>(COLLECTIONS.users).findOne({ email: parsedEmail.data }),
  ]);
  if (!ipAllowed || !accountAllowed) return error('Too many attempts. Please try again later.', 429);
  // Constant-ish failure path (verifyPassword handles undefined).
  if (!user || !(await verifyPasswordAsync(password, user.passwordHash))) {
    return error('Invalid email or password.', 401);
  }
  if (user.role === 'exhibitor' && (!user.exhibitorId || !await db.collection(COLLECTIONS.exhibitors).findOne({ _id: user.exhibitorId, active: { $ne: false } }))) return error('Account unavailable.', 403);
  let hash = user.passwordHash!;
  if (user.mustSetPassword) {
    if (user.role !== 'exhibitor' || !user.temporaryExpires || user.temporaryExpires <= new Date()) return error('Temporary password expired. Request a new password.', 401);
    if (body.newPassword === undefined) return json({ ok: true, requiresPassword: true });
    const next = body.newPassword;
    if (typeof next !== 'string' || next.length < 6 || next.length > 256 || next.normalize('NFKC') === password.normalize('NFKC')) return error('Choose a different password of 6–256 characters.', 400);
    hash = await hashPasswordAsync(next);
    const changed = await db.collection<UserDoc>(COLLECTIONS.users).updateOne({ _id: user._id, passwordHash: user.passwordHash, mustSetPassword: true, temporaryExpires: { $gt: new Date() } }, { $set: { passwordHash: hash }, $unset: { mustSetPassword: '', temporaryExpires: '' } });
    if (!changed.modifiedCount) return error('Temporary password already changed. Sign in again.', 409);
    await Promise.all([db.collection(COLLECTIONS.sessions).deleteMany({ userId: user._id }), db.collection(COLLECTIONS.accessLinks).deleteMany({ userId: user._id })]);
  } else if (body.newPassword !== undefined) return error('Password setup is no longer required. Sign in again.', 409);
  const token = await createSession(user._id, user.role, hash);
  const res = json({ ok: true, role: user.role });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
});
