import type {
  BrandingOption,
  ExtraItem,
  Generator,
  InclusionRow,
} from './defaults';
import type { Requirements, Scheme, SettingsDoc } from './types';

export interface LineItem {
  key: string;
  label: string;
  qty: number;
  unitPriceINR: number;
  amountINR: number;
  group: 'extras' | 'power' | 'generator' | 'branding';
}

export interface Quote {
  lines: LineItem[];
  subtotalINR: number;
  taxLabel: string;
  taxRatePct: number;
  taxINR: number;
  totalINR: number;
}

/** Inclusions included free with a shell stall of the given area. */
export function inclusionsForArea(area: number, rows: InclusionRow[]): InclusionRow | null {
  if (!area || area <= 0) return null;
  for (const row of rows) {
    if (area >= row.areaMin && area <= row.areaMax) return row;
  }
  // Area beyond the table: fall back to the largest band (do not under-provision).
  const last = rows[rows.length - 1];
  if (last && area > last.areaMax) return last;
  return null;
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Build a priced quote from requirements + settings. Idempotent and pure:
 * power ordered on Form B is never double-counted against furniture extras,
 * and generators are a single-select add-on.
 */
export function quote(r: Requirements, s: Pick<SettingsDoc, 'extras' | 'branding' | 'generators' | 'power' | 'finance'>): Quote {
  const lines: LineItem[] = [];

  // Extras (Form A)
  if (r.extraChoice === 'yes') {
    for (const item of s.extras as ExtraItem[]) {
      const qty = num(r.extras?.[item.key]);
      if (qty > 0) {
        lines.push({
          key: item.key,
          label: `${item.label}${item.measured ? ` (${item.unit})` : ''}`,
          qty,
          unitPriceINR: item.priceINR,
          amountINR: qty * item.priceINR,
          group: 'extras',
        });
      }
    }
  }

  // Power (Form B) — per KW, build-up and show counted separately.
  if (r.powerChoice === 'yes') {
    const build = num(r.buildKw);
    const show = num(r.showKw);
    if (build > 0) {
      lines.push({
        key: 'power_build',
        label: 'Temporary power — build-up days (per KW)',
        qty: build,
        unitPriceINR: s.power.buildUpPerKwINR,
        amountINR: build * s.power.buildUpPerKwINR,
        group: 'power',
      });
    }
    if (show > 0) {
      lines.push({
        key: 'power_show',
        label: 'Permanent power — show days (per KW)',
        qty: show,
        unitPriceINR: s.power.showPerKwINR,
        amountINR: show * s.power.showPerKwINR,
        group: 'power',
      });
    }
    const gen = (s.generators as Generator[]).find((g) => g.key === r.generator && g.key !== 'none');
    if (gen) {
      lines.push({
        key: gen.key,
        label: gen.label,
        qty: 1,
        unitPriceINR: gen.priceINR,
        amountINR: gen.priceINR,
        group: 'generator',
      });
    }
  }

  // Branding (Venue branding) — reservation-backed inventory.
  if (r.brandChoice === 'yes') {
    for (const opt of s.branding as BrandingOption[]) {
      const qty = num(r.branding?.[opt.key]);
      if (qty > 0) {
        lines.push({
          key: opt.key,
          label: `Branding — ${opt.label}`,
          qty,
          unitPriceINR: opt.priceINR,
          amountINR: qty * opt.priceINR,
          group: 'branding',
        });
      }
    }
  }

  const subtotalINR = lines.reduce((sum, l) => sum + l.amountINR, 0);
  const taxRatePct = s.finance.taxRatePct ?? 0;
  const taxINR = Math.round((subtotalINR * taxRatePct) / 100);
  return {
    lines,
    subtotalINR,
    taxLabel: s.finance.taxLabel ?? 'Tax',
    taxRatePct,
    taxINR,
    totalINR: subtotalINR + taxINR,
  };
}

export function formatINR(n: number): string {
  return `₹${(n || 0).toLocaleString('en-IN')}`;
}

/** Whether a scheme requires the Form C design workflow. */
export function needsDesign(scheme: Scheme | null): boolean {
  return scheme === 'Bare';
}
