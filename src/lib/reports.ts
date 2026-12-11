import ExcelJS from 'exceljs';
import { quote } from './pricing';
import type { EmailLogDoc, ExhibitorDoc, SettingsDoc } from './types';

/** Guard against CSV/formula injection when a value is opened in a spreadsheet. */
function safe(v: unknown): string | number {
  if (typeof v === 'number') return v;
  const s = v == null ? '' : String(v);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

interface Column {
  header: string;
  width?: number;
  money?: boolean;
}

function sheet(wb: ExcelJS.Workbook, title: string, columns: Column[], rows: (string | number)[][]) {
  const ws = wb.addWorksheet(title.slice(0, 31));
  ws.columns = columns.map((c) => ({ header: c.header, width: c.width ?? 20 }));
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF211917' } };
  ws.getRow(1).font = { bold: true, color: { argb: 'FFF5EFE6' } };
  rows.forEach((r) => ws.addRow(r.map(safe)));
  columns.forEach((c, i) => {
    if (c.money) ws.getColumn(i + 1).numFmt = '#,##0';
  });
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return ws;
}

type Ctx = { exhibitors: ExhibitorDoc[]; settings: SettingsDoc; emailLog: EmailLogDoc[] };

const allocated = (e: ExhibitorDoc) => Boolean(e.scheme && e.stalls?.length);
const stallLabel = (e: ExhibitorDoc) => (e.stalls ?? []).map((s) => `${s.hall}/${s.stall}`).join(', ');

export interface ReportDef {
  key: string;
  label: string;
  build: (wb: ExcelJS.Workbook, ctx: Ctx) => void;
}

export const REPORTS: ReportDef[] = [
  {
    key: 'directory',
    label: 'Company & contact directory',
    build: (wb, { exhibitors }) =>
      sheet(wb, 'Directory', [
        { header: 'Company', width: 30 }, { header: 'Contact', width: 22 }, { header: 'Email', width: 28 },
        { header: 'Phone', width: 18 }, { header: 'Country', width: 16 }, { header: 'Website', width: 24 },
        { header: 'IEC', width: 14 }, { header: 'GST', width: 16 }, { header: 'PAN', width: 14 }, { header: 'Active', width: 10 },
      ], exhibitors.map((e) => [e.company, e.contactName, e.email, e.phone, e.country, e.website, e.iec, e.gst, e.pan, e.active ? 'Yes' : 'No'])),
  },
  {
    key: 'allocation',
    label: 'Stall allocation',
    build: (wb, { exhibitors }) =>
      sheet(wb, 'Allocation', [
        { header: 'Company', width: 30 }, { header: 'Scheme', width: 10 }, { header: 'Area (sqm)', width: 12 },
        { header: 'Halls/Stalls', width: 26 }, { header: 'Stall count', width: 12 }, { header: 'Allocated', width: 12 },
      ], exhibitors.map((e) => [e.company, e.scheme ?? '—', e.area || 0, stallLabel(e), (e.stalls ?? []).length, allocated(e) ? 'Yes' : 'No'])),
  },
  {
    key: 'shell',
    label: 'Shell scheme list',
    build: (wb, { exhibitors }) =>
      sheet(wb, 'Shell scheme', [
        { header: 'Company', width: 30 }, { header: 'Area (sqm)', width: 12 }, { header: 'Halls/Stalls', width: 26 }, { header: 'Fascia name', width: 32 },
      ], exhibitors.filter((e) => e.scheme === 'Shell').map((e) => [e.company, e.area || 0, stallLabel(e), e.r?.fascia ?? ''])),
  },
  {
    key: 'bare',
    label: 'Bare scheme list',
    build: (wb, { exhibitors }) =>
      sheet(wb, 'Bare scheme', [
        { header: 'Company', width: 30 }, { header: 'Area (sqm)', width: 12 }, { header: 'Halls/Stalls', width: 26 },
        { header: 'Fabricator', width: 24 }, { header: 'Design status', width: 16 },
      ], exhibitors.filter((e) => e.scheme === 'Bare').map((e) => [e.company, e.area || 0, stallLabel(e), e.r?.fabricator?.name ?? '', e.approval])),
  },
  {
    key: 'fascia',
    label: 'Fascia names',
    build: (wb, { exhibitors }) =>
      sheet(wb, 'Fascia', [
        { header: 'Company', width: 30 }, { header: 'Halls/Stalls', width: 26 }, { header: 'Fascia name', width: 34 }, { header: 'Chars', width: 8 },
      ], exhibitors.filter((e) => e.scheme === 'Shell' && e.r?.fascia).map((e) => [e.company, stallLabel(e), e.r.fascia, e.r.fascia.length])),
  },
  {
    key: 'furniture',
    label: 'Furniture & accessories (with item totals)',
    build: (wb, { exhibitors, settings }) => {
      const cols: Column[] = [{ header: 'Company', width: 30 }, ...settings.extras.map((x) => ({ header: x.label, width: 16 }))];
      const rows: (string | number)[][] = exhibitors
        .filter((e) => e.r?.extraChoice === 'yes' && settings.extras.some((x) => Number(e.r.extras?.[x.key]) > 0))
        .map((e) => [e.company, ...settings.extras.map((x) => Number(e.r.extras?.[x.key]) || 0)]);
      const totals: (string | number)[] = ['TOTAL', ...settings.extras.map((_, ci) => rows.reduce((s, r) => s + Number(r[ci + 1] || 0), 0))];
      sheet(wb, 'Furniture', cols, rows.length ? [...rows, totals] : rows);
    },
  },
  {
    key: 'power',
    label: 'Power loads (build-up & show)',
    build: (wb, { exhibitors, settings }) => {
      const rows = exhibitors.filter(e=>e.r?.powerChoice==='yes').map(e=>[e.company,stallLabel(e),e.address,e.contactName,e.r.powerDesignation??'',e.phone,e.r.powerTelephone??'',e.email,e.r.powerDate??'',e.r.buildPhase??e.r.phase??'',Number(e.r.buildKw)||0,(Number(e.r.buildKw)||0)*settings.power.buildUpPerKwINR,e.r.showPhase??e.r.phase??'',Number(e.r.showKw)||0,(Number(e.r.showKw)||0)*settings.power.showPerKwINR,Number(e.r.lightingConnections)||0,e.powerSettlement?.receivedINR??'',e.powerSettlement?.refundINR??'',e.powerSettlement?.signedBy??'']);
      const totals:(string|number)[]=Array(19).fill(''); totals[0]='TOTAL'; for (const i of [10,11,13,14,15,16,17]) totals[i]=rows.reduce((n,row)=>n+Number(row[i]||0),0);
      sheet(wb,'Power', ['Company','Halls/Stalls','Address','Contact','Designation','Contact number','Telephone','Email','Date','Build-up phase','Build-up kW','Build-up INR','Show phase','Show kW','Show INR','Lighting connections','Payment received INR','Amount to return INR','Recorded by'].map(header=>({header,width:22})),rows.length?[...rows,totals]:rows);
    },
  },
  {
    key: 'generators',
    label: 'Generators',
    build: (wb, { exhibitors, settings }) =>
      sheet(wb, 'Generators', [
        { header: 'Company', width: 30 }, { header: 'Halls/Stalls', width: 22 }, { header: 'Generator', width: 40 },
      ], exhibitors.filter((e) => e.r?.generator && e.r.generator !== 'none').map((e) => [e.company, stallLabel(e), settings.generators.find((g) => g.key === e.r.generator)?.label ?? e.r.generator])),
  },
  {
    key: 'fabricators',
    label: 'Fabricators',
    build: (wb, { exhibitors }) =>
      sheet(wb, 'Fabricators', [
        { header: 'Company', width: 28 }, { header: 'Fabricator', width: 22 }, { header: 'Fab. company', width: 22 },
        { header: 'Phone', width: 18 }, { header: 'Email', width: 26 }, { header: 'On-site mgr', width: 20 }, { header: 'On-site phone', width: 18 },
      ], exhibitors.filter((e) => e.scheme === 'Bare' && e.r?.fabricator?.name).map((e) => {
        const f = e.r.fabricator;
        return [e.company, f.name, f.company, f.phone, f.email, f.onsiteManager, f.onsitePhone];
      })),
  },
  {
    key: 'designs',
    label: 'Design submissions & approvals',
    build: (wb, { exhibitors }) =>
      sheet(wb, 'Designs', [
        { header: 'Company', width: 30 }, { header: 'Design file', width: 14 }, { header: 'Electrical file', width: 14 },
        { header: 'Height (m)', width: 10 }, { header: 'Approval', width: 16 }, { header: 'Remarks', width: 36 },
      ], exhibitors.filter((e) => e.scheme === 'Bare').map((e) => [e.company, e.r?.designLink || (e.r?.designId ? 'Uploaded' : 'No'), e.r?.electricalLink || (e.r?.electricalId ? 'Uploaded' : 'No'), e.r?.heightM || 0, e.approval, e.remarks || ''])),
  },
  {
    key: 'branding',
    label: 'Branding & artwork',
    build: (wb, { exhibitors, settings }) => {
      const cols: Column[] = [{ header: 'Company', width: 30 }, ...settings.branding.map((b) => ({ header: b.label, width: 18 })), { header: 'Artwork files', width: 14 }, { header: 'Artwork Drive link', width: 42 }];
      const rows = exhibitors.filter((e) => e.r?.brandChoice === 'yes' && settings.branding.some((b) => Number(e.r.branding?.[b.key]) > 0))
        .map((e) => [e.company, ...settings.branding.map((b) => Number(e.r.branding?.[b.key]) || 0), (e.r.artworkIds ?? []).length,e.r.artworkLink??'']);
      sheet(wb, 'Branding', cols, rows);
    },
  },
  {
    key: 'orders',
    label: 'Orders & charges',
    build: (wb, { exhibitors, settings }) =>
      sheet(wb, 'Orders', [
        { header: 'Company', width: 30 }, { header: 'Subtotal (INR)', width: 16, money: true },
        { header: `${settings.finance.taxLabel} (${settings.finance.taxRatePct}%)`, width: 16, money: true }, { header: 'Total (INR)', width: 16, money: true },
      ], exhibitors.map((e) => { const q = quote(e.r, settings); return [e.company, q.subtotalINR, q.taxINR, q.totalINR]; })),
  },
  {
    key: 'payments',
    label: 'Payments',
    build: (wb, { exhibitors, settings }) =>
      sheet(wb, 'Payments', [
        { header: 'Company', width: 30 }, { header: 'Total (INR)', width: 16, money: true }, { header: 'Payment status', width: 16 },
        { header: 'Deposit paid', width: 14 }, { header: 'Approval', width: 16 },
      ], exhibitors.map((e) => { const q = quote(e.r, settings); return [e.company, q.totalINR, e.payment, e.r?.depositPaid ? 'Yes' : 'No', e.approval]; })),
  },
  {
    key: 'requirements',
    label: 'Pending / completed requirements',
    build: (wb, { exhibitors }) =>
      sheet(wb, 'Requirements', [
        { header: 'Company', width: 30 }, { header: 'Allocated', width: 10 }, { header: 'Approval', width: 16 }, { header: 'Payment', width: 14 }, { header: 'Updated', width: 20 },
      ], exhibitors.map((e) => [e.company, allocated(e) ? 'Yes' : 'No', e.approval, e.payment, new Date(e.updatedAt).toISOString().slice(0, 16).replace('T', ' ')])),
  },
  {
    key: 'teams',
    label: 'On-site teams',
    build: (wb, { exhibitors }) =>
      sheet(wb, 'Teams', [
        { header: 'Company', width: 30 }, { header: 'Team / on-site details', width: 70 },
      ], exhibitors.filter((e) => e.r?.team).map((e) => [e.company, e.r.team])),
  },
  {
    key: 'badges',
    label: 'Exhibitor badge registrations',
    build: (wb,{exhibitors})=>sheet(wb,'Badges',['Company','Hall / Stall','Name','Designation','Email','Active'].map(header=>({header,width:24})),exhibitors.flatMap(e=>(e.r?.badges??[]).map(p=>[e.company,stallLabel(e),p.name,p.designation,p.email,e.active?'Yes':'No']))),
  },
  {
    key: 'emails',
    label: 'Email & reminder log',
    build: (wb, { emailLog }) =>
      sheet(wb, 'Email log', [
        { header: 'When (UTC)', width: 20 }, { header: 'To', width: 28 }, { header: 'Template', width: 16 },
        { header: 'Status', width: 12 }, { header: 'Transport', width: 12 }, { header: 'Batch', width: 26 }, { header: 'Error', width: 30 },
      ], emailLog.map((l) => [new Date(l.at).toISOString().slice(0, 16).replace('T', ' '), l.to, l.template, l.status, l.transport, l.batchId ?? '', l.error ?? ''])),
  },
];

export async function buildWorkbook(key: string, ctx: Ctx): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Nepal Wood Exhibitor Portal';
  wb.created = new Date();
  if (key === 'master') {
    REPORTS.forEach((r) => r.build(wb, ctx));
  } else {
    const def = REPORTS.find((r) => r.key === key);
    if (!def) throw new Error('Unknown report');
    def.build(wb, ctx);
  }
  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out);
}
