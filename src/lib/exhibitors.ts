import { ObjectId } from 'mongodb';
import { COLLECTIONS, getDb } from './db';
import { EMPTY_REQUIREMENTS } from './requirements';
import type { AuditEntry, ExhibitorDoc, UserDoc } from './types';

export interface NewExhibitorInput {
  email: string;
  company?: string;
  contactName?: string;
  phone?: string;
  country?: string;
  address?: string;
  website?: string;
  iec?: string;
  gst?: string;
  pan?: string;
}

export function blankExhibitor(input: NewExhibitorInput): Omit<ExhibitorDoc, '_id'> {
  const now = new Date();
  return {
    email: input.email.toLowerCase(),
    company: input.company?.trim() ?? '',
    contactName: input.contactName?.trim() ?? '',
    phone: input.phone?.trim() ?? '',
    address: input.address?.trim() ?? '',
    country: input.country?.trim() ?? '',
    website: input.website?.trim() ?? '',
    iec: input.iec?.trim() ?? '',
    gst: input.gst?.trim() ?? '',
    pan: input.pan?.trim() ?? '',
    scheme: null,
    area: 0,
    stalls: [],
    active: true,
    r: structuredClone(EMPTY_REQUIREMENTS),
    approval: 'Pending',
    payment: 'Pending',
    remarks: '',
    createdAt: now,
    updatedAt: now,
    history: [{ at: now, by: 'system', action: 'created' }],
  };
}

export interface CreateResult {
  exhibitor: ExhibitorDoc;
  created: boolean; // false if the email already existed (deduped)
}

/**
 * Email-first create. If an exhibitor with this email already exists, it is
 * returned unchanged (deduplication — never a duplicate identity). The linked
 * user account is created atomically; email delivery is the caller's concern.
 */
export async function createExhibitor(input: NewExhibitorInput, by: string): Promise<CreateResult> {
  const db = await getDb();
  const exCol = db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors);
  const userCol = db.collection<UserDoc>(COLLECTIONS.users);
  const email = input.email.toLowerCase();

  const existing = await exCol.findOne({ email });
  if (existing) return { exhibitor: existing, created: false };

  // Guard against an email already used by an admin account.
  const clashingUser = await userCol.findOne({ email });
  if (clashingUser) throw new Error('This email is already registered.');

  const doc = blankExhibitor(input);
  doc.history[0].by = by;
  const insert = await exCol.insertOne(doc as ExhibitorDoc);
  const exhibitorId = insert.insertedId;
  try {
    await userCol.insertOne({
      _id: new ObjectId(),
      email,
      role: 'exhibitor',
      exhibitorId,
      createdAt: new Date(),
    });
  } catch (e) {
    // Roll back the exhibitor if the user insert fails (e.g. unique clash).
    await exCol.deleteOne({ _id: exhibitorId });
    throw e;
  }
  const exhibitor = await exCol.findOne({ _id: exhibitorId });
  return { exhibitor: exhibitor!, created: true };
}

export function historyEntry(by: string, action: string, detail?: string): AuditEntry {
  return { at: new Date(), by, action, detail };
}

export async function getExhibitor(id: string): Promise<ExhibitorDoc | null> {
  if (!ObjectId.isValid(id)) return null;
  const db = await getDb();
  return db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors).findOne({ _id: new ObjectId(id) });
}
