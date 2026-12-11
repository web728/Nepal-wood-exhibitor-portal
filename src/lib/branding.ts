import { COLLECTIONS, getDb } from './db';
import { getSettings } from './settings';
import type { BrandingInventoryDoc, SettingsDoc } from './types';

/** Ensure an inventory doc exists for every branding option (idempotent). */
export async function ensureBrandingInventory(s?: SettingsDoc): Promise<void> {
  const settings = s ?? (await getSettings());
  const db = await getDb();
  const col = db.collection<BrandingInventoryDoc>(COLLECTIONS.brandingInventory);
  await Promise.all(
    settings.branding.map((opt) =>
      col.updateOne(
        { _id: opt.key },
        { $setOnInsert: { reserved: 0 }, $set: { capacity: opt.capacity } },
        { upsert: true },
      ),
    ),
  );
}

export interface BrandingAvailability {
  key: string;
  capacity: number;
  reserved: number;
  available: number;
}

export async function brandingAvailability(settings?: SettingsDoc): Promise<BrandingAvailability[]> {
  const s = settings ?? await getSettings();
  const db = await getDb();
  const docs = await db.collection<BrandingInventoryDoc>(COLLECTIONS.brandingInventory).find({}).toArray();
  // Normal dashboard reads need no writes. Inventory is initialized by reservation operations.
  const byKey = new Map(docs.map((d) => [d._id, d]));
  return s.branding.map((opt) => {
    const d = byKey.get(opt.key);
    const reserved = d?.reserved ?? 0;
    const capacity = opt.capacity;
    return { key: opt.key, capacity, reserved, available: Math.max(0, capacity - reserved) };
  });
}

/**
 * Apply the change from a previous branding selection to a new one, adjusting
 * the shared inventory atomically. Increases are guarded against capacity using
 * a conditional $inc (findOneAndUpdate), so two concurrent requests can never
 * oversell. On any shortfall the whole change is rolled back and an error with
 * the affected option is thrown.
 */
export async function applyBrandingReservation(
  prev: Record<string, number>,
  next: Record<string, number>,
): Promise<void> {
  const s = await getSettings();
  await ensureBrandingInventory(s);
  const db = await getDb();
  const col = db.collection<BrandingInventoryDoc>(COLLECTIONS.brandingInventory);

  const keys = s.branding.map((o) => o.key);
  const deltas = keys
    .map((key) => ({ key, delta: (Number(next[key]) || 0) - (Number(prev[key]) || 0) }))
    .filter((d) => d.delta !== 0);

  const applied: { key: string; delta: number }[] = [];
  for (const { key, delta } of deltas) {
    if (delta < 0) {
      await col.updateOne({ _id: key }, [{ $set: { reserved: { $max: [0, { $add: ['$reserved', delta] }] } } }]);
      applied.push({ key, delta });
    } else {
      const cap = s.branding.find((o) => o.key === key)?.capacity ?? 0;
      const res = await col.findOneAndUpdate(
        { _id: key, $expr: { $lte: [{ $add: ['$reserved', delta] }, cap] } },
        { $inc: { reserved: delta } },
      );
      if (!res) {
        // Roll back everything applied so far.
        for (const a of applied) {
          await col.updateOne({ _id: a.key }, [{ $set: { reserved: { $max: [0, { $subtract: ['$reserved', a.delta] }] } } }]);
        }
        const label = s.branding.find((o) => o.key === key)?.label ?? key;
        throw new Error(`“${label}” is sold out or does not have enough spaces left. Please reduce the quantity.`);
      }
      applied.push({ key, delta });
    }
  }
}
