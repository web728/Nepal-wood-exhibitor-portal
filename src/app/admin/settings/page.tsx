'use client';

import { useEffect, useState } from 'react';
import { Button, Card, Field, Input, Spinner, Textarea } from '@/components/ui';
import { api, ApiError } from '@/lib/client';

type Settings = any;

export default function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [err, setErr] = useState('');
  
  useEffect(() => { api.get<{ settings: Settings }>('/api/settings').then((r) => setS(r.settings)).catch((e) => setErr(e.message)); }, []);
  const flash = (_m: string) => { /* API feedback is displayed globally. */ };

  async function save(patch: Record<string, unknown>) {
    try { const r = await api.patch<{ settings: Settings }>('/api/settings', patch); setS(r.settings); flash('Settings saved.'); }
    catch (e) { flash(e instanceof ApiError ? e.message : 'Save failed.'); throw e; }
  }

  if (err) return <Card className="text-danger">{err}</Card>;
  if (!s) return <div className="grid place-items-center py-20"><Spinner className="text-honey-600" /></div>;

  return (
    <div className="grid gap-5">
      <h1 className="font-display text-2xl font-bold text-timber-900">Settings</h1>
      



      <ScalarSection title="Event & deadlines" initial={{ datesLabel: s.event.datesLabel, openDate: s.event.openDate, closeDate: s.event.closeDate, venue: s.event.venue, formsDeadline: s.deadlines.formsDeadline, brandingArtwork: s.deadlines.brandingArtwork, additionalItems: s.deadlines.additionalItems }}
        onSave={(v) => save({ event: { ...s.event, datesLabel: v.datesLabel, openDate: v.openDate, closeDate: v.closeDate, venue: v.venue }, deadlines: { formsDeadline: v.formsDeadline, brandingArtwork: v.brandingArtwork, additionalItems: v.additionalItems } })}
        fields={[['datesLabel', 'Dates label', 'text'], ['openDate', 'Open date (YYYY-MM-DD)', 'text'], ['closeDate', 'Close date', 'text'], ['venue', 'Venue', 'text'], ['formsDeadline', 'Forms deadline', 'text'], ['brandingArtwork', 'Branding artwork deadline', 'text'], ['additionalItems', 'Additional items deadline', 'text']]} />

      <ScalarSection title="Finance & tax" initial={{ taxRatePct: s.finance.taxRatePct, taxLabel: s.finance.taxLabel, securityDepositNPR: s.finance.securityDepositNPR }}
        onSave={(v) => save({ finance: { ...s.finance, taxRatePct: Number(v.taxRatePct) || 0, taxLabel: v.taxLabel, securityDepositNPR: Number(v.securityDepositNPR) || 0 } })}
        fields={[['taxRatePct', 'Tax rate (%)', 'number'], ['taxLabel', 'Tax label', 'text'], ['securityDepositNPR', 'Security deposit (NPR, 0 = not enforced)', 'number']]} />

      <ScalarSection title="Stall rules" initial={{ fasciaMaxChars: s.rules.fasciaMaxChars, maxHeightMeters: s.rules.maxHeightMeters, noiseLimitDb: s.rules.noiseLimitDb }}
        onSave={(v) => save({ rules: { ...s.rules, fasciaMaxChars: Number(v.fasciaMaxChars) || 30, maxHeightMeters: Number(v.maxHeightMeters) || 3, noiseLimitDb: Number(v.noiseLimitDb) || 85 } })}
        fields={[['fasciaMaxChars', 'Fascia max characters', 'number'], ['maxHeightMeters', 'Max stall height (m)', 'number'], ['noiseLimitDb', 'Noise limit (dB)', 'number']]} />

      <Card>
        <h2 className="font-display text-lg font-semibold text-timber-900">Reminders</h2>
        <RemindersEditor s={s} onSave={save} />
      </Card>

      <JsonSection title="Furniture / extras (Form A)" value={s.extras} onSave={(v) => save({ extras: v })} />
      <JsonSection title="Power & generators (Form B)" value={{ power: s.power, generators: s.generators }} onSave={(v) => save({ power: (v as any).power, generators: (v as any).generators })} />
      <JsonSection title="Branding inventory" value={s.branding} onSave={(v) => save({ branding: v })} />
      <JsonSection title="Shell inclusions table" value={s.inclusions} onSave={(v) => save({ inclusions: v })} />
      <JsonSection title="Schedule" value={s.schedule} onSave={(v) => save({ schedule: v })} />
      <JsonSection title="Contacts" value={s.contacts} onSave={(v) => save({ contacts: v })} />
      <JsonSection title="Hotels" value={s.hotels} onSave={(v) => save({ hotels: v })} />
      <JsonSection title="Email templates" value={s.emailTemplates} onSave={(v) => save({ emailTemplates: v })} />
    </div>
  );
}

function ScalarSection({ title, initial, fields, onSave }: { title: string; initial: Record<string, any>; fields: [string, string, string][]; onSave: (v: Record<string, any>) => Promise<void> }) {
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      <h2 className="font-display text-lg font-semibold text-timber-900">{title}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {fields.map(([k, label, type]) => (
          <Field key={k} label={label}><Input type={type} value={v[k] ?? ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></Field>
        ))}
      </div>
      <Button className="mt-4" disabled={busy} onClick={async () => { setBusy(true); try { await onSave(v); } catch { /* API notification shown */ } finally { setBusy(false); } }}>{busy ? <Spinner /> : 'Save'}</Button>
    </Card>
  );
}

function RemindersEditor({ s, onSave }: { s: any; onSave: (p: Record<string, unknown>) => Promise<void> }) {
  const [enabled, setEnabled] = useState<boolean>(s.reminders?.enabled !== false);
  const [graceDays, setGraceDays] = useState(String(s.reminders?.graceDays ?? 3));
  const [busy, setBusy] = useState(false);
  return (
    <div className="mt-3">
      <label className="flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Scheduled reminders enabled</label>
      <div className="mt-3 max-w-xs"><Field label="Idempotency window (days)"><Input type="number" min={0} value={graceDays} onChange={(e) => setGraceDays(e.target.value)} /></Field></div>
      <Button className="mt-3" disabled={busy} onClick={async () => { setBusy(true); try { await onSave({ reminders: { enabled, graceDays: Number(graceDays) || 0 } }); } catch { /* API notification shown */ } finally { setBusy(false); } }}>{busy ? <Spinner /> : 'Save reminders'}</Button>
    </div>
  );
}

function JsonSection({ title, value, onSave }: { title: string; value: unknown; onSave: (v: unknown) => Promise<void> }) {
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-timber-900">{title}</h2>
        <Button variant="secondary" size="sm" onClick={() => { setOpen(!open); setText(JSON.stringify(value, null, 2)); }}>{open ? 'Close' : 'Edit JSON'}</Button>
      </div>
      {open && (
        <div className="mt-3">
          <Textarea rows={12} value={text} onChange={(e) => setText(e.target.value)} className="font-mono text-xs" spellCheck={false} />
          {err && <p className="mt-1 text-sm text-danger">{err}</p>}
          <Button className="mt-3" disabled={busy} onClick={async () => {
            setErr(''); let parsed;
            try { parsed = JSON.parse(text); } catch { setErr('Invalid JSON.'); return; }
            setBusy(true); try { await onSave(parsed); setOpen(false); } catch { /* flashed */ } finally { setBusy(false); }
          }}>{busy ? <Spinner /> : 'Save JSON'}</Button>
        </div>
      )}
    </Card>
  );
}
