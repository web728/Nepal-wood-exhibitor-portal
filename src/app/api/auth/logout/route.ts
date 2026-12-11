import { type NextRequest } from 'next/server';
import { destroySession, SESSION_COOKIE } from '@/lib/session';
import { assertSameOrigin, error, handle, json } from '@/lib/http';

export const runtime = 'nodejs';

export const POST = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  await destroySession(req.cookies.get(SESSION_COOKIE)?.value);
  const res = json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
});
