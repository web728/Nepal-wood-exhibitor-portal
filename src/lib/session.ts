import { cache } from 'react';
import { cookies } from 'next/headers';
import { ObjectId } from 'mongodb';
import { COLLECTIONS, getDb } from './db';
import { digest, newToken, passwordVersion } from './auth';
import type { PublicUser, Role, SessionDoc, UserDoc } from './types';

export const SESSION_COOKIE = 'nw_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24h

export async function createSession(userId: ObjectId, role: Role, hash: string): Promise<string> {
  const db = await getDb();
  const token = newToken();
  await db.collection<SessionDoc>(COLLECTIONS.sessions).insertOne({
    _id: digest(token),
    userId,
    role,
    passwordVersion: passwordVersion(hash),
    expires: new Date(Date.now() + SESSION_TTL_MS),
  });
  return token;
}

export async function destroySession(token: string | undefined): Promise<void> {
  if (!token) return;
  const db = await getDb();
  await db.collection<SessionDoc>(COLLECTIONS.sessions).deleteOne({ _id: digest(token) });
}

/** Resolve a session token to the current user, or null. */
export async function resolveUser(token: string | undefined): Promise<(PublicUser & { _id: ObjectId }) | null> {
  if (!token) return null;
  const db = await getDb();
  const session = await db
    .collection<SessionDoc>(COLLECTIONS.sessions)
    .findOne({ _id: digest(token), expires: { $gt: new Date() } });
  if (!session) return null;
  const user = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ _id: session.userId });
  if (!user || !user.passwordHash || user.mustSetPassword || session.passwordVersion !== passwordVersion(user.passwordHash)) return null;
  if (user.role === 'exhibitor' && (!user.exhibitorId || !await db.collection(COLLECTIONS.exhibitors).findOne({ _id: user.exhibitorId, active: { $ne: false } }))) return null;
  return {
    _id: user._id,
    role: user.role,
    email: user.email,
    exhibitorId: user.exhibitorId ? String(user.exhibitorId) : undefined,
  };
}

/** For server components / pages: read the current user from the cookie store. */
export const currentUser = cache(async function currentUser() {
  const store = await cookies();
  return resolveUser(store.get(SESSION_COOKIE)?.value);
});

export const sessionCookieOptions = (maxAgeSeconds = SESSION_TTL_MS / 1000) => ({
  httpOnly: true as const,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: maxAgeSeconds,
});
