'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BadgeEditor } from '@/components/BadgeEditor';
import { useWorkspaceSection } from '@/components/WorkspaceShell';
import { Badge, Button, Card, Field, Input, ProgressBar, Select, Spinner, Textarea } from '@/components/ui';
import { api, ApiError, inr, notify } from '@/lib/client';

// ---- Minimal client-side shapes (JSON from the API) ----
interface Task { key: string; label: string; done: boolean; blocked?: boolean; optional?: boolean }
interface Fabricator { name: string; company: string; contact: string; phone: string; email: string; address: string; onsiteManager: string; onsitePhone: string }
interface Requirements {
  fascia: string; extraChoice: string; extras: Record<string, number>; powerChoice: string; phase: string;
  buildPhase?: '' | 'single' | 'three';
  showPhase?: '' | 'single' | 'three';
  powerDesignation?: string;
  powerTelephone?: string;
  powerDate?: string;
  designLink?: string;
  electricalLink?: string;
  artworkLink?: string;
  badges?: { name: string; designation: string; email: string }[];
  buildKw: number; showKw: number; generator: string; lightingConnections: number; fabricator: Fabricator;
  materials: string; heightM: number; designId: string; electricalId: string; brandChoice: string;
  branding: Record<string, number>; artworkIds: string[]; team: string; depositPaid: boolean; agree: boolean;
}
interface QuoteLine { key: string; label: string; qty: number; unitPriceINR: number; amountINR: number; group: string }
interface Quote { lines: QuoteLine[]; subtotalINR: number; taxLabel: string; taxRatePct: number; taxINR: number; totalINR: number }
interface Inclusion { spotLight100w: number; socket15a: number; receptionTables: number; chairs: number; wasteBasket: number; roundTable: number }
interface ExView {
  id: string; email: string; company: string; contactName: string; phone: string; address: string; country: string; website: string;
  iec: string; gst: string; pan: string; scheme: 'Shell' | 'Bare' | null; area: number; stalls: { hall: string; stall: string }[];
  active: boolean; r: Requirements; approval: string; payment: string; remarks: string; tasks: Task[];
  progress: { done: number; total: number; pct: number }; nextAction: Task | null; quote: Quote; inclusions: Inclusion | null;
}
interface PublicSettings {
  event: { name: string; year: number; datesLabel: string; venue: string };
  deadlines: { formsDeadline: string; brandingArtwork: string; additionalItems: string };
  extras: { key: string; label: string; unit: string; priceINR: number; measured?: boolean }[];
  generators: { key: string; label: string; priceINR: number; priceUSD?: number }[];
  power: { buildUpPerKwINR: number; showPerKwINR: number; buildUpPerKwUSD?: number; showPerKwUSD?: number };
  rules: { fasciaMaxChars: number; maxHeightMeters: number; heightNote: string };
  finance: { bank?: {name:string;accountName:string;accountNo:string;branch:string;ifsc:string;swift:string}; taxRatePct: number; taxLabel: string; securityDepositNPR: number; securityDepositNote: string };
}
interface BrandOpt { key: string; label: string; location: string; size: string; priceINR: number; available: number; capacity: number; note?: string }

export default function PortalPage() {
  const section = useWorkspaceSection();
  const [data, setData] = useState<ExView | null>(null);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [branding, setBranding] = useState<BrandOpt[]>([]);
  const [r, setR] = useState<Requirements | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving,setSaving] = useState(false);
  const saveLock=useRef(false);
  

  const load = useCallback(async () => {
    try {
      const [res,b] = await Promise.all([api.get<{ exhibitor: ExView; settings: PublicSettings }>('/api/me/exhibitor'), api.get<{ options: BrandOpt[] }>('/api/branding').catch(() => ({ options: [] }))]);
      setData(res.exhibitor);
      setSettings(res.settings);
      setR(res.exhibitor.r);
      setBranding(b.options);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your portal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const flash = (_m: string) => { /* API feedback is displayed globally. */ };

  async function saveRequirements(next: Requirements) {
    if (saveLock.current) return;
    saveLock.current=true; setSaving(true);
    try {
      // Only commit the selected section; leave other in-progress drafts intact.
      const groups: Record<string, (keyof Requirements)[]> = {
        fascia: ['fascia'], extras: ['extraChoice','extras'], power: ['powerChoice','phase','buildPhase','showPhase','buildKw','showKw','generator','lightingConnections','powerDesignation','powerTelephone','powerDate'],
        design: ['fabricator','materials','heightM','designId','electricalId','designLink','electricalLink'], branding: ['brandChoice','branding','artworkIds','artworkLink'], guidelines: ['team','agree'],
      };
      const keys = groups[section] ?? [];
      const patch = Object.fromEntries(keys.map(k=>[k,next[k]]));
      const payload = {...(data?.r ?? next),...patch};
      const res = await api.patch<{ exhibitor: ExView }>('/api/me/requirements', payload);
      setData(res.exhibitor);
      setR(old=>old?{...old,...Object.fromEntries(keys.map(k=>[k,res.exhibitor.r[k]])),depositPaid:res.exhibitor.r.depositPaid}:res.exhibitor.r);
      void api.get<{ options: BrandOpt[] }>('/api/branding').then(b=>setBranding(b.options)).catch(()=>undefined);
      flash('Saved.');
    } catch (err) {
      flash(err instanceof ApiError ? err.message : 'Save failed.');
      throw err;
    } finally { saveLock.current=false; setSaving(false); }
  }

  if (loading) return <div className="grid place-items-center py-20"><Spinner className="text-honey-600" /></div>;
  if (error || !data || !settings || !r) return <Card className="text-danger">{error || 'Unavailable.'}</Card>;

  const allocated = Boolean(data.scheme && data.stalls.length);
  const allowed = ['overview','profile','badges','orders', ...(allocated ? ['extras','power','branding','guidelines',data.scheme === 'Bare' ? 'design' : 'fascia'] : [])];
  const active = allowed.includes(section) ? section : 'overview';
  const panel = (id: string, child: React.ReactNode) => <div hidden={active !== id} id={id}>{child}</div>;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="grid content-start gap-5" hidden={active==='orders'}>
        

        {/* Stall summary + progress */}
        <div hidden={active !== 'overview'}><Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-ink-muted">Welcome back</p>
              <h1 className="font-display text-2xl font-bold text-timber-900">{data.company || data.email}</h1>
              <p className="mt-1 text-sm text-ink-soft">{settings.event.name} {settings.event.year} · {settings.event.datesLabel}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              {data.scheme ? <Badge tone="honey">{data.scheme} scheme</Badge> : <Badge tone="warning">Awaiting allocation</Badge>}
              <Badge tone={data.approval === 'Approved' ? 'success' : data.approval === 'Changes required' ? 'danger' : 'neutral'}>{data.approval}</Badge>
            </div>
          </div>

          {allocated && (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Info label="Hall / Stall">{data.stalls.map((s) => `${s.hall}/${s.stall}`).join(', ')}</Info>
              <Info label="Area">{data.area} sqm</Info>
              <Info label="Payment">{data.payment}</Info>
            </div>
          )}

          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-medium text-ink-soft">Setup progress</span>
              <span className="text-ink-muted">{data.progress.done} / {data.progress.total} done</span>
            </div>
            <ProgressBar pct={data.progress.pct} />
          </div>

          {data.nextAction && (
            <div className="mt-4 flex items-center gap-2 rounded-ui bg-honey-100 px-3 py-2 text-sm text-honey-800">
              <span className="font-semibold">Next:</span>
              <span>{data.nextAction.label}{data.nextAction.blocked ? ' — with the organizer' : ''}</span>
            </div>
          )}
          {data.remarks && (
            <div className="mt-3 rounded-ui bg-info-50 px-3 py-2 text-sm text-info"><span className="font-semibold">Organizer note:</span> {data.remarks}</div>
          )}
          <div className="mt-5 border-t border-birch-200 pt-4"><h2 className="font-semibold">Your checklist</h2><div className="mt-2 grid gap-2 sm:grid-cols-2">{data.tasks.map(t=>{const dest=t.key==='agree'?'guidelines':t.key;return <div key={t.key} className="flex items-center justify-between gap-2 rounded-ui border border-birch-200 p-3 text-sm">{allowed.includes(dest)?<a href={`#${dest}`} className="font-medium text-honey-700 hover:underline">{t.label}</a>:<span>{t.label}</span>}<Badge tone={t.done?'success':t.blocked?'neutral':'warning'}>{t.done?'Done':t.blocked?'Organizer':'Pending'}</Badge></div>})}<a href="#badges" className="flex items-center justify-between rounded-ui border border-birch-200 p-3 text-sm text-honey-700 font-medium">Exhibitor badges <span>{data.r.badges?.length??0} registered →</span></a></div></div>
        </Card></div>

        {!allocated && active === 'overview' && (
          <Card>
            <h2 className="font-display text-lg font-semibold text-timber-900">Awaiting stall allocation</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Your account is active. The organizer will allocate your stall, scheme and area shortly. You can complete your company profile now — the stall forms will appear automatically once your allocation is confirmed.
            </p>
          </Card>
        )}

        {/* Profile */}
        {panel('profile', <ProfileSection data={data} onSaved={(ex) => { setData(ex); flash('Profile saved.'); }} />)}
        {panel('badges', <BadgeEditor initial={data.r.badges ?? []} onSaved={badges=>{setData(old=>old?{...old,r:{...old.r,badges}}:old);setR(old=>old?{...old,badges}:old);}} />)}

        {allocated && (
          <fieldset disabled={saving} aria-busy={saving} className="grid min-w-0 gap-5" hidden={!allocated || ['overview','profile','badges','orders'].includes(active)}>
            {data.scheme === 'Shell' && panel('fascia', <FasciaSection r={r} setR={setR} max={settings.rules.fasciaMaxChars} onSave={saveRequirements} />)}
            {panel('extras', <ExtrasSection r={r} setR={setR} extras={settings.extras} onSave={saveRequirements} />)}
            {panel('power', <PowerSection data={data} r={r} setR={setR} settings={settings} isBare={data.scheme === 'Bare'} onSave={saveRequirements} />)}
            {data.scheme === 'Bare' && panel('design', <DesignSection r={r} setR={setR} rules={settings.rules} onSave={saveRequirements} flash={flash} />)}
            {panel('branding', <BrandingSection r={r} setR={setR} options={branding} onSave={saveRequirements} flash={flash} artworkDeadline={settings.deadlines.brandingArtwork} />)}
            {panel('guidelines', <GuidelinesSection r={r} setR={setR} onSave={saveRequirements} />)}
          </fieldset>
        )}
      </div>

      {/* Sidebar: order summary + support */}
      <div className={`grid content-start gap-5 ${active === 'orders' ? 'xl:col-span-2' : ''}`}>
        <Card>
          <h2 className="font-display text-base font-semibold text-timber-900">Order summary</h2>
          {data.quote.lines.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">No chargeable services ordered yet.</p>
          ) : (
            <ul className="mt-3 space-y-1.5 text-sm">
              {data.quote.lines.map((l) => (
                <li key={l.key + l.group} className="flex justify-between gap-2">
                  <span className="text-ink-soft">{l.label} {l.qty > 1 && <span className="text-ink-muted">×{l.qty}</span>}</span>
                  <span className="tabular-nums font-medium">{inr(l.amountINR)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 space-y-1 border-t border-birch-200 pt-3 text-sm">
            <Row label="Subtotal" value={inr(data.quote.subtotalINR)} />
            <Row label={`${data.quote.taxLabel} (${data.quote.taxRatePct}%)`} value={inr(data.quote.taxINR)} />
            <div className="flex justify-between pt-1 font-display text-base font-bold text-timber-900"><span>Total</span><span className="tabular-nums">{inr(data.quote.totalINR)}</span></div>
          </div>
          <p className="mt-3 text-xs text-ink-muted">Charges in INR. Payment is tracked by the organizer; this portal does not collect payment.</p>
          {data.scheme === 'Bare' && settings.finance.securityDepositNPR > 0 && (
            <p className="mt-2 rounded-ui bg-warning-50 px-3 py-2 text-xs text-warning">Security deposit: NPR {settings.finance.securityDepositNPR.toLocaleString()} payable before the expo. Status: {r.depositPaid ? 'Received' : 'Pending'}.</p>
          )}
        </Card>

        {data.inclusions && (active === 'overview' || active === 'extras') && (
          <Card>
            <h2 className="font-display text-base font-semibold text-timber-900">Included with your shell stall</h2>
            <ul className="mt-2 space-y-1 text-sm text-ink-soft">
              <li>Spot lights (100W): <b>{data.inclusions.spotLight100w}</b></li>
              <li>15A sockets: <b>{data.inclusions.socket15a}</b></li>
              <li>Reception tables: <b>{data.inclusions.receptionTables}</b></li>
              <li>Chairs: <b>{data.inclusions.chairs}</b></li>
              <li>Waste basket: <b>{data.inclusions.wasteBasket}</b></li>
            </ul>
            <p className="mt-2 text-xs text-ink-muted">Based on {data.area} sqm. Order anything extra below.</p>
          </Card>
        )}

        <Card>
          <h2 className="font-display text-base font-semibold text-timber-900">Key deadlines</h2>
          <ul className="mt-2 space-y-1 text-sm text-ink-soft">
            <li>Forms: <b>{settings.deadlines.formsDeadline}</b></li>
            <li>Branding artwork: <b>{settings.deadlines.brandingArtwork}</b></li>
            <li>Additional items: <b>{settings.deadlines.additionalItems}</b></li>
          </ul>
          <Link href="/info" className="mt-3 inline-block text-sm font-medium text-honey-700 hover:underline">Information centre & contacts →</Link>
        </Card>
      </div>
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="rounded-ui bg-birch-100 p-3"><div className="text-xs text-ink-muted">{label}</div><div className="mt-0.5 font-semibold text-timber-900">{children}</div></div>;
}
function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between text-ink-soft"><span>{label}</span><span className="tabular-nums">{value}</span></div>;
}

function Section({ title, status, children }: { title: string; status?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-timber-900">{title}</h2>
        {status}
      </div>
      {children}
    </Card>
  );
}

// ---------------- Profile ----------------
function ProfileSection({ data, onSaved }: { data: ExView; onSaved: (ex: ExView) => void }) {
  const [f, setF] = useState({ company: data.company, contactName: data.contactName, phone: data.phone, country: data.country, address: data.address, website: data.website, iec: data.iec, gst: data.gst, pan: data.pan });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  async function save() {
    setBusy(true); setErr('');
    try {
      const res = await api.patch<{ exhibitor: ExView }>('/api/me/profile', f);
      onSaved(res.exhibitor);
    } catch (e) { setErr(e instanceof ApiError ? e.message : 'Save failed.'); } finally { setBusy(false); }
  }
  const done = Boolean(data.company && data.contactName && data.phone && data.country);
  return (
    <Section title="Company profile" status={<Badge tone={done ? 'success' : 'warning'}>{done ? 'Complete' : 'Incomplete'}</Badge>}>
      <p className="mb-3 text-sm text-ink-muted">Entered once and reused across every form. Only company, contact, phone and country are required.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Company" required><Input value={f.company} onChange={set('company')} /></Field>
        <Field label="Contact person" required><Input value={f.contactName} onChange={set('contactName')} /></Field>
        <Field label="Phone" required><Input value={f.phone} onChange={set('phone')} /></Field>
        <Field label="Country" required><Input value={f.country} onChange={set('country')} /></Field>
        <Field label="Address"><Input value={f.address} onChange={set('address')} /></Field>
        <Field label="Website"><Input value={f.website} onChange={set('website')} /></Field>
        <Field label="IEC code"><Input value={f.iec} onChange={set('iec')} /></Field>
        <Field label="GST"><Input value={f.gst} onChange={set('gst')} /></Field>
        <Field label="PAN / VAT"><Input value={f.pan} onChange={set('pan')} /></Field>
      </div>
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}
      <Button className="mt-4" onClick={save} disabled={busy}>{busy ? <Spinner /> : 'Save profile'}</Button>
    </Section>
  );
}

// ---------------- Fascia ----------------
function FasciaSection({ r, setR, max, onSave }: { r: Requirements; setR: (r: Requirements) => void; max: number; onSave: (r: Requirements) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <Section title="Name on fascia" status={<Badge tone={r.fascia.trim() ? 'success' : 'warning'}>{r.fascia.trim() ? 'Set' : 'Required'}</Badge>}>
      <Field label={`Fascia name (max ${max} characters)`} required hint={`${r.fascia.length}/${max} characters`}>
        <Input maxLength={max} value={r.fascia} onChange={(e) => setR({ ...r, fascia: e.target.value.slice(0, max) })} placeholder="e.g. EVEREST PLYWOOD" />
      </Field>
      <Button className="mt-4" disabled={busy} onClick={async () => { setBusy(true); try { await onSave(r); } catch { /* API notification shown */ } finally { setBusy(false); } }}>{busy ? <Spinner /> : 'Save fascia'}</Button>
    </Section>
  );
}

// ---------------- Extras ----------------
function ExtrasSection({ r, setR, extras, onSave }: { r: Requirements; setR: (r: Requirements) => void; extras: PublicSettings['extras']; onSave: (r: Requirements) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const subtotal = extras.reduce((s, x) => s + (Number(r.extras[x.key]) || 0) * x.priceINR, 0);
  const setQty = (k: string, v: number) => setR({ ...r, extras: { ...r.extras, [k]: Math.max(0, v || 0) } });
  const done = r.extraChoice === 'no' || (r.extraChoice === 'yes' && extras.some((x) => Number(r.extras[x.key]) > 0));
  return (
    <Section title="Extra requirements" status={<Badge tone={done ? 'success' : 'neutral'}>{done ? 'Done' : 'Choose'}</Badge>}>
      <p className="mb-3 text-sm text-ink-muted">Select any additional furniture, lighting or electrical items you need.</p>
      <Choice name="extraChoice" value={r.extraChoice} onChange={(v) => setR({ ...r, extraChoice: v })} yes="I want to order extras" no="No extra requirements" />
      {r.extraChoice === 'yes' && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-birch-200 text-left text-ink-muted"><th className="py-2">Item</th><th className="py-2 text-right">Unit (INR)</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Amount</th></tr></thead>
            <tbody>
              {extras.map((x) => {
                const qty = Number(r.extras[x.key]) || 0;
                return (
                  <tr key={x.key} className="border-b border-birch-100">
                    <td className="py-2">{x.label} {x.measured && <span className="text-ink-muted">/ {x.unit}</span>}</td>
                    <td className="py-2 text-right tabular-nums">{inr(x.priceINR)}</td>
                    <td className="py-2 text-right"><Input type="number" min={0} value={qty || ''} onChange={(e) => setQty(x.key, parseInt(e.target.value, 10))} className="ml-auto w-20 text-right" /></td>
                    <td className="py-2 text-right tabular-nums">{inr(qty * x.priceINR)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr className="font-semibold"><td className="py-2" colSpan={3}>Subtotal</td><td className="py-2 text-right tabular-nums">{inr(subtotal)}</td></tr></tfoot>
          </table>
        </div>
      )}
      <Button className="mt-4" disabled={busy} onClick={async () => { setBusy(true); try { await onSave(r); } catch { /* API notification shown */ } finally { setBusy(false); } }}>{busy ? <Spinner /> : 'Save extras'}</Button>
    </Section>
  );
}

// ---------------- Power ----------------
function PowerSection({ data, r, setR, settings, isBare, onSave }: { data: ExView; r: Requirements; setR: (r: Requirements) => void; settings: PublicSettings; isBare: boolean; onSave: (r: Requirements) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <Section title="Power requirement" status={<Badge tone="neutral">Form B</Badge>}>
      <p className="mb-4 text-sm text-ink-muted">{isBare ? 'Required for bare space holders.' : 'Complete if additional power is needed.'} Contact information is taken from your company profile.</p>
      <div className="grid gap-3 sm:grid-cols-2 mb-4">
        {[['Company',data.company],['Hall / Stall',data.stalls.map(s=>`${s.hall}/${s.stall}`).join(', ')],['Address',data.address],['Contact person',data.contactName],['Contact number',data.phone],['Email',data.email]].map(([label,value])=><Info key={label} label={label}>{value || '—'}</Info>)}
        <Field label="Designation"><Input value={r.powerDesignation ?? ''} onChange={e=>setR({...r,powerDesignation:e.target.value})}/></Field>
        <Field label="Telephone"><Input value={r.powerTelephone ?? ''} onChange={e=>setR({...r,powerTelephone:e.target.value})}/></Field>
        <Field label="Date"><Input type="date" value={r.powerDate ?? ''} onChange={e=>setR({...r,powerDate:e.target.value})}/></Field>
        <a href="#profile" className="self-end text-sm text-honey-700 underline">Edit company profile</a>
      </div>
      <Choice name="powerChoice" value={r.powerChoice} onChange={v=>setR({...r,powerChoice:v})} yes="Power / generator required" no="No additional power needed" />
      {r.powerChoice === 'yes' && <div className="mt-4 grid gap-4">
        {(['build','show'] as const).map(kind=>{
          const build=kind==='build'; const kwKey=build?'buildKw':'showKw'; const phaseKey=build?'buildPhase':'showPhase';
          const rate=build?settings.power.buildUpPerKwINR:settings.power.showPerKwINR; const usd=build?settings.power.buildUpPerKwUSD:settings.power.showPerKwUSD;
          return <div key={kind} className="rounded-ui border border-birch-200 p-4"><h3 className="font-semibold">{build?'Temporary power — build-up days':'Permanent power — show days'}</h3><p className="text-sm text-ink-muted">{inr(rate)} / kW{usd != null && ` · USD ${usd} / kW (reference)`}</p><div className="mt-3 grid gap-3 sm:grid-cols-2"><Field label="Power required (kW)"><Input type="number" min={0} step="any" value={r[kwKey]||''} onChange={e=>setR({...r,[kwKey]:Math.max(0,Number(e.target.value)||0)})}/></Field><Field label="Connection phase"><Select value={r[phaseKey]??r.phase} onChange={e=>setR({...r,[phaseKey]:e.target.value as 'single'|'three'|''})}><option value="">Select phase</option><option value="single">Single phase</option><option value="three">Three phase</option></Select></Field></div><p className="mt-3 font-semibold text-right">Amount: {inr(r[kwKey]*rate)}{usd!=null&&<span className="block text-xs font-normal text-ink-muted">USD {Number((r[kwKey]*usd).toFixed(2))} (reference)</span>}</p></div>;
        })}
        <Field label="Lighting connections" hint="One bulb or tube = one lighting connection"><Input type="number" min={0} value={r.lightingConnections||''} onChange={e=>setR({...r,lightingConnections:Math.max(0,parseInt(e.target.value,10)||0)})}/></Field>
        <Field label="Generator connection"><Select value={r.generator} onChange={e=>setR({...r,generator:e.target.value})}>{settings.generators.map(g=><option key={g.key} value={g.key}>{g.key==='none'?g.label:`${g.label.split('(')[0].trim()} — ${inr(g.priceINR)}${g.priceUSD!=null?` / USD ${g.priceUSD}`:''}`}</option>)}</Select></Field>
        <p className="text-sm text-ink-muted">Generator package includes power cable, panel board, transportation, technician, fittings and fuel. All items subject to availability.</p>
        {(()=>{const subtotal=r.buildKw*settings.power.buildUpPerKwINR+r.showKw*settings.power.showPerKwINR+(settings.generators.find(g=>g.key===r.generator)?.priceINR??0);return <div className="rounded-ui bg-birch-100 p-4 text-sm"><Row label="Power subtotal" value={inr(subtotal)}/><Row label={`${settings.finance.taxLabel} (${settings.finance.taxRatePct}%)`} value={inr(Math.round(subtotal*settings.finance.taxRatePct/100))}/><Row label="Power total (INR)" value={inr(subtotal+Math.round(subtotal*settings.finance.taxRatePct/100))}/></div>})()}
      </div>}
      <p className="mt-4 text-sm text-ink-muted">Payment: online transfer or DD in favour of Futurex Trade Fair and Events Pvt. Ltd. <Link href="/info" className="underline">Payment information</Link>. USD rates are reference only; portal billing remains INR.</p>
      {settings.finance.bank&&<details className="mt-3 rounded-ui border border-birch-200 p-3 text-sm"><summary className="cursor-pointer font-semibold">Bank transfer details</summary><div className="mt-3 grid gap-2">{Object.entries({Bank:settings.finance.bank.name,'Account name':settings.finance.bank.accountName,'Account number':settings.finance.bank.accountNo,Branch:settings.finance.bank.branch,IFSC:settings.finance.bank.ifsc,SWIFT:settings.finance.bank.swift}).map(([label,value])=><Info key={label} label={label}>{value}</Info>)}</div></details>}
      <Button className="mt-4" disabled={busy} onClick={async () => { if(r.powerChoice==='yes'&&((r.buildKw>0&&!(r.buildPhase??r.phase))||(r.showKw>0&&!(r.showPhase??r.phase)))){notify('Select a phase for each requested power service.','error');return;} setBusy(true); try { await onSave(r); } catch { /* API notification shown */ } finally { setBusy(false); } }}>{busy ? <Spinner /> : 'Save power'}</Button>
    </Section>
  );
}

// ---------------- Design (Bare) ----------------
function DesignSection({ r, setR, rules, onSave, flash }: { r: Requirements; setR: (r: Requirements) => void; rules: PublicSettings['rules']; onSave: (r: Requirements) => Promise<void>; flash: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const setFab = (k: keyof Fabricator) => (e: React.ChangeEvent<HTMLInputElement>) => setR({ ...r, fabricator: { ...r.fabricator, [k]: e.target.value } });
  async function upload(kind: 'designId' | 'electricalId', file: File) {
    const fd = new FormData(); fd.append('file', file); fd.append('kind', kind);
    try { const res = await api.upload<{ id: string }>('/api/me/upload', fd); setR({ ...r, [kind]: res.id }); flash('File uploaded.'); }
    catch (e) { flash(e instanceof ApiError ? e.message : 'Upload failed.'); }
  }
  return (
    <Section title="Stall design submission" status={<Badge tone="neutral">Form C</Badge>}>
      <p className="mb-3 text-sm text-ink-muted">Required for bare space. Submit fabricator details and your layout/elevation drawing (PDF or JPEG). Max height {rules.maxHeightMeters} m; hanging structures not allowed.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Fabricator name" required><Input value={r.fabricator.name} onChange={setFab('name')} /></Field>
        <Field label="Fabricator company"><Input value={r.fabricator.company} onChange={setFab('company')} /></Field>
        <Field label="Fabricator phone" required><Input value={r.fabricator.phone} onChange={setFab('phone')} /></Field>
        <Field label="Fabricator email"><Input value={r.fabricator.email} onChange={setFab('email')} /></Field>
        <Field label="Fabricator address"><Input value={r.fabricator.address} onChange={setFab('address')} /></Field>
        <Field label="On-site manager" required><Input value={r.fabricator.onsiteManager} onChange={setFab('onsiteManager')} /></Field>
        <Field label="On-site manager phone"><Input value={r.fabricator.onsitePhone} onChange={setFab('onsitePhone')} /></Field>
        <Field label="Stall height (m)" hint={`Max ${rules.maxHeightMeters} m`}><Input type="number" min={0} step={0.1} value={r.heightM || ''} onChange={(e) => setR({ ...r, heightM: Number(e.target.value) || 0 })} /></Field>
      </div>
      <Field label="Construction materials" htmlFor="mats"><Textarea id="mats" rows={2} value={r.materials} onChange={(e) => setR({ ...r, materials: e.target.value })} /></Field>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Upload label="Layout / elevation drawing" fileId={r.designId} onFile={(f) => upload('designId', f)} />
        <Upload label="Electrical drawing" fileId={r.electricalId} onFile={(f) => upload('electricalId', f)} />
        <DriveField label="Layout drawing — Google Drive link" value={r.designLink ?? ''} onChange={v=>setR({...r,designLink:v})}/>
        <DriveField label="Electrical drawing — Google Drive link" value={r.electricalLink ?? ''} onChange={v=>setR({...r,electricalLink:v})}/>
      </div>
      <Button className="mt-4" disabled={busy} onClick={async () => { setBusy(true); try { await onSave(r); } catch { /* API notification shown */ } finally { setBusy(false); } }}>{busy ? <Spinner /> : 'Submit design'}</Button>
    </Section>
  );
}

// ---------------- Branding ----------------
function BrandingSection({ r, setR, options, onSave, flash, artworkDeadline }: { r: Requirements; setR: (r: Requirements) => void; options: BrandOpt[]; onSave: (r: Requirements) => Promise<void>; flash: (m: string) => void; artworkDeadline: string }) {
  const [busy, setBusy] = useState(false);
  const setQty = (k: string, v: number) => setR({ ...r, branding: { ...r.branding, [k]: Math.max(0, v || 0) } });
  async function uploadArtwork(file: File) {
    const fd = new FormData(); fd.append('file', file); fd.append('kind', 'artwork');
    try { const res = await api.upload<{ id: string }>('/api/me/upload', fd); setR({ ...r, artworkIds: [...r.artworkIds, res.id] }); flash('Artwork uploaded.'); }
    catch (e) { flash(e instanceof ApiError ? e.message : 'Upload failed.'); }
  }
  return (
    <Section title="Branding (optional)" status={<Badge tone="neutral">Venue branding</Badge>}>
      <p className="mb-3 text-sm text-ink-muted">Reserve venue branding inventory. Prices include space, installation and flex-with-frame. Artwork due {artworkDeadline}.</p>
      <Choice name="brandChoice" value={r.brandChoice} onChange={(v) => setR({ ...r, brandChoice: v })} yes="I want branding" no="No branding" />
      {r.brandChoice === 'yes' && (
        <div className="mt-4 grid gap-3">
          {options.map((o) => {
            const qty = Number(r.branding[o.key]) || 0;
            const soldOut = o.available <= 0 && qty === 0;
            return (
              <div key={o.key} className="flex flex-wrap items-center justify-between gap-3 rounded-ui border border-birch-200 p-3">
                <div className="min-w-0">
                  <div className="font-medium text-timber-900">{o.label} <span className="text-ink-muted">· {inr(o.priceINR)}</span></div>
                  <div className="text-xs text-ink-muted">{o.location} · {o.size} · {o.available} of {o.capacity} left{o.note ? ` · ${o.note}` : ''}</div>
                </div>
                <Input type="number" min={0} disabled={soldOut} value={qty || ''} onChange={(e) => setQty(o.key, parseInt(e.target.value, 10))} className="w-20 text-right" />
              </div>
            );
          })}
          <Upload label="Branding artwork (PDF/JPEG)" onFile={uploadArtwork} />
          <DriveField label="Artwork — Google Drive link" value={r.artworkLink ?? ''} onChange={v=>setR({...r,artworkLink:v})}/>
          {r.artworkIds.length > 0 && <p className="text-xs text-ink-muted">{r.artworkIds.length} artwork file(s) uploaded.</p>}
        </div>
      )}
      <Button className="mt-4" disabled={busy} onClick={async () => { setBusy(true); try { await onSave(r); } catch { /* API notification shown */ } finally { setBusy(false); } }}>{busy ? <Spinner /> : 'Save branding'}</Button>
    </Section>
  );
}

// ---------------- Guidelines ----------------
function GuidelinesSection({ r, setR, onSave }: { r: Requirements; setR: (r: Requirements) => void; onSave: (r: Requirements) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <Section title="Exhibitor guidelines" status={<Badge tone={r.agree ? 'success' : 'warning'}>{r.agree ? 'Accepted' : 'Required'}</Badge>}>
      <label className="flex items-start gap-3 text-sm text-ink-soft">
        <input type="checkbox" checked={r.agree} onChange={(e) => setR({ ...r, agree: e.target.checked })} className="mt-1 h-4 w-4" />
        <span>I confirm I have read the exhibitor guidelines (height, safety, electrical, fire, conduct, payment and cancellation rules) in the <Link href="/info" className="font-medium text-honey-700 hover:underline">Information centre</Link> and agree to comply.</span>
      </label>
      <Field label="On-site team (optional)" htmlFor="team" ><Textarea id="team" rows={2} value={r.team} onChange={(e) => setR({ ...r, team: e.target.value })} placeholder="Names / passes for on-site staff" /></Field>
      <Button className="mt-4" disabled={busy} onClick={async () => { setBusy(true); try { await onSave(r); } catch { /* API notification shown */ } finally { setBusy(false); } }}>{busy ? <Spinner /> : 'Save'}</Button>
    </Section>
  );
}

// ---------------- Shared small inputs ----------------
function Choice({ name, value, onChange, yes, no }: { name: string; value: string; onChange: (v: string) => void; yes: string; no: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {[['yes', yes], ['no', no]].map(([v, label]) => (
        <label key={v} className={`cursor-pointer rounded-ui border px-3 py-2 text-sm focus-within:outline-2 focus-within:outline-honey-600 ${value === v ? 'border-honey-600 bg-honey-100 text-honey-800' : 'border-birch-300 text-ink-soft hover:bg-birch-100'}`}>
          <input type="radio" name={name} className="sr-only" checked={value === v} onChange={() => onChange(v)} />{label}
        </label>
      ))}
    </div>
  );
}
function Upload({ label, fileId, onFile, required }: { label: string; fileId?: string; onFile: (f: File) => void | Promise<void>; required?: boolean }) {
  const [uploading,setUploading]=useState(false);
  return (
    <Field label={label} required={required} hint={fileId ? undefined : 'PDF or JPEG, max 10 MB'}>
      <div className="flex items-center gap-2">
        <input type="file" accept="application/pdf,image/jpeg" disabled={uploading} onChange={async (e) => { const input=e.currentTarget; const f=input.files?.[0]; if (!f) return; if (f.size>10*1024*1024) {notify('File must be 10 MB or smaller.','error');input.value='';return;} setUploading(true);try{await onFile(f);}finally{setUploading(false);input.value='';} }} className="block w-full text-sm text-ink-soft file:mr-3 file:rounded-ui file:border-0 file:bg-timber-900 file:px-3 file:py-1.5 file:text-birch-50" />
        {fileId && <a href={`/api/files/${fileId}`} target="_blank" rel="noreferrer" className="shrink-0 text-sm font-medium text-honey-700 hover:underline">View</a>}
      </div>
    </Field>
  );
}

function DriveField({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}) { return <Field label={label} hint="Alternatively paste a Google Drive sharing link. Give the organizer viewing access."><Input type="url" placeholder="https://drive.google.com/file/d/…/view" value={value} onChange={e=>onChange(e.target.value)}/></Field>; }
