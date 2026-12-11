import type { ExhibitorDoc, SettingsDoc } from './types';
import { inclusionsForArea, quote } from './pricing';
import { nextAction, progress, tasksFor } from './requirements';

/** Client-safe exhibitor view with derived task/quote/inclusion data. */
export function viewExhibitor(e: ExhibitorDoc, s: SettingsDoc, opts: { admin: boolean } = { admin: false }) {
  const tasks = tasksFor(e, s);
  const q = quote(e.r, s);
  const inclusions = e.scheme === 'Shell' ? inclusionsForArea(e.area, s.inclusions) : null;
  return {
    id: String(e._id),
    email: e.email,
    company: e.company,
    contactName: e.contactName,
    phone: e.phone,
    address: e.address,
    country: e.country,
    website: e.website,
    iec: e.iec,
    gst: e.gst,
    pan: e.pan,
    scheme: e.scheme,
    area: e.area,
    stalls: e.stalls ?? [],
    active: e.active,
    r: e.r,
    approval: e.approval,
    payment: e.payment,
    remarks: e.remarks,
    tasks,
    progress: progress(e, s),
    nextAction: nextAction(e, s),
    quote: q,
    inclusions,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    ...(opts.admin ? { history: (e.history ?? []).slice(-50), powerSettlement: e.powerSettlement } : {}),
  };
}

export type ExhibitorView = ReturnType<typeof viewExhibitor>;
