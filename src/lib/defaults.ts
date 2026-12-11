/**
 * Authoritative business data for Nepal Wood 2027, extracted verbatim from the
 * six original source PDFs and shifted to the 2027 calendar per the organizer's
 * rule set. These values seed the editable `settings` document on first run so
 * the organizer can adjust any of them later (dates, rates, inclusions, tax,
 * contacts, inventory, templates) without a code change.
 *
 * SOURCE TRACEABILITY (see docs/TRACEABILITY_MATRIX.md for full mapping):
 *  - Event identity + dates .......... 12th Nepal Wood Brochure 2027
 *  - Furniture/extras price list ..... Nepal wood Form A
 *  - Shell-scheme inclusions table ... 11th Exhibitor Manual (p.5)
 *  - Power rates + generators ........ Nepal wood Form B - Power
 *  - Fabricator/design/deposit ....... Nepal wood Form C
 *  - Branding inventory + rates ...... VENUE BRANDING OPTIONS
 *  - Schedule, rules, contacts ....... 11th Exhibitor Manual
 *
 * DATE SHIFT RULE: pre-event dates keep their offset from the show OPENING
 * (2025 opening 19 Dec -> 2027 opening 28 Jan); closing-relative dates keep
 * their offset from the show CLOSING (2025 close 21 Dec -> 2027 close 31 Jan).
 * All timestamps are Asia/Kathmandu (UTC+05:45).
 */

export type Currency = 'INR' | 'USD' | 'NPR';

export interface ExtraItem {
  key: string;
  label: string;
  unit: string;
  priceINR: number;
  /** true => quantity is a measured amount (sq ft), not a simple count */
  measured?: boolean;
}

export interface BrandingOption {
  key: string;
  label: string;
  location: string;
  size: string;
  priceINR: number;
  capacity: number; // reservable inventory (concurrency-protected)
  note?: string;
}

export interface InclusionRow {
  areaMin: number;
  areaMax: number;
  spotLight100w: number;
  socket15a: number;
  receptionTables: number;
  chairs: number;
  wasteBasket: number;
  roundTable: number;
}

export interface Generator {
  key: string;
  label: string;
  priceINR: number;
  priceUSD: number;
}

export interface Contact {
  group: string;
  name: string;
  role?: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface Hotel {
  name: string;
  location?: string;
  contactName?: string;
  phone?: string;
  email?: string;
  note?: string;
}

export interface ScheduleItem {
  date: string; // ISO date (Asia/Kathmandu wall time)
  time: string;
  description: string;
  phase: 'setup' | 'show' | 'dismantle';
}

// ---------------------------------------------------------------------------
// Furniture / extra requirements — Form A (prices in INR)
// ---------------------------------------------------------------------------
export const EXTRAS: ExtraItem[] = [
  { key: 'leather_chair', label: 'Leather Chair', unit: 'each', priceINR: 500 },
  { key: 'glass_round_table', label: 'Glass Round Table', unit: 'each', priceINR: 1800 },
  { key: 'information_counter', label: 'Information Counter', unit: 'each', priceINR: 1500 },
  { key: 'shelf', label: 'Shelf', unit: 'each', priceINR: 800 },
  { key: 'brochure_rack', label: 'Folding Brochure Rack', unit: 'each', priceINR: 2000 },
  { key: 'spot_light_100w', label: '100W Spot Light', unit: 'each', priceINR: 1000 },
  { key: 'socket_5a', label: '5A Power Socket', unit: 'each', priceINR: 1000 },
  { key: 'metal_light_150w', label: '150W Metal Light', unit: 'each', priceINR: 2500 },
  { key: 'tv_with_stand', label: 'TV with Stand', unit: 'each', priceINR: 12000 },
  { key: 'flex_with_frame', label: 'Flex with Frame', unit: 'sq ft', priceINR: 90, measured: true },
];

// ---------------------------------------------------------------------------
// Shell-scheme inclusions by stall area — Exhibitor Manual
// ---------------------------------------------------------------------------
export const INCLUSIONS: InclusionRow[] = [
  { areaMin: 6, areaMax: 6, spotLight100w: 2, socket15a: 1, receptionTables: 1, chairs: 1, wasteBasket: 1, roundTable: 0 },
  { areaMin: 9, areaMax: 12, spotLight100w: 3, socket15a: 1, receptionTables: 1, chairs: 2, wasteBasket: 1, roundTable: 0 },
  { areaMin: 15, areaMax: 15, spotLight100w: 3, socket15a: 1, receptionTables: 1, chairs: 3, wasteBasket: 1, roundTable: 0 },
  { areaMin: 18, areaMax: 21, spotLight100w: 6, socket15a: 2, receptionTables: 2, chairs: 4, wasteBasket: 2, roundTable: 0 },
  { areaMin: 24, areaMax: 24, spotLight100w: 6, socket15a: 2, receptionTables: 2, chairs: 5, wasteBasket: 2, roundTable: 0 },
  { areaMin: 27, areaMax: 30, spotLight100w: 9, socket15a: 3, receptionTables: 3, chairs: 6, wasteBasket: 3, roundTable: 0 },
  { areaMin: 33, areaMax: 33, spotLight100w: 9, socket15a: 3, receptionTables: 3, chairs: 7, wasteBasket: 3, roundTable: 0 },
  { areaMin: 36, areaMax: 36, spotLight100w: 12, socket15a: 4, receptionTables: 4, chairs: 8, wasteBasket: 4, roundTable: 0 },
  { areaMin: 45, areaMax: 49, spotLight100w: 15, socket15a: 5, receptionTables: 5, chairs: 10, wasteBasket: 5, roundTable: 0 },
  { areaMin: 54, areaMax: 56, spotLight100w: 18, socket15a: 6, receptionTables: 6, chairs: 12, wasteBasket: 6, roundTable: 0 },
  { areaMin: 57, areaMax: 60, spotLight100w: 18, socket15a: 6, receptionTables: 6, chairs: 13, wasteBasket: 6, roundTable: 0 },
  { areaMin: 63, areaMax: 63, spotLight100w: 21, socket15a: 7, receptionTables: 7, chairs: 14, wasteBasket: 7, roundTable: 0 },
];

// ---------------------------------------------------------------------------
// Power — Form B (per KW). Historical 2025 rates preserved per organizer rule.
// Build-up days: 25-27 Jan 2027 (was 16-18 Dec 2025).
// Show days: 28-31 Jan 2027 (was 19-21 Dec 2025).
// ---------------------------------------------------------------------------
export const POWER = {
  buildUpPerKwINR: 2500,
  buildUpPerKwUSD: 40,
  showPerKwINR: 3500,
  showPerKwUSD: 55,
};

export const GENERATORS: Generator[] = [
  { key: 'none', label: 'No generator', priceINR: 0, priceUSD: 0 },
  { key: 'gen_15kva', label: '15 KVA Soundproof Generator (cable, panel, transport, technician, fittings, fuel)', priceINR: 15000, priceUSD: 250 },
  { key: 'gen_20kva', label: '20 KVA Soundproof Generator (cable, panel, transport, technician, fittings, fuel)', priceINR: 20000, priceUSD: 300 },
  { key: 'gen_30kva', label: '30 KVA Soundproof Generator (cable, panel, transport, technician, fittings, fuel)', priceINR: 30000, priceUSD: 350 },
];

// ---------------------------------------------------------------------------
// Branding inventory — VENUE BRANDING OPTIONS (prices in INR, 10-day artwork)
// Capacities taken from the source where stated; OR1 (title sponsor) excluded.
// ---------------------------------------------------------------------------
export const BRANDING: BrandingOption[] = [
  { key: 'main_road', label: 'Main Road Branding', location: 'Next to the exhibition hall gate, on the Main Road', size: '8 ft W × 5 ft H', priceINR: 10000, capacity: 6, note: 'OR1 is reserved for the Title Sponsor and is not available.' },
  { key: 'pathway_left', label: 'Pathway Branding (Left)', location: 'Along the path to the Exhibition Hall (left side)', size: '4 ft × 6 ft', priceINR: 4000, capacity: 45 },
  { key: 'pathway_right', label: 'Pathway Branding (Right)', location: 'Along the path to the Exhibition Hall (right side)', size: '8 ft (right side)', priceINR: 8000, capacity: 10 },
  { key: 'tree_branding', label: 'Tree Branding', location: 'Between hangars', size: '6 ft W × 4 ft H × 4 pieces per tree', priceINR: 12000, capacity: 20 },
  { key: 'triangular_standee', label: 'Triangular Standee', location: 'Strategic spots in the outer area and along the path to the main hall', size: 'Two-sided standee', priceINR: 5000, capacity: 30 },
];

// ---------------------------------------------------------------------------
// Event identity + key dates (Asia/Kathmandu) — Brochure + Manual, shifted
// ---------------------------------------------------------------------------
export const EVENT = {
  name: 'Nepal Wood International Expo',
  edition: '12th Edition',
  year: 2027,
  tagline: 'Plywood · Laminates · Woodworking Machinery · Furniture & Production Technology · Furnishing · Tools · Raw Materials',
  openDate: '2027-01-28',
  closeDate: '2027-01-31',
  datesLabel: '28–31 January 2027',
  showHours: '11:00 AM – 6:00 PM',
  venue: 'Bhrikuti Mandap Exhibition Hall, Kathmandu, Nepal',
  city: 'Kathmandu, Nepal',
  timezone: 'Asia/Kathmandu',
  organizers: ['Futurex Trade Fair and Events Pvt. Ltd.', 'Media Space Solutions (MSS)'],
  website: 'www.nepalwood.com.np',
  concurrentEvents: ['Nepal Furniture International Expo', 'Nepal Home Textile Expo', 'Nepal Paints & Coating Expo'],
};

// Key deadlines (editable). Kathmandu wall-clock.
export const DEADLINES = {
  formsDeadline: '2027-01-14', // Form A/B/C return (was 5 Dec 2025, -14 days)
  brandingArtwork: '2027-01-18', // 10 days before opening
  additionalItems: '2027-01-21', // 7 days before opening
};

export const SCHEDULE: ScheduleItem[] = [
  { date: '2027-01-25', time: '08:00 PM onwards', description: 'Bare Scheme space ready for stall construction; machinery placement begins', phase: 'setup' },
  { date: '2027-01-27', time: '10:00 AM onwards', description: 'Shell Scheme stall setup and possession', phase: 'setup' },
  { date: '2027-01-27', time: '05:00 PM onwards', description: 'Distribution of chairs, counters, waste bins and pre-ordered extra requirements', phase: 'setup' },
  { date: '2027-01-27', time: '06:00 PM – 09:00 PM', description: 'Power supplied to all stalls for testing of equipment & machinery', phase: 'setup' },
  { date: '2027-01-27', time: '11:55 PM', description: 'All stalls must be fully set up; all interior work completed', phase: 'setup' },
  { date: '2027-01-28', time: '11:00 AM – 6:00 PM', description: 'Exhibition open — Day 1', phase: 'show' },
  { date: '2027-01-29', time: '11:00 AM – 6:00 PM', description: 'Exhibition open — Day 2', phase: 'show' },
  { date: '2027-01-30', time: '11:00 AM – 6:00 PM', description: 'Exhibition open — Day 3', phase: 'show' },
  { date: '2027-01-31', time: '11:00 AM – 6:00 PM', description: 'Exhibition open — Day 4', phase: 'show' },
  { date: '2027-01-31', time: '06:00 PM onwards', description: 'Removal and packing of samples and display materials', phase: 'dismantle' },
  { date: '2027-01-31', time: '06:30 PM – 11:30 PM', description: 'Stall dismantling; freight removal by 11:30 PM', phase: 'dismantle' },
];

// ---------------------------------------------------------------------------
// Tax / currency / deposit — see documented ambiguities below.
// ---------------------------------------------------------------------------
export const FINANCE = {
  baseCurrency: 'INR' as Currency,
  usdPerInr: 0, // 0 => USD shown only where the source lists an explicit USD rate
  taxRatePct: 15, // Form B: "15% service tax (applicable as per government laws)"
  taxLabel: 'Service tax',
  securityDepositNPR: 0, // Form C leaves the amount blank -> organizer must set it
  securityDepositNote: 'Form C requires a refundable security deposit (NPR) before the expo to receive stall possession; the source form leaves the amount blank. Set this value in Settings.',
  bank: {
    name: 'Axis Bank Ltd.',
    accountName: 'FUTUREX TRADE FAIR AND EVENTS PVT. LTD',
    accountNo: '911020049540908',
    branch: 'Anna Salai Branch, Chennai-600002, India',
    ifsc: 'UTIB0000168',
    swift: 'AXISINBB168',
  },
};

// ---------------------------------------------------------------------------
// Stall rules — NOTE the height conflict (documented ambiguity).
// ---------------------------------------------------------------------------
export const RULES = {
  fasciaMaxChars: 30,
  maxHeightMeters: 3, // Manual: "maximum permitted height for stalls is 3 metres"
  heightNote:
    'Height conflict in sources: the Exhibitor Manual states a maximum stall height of 3 metres, while Form C states structures may go up to 4 metres. The portal defaults to 3 m (the stricter, safety-oriented rule) and keeps it editable in Settings pending organizer confirmation.',
  hangingStructuresAllowed: false, // Form C: "Hanging structures are not allowed"
  noiseLimitDb: 85,
};

// ---------------------------------------------------------------------------
// Contacts (NOT independently verified — editable). Manual + Brochure.
// ---------------------------------------------------------------------------
export const CONTACTS: Contact[] = [
  { group: 'Organizing Team', name: 'Ms. Jagriti Pandey', role: 'Exhibitor coordination (Forms A/B/C)', phone: '+91 88512 28446', email: 'jagriti@futurextrade.com' },
  { group: 'Organizing Team', name: 'Mr. Namit Gupta', role: 'Organizer', phone: '+91 98108 55697', email: 'namit@futurextrade.com' },
  { group: 'Organizing Team', name: 'Mr. Srijal Bhattarai', role: 'Media Space Solutions', phone: '+977 9801171141', email: 'srijal.bhattarai@mss.com.np' },
  { group: 'Organizing Team', name: 'Mr. Shourabh Rajouria', role: 'Media Space Solutions', phone: '+977 9851067384', email: 'shourabh.rajouria@mss.com.np' },
  { group: 'Stall Design & Fabrication', name: 'Ms. Zoya', role: 'Design & fabrication support', phone: '+91 95604 06380', email: 'zoyafuturetrade@gmail.com', address: 'E-52, First Floor, Kalkaji, New Delhi - 110019' },
  { group: 'Logistics & Freight', name: 'Mr. Anurag (Swift International)', role: 'Official logistics partner — customs, storage, on-site delivery', phone: '+91 85868 77929, +91 88513 29476', email: 'anurag@swiftinternationalcompany.com' },
  { group: 'Travel', name: 'Mr. Pradeep (GSA Travels)', role: 'Travel & local transport', phone: '+91 98712 59889, +91 9953910048', email: 'pradeep@gsatravels.com', address: '109, 1st Floor, Antriksh Bhawan, K.G. Marg, New Delhi - 110001' },
  { group: 'Emergency (On-site)', name: 'On-site Emergency Desk', role: 'First aid & emergencies', phone: '+91 9810855697, +977 9801171141' },
];

export const HOTELS: Hotel[] = [
  { name: 'Royal Singi Hotel', location: 'Lal Durbar, Kamaladi, Kathmandu', contactName: 'Ms. Poonam Malla Thapa (Sales Manager)', phone: '+977 9851273613', email: 'eventsales@royalsingi.com', note: 'Special rates on request — mention Nepal Wood Expo.' },
  { name: 'Hotel Barahi Kathmandu', location: 'Kantipath Chowk, Kathmandu', contactName: 'Ms. Ojoshwi Kakshapati (Asst. Sales Manager)', phone: '+977 9851346873', email: 'sales@barahikathmandu.com', note: 'Special rates on request — mention Nepal Wood Expo.' },
  { name: 'Hotel Crystal Pashupati', location: 'Gaushala, Kathmandu', contactName: 'Mr. Roshan Suwal (Sales Director)', phone: '+977 9767649422', email: 'marketing@crystalpashupati.com', note: 'Special rates on request — mention Nepal Wood Expo.' },
];

// ---------------------------------------------------------------------------
// Documented business ambiguities (surfaced in the admin UI + docs).
// ---------------------------------------------------------------------------
export const AMBIGUITIES = [
  {
    topic: 'Maximum stall height',
    detail: 'Exhibitor Manual says 3 m; Form C says up to 4 m.',
    resolution: 'Defaulted to 3 m (stricter). Editable in Settings. Needs organizer confirmation.',
  },
  {
    topic: 'Security deposit amount',
    detail: 'Form C requires a refundable NPR deposit before the expo but leaves the amount blank.',
    resolution: 'Defaulted to 0 (not enforced). Organizer must set the amount in Settings.',
  },
  {
    topic: 'Service tax rate/label',
    detail: 'Form B states 15% "service tax"; Nepal commonly applies 13% VAT. Form B is INR-denominated with an Indian bank account.',
    resolution: 'Defaulted to 15% as printed. Rate and label editable in Settings.',
  },
  {
    topic: 'Show duration vs power pricing',
    detail: 'The 2027 show runs 4 days (28–31 Jan); 2025 ran 3 days. Form B power rates were quoted as a flat per-KW charge "(3 days)".',
    resolution: 'Historical flat per-KW rate preserved for the show period. Rate editable in Settings.',
  },
  {
    topic: 'Historical contacts & hotel availability',
    detail: 'Contacts, phone numbers and hotel rates are from the 2025 manual and are not independently verified.',
    resolution: 'All contacts and hotels are editable in Settings.',
  },
];
