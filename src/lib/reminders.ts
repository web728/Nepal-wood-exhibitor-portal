import { ObjectId } from 'mongodb';
import { COLLECTIONS, getDb } from './db';
import { getSettings } from './settings';
import { pendingTasks } from './requirements';
import type { ExhibitorDoc, SettingsDoc } from './types';

export interface ResolveInput {
  ids?: string[];
  scope?: 'pending' | 'all' | 'unallocated';
}

/** Resolve the set of exhibitors a reminder/announcement should target. */
export async function resolveTargets(input: ResolveInput): Promise<ExhibitorDoc[]> {
  const db = await getDb();
  const col = db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors);
  let rows: ExhibitorDoc[];
  if (input.ids && input.ids.length) {
    const oids = input.ids.filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x));
    rows = await col.find({ _id: { $in: oids } }).toArray();
  } else if (input.scope === 'all') {
    rows = await col.find({ active: true }).toArray();
  } else if (input.scope === 'unallocated') {
    rows = await col.find({ active: true, scheme: null }).toArray();
  } else {
    rows = await col.find({ active: true }).toArray();
  }
  // Deduplicate by id (never message the same exhibitor twice in one batch).
  const seen = new Set<string>();
  const unique = rows.filter((r) => {
    const k = String(r._id);
    if (seen.has(k)) return false;
    seen.add(k);
    return r.active !== false;
  });
  if (input.scope === 'pending' && !input.ids?.length) {
    const s = await getSettings();
    return unique.filter((e) => pendingTasks(e, s).length > 0);
  }
  return unique;
}

export function previewRow(e: ExhibitorDoc, s: SettingsDoc) {
  return {
    id: String(e._id),
    email: e.email,
    company: e.company || e.email,
    contactName: e.contactName,
    pending: pendingTasks(e, s).map((t) => t.label),
  };
}
