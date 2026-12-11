/**
 * Scheduled reminder runner (for cron / Task Scheduler).
 *   npm run reminders:run   (loads .env.local)
 *
 * Idempotent: an exhibitor is not reminded again within `reminders.graceDays`.
 * Personalizes each message with the exhibitor's own outstanding, actionable
 * tasks. Uses authenticated Gmail SMTP. Never exposes recipients to each other.
 *
 * Schedule examples:
 *   Linux cron (daily 09:00 Kathmandu):  0 9 * * *  cd /app && npm run reminders:run
 *   Windows Task Scheduler: program "npm", args "run reminders:run", start-in the app folder.
 */
import { MongoClient, ObjectId } from 'mongodb';
import { randomBytes, createHmac } from 'node:crypto';
import nodemailer from 'nodemailer';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const dbName = process.env.MONGODB_DB || 'nepalwood_portal';
const base = (process.env.PORTAL_BASE_URL || process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
const secret = process.env.SESSION_SECRET || '';
const transport = 'smtp';
const smtpUser = process.env.SMTP_USER || process.env.GMAIL_SENDER || process.env.GMAIL_USER || process.env.GMAIL_EMAIL;
const from = process.env.EMAIL_FROM || `Nepal Wood Expo <${smtpUser}>`;
const smtpPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g, '');
if (!smtpUser || !smtpPass) throw new Error('Configure Gmail SMTP credentials.');
if (secret.length < 32) { console.error('SESSION_SECRET (>=32 chars) required.'); process.exit(1); }

const digest = (t) => createHmac('sha256', secret).update(t).digest('hex');

/** Actionable (non-blocked) pending tasks for an exhibitor. Mirrors src/lib/requirements.ts. */
function actionablePending(e) {
  const r = e.r || {};
  if (!(e.scheme && e.stalls && e.stalls.length)) return []; // allocation is the organizer's task
  const p = [];
  if (!(e.company && e.contactName && e.phone && e.country)) p.push('Company profile');
  if (e.scheme === 'Shell' && !(r.fascia || '').trim()) p.push('Fascia name');
  const extrasOk = r.extraChoice === 'no' || (r.extraChoice === 'yes' && Object.values(r.extras || {}).some((v) => Number(v) > 0));
  if (!extrasOk) p.push('Extra requirements');
  const powerOk = r.powerChoice === 'yes' ? (r.phase && (Number(r.showKw) > 0 || Number(r.buildKw) > 0 || (r.generator && r.generator !== 'none'))) : r.powerChoice === 'no';
  if (!powerOk) p.push('Power requirement');
  if (e.scheme === 'Bare') {
    const designOk = r.fabricator && r.fabricator.name && r.fabricator.phone && r.fabricator.onsiteManager && r.designId;
    if (!designOk) p.push('Stall design submission');
  }
  const brandOk = r.brandChoice === 'no' || (r.brandChoice === 'yes' && Object.values(r.branding || {}).some((v) => Number(v) > 0));
  if (!brandOk) p.push('Branding selection');
  if (!r.agree) p.push('Accept exhibitor guidelines');
  return p;
}

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);
const settings = (await db.collection('settings').findOne({ _id: 'global' })) || {};
const graceDays = settings?.reminders?.graceDays ?? 3;
const enabled = settings?.reminders?.enabled !== false;
if (!enabled) { console.log('Reminders are disabled in Settings. Nothing sent.'); await client.close(); process.exit(0); }

const deadline = settings?.deadlines?.formsDeadline || '';
const eventName = settings?.event ? `${settings.event.name} ${settings.event.year}` : 'Nepal Wood Expo';
const since = new Date(Date.now() - graceDays * 864e5);
const batchId = new ObjectId().toHexString();

const smtp = nodemailer.createTransport({ host: process.env.SMTP_HOST || 'smtp.gmail.com', port: Number(process.env.SMTP_PORT || 465), secure: (process.env.SMTP_SECURE || String(Number(process.env.SMTP_PORT || 465) === 465)) === 'true', auth: { user: smtpUser, pass: smtpPass }, pool: true, connectionTimeout: 10000, socketTimeout: 30000 });

const exhibitors = await db.collection('exhibitors').find({ active: true }).toArray();
let sent = 0, skipped = 0, failed = 0;
for (const e of exhibitors) {
  const pending = actionablePending(e);
  if (!pending.length) { skipped++; continue; }
  if (e.lastReminderAt && new Date(e.lastReminderAt) > since) { skipped++; continue; } // idempotency window
  const user = await db.collection('users').findOne({ exhibitorId: e._id, role: 'exhibitor' });
  if (!user) { skipped++; continue; }
  const token = randomBytes(32).toString('hex');
  if (!user.passwordHash) await db.collection('accessLinks').insertOne({ _id: digest(token), userId: user._id, expires: new Date(Date.now() + 7 * 864e5), createdAt: new Date() });
  const link = user.passwordHash ? `${base}/sign-in` : `${base}/access/${token}`;
  const subject = `Action needed: complete your ${eventName} exhibitor tasks`;
  const body = `Dear ${e.contactName || 'Exhibitor'},\n\nOutstanding items for ${e.company || e.email}${deadline ? ` (deadline ${deadline})` : ''}:\n${pending.map((t) => `  • ${t}`).join('\n')}\n\nOpen your portal: ${link}\n\nNepal Wood Expo Team`;
  const log = { to: e.email, subject, template: 'reminder', transport, at: new Date(), batchId };
  try {
    const info = await smtp.sendMail({ from, to: e.email, subject, text: body });
    if (!info.accepted?.length) throw new Error('SMTP rejected recipient');
    await db.collection('emailLog').insertOne({ ...log, status: 'accepted' });
    await db.collection('exhibitors').updateOne({ _id: e._id }, { $set: { lastReminderAt: new Date() } });
    sent++;
  } catch (err) {
    await db.collection('emailLog').insertOne({ ...log, status: 'failed', error: String(err) });
    failed++;
  }
}

console.log(`Reminders: sent=${sent} skipped=${skipped} failed=${failed} (transport=${transport}, graceDays=${graceDays})`);
smtp.close();
await client.close();
process.exit(0);
