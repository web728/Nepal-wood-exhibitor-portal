'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, EmptyState, Spinner, StatTile } from '@/components/ui';
import { api } from '@/lib/client';

interface Dashboard {
  totals: { exhibitors: number; active: number; allocated: number; unallocated: number };
  actions: { pendingApprovals: { id: string; company: string }[]; changesRequired: number; paymentsPending: number; withPending: number; failedEmails: number };
  deadlines: { formsDeadline: string; brandingArtwork: string; additionalItems: string };
  event: { name: string; year: number; datesLabel: string };
  branding: { key: string; capacity: number; reserved: number; available: number }[];
  recent: { id: string; company: string; approval: string; updatedAt: string }[];
}

export default function AdminDashboard() {
  const [d, setD] = useState<Dashboard | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get<Dashboard>('/api/dashboard').then(setD).catch((e) => setErr(e.message)); }, []);
  if (err) return <Card className="text-danger">{err}</Card>;
  if (!d) return <div className="grid place-items-center py-20"><Spinner className="text-honey-600" /></div>;

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-timber-900">Dashboard</h1>
        <p className="text-sm text-ink-soft">{d.event.name} {d.event.year} · {d.event.datesLabel}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Exhibitors" value={d.totals.exhibitors} hint={`${d.totals.active} active`} />
        <StatTile label="Allocated" value={d.totals.allocated} hint={`${d.totals.unallocated} awaiting`} tone={d.totals.unallocated ? 'warning' : 'success'} />
        <StatTile label="Pending approvals" value={d.actions.pendingApprovals.length} tone={d.actions.pendingApprovals.length ? 'warning' : 'neutral'} />
        <StatTile label="Failed emails" value={d.actions.failedEmails} tone={d.actions.failedEmails ? 'danger' : 'success'} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg font-semibold text-timber-900">Needs your attention</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <ActionRow label="Design approvals pending" count={d.actions.pendingApprovals.length} href="/admin/exhibitors?status=pending" />
            <ActionRow label="Changes requested (awaiting resubmission)" count={d.actions.changesRequired} href="/admin/exhibitors" />
            <ActionRow label="Payments pending" count={d.actions.paymentsPending} href="/admin/exhibitors" />
            <ActionRow label="Exhibitors with outstanding tasks" count={d.actions.withPending} href="/admin/exhibitors?status=pending" />
            <ActionRow label="Stalls awaiting allocation" count={d.totals.unallocated} href="/admin/exhibitors?status=unallocated" />
            <ActionRow label="Failed email sends" count={d.actions.failedEmails} href="/admin/reminders" />
          </ul>
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold text-timber-900">Approvals queue</h2>
          {d.actions.pendingApprovals.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No designs awaiting approval.</p>
          ) : (
            <ul className="mt-3 space-y-1.5 text-sm">
              {d.actions.pendingApprovals.slice(0, 8).map((a) => (
                <li key={a.id}><Link href={`/admin/exhibitors/${a.id}`} className="font-medium text-honey-700 hover:underline">{a.company}</Link></li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold text-timber-900">Key deadlines</h2>
          <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
            <li className="flex justify-between"><span>Forms (A/B/C)</span><b>{d.deadlines.formsDeadline}</b></li>
            <li className="flex justify-between"><span>Branding artwork</span><b>{d.deadlines.brandingArtwork}</b></li>
            <li className="flex justify-between"><span>Additional items</span><b>{d.deadlines.additionalItems}</b></li>
          </ul>
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold text-timber-900">Branding inventory</h2>
          <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
            {d.branding.map((b) => (
              <li key={b.key} className="flex justify-between"><span className="capitalize">{b.key.replace(/_/g, ' ')}</span><b>{b.available} / {b.capacity} left</b></li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-lg font-semibold text-timber-900">Recent activity</h2>
        {d.recent.length === 0 ? <EmptyState title="No exhibitors yet">Create your first exhibitor from the Exhibitors tab.</EmptyState> : (
          <ul className="mt-3 divide-y divide-birch-100 text-sm">
            {d.recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2">
                <Link href={`/admin/exhibitors/${r.id}`} className="font-medium text-honey-700 hover:underline">{r.company}</Link>
                <span className="text-ink-muted">{r.approval} · {new Date(r.updatedAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function ActionRow({ label, count, href }: { label: string; count: number; href: string }) {
  return (
    <li className="flex items-center justify-between">
      <Link href={href} className="text-ink-soft hover:text-honey-700">{label}</Link>
      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${count ? 'bg-honey-100 text-honey-800' : 'bg-birch-200 text-ink-muted'}`}>{count}</span>
    </li>
  );
}
