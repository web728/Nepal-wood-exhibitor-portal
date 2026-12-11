'use client';

import { useEffect, useState } from 'react';
import { Badge, Button, Card, Field, Input, Select, Spinner, Textarea } from '@/components/ui';
import { api, ApiError } from '@/lib/client';

interface Preview { count: number; recipients: { id: string; email: string; company: string; pending: string[] }[]; sampleSubject: string; sampleBody: string }
interface EmailLog { logs: { id: string; to: string; subject: string; template: string; status: string; transport: string; error?: string; at: string; batchId?: string }[]; failedCount: number }

export default function RemindersPage() {
  const [scope, setScope] = useState('pending');
  const [kind, setKind] = useState('reminder');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [log, setLog] = useState<EmailLog | null>(null);

  const loadLog = () => api.get<EmailLog>('/api/emails').then(setLog).catch(() => undefined);
  useEffect(() => { void loadLog(); }, []);

  async function doPreview() {
    setBusy(true); setErr(''); setMsg('');
    try {
      const res = await api.post<Preview>('/api/reminders/preview', { scope, kind });
      setPreview(res);
      if (!subject) setSubject(res.sampleSubject);
      if (!body) setBody(res.sampleBody);
    } catch (e) { setErr(e instanceof ApiError ? e.message : 'Preview failed.'); } finally { setBusy(false); }
  }
  async function doSend() {
    if (!preview) return;
    setBusy(true); setErr(''); setMsg('');
    try {
      const res = await api.post<{ total: number; accepted: number; failed: number; transport: string }>('/api/reminders/send', { scope, kind, subject, body, message: body });
      setMsg(`Sent via ${res.transport}: ${res.accepted} accepted, ${res.failed} failed of ${res.total}.`);
      setPreview(null); await loadLog();
    } catch (e) { setErr(e instanceof ApiError ? e.message : 'Send failed.'); } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-5">
      <h1 className="font-display text-2xl font-bold text-timber-900">Reminders & email</h1>

      <Card>
        <h2 className="font-display text-lg font-semibold text-timber-900">Compose a campaign</h2>
        <p className="mt-1 text-sm text-ink-muted">Preview recipients before sending.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Audience"><Select value={scope} onChange={(e) => {setScope(e.target.value);setPreview(null);setSubject('');setBody('');}}><option value="pending">Everyone with pending tasks</option><option value="all">All active exhibitors</option><option value="unallocated">Unallocated only</option></Select></Field>
          <Field label="Template"><Select value={kind} onChange={(e) => {setKind(e.target.value);setPreview(null);setSubject('');setBody('');}}><option value="reminder">Pending-tasks reminder</option><option value="renewal">Password reset link</option><option value="announcement">Announcement</option></Select></Field>
        </div>
        <Field label="Subject" htmlFor="subj"><Input id="subj" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="(template default)" /></Field>
        <Field label="Body" hint="Placeholders: {{contact}} {{company}} {{pending}} {{link}} {{formsDeadline}} {{message}}" htmlFor="body"><Textarea id="body" rows={6} value={body} onChange={(e) => setBody(e.target.value)} placeholder="(template default)" /></Field>
        {err && <p className="text-sm text-danger">{err}</p>}
        {msg && <p className="text-sm text-success">{msg}</p>}
        <div className="mt-3 flex gap-2">
          <Button variant="secondary" onClick={doPreview} disabled={busy}>{busy && !preview ? <Spinner /> : 'Preview recipients'}</Button>
          {preview && <Button onClick={doSend} disabled={busy || preview.count === 0}>{busy ? <Spinner /> : `Send to ${preview.count}`}</Button>}
        </div>
      </Card>

      {preview && (
        <Card>
          <h2 className="font-display text-lg font-semibold text-timber-900">Preview — {preview.count} recipient(s)</h2>
          <div className="mt-3 max-h-72 overflow-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-ink-muted"><th className="py-1 pr-2">Company</th><th className="py-1 pr-2">Email</th><th className="py-1">Outstanding</th></tr></thead>
              <tbody>
                {preview.recipients.map((r) => (
                  <tr key={r.id} className="border-t border-birch-100"><td className="py-1 pr-2">{r.company}</td><td className="py-1 pr-2">{r.email}</td><td className="py-1 text-ink-muted">{r.pending.join(', ') || '—'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-timber-900">Delivery log</h2>
          {log && <Badge tone={log.failedCount ? 'danger' : 'success'}>{log.failedCount} failed</Badge>}
        </div>
        {!log ? <Spinner className="mt-3 text-honey-600" /> : log.logs.length === 0 ? <p className="mt-3 text-sm text-ink-muted">No emails sent yet.</p> : (
          <div className="mt-3 max-h-80 overflow-auto">
            <table className="w-full text-xs">
              <thead><tr className="text-left text-ink-muted"><th className="py-1 pr-2">When</th><th className="py-1 pr-2">To</th><th className="py-1 pr-2">Template</th><th className="py-1 pr-2">Status</th><th className="py-1">Transport</th></tr></thead>
              <tbody>
                {log.logs.map((l) => (
                  <tr key={l.id} className="border-t border-birch-100"><td className="py-1 pr-2">{new Date(l.at).toLocaleString()}</td><td className="py-1 pr-2">{l.to}</td><td className="py-1 pr-2">{l.template}</td><td className="py-1 pr-2"><span className={l.transport === 'outbox' ? 'text-ink-muted' : l.status === 'failed' ? 'text-danger' : 'text-success'}>{l.transport === 'outbox' ? 'Legacy · not sent' : l.status}</span>{l.error && <div className="max-w-xs break-words text-danger">{l.error}</div>}</td><td className="py-1">{l.transport}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-ink-muted">“Accepted” means the transport accepted the message for delivery; it does not confirm the recipient received it.</p>
      </Card>
    </div>
  );
}
