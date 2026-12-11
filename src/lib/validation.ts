import { z } from 'zod';
import { isDriveLink } from './drive-links';

const str = (max: number) => z.string().trim().max(max);
const qty = z.coerce.number().int().min(0).max(100000);
const kw = z.coerce.number().min(0).max(100000);

export const emailSchema = z.string().trim().toLowerCase().email().max(200);

export const exhibitorCreateSchema = z.object({
  email: emailSchema,
  company: str(200).optional().default(''),
  contactName: str(200).optional().default(''),
  phone: str(60).optional().default(''),
  country: str(80).optional().default(''),
  address: str(400).optional().default(''),
  website: str(200).optional().default(''),
  iec: str(60).optional().default(''),
  gst: str(60).optional().default(''),
  pan: str(60).optional().default(''),
});

export const allocationSchema = z.object({
  scheme: z.enum(['Shell', 'Bare']).nullable().optional(),
  area: z.coerce.number().min(0).max(100000).optional(),
  stalls: z
    .array(z.object({ hall: str(40), stall: str(40) }))
    .max(50)
    .optional(),
  active: z.boolean().optional(),
});

export const profileSchema = z.object({
  company: str(200),
  contactName: str(200),
  phone: str(60),
  country: str(80),
  address: str(400).optional().default(''),
  website: str(200).optional().default(''),
  iec: str(60).optional().default(''),
  gst: str(60).optional().default(''),
  pan: str(60).optional().default(''),
});

// Only HTTPS Google Drive file/folder links; never fetched by the server.
export const driveLinkSchema = str(2048).refine(isDriveLink, 'Enter a valid Google Drive sharing link.');

export const requirementsSchema = z.object({
  fascia: str(30).optional().default(''),
  extraChoice: z.enum(['yes', 'no', '']).optional().default(''),
  extras: z.record(z.string(), qty).optional().default({}),
  powerChoice: z.enum(['yes', 'no', '']).optional().default(''),
  phase: z.enum(['single', 'three', '']).optional().default(''),
  buildPhase: z.enum(['single', 'three', '']).optional(),
  showPhase: z.enum(['single', 'three', '']).optional(),
  powerDesignation: str(120).optional(),
  powerTelephone: str(60).optional(),
  powerDate: str(10).regex(/^(?:\d{4}-\d{2}-\d{2})?$/).optional(),
  designLink: driveLinkSchema.optional(),
  electricalLink: driveLinkSchema.optional(),
  artworkLink: driveLinkSchema.optional(),
  badges: z.array(z.object({ name: str(120).min(1), designation: str(120), email: z.union([emailSchema, z.literal('')]) })).max(50).optional(),
  buildKw: kw.optional().default(0),
  showKw: kw.optional().default(0),
  generator: str(40).optional().default('none'),
  lightingConnections: qty.optional().default(0),
  fabricator: z
    .object({
      name: str(200),
      company: str(200),
      contact: str(200),
      phone: str(60),
      email: str(200),
      address: str(400),
      onsiteManager: str(200),
      onsitePhone: str(60),
    })
    .partial()
    .optional(),
  materials: str(2000).optional().default(''),
  heightM: z.coerce.number().min(0).max(20).optional().default(0),
  designId: str(40).optional().default(''),
  electricalId: str(40).optional().default(''),
  brandChoice: z.enum(['yes', 'no', '']).optional().default(''),
  branding: z.record(z.string(), qty).optional().default({}),
  artworkIds: z.array(str(40)).max(20).optional().default([]),
  team: str(2000).optional().default(''),
  agree: z.coerce.boolean().optional().default(false),
});

export const approvalSchema = z.object({
  approval: z.enum(['Pending', 'Approved', 'Changes required']),
  payment: z.enum(['Pending', 'Paid', 'Not required']),
  remarks: str(2000).optional().default(''),
  depositPaid: z.boolean().optional(),
  powerSettlement: z.object({ receivedINR: z.number().min(0).max(1000000000).nullable(), refundINR: z.number().min(0).max(1000000000).nullable(), signedBy: str(200) }).optional(),
});

export const reminderSchema = z.object({
  ids: z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(1000),
  kind: z.enum(['welcome', 'reminder', 'renewal', 'approval', 'announcement']).default('reminder'),
  subject: str(200).optional(),
  body: str(5000).optional(),
});

export type RequirementsInput = z.infer<typeof requirementsSchema>;
