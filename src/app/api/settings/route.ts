import { type NextRequest } from 'next/server';
import { assertSameOrigin, error, handle, json, requireAdmin } from '@/lib/http';
import { getSettings, updateSettings } from '@/lib/settings';
import { ensureBrandingInventory } from '@/lib/branding';
import type { SettingsDoc } from '@/lib/types';

export const runtime = 'nodejs';

export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  return json({ settings: await getSettings() });
});

// Top-level settings keys an admin may replace.
const EDITABLE: (keyof SettingsDoc)[] = [
  'event', 'deadlines', 'schedule', 'extras', 'inclusions', 'power', 'generators',
  'branding', 'finance', 'rules', 'contacts', 'hotels', 'emailTemplates', 'reminders',
];

export const PATCH = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  await requireAdmin(req);
  const body = await req.json().catch(() => ({}));
  const patch: Partial<SettingsDoc> = {};
  for (const key of EDITABLE) {
    if (key in body) (patch as Record<string, unknown>)[key] = body[key];
  }
  if (!Object.keys(patch).length) return error('No editable fields provided.', 400);
  const updated = await updateSettings(patch);
  if (patch.branding) await ensureBrandingInventory(updated);
  return json({ settings: updated });
});
