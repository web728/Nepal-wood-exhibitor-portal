import { type NextRequest } from 'next/server';
import { randomBytes } from 'node:crypto';
import { assertSameOrigin, error, handle, json, requireAdmin } from '@/lib/http';
import { COLLECTIONS, getDb } from '@/lib/db';
import { getExhibitor } from '@/lib/exhibitors';
import { hashPasswordAsync } from '@/lib/auth';
import type { UserDoc, ExhibitorDoc } from '@/lib/types';
export const runtime = 'nodejs';
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const exhibitor = await getExhibitor(id);
  if (!exhibitor || exhibitor.active === false) return error('Active exhibitor not found.', 404);
  const db = await getDb();
  const temporaryPassword = randomBytes(12).toString('hex');
  const passwordHash = await hashPasswordAsync(temporaryPassword);
  const expires = new Date(Date.now() + 7 * 86400000);
  const user = await db.collection<UserDoc>(COLLECTIONS.users).findOneAndUpdate({ exhibitorId: exhibitor._id, role: 'exhibitor' }, { $set: { passwordHash, mustSetPassword: true, temporaryExpires: expires } }, { returnDocument: 'after' });
  if (!user) return error('Linked account not found.', 404);
  await Promise.all([
    db.collection(COLLECTIONS.sessions).deleteMany({ userId: user._id }),
    db.collection(COLLECTIONS.accessLinks).deleteMany({ userId: user._id }),
    db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors).updateOne({ _id: exhibitor._id }, { $push: { history: { at: new Date(), by: admin.email, action: 'temporary password issued' } } }),
  ]);
  return json({ email: user.email, temporaryPassword, expires });
});
