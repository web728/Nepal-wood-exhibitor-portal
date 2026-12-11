import { type NextRequest } from 'next/server';
import { ObjectId } from 'mongodb';
import { COLLECTIONS, getDb } from '@/lib/db';
import { error, handle, json, requireExhibitor } from '@/lib/http';
import { getSettings } from '@/lib/settings';
import { viewExhibitor } from '@/lib/serialize';
import type { ExhibitorDoc } from '@/lib/types';

export const runtime = 'nodejs';

export const GET = handle(async (req: NextRequest) => {
  const u = await requireExhibitor(req);
  const db = await getDb();
  const [e, s] = await Promise.all([db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors).findOne({ _id: new ObjectId(u.exhibitorId) }), getSettings()]);
  if (!e) return error('Account not found.', 404);
  return json({ exhibitor: viewExhibitor(e, s), settings: publicSettings(s) });
});

function publicSettings(s: Awaited<ReturnType<typeof getSettings>>) {
  return {
    event: s.event,
    deadlines: s.deadlines,
    extras: s.extras,
    inclusions: s.inclusions,
    power: s.power,
    generators: s.generators,
    branding: s.branding,
    finance: { bank: s.finance.bank, taxRatePct: s.finance.taxRatePct, taxLabel: s.finance.taxLabel, securityDepositNPR: s.finance.securityDepositNPR, securityDepositNote: s.finance.securityDepositNote },
    rules: s.rules,
  };
}
