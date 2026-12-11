/**
 * Seed demo exhibitors covering every workflow state. Idempotent per email.
 * Sends NO email. Prints ready-to-use exhibitor access links for testing.
 *   npm run db:seed   (loads .env.local)
 *
 * WARNING: demo data only — do not run against production.
 */
import { MongoClient, ObjectId } from 'mongodb';
import { randomBytes, createHmac } from 'node:crypto';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const dbName = process.env.MONGODB_DB || 'nepalwood_portal';
const base = (process.env.PORTAL_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const secret = process.env.SESSION_SECRET || '';
if (secret.length < 32) { console.error('SESSION_SECRET (>=32 chars) must be set to mint access links.'); process.exit(1); }

const digest = (t) => createHmac('sha256', secret).update(t).digest('hex');
const emptyR = () => ({
  fascia: '', extraChoice: '', extras: {}, powerChoice: '', phase: '', buildKw: 0, showKw: 0,
  generator: 'none', lightingConnections: 0,
  fabricator: { name: '', company: '', contact: '', phone: '', email: '', address: '', onsiteManager: '', onsitePhone: '' },
  materials: '', heightM: 0, designId: '', electricalId: '', brandChoice: '', branding: {}, artworkIds: [], team: '', depositPaid: false, agree: false,
});

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);
const users = db.collection('users');
const ex = db.collection('exhibitors');
await users.createIndex({ email: 1 }, { unique: true });
await ex.createIndex({ email: 1 }, { unique: true });

const demos = [
  { email: 'invited@himalayantimbers.example', company: 'Himalayan Timbers Pvt. Ltd.', contactName: 'Anil Shrestha', phone: '+977 9811111111', country: 'Nepal', scheme: null, area: 0, stalls: [], approval: 'Pending', payment: 'Pending', r: emptyR() },
  {
    email: 'shell@everestply.example', company: 'Everest Plywood Industries', contactName: 'Sita Gurung', phone: '+977 9822222222', country: 'Nepal',
    scheme: 'Shell', area: 18, stalls: [{ hall: 'A', stall: '12' }], approval: 'Pending', payment: 'Pending',
    r: { ...emptyR(), fascia: 'EVEREST PLYWOOD', extraChoice: 'yes', extras: { leather_chair: 4, glass_round_table: 1, tv_with_stand: 1 }, powerChoice: 'no', brandChoice: 'yes', branding: { pathway_left: 2 }, agree: true },
    mintLink: true,
  },
  { email: 'partial@sagarmathawood.example', company: 'Sagarmatha Wood Works', contactName: 'Ramesh K.C.', phone: '+977 9833333333', country: 'Nepal', scheme: 'Shell', area: 9, stalls: [{ hall: 'A', stall: '14' }], approval: 'Pending', payment: 'Pending', r: { ...emptyR(), extraChoice: 'no' } },
  {
    email: 'bare@kathmandufurnish.example', company: 'Kathmandu Furnishers', contactName: 'Bikash Thapa', phone: '+977 9844444444', country: 'Nepal',
    scheme: 'Bare', area: 36, stalls: [{ hall: 'B', stall: '3' }], approval: 'Pending', payment: 'Pending',
    r: { ...emptyR(), powerChoice: 'yes', phase: 'three', buildKw: 5, showKw: 10, generator: 'gen_20kva', fabricator: { name: 'Design Craft Studio', company: 'Design Craft', contact: 'Zoya', phone: '+91 9560406380', email: 'zoyafuturetrade@gmail.com', address: 'New Delhi', onsiteManager: 'Prakash', onsitePhone: '+977 9800000000' }, materials: 'Plywood + laminate, aluminium frame', heightM: 3, designId: '', agree: true },
    mintLink: true,
  },
  {
    email: 'approved@woodcraftindia.example', company: 'Woodcraft India Exports', contactName: 'Meena Rao', phone: '+91 9700000000', country: 'India', iec: 'IEC0099887', gst: '07AAAAA0000A1Z5',
    scheme: 'Bare', area: 45, stalls: [{ hall: 'B', stall: '7' }, { hall: 'B', stall: '8' }], approval: 'Approved', payment: 'Paid',
    r: { ...emptyR(), powerChoice: 'yes', phase: 'three', showKw: 15, generator: 'gen_30kva', fabricator: { name: 'Prime Fab', company: 'Prime Fabricators', contact: 'Sunil', phone: '+91 9811122233', email: 'prime@example.com', address: 'Delhi', onsiteManager: 'Sunil', onsitePhone: '+91 9811122233' }, materials: 'MDF, metal truss', heightM: 3.5, depositPaid: true, agree: true },
  },
];

const printed = [];
for (const d of demos) {
  const now = new Date();
  const doc = {
    email: d.email, company: d.company, contactName: d.contactName, phone: d.phone, address: '', country: d.country,
    website: '', iec: d.iec || '', gst: d.gst || '', pan: '',
    scheme: d.scheme, area: d.area, stalls: d.stalls, active: true, r: d.r,
    approval: d.approval, payment: d.payment, remarks: '', createdAt: now, updatedAt: now,
    history: [{ at: now, by: 'seed', action: 'created' }],
  };
  const up = await ex.findOneAndUpdate({ email: d.email }, { $setOnInsert: doc }, { upsert: true, returnDocument: 'after' });
  const exhibitorId = up._id;
  await users.updateOne({ email: d.email }, { $setOnInsert: { role: 'exhibitor', exhibitorId, createdAt: now } }, { upsert: true });
  const user = await users.findOne({ email: d.email });
  if (d.mintLink) {
    const token = randomBytes(32).toString('hex');
    await db.collection('accessLinks').insertOne({ _id: digest(token), userId: user._id, expires: new Date(Date.now() + 7 * 864e5), createdAt: now });
    printed.push({ company: d.company, url: `${base}/access/${token}` });
  }
}

console.log(`Seeded ${demos.length} demo exhibitors.`);
console.log('\nReady-to-use exhibitor access links (single-use, 7-day):');
printed.forEach((p) => console.log(`  ${p.company}\n    ${p.url}`));
console.log('\nOther demo accounts: use "Resend invitation" in the organizer console to generate links via SMTP.');
await client.close();
process.exit(0);
