import { type NextRequest } from 'next/server';
import { COLLECTIONS, getDb } from '@/lib/db';
import { assertSameOrigin, error, handle, json, requireAdmin } from '@/lib/http';
import { emailSchema } from '@/lib/validation';
import { parseImportCsv, parseImportXlsx, type ImportRow } from '@/lib/import';
import { createExhibitor } from '@/lib/exhibitors';
import { notifyExhibitor } from '@/lib/invitations';
import type { ExhibitorDoc } from '@/lib/types';

export const runtime = 'nodejs';

interface PreviewRow extends ImportRow {
  rowNumber: number;
  valid: boolean;
  issue?: string;
  duplicateInFile?: boolean;
  existing?: boolean;
}

async function buildPreview(rows: ImportRow[]): Promise<PreviewRow[]> {
  const db = await getDb();
  const seen = new Set<string>();
  const emails = rows.map((r) => (r.email ?? '').toLowerCase().trim()).filter(Boolean);
  const existingDocs = emails.length
    ? await db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors).find({ email: { $in: emails } }).project({ email: 1 }).toArray()
    : [];
  const existingSet = new Set(existingDocs.map((d) => (d as { email: string }).email));

  return rows.map((r, i) => {
    const email = (r.email ?? '').toLowerCase().trim();
    const parsed = emailSchema.safeParse(email);
    let valid = true;
    let issue: string | undefined;
    if (!email) { valid = false; issue = 'Missing email'; }
    else if (!parsed.success) { valid = false; issue = 'Invalid email'; }
    const duplicateInFile = email ? seen.has(email) : false;
    if (email) seen.add(email);
    const existing = existingSet.has(email);
    return { ...r, email, rowNumber: i + 2, valid, issue, duplicateInFile, existing };
  });
}

export const POST = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  const admin = await requireAdmin(req);

  const form = await req.formData();
  const file = form.get('file');
  const mode = String(form.get('mode') ?? 'preview');
  const sendInvites = String(form.get('invite') ?? 'true') === 'true';
  if (!file || typeof (file as File).arrayBuffer !== 'function') return error('Upload a CSV or XLSX file.', 400);

  const f = file as File;
  if (f.size > 5 * 1024 * 1024) return error('File must be 5 MB or smaller.', 400);
  const buf = Buffer.from(await f.arrayBuffer());
  const isXlsx = /\.xlsx$/i.test(f.name) || buf.subarray(0, 2).toString('hex') === '504b';
  let rows: ImportRow[];
  try {
    rows = isXlsx ? await parseImportXlsx(buf) : parseImportCsv(buf.toString('utf8'));
  } catch {
    return error('Could not read the file. Use the provided template.', 400);
  }
  if (!rows.length) return error('No data rows found. Check the header row matches the template.', 400);
  if (rows.length > 2000) return error('Import is limited to 2000 rows per file.', 400);

  const preview = await buildPreview(rows);

  if (mode !== 'commit') {
    return json({
      mode: 'preview',
      total: preview.length,
      validNew: preview.filter((r) => r.valid && !r.existing && !r.duplicateInFile).length,
      existing: preview.filter((r) => r.existing).length,
      invalid: preview.filter((r) => !r.valid).length,
      rows: preview.slice(0, 500),
    });
  }

  // Commit: create only valid, non-duplicate, non-existing rows.
  let created = 0;
  let skipped = 0;
  let invited = 0;
  for (const r of preview) {
    if (!r.valid || r.duplicateInFile || r.existing) { skipped++; continue; }
    try {
      const res = await createExhibitor(
        { email: r.email!, company: r.company, contactName: r.contactName, phone: r.phone, country: r.country, address: r.address, website: r.website, iec: r.iec, gst: r.gst, pan: r.pan },
        admin.email,
      );
      if (res.created) {
        created++;
        if (sendInvites) {
          const sent = await notifyExhibitor(res.exhibitor, 'welcome', {}, 'import').catch(() => ({ status: 'failed' as const }));
          if (sent.status === 'accepted') invited++;
        }
      } else skipped++;
    } catch {
      skipped++;
    }
  }
  return json({ mode: 'commit', created, skipped, invited, emailFailed: sendInvites ? created - invited : 0 });
});
