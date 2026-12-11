import { COLLECTIONS, getDb } from './db';
import {
  BRANDING,
  CONTACTS,
  DEADLINES,
  EVENT,
  EXTRAS,
  FINANCE,
  GENERATORS,
  HOTELS,
  INCLUSIONS,
  POWER,
  RULES,
  SCHEDULE,
} from './defaults';
import { DEFAULT_EMAIL_TEMPLATES } from './email-templates';
import type { SettingsDoc } from './types';

export function defaultSettings(): SettingsDoc {
  return {
    _id: 'global',
    event: EVENT,
    deadlines: DEADLINES,
    schedule: SCHEDULE,
    extras: EXTRAS,
    inclusions: INCLUSIONS,
    power: POWER,
    generators: GENERATORS,
    branding: BRANDING,
    finance: FINANCE,
    rules: RULES,
    contacts: CONTACTS,
    hotels: HOTELS,
    emailTemplates: DEFAULT_EMAIL_TEMPLATES,
    reminders: { enabled: true, graceDays: 3 },
    updatedAt: new Date(),
  };
}

/** Load settings, seeding defaults on first access. Always returns a full doc. */
export async function getSettings(): Promise<SettingsDoc> {
  const db = await getDb();
  const col = db.collection<SettingsDoc>(COLLECTIONS.settings);
  const existing = await col.findOne({ _id: 'global' });
  if (existing) {
    // Shallow-merge any missing top-level keys from defaults (forward-compat).
    const defaults = defaultSettings();
    return { ...defaults, ...existing };
  }
  const seed = defaultSettings();
  await col.updateOne({ _id: 'global' }, { $setOnInsert: seed }, { upsert: true });
  return seed;
}

export async function updateSettings(patch: Partial<SettingsDoc>): Promise<SettingsDoc> {
  const db = await getDb();
  const col = db.collection<SettingsDoc>(COLLECTIONS.settings);
  const { _id, ...rest } = patch;
  void _id;
  await col.updateOne(
    { _id: 'global' },
    { $set: { ...rest, updatedAt: new Date() } },
    { upsert: true },
  );
  return getSettings();
}
