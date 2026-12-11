import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

const btnBase = 'inline-flex items-center justify-center gap-2 rounded-ui font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-600 disabled:cursor-not-allowed disabled:opacity-55';
const btnSizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2 text-sm', lg: 'px-5 py-2.5 text-base' };
const btnVariants = {
  primary: 'bg-honey-600 text-white hover:bg-honey-700',
  secondary: 'border border-birch-300 bg-white text-ink hover:bg-birch-100',
  ghost: 'text-ink-soft hover:bg-birch-100',
  danger: 'bg-danger text-white hover:bg-[#9a1d13]',
  pine: 'bg-pine-600 text-white hover:bg-pine-700',
};

type BtnVariant = keyof typeof btnVariants;
type BtnSize = keyof typeof btnSizes;

export function Button({ variant = 'primary', size = 'md', className, ...props }: ComponentProps<'button'> & { variant?: BtnVariant; size?: BtnSize }) {
  return <button type="button" className={cn(btnBase, btnVariants[variant], btnSizes[size], className)} {...props} />;
}

export function LinkButton({ variant = 'primary', size = 'md', className, ...props }: ComponentProps<typeof Link> & { variant?: BtnVariant; size?: BtnSize }) {
  return <Link className={cn(btnBase, btnVariants[variant], btnSizes[size], className)} {...props} />;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('nw-card p-5', className)}>{children}</div>;
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'honey'; children: ReactNode }) {
  const tones = {
    neutral: 'bg-birch-200 text-ink-soft',
    success: 'bg-success-50 text-success',
    warning: 'bg-warning-50 text-warning',
    danger: 'bg-danger-50 text-danger',
    info: 'bg-info-50 text-info',
    honey: 'bg-honey-100 text-honey-800',
  };
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone])}>{children}</span>;
}

export function Field({ label, hint, required, error, children, htmlFor }: { label: string; hint?: string; required?: boolean; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="nw-label">
        {label} {required && <span className="text-danger">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}

export function Input(props: ComponentProps<'input'>) {
  return <input {...props} className={cn('nw-input', props.className)} />;
}
export function Select(props: ComponentProps<'select'>) {
  return <select {...props} className={cn('nw-input', props.className)} />;
}
export function Textarea(props: ComponentProps<'textarea'>) {
  return <textarea {...props} className={cn('nw-input', props.className)} />;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span className={cn('inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent', className)} aria-hidden />
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-panel border border-dashed border-birch-300 bg-birch-50 p-8 text-center">
      <p className="font-display text-base font-semibold text-ink">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-ink-muted">{children}</div>}
    </div>
  );
}

export function StatTile({ label, value, tone = 'neutral', hint }: { label: string; value: ReactNode; tone?: 'neutral' | 'warning' | 'danger' | 'success'; hint?: string }) {
  const ring = { neutral: 'border-birch-200', warning: 'border-warning/40', danger: 'border-danger/40', success: 'border-success/40' };
  return (
    <div className={cn('rounded-panel border bg-white p-4 shadow-sm', ring[tone])}>
      <div className="text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</div>
      <div className="mt-1 font-display text-2xl font-bold text-timber-900">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-ink-muted">{hint}</div>}
    </div>
  );
}

export function ProgressBar({ pct }: { pct: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-birch-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-pine-600 transition-all" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}
