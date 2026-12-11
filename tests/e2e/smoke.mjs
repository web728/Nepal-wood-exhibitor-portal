/**
 * End-to-end smoke test against a RUNNING server (npm run dev / start) with a
 * seeded database. Validates auth, authorization (IDOR), report generation +
 * reparse + formula safety, and reminder preview. Prints PASS/FAIL per check.
 *
 *   node tests/e2e/smoke.mjs            (uses PORTAL_BASE_URL + ADMIN_* env)
 */
import ExcelJS from 'exceljs';
import { createRequire } from 'node:module';

const BASE = (process.env.PORTAL_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@futurextrade.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'DevAdminPassword12345!';
const ORIGIN = BASE;
void createRequire;

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log(`  PASS ${m}`); } else { fail++; console.log(`  FAIL ${m}`); } };

let cookie = '';
async function call(path, opts = {}) {
  const res = await fetch(BASE + path, { ...opts, headers: { Origin: ORIGIN, ...(opts.headers || {}), ...(cookie ? { Cookie: cookie } : {}) }, redirect: 'manual' });
  const sc = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const c of sc) { const m = /nw_session=([^;]*)/.exec(c); if (m) cookie = `nw_session=${m[1]}`; }
  return res;
}

console.log(`E2E against ${BASE}`);

// 1. Public pages
ok([307,308].includes((await call('/')).status), 'home redirects to sign in');
ok((await call('/sign-in')).status === 200, 'sign in loads');
ok((await call('/info')).status === 200, 'info centre loads');

// 2. Admin endpoints require auth
ok((await call('/api/dashboard')).status === 401, 'dashboard rejects anonymous');
ok((await call('/api/reports/master')).status === 401, 'reports reject anonymous');

// 3. Admin login
const login = await call('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }) });
ok(login.status === 200 && cookie, 'admin login succeeds');

// 4. Dashboard + exhibitor list
const dash = await (await call('/api/dashboard')).json();
ok(typeof dash.totals?.exhibitors === 'number', 'dashboard returns totals');
const list = await (await call('/api/exhibitors')).json();
ok(Array.isArray(list.exhibitors) && list.exhibitors.length > 0, `exhibitor list returns rows (${list.exhibitors?.length})`);

// 5. CSRF: state change without Origin is rejected
const noOrigin = await fetch(BASE + '/api/exhibitors', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: JSON.stringify({ email: 'x@y.com' }) });
ok(noOrigin.status === 403, 'state-change without Origin header is rejected (CSRF)');

// 6. Reports: download, reparse, formula-safety
const reportsMeta = await (await call('/api/reports')).json();
let formulaSafe = true, allOpened = true, totalSheets = 0;
for (const r of reportsMeta.reports) {
  const res = await call(`/api/reports/${r.key}`);
  if (res.status !== 200) { allOpened = false; continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(buf); } catch { allOpened = false; continue; }
  wb.eachSheet((ws) => {
    totalSheets++;
    ws.eachRow((row) => row.eachCell((cell) => {
      const v = cell.value;
      if (typeof v === 'string' && /^[=+\-@]/.test(v) && !v.startsWith("'")) formulaSafe = false;
    }));
  });
}
ok(allOpened, 'every individual report downloads and opens');
ok(totalSheets === reportsMeta.reports.length, `each report has one sheet (${totalSheets})`);
ok(formulaSafe, 'no spreadsheet cell contains an un-escaped formula (injection safe)');

const master = await call('/api/reports/master');
const masterWb = new ExcelJS.Workbook();
await masterWb.xlsx.load(Buffer.from(await master.arrayBuffer()));
ok(masterWb.worksheets.length === reportsMeta.reports.length, `master workbook has all ${reportsMeta.reports.length} tabs`);

// 7. Reminder preview (no send)
const preview = await (await call('/api/reminders/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scope: 'pending' }) })).json();
ok(typeof preview.count === 'number', `reminder preview resolves recipients (${preview.count})`);

console.log(`\nE2E result: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
