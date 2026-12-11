import { type NextRequest } from 'next/server';
import { ObjectId } from 'mongodb';
import { COLLECTIONS, getDb } from '@/lib/db';
import { assertSameOrigin, error, handle, json, requireExhibitor } from '@/lib/http';
import { requirementsSchema } from '@/lib/validation';
import { historyEntry } from '@/lib/exhibitors';
import type { ExhibitorDoc } from '@/lib/types';
export const runtime = 'nodejs';
export const PATCH = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.',403);
  const u = await requireExhibitor(req);
  const body = await req.json().catch(()=>null);
  const parsed = requirementsSchema.shape.badges.safeParse(body?.badges);
  if (!parsed.success || !parsed.data) return error('Enter valid badge names and emails (maximum 50).',400);
  const db = await getDb();
  const result = await db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors).updateOne({_id:new ObjectId(u.exhibitorId)},{$set:{'r.badges':parsed.data,updatedAt:new Date()},$push:{history:historyEntry(u.email,'badges-update')}});
  if (!result.matchedCount) return error('Account not found.',404);
  return json({badges:parsed.data});
});
