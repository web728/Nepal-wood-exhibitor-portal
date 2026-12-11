import type { ObjectId } from 'mongodb';
import type {
  BrandingOption,
  Contact,
  ExtraItem,
  Generator,
  Hotel,
  InclusionRow,
  ScheduleItem,
} from './defaults';

export type Role = 'admin' | 'exhibitor';
export type Scheme = 'Shell' | 'Bare';
export type ApprovalStatus = 'Pending' | 'Approved' | 'Changes required';
export type PaymentStatus = 'Pending' | 'Paid' | 'Not required';
export type YesNo = 'yes' | 'no' | '';

export interface UserDoc {
  _id: ObjectId;
  email: string;
  role: Role;
  passwordHash?: string; // set after exhibitor activation
  mustSetPassword?: boolean;
  temporaryExpires?: Date;
  exhibitorId?: ObjectId; // exhibitors only
  createdAt: Date;
}

export interface StallAllocation {
  hall: string;
  stall: string;
}

export interface Fabricator {
  name: string;
  company: string;
  contact: string;
  phone: string;
  email: string;
  address: string;
  onsiteManager: string;
  onsitePhone: string;
}

export interface Requirements {
  fascia: string;
  extraChoice: YesNo;
  extras: Record<string, number>; // key -> qty
  powerChoice: YesNo;
  phase: '' | 'single' | 'three';
  buildPhase?: '' | 'single' | 'three';
  showPhase?: '' | 'single' | 'three';
  powerDesignation?: string;
  powerTelephone?: string;
  powerDate?: string;
  designLink?: string;
  electricalLink?: string;
  artworkLink?: string;
  badges?: { name: string; designation: string; email: string }[];
  buildKw: number;
  showKw: number;
  generator: string; // generator key
  lightingConnections: number;
  fabricator: Fabricator;
  materials: string;
  heightM: number;
  designId: string; // GridFS id (layout/elevation PDF/JPEG)
  electricalId: string; // GridFS id (electrical drawing)
  brandChoice: YesNo;
  branding: Record<string, number>; // key -> qty
  artworkIds: string[]; // GridFS ids
  team: string;
  depositPaid: boolean;
  agree: boolean;
}

export interface AuditEntry {
  at: Date;
  by: string; // email or 'system'
  action: string;
  detail?: string;
}

export interface ExhibitorDoc {
  _id: ObjectId;
  email: string;
  // profile
  company: string;
  contactName: string;
  phone: string;
  address: string;
  country: string;
  website: string;
  iec: string;
  gst: string;
  pan: string;
  // allocation (admin-owned)
  scheme: Scheme | null;
  area: number; // total sqm
  stalls: StallAllocation[];
  active: boolean;
  // workflow
  r: Requirements;
  powerSettlement?: { receivedINR: number | null; refundINR: number | null; signedBy: string };
  approval: ApprovalStatus;
  payment: PaymentStatus;
  remarks: string;
  // meta
  createdAt: Date;
  updatedAt: Date;
  history: AuditEntry[];
}

export interface SessionDoc {
  passwordVersion?: string;
  _id: string; // digest of token
  userId: ObjectId;
  role: Role;
  expires: Date;
}

export interface AccessLinkDoc {
  passwordVersion?: string; // snapshot digest of password hash, or empty for onboarding
  _id: string; // digest of token
  userId: ObjectId;
  expires: Date;
  createdAt: Date;
}

export interface BrandingInventoryDoc {
  _id: string; // branding option key
  capacity: number;
  reserved: number;
}

export interface EmailLogDoc {
  _id: ObjectId;
  to: string;
  subject: string;
  template: string;
  status: 'queued' | 'accepted' | 'failed';
  transport: string;
  error?: string;
  at: Date;
  batchId?: string;
}

export interface SettingsDoc {
  _id: 'global';
  event: typeof import('./defaults').EVENT;
  deadlines: typeof import('./defaults').DEADLINES;
  schedule: ScheduleItem[];
  extras: ExtraItem[];
  inclusions: InclusionRow[];
  power: typeof import('./defaults').POWER;
  generators: Generator[];
  branding: BrandingOption[];
  finance: typeof import('./defaults').FINANCE;
  rules: typeof import('./defaults').RULES;
  contacts: Contact[];
  hotels: Hotel[];
  emailTemplates: Record<string, { subject: string; body: string }>;
  reminders: { enabled: boolean; graceDays: number };
  updatedAt: Date;
}

export interface PublicUser {
  role: Role;
  email: string;
  exhibitorId?: string;
}
