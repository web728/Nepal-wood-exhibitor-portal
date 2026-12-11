import type { ExhibitorDoc, Requirements, SettingsDoc } from './types';

export const EMPTY_REQUIREMENTS: Requirements = {
  fascia: '',
  extraChoice: '',
  extras: {},
  powerChoice: '',
  phase: '',
  buildKw: 0,
  showKw: 0,
  generator: 'none',
  lightingConnections: 0,
  fabricator: { name: '', company: '', contact: '', phone: '', email: '', address: '', onsiteManager: '', onsitePhone: '' },
  materials: '',
  heightM: 0,
  designId: '',
  electricalId: '',
  brandChoice: '',
  branding: {},
  artworkIds: [],
  team: '',
  depositPaid: false,
  agree: false,
};

export interface TaskState {
  key: string;
  label: string;
  done: boolean;
  blocked?: boolean; // waiting on organizer (e.g. allocation, approval)
  optional?: boolean;
}

/**
 * Compute the exhibitor's checklist. Steps are conditional on allocation and
 * scheme so an exhibitor only ever sees relevant tasks.
 */
export function tasksFor(e: ExhibitorDoc, s: SettingsDoc): TaskState[] {
  const r = e.r ?? EMPTY_REQUIREMENTS;
  const tasks: TaskState[] = [];
  const profileDone = Boolean(e.company && e.contactName && e.phone && e.country);
  tasks.push({ key: 'profile', label: 'Company profile', done: profileDone });

  const allocated = Boolean(e.scheme && e.stalls?.length);
  tasks.push({ key: 'allocation', label: 'Stall allocation', done: allocated, blocked: !allocated });

  // Everything below is gated on allocation.
  if (!allocated) return tasks;

  if (e.scheme === 'Shell') {
    tasks.push({ key: 'fascia', label: 'Fascia name', done: Boolean(r.fascia?.trim()) });
  }

  const extrasChosen = r.extraChoice === 'no' || (r.extraChoice === 'yes' && Object.values(r.extras ?? {}).some((v) => Number(v) > 0));
  tasks.push({ key: 'extras', label: 'Extra requirements', done: extrasChosen });

  // Power: Bare must address power; Shell may opt out.
  const powerYes = r.powerChoice === 'yes';
  const powerDone = powerYes
    ? (Number(r.buildKw) <= 0 || Boolean(r.buildPhase ?? r.phase)) && (Number(r.showKw) <= 0 || Boolean(r.showPhase ?? r.phase)) && (Number(r.showKw) > 0 || Number(r.buildKw) > 0 || Boolean(r.generator && r.generator !== 'none'))
    : r.powerChoice === 'no';
  tasks.push({ key: 'power', label: 'Power requirement', done: powerDone });

  if (e.scheme === 'Bare') {
    const designFilled = Boolean(r.fabricator?.name && r.fabricator?.phone && r.fabricator?.onsiteManager && (r.designId || r.designLink));
    tasks.push({ key: 'design', label: 'Stall design submission', done: designFilled });
    if (designFilled) {
      tasks.push({ key: 'approval', label: 'Design approval', done: e.approval === 'Approved', blocked: e.approval !== 'Approved' });
    }
    const depositRequired = (s.finance.securityDepositNPR ?? 0) > 0;
    if (depositRequired) {
      tasks.push({ key: 'deposit', label: 'Security deposit', done: Boolean(r.depositPaid), blocked: !r.depositPaid });
    }
  }

  const brandingChosen = r.brandChoice === 'no' || (r.brandChoice === 'yes' && Object.values(r.branding ?? {}).some((v) => Number(v) > 0));
  tasks.push({ key: 'branding', label: 'Branding (optional add-ons)', done: brandingChosen, optional: true });

  tasks.push({ key: 'agree', label: 'Accept exhibitor guidelines', done: Boolean(r.agree) });

  return tasks;
}

export function pendingTasks(e: ExhibitorDoc, s: SettingsDoc): TaskState[] {
  return tasksFor(e, s).filter((t) => !t.done);
}

export function progress(e: ExhibitorDoc, s: SettingsDoc): { done: number; total: number; pct: number } {
  const all = tasksFor(e, s);
  const done = all.filter((t) => t.done).length;
  const total = all.length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

export function nextAction(e: ExhibitorDoc, s: SettingsDoc): TaskState | null {
  const pending = pendingTasks(e, s);
  // Prefer an actionable (non-blocked) task first.
  return pending.find((t) => !t.blocked) ?? pending[0] ?? null;
}
