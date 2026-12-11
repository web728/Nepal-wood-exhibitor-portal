import { type NextRequest } from 'next/server';
import { getUser, handle, json } from '@/lib/http';

export const runtime = 'nodejs';

export const GET = handle(async (req: NextRequest) => {
  const u = await getUser(req);
  if (!u) return json({ authenticated: false });
  return json({ authenticated: true, role: u.role, email: u.email, exhibitorId: u.exhibitorId });
});
