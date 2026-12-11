import { type NextRequest } from 'next/server';
import { handle, json, requireUser } from '@/lib/http';
import { brandingAvailability } from '@/lib/branding';
import { getSettings } from '@/lib/settings';

export const runtime = 'nodejs';

export const GET = handle(async (req: NextRequest) => {
  await requireUser(req);
  const [availability, s] = await Promise.all([brandingAvailability(), getSettings()]);
  const byKey = new Map(availability.map((a) => [a.key, a]));
  return json({
    options: s.branding.map((o) => ({ ...o, ...(byKey.get(o.key) ?? { capacity: o.capacity, reserved: 0, available: o.capacity }) })),
  });
});
