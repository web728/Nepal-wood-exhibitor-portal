
export const IMPORT_COLUMNS = [
  'email',
  'company',
  'contactName',
  'phone',
  'country',
  'address',
  'website',
  'iec',
  'gst',
  'pan',
] as const;

export type ImportColumn = (typeof IMPORT_COLUMNS)[number];

// Accept several header spellings.
const HEADER_ALIASES: Record<string, ImportColumn> = {
  email: 'email',
  'e-mail': 'email',
  company: 'company',
  'company name': 'company',
  companyname: 'company',
  contact: 'contactName',
  'contact name': 'contactName',
  contactname: 'contactName',
  'contact person': 'contactName',
  phone: 'phone',
  telephone: 'phone',
  mobile: 'phone',
  'contact number': 'phone',
  country: 'country',
  address: 'address',
  website: 'website',
  web: 'website',
  iec: 'iec',
  'iec code': 'iec',
  gst: 'gst',
  pan: 'pan',
};

export type ImportRow = Partial<Record<ImportColumn, string>>;

function mapHeader(h: string): ImportColumn | null {
  return HEADER_ALIASES[h.trim().toLowerCase()] ?? null;
}

/** Minimal RFC-4180-ish CSV parser (handles quotes, commas, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let inQuotes = false;
  const pushField = () => { row.push(field); field = ''; };
  const pushRow = () => { pushField(); rows.push(row); row = []; };
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; } else { inQuotes = false; }
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') pushField();
    else if (c === '\n') pushRow();
    else if (c === '\r') { /* skip */ }
    else field += c;
  }
  if (field.length || row.length) pushRow();
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

function rowsToObjects(grid: string[][]): ImportRow[] {
  if (!grid.length) return [];
  const headers = grid[0].map(mapHeader);
  const out: ImportRow[] = [];
  for (let r = 1; r < grid.length; r++) {
    const obj: ImportRow = {};
    headers.forEach((col, c) => {
      if (col) obj[col] = (grid[r][c] ?? '').trim();
    });
    out.push(obj);
  }
  return out;
}

export function parseImportCsv(text: string): ImportRow[] {
  return rowsToObjects(parseCsv(text));
}

export async function parseImportXlsx(buffer: Buffer): Promise<ImportRow[]> {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as unknown as ArrayBuffer);
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const grid: string[][] = [];
  ws.eachRow((row) => {
    const values: string[] = [];
    // row.values is 1-indexed; normalise to strings.
    const raw = row.values as unknown[];
    for (let i = 1; i < raw.length; i++) {
      const v = raw[i];
      values.push(v == null ? '' : typeof v === 'object' && v !== null && 'text' in (v as any) ? String((v as any).text) : String(v));
    }
    grid.push(values);
  });
  return rowsToObjects(grid);
}

export function importTemplateCsv(): string {
  return IMPORT_COLUMNS.join(',') + '\n' +
    'exhibitor@example.com,Acme Woodworks,Jane Doe,+977 9800000000,Nepal,"Kathmandu, Nepal",www.acme.example,IEC123,GST456,PAN789\n';
}
