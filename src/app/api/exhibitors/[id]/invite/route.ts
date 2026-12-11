import { type NextRequest } from 'next/server';
import { assertSameOrigin, error, handle, json, requireAdmin } from '@/lib/http';
import { getExhibitor } from '@/lib/exhibitors';
import { notifyExhibitor } from '@/lib/invitations';

export const runtime = 'nodejs';

/** Admin: (re)send a welcome/renewal invitation link to one exhibitor. */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  await requireAdmin(req);
  const { id } = await ctx.params;
  const e = await getExhibitor(id);
  if (!e) return error('Exhibitor not found.', 404);
  const body = await req.json().catch(() => ({}));
  const kind = body.kind === 'renewal' ? 'renewal' : 'welcome';
  const send = await notifyExhibitor(e, kind);
  return json({ emailStatus: send.status, error: send.error });
});
