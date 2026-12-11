'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card, EmptyState, Field, Input, Select, Spinner } from '@/components/ui';
import { api, ApiError } from '@/lib/client';

interface Row {
  id: string; company: string; email: string; contactName: string; country: string;
  scheme: string | null; area: number; stalls: { hall: string; stall: string }[]; active: boolean;
  approval: string; payment: string; progress: { pct: number }; pendingCount: number; nextAction: string | null; allocated: boolean;
}

export default function ExhibitorsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [scheme, setScheme] = useState('');
  const [status, setStatus] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (scheme) params.set('scheme', scheme);
    if (status) params.set('status', status);
    try {
      const res = await api.get<{ exhibitors: Row[] }>(`/api/exhibitors?${params}`);
      setRows(res.exhibitors);
    } catch { /* API notification shown; retain existing list */ } finally { setLoading(false); }
  }, [q, scheme, status]);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const s = sp.get('status'); if (s) setStatus(s);
    const sc = sp.get('scheme'); if (sc) setScheme(sc);
  }, []);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold text-timber-900">Exhibitors</h1>
        <span className="text-sm text-ink-muted">{rows.length} shown</span>
      </div>

      {msg && <div className="rounded-ui bg-success-50 px-4 py-2 text-sm font-medium text-success">{msg}</div>}

      <CreateExhibitor onDone={(m) => { setMsg(m); load(); }} />
      <ImportExhibitors onDone={(m) => { setMsg(m); load(); }} />

      <Card>
        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <Input placeholder="Search company, email, contact, stall…" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select value={scheme} onChange={(e) => setScheme(e.target.value)} aria-label="Scheme"><option value="">All schemes</option><option value="Shell">Shell</option><option value="Bare">Bare</option></Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">All statuses</option><option value="pending">Has pending tasks</option><option value="complete">Complete</option><option value="unallocated">Unallocated</option><option value="inactive">Inactive</option></Select>
        </div>

        {loading ? (
          <div className="grid place-items-center py-10"><Spinner className="text-honey-600" /></div>
        ) : rows.length === 0 ? (
          <EmptyState title="No exhibitors found">Adjust your filters, or add one above.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-birch-200 text-left text-ink-muted">
                  <th className="py-2 pr-3">Company</th><th className="py-2 pr-3">Scheme</th><th className="py-2 pr-3">Stall(s)</th>
                  <th className="py-2 pr-3">Progress</th><th className="py-2 pr-3">Approval</th><th className="py-2 pr-3">Payment</th><th className="py-2">Next action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-birch-100 hover:bg-birch-50">
                    <td className="py-2 pr-3">
                      <Link href={`/admin/exhibitors/${r.id}`} className="font-medium text-honey-700 hover:underline">{r.company || r.email}</Link>
                      <div className="text-xs text-ink-muted">{r.email}{!r.active && ' · inactive'}</div>
                    </td>
                    <td className="py-2 pr-3">{r.scheme ? <Badge tone="honey">{r.scheme}</Badge> : <span className="text-ink-muted">—</span>}</td>
                    <td className="py-2 pr-3">{r.stalls.length ? r.stalls.map((s) => `${s.hall}/${s.stall}`).join(', ') : <span className="text-ink-muted">—</span>}</td>
                    <td className="py-2 pr-3"><span className="tabular-nums">{r.progress.pct}%</span>{r.pendingCount > 0 && <span className="ml-1 text-xs text-warning">({r.pendingCount} left)</span>}</td>
                    <td className="py-2 pr-3"><Badge tone={r.approval === 'Approved' ? 'success' : r.approval === 'Changes required' ? 'danger' : 'neutral'}>{r.approval}</Badge></td>
                    <td className="py-2 pr-3"><Badge tone={r.payment === 'Paid' ? 'success' : r.payment === 'Not required' ? 'neutral' : 'warning'}>{r.payment}</Badge></td>
                    <td className="py-2 text-ink-muted">{r.nextAction ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function CreateExhibitor({ onDone }: { onDone: (m: string) => void }) {
  const router = useRouter();
  const [sendInvitation, setSendInvitation] = useState(true);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [contactName, setContactName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const res = await api.post<{ created: boolean; id: string; emailStatus?: string; message?: string }>('/api/exhibitors', { email, company, contactName, sendInvitation });
      if (res.created && !sendInvitation) { router.push(`/admin/exhibitors/${res.id}`); return; }
      onDone(res.created ? `Exhibitor created. Invitation ${res.emailStatus === 'accepted' ? 'sent' : 'could not be sent (check email log)'}.` : (res.message ?? 'Already exists.'));
      setEmail(''); setCompany(''); setContactName(''); setOpen(false);
    } catch (e) { setErr(e instanceof ApiError ? e.message : 'Failed.'); } finally { setBusy(false); }
  }
  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-timber-900">Add exhibitor</h2>
        <Button variant="secondary" size="sm" onClick={() => setOpen(!open)}>{open ? 'Close' : 'New exhibitor'}</Button>
      </div>
      {open && (
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-3">
          <Field label="Email" required><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="exhibitor@company.com" /></Field>
          <Field label="Company"><Input value={company} onChange={(e) => setCompany(e.target.value)} /></Field>
          <Field label="Contact person"><Input value={contactName} onChange={(e) => setContactName(e.target.value)} /></Field>
          <div className="sm:col-span-3">
            {err && <p className="mb-2 text-sm text-danger">{err}</p>}
            <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={sendInvitation} onChange={e=>setSendInvitation(e.target.checked)} disabled={busy} /> Send invitation email</label>
            <Button type="submit" disabled={busy}>{busy ? <Spinner /> : sendInvitation ? 'Create & invite' : 'Create account'}</Button>
          </div>
        </form>
      )}
    </Card>
  );
}

interface PreviewResponse { total: number; validNew: number; existing: number; invalid: number; rows: { rowNumber: number; email?: string; company?: string; valid: boolean; issue?: string; duplicateInFile?: boolean; existing?: boolean }[] }

function ImportExhibitors({ onDone }: { onDone: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [invite, setInvite] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function doPreview() {
    if (!file) return; setBusy(true); setErr(''); setPreview(null);
    const fd = new FormData(); fd.append('file', file); fd.append('mode', 'preview');
    try { setPreview(await api.upload<PreviewResponse>('/api/exhibitors/import', fd)); }
    catch (e) { setErr(e instanceof ApiError ? e.message : 'Preview failed.'); } finally { setBusy(false); }
  }
  async function doCommit() {
    if (!file) return; setBusy(true); setErr('');
    const fd = new FormData(); fd.append('file', file); fd.append('mode', 'commit'); fd.append('invite', String(invite));
    try {
      const res = await api.upload<{ created: number; skipped: number; invited: number }>('/api/exhibitors/import', fd);
      onDone(`Imported ${res.created} new exhibitor(s); skipped ${res.skipped}; invited ${res.invited}.`);
      setFile(null); setPreview(null); setOpen(false);
    } catch (e) { setErr(e instanceof ApiError ? e.message : 'Import failed.'); } finally { setBusy(false); }
  }

  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-timber-900">Bulk import</h2>
        <div className="flex gap-2">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- API file download, not a page */}
          <a href="/api/exhibitors/import/template" className="text-sm font-medium text-honey-700 hover:underline">Download template</a>
          <Button variant="secondary" size="sm" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Import CSV/XLSX'}</Button>
        </div>
      </div>
      {open && (
        <div className="mt-4 grid gap-3">
          <input type="file" accept=".csv,.xlsx" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setPreview(null); }} className="text-sm file:mr-3 file:rounded-ui file:border-0 file:bg-timber-900 file:px-3 file:py-1.5 file:text-birch-50" />
          {err && <p className="text-sm text-danger">{err}</p>}
          <div className="flex gap-2"><Button variant="secondary" onClick={doPreview} disabled={!file || busy}>{busy && !preview ? <Spinner /> : 'Preview'}</Button></div>
          {preview && (
            <div className="rounded-ui border border-birch-200 p-3">
              <p className="text-sm">Total rows <b>{preview.total}</b> · New valid <b className="text-success">{preview.validNew}</b> · Already exist <b>{preview.existing}</b> · Invalid <b className="text-danger">{preview.invalid}</b></p>
              <div className="mt-2 max-h-56 overflow-auto">
                <table className="w-full text-xs">
                  <thead><tr className="text-left text-ink-muted"><th className="py-1 pr-2">#</th><th className="py-1 pr-2">Email</th><th className="py-1 pr-2">Company</th><th className="py-1">Status</th></tr></thead>
                  <tbody>
                    {preview.rows.map((r) => (
                      <tr key={r.rowNumber} className="border-t border-birch-100">
                        <td className="py-1 pr-2">{r.rowNumber}</td><td className="py-1 pr-2">{r.email}</td><td className="py-1 pr-2">{r.company}</td>
                        <td className="py-1">{!r.valid ? <span className="text-danger">{r.issue}</span> : r.existing ? <span className="text-ink-muted">exists</span> : r.duplicateInFile ? <span className="text-warning">dup in file</span> : <span className="text-success">new</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <label className="mt-3 flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" checked={invite} onChange={(e) => setInvite(e.target.checked)} /> Send invitation emails to new exhibitors</label>
              <Button className="mt-3" onClick={doCommit} disabled={busy || preview.validNew === 0}>{busy ? <Spinner /> : `Import ${preview.validNew} new exhibitor(s)`}</Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
