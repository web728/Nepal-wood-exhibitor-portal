'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Card, Field, Input, Select, Spinner, Textarea } from '@/components/ui';
import { api, ApiError, inr, notify } from '@/lib/client';

interface Stall { hall: string; stall: string }
interface ExView {
  id: string; email: string; company: string; contactName: string; phone: string; address: string; country: string; website: string;
  iec: string; gst: string; pan: string; scheme: 'Shell' | 'Bare' | null; area: number; stalls: Stall[]; active: boolean;
  powerSettlement?: { receivedINR:number|null; refundINR:number|null; signedBy:string };
  r: any; approval: string; payment: string; remarks: string;
  progress: { pct: number; done: number; total: number }; quote: { lines: { key: string; label: string; qty: number; amountINR: number; group: string }[]; subtotalINR: number; taxINR: number; totalINR: number; taxRatePct: number; taxLabel: string };
  tasks: { key: string; label: string; done: boolean; blocked?: boolean }[]; inclusions: any;
  history: { at: string; by: string; action: string; detail?: string }[];
}

export default function ExhibitorDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [e, setE] = useState<ExView | null>(null);
  const [err, setErr] = useState('');
  

  const load = useCallback(async () => {
    try { const res = await api.get<{ exhibitor: ExView }>(`/api/exhibitors/${id}`); setE(res.exhibitor); }
    catch (er) { setErr(er instanceof ApiError ? er.message : 'Not found.'); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);
  const flash = (_m: string) => { /* API feedback is displayed globally. */ };

  if (err) return <Card className="text-danger">{err} <Link href="/admin/exhibitors" className="underline">Back</Link></Card>;
  if (!e) return <div className="grid place-items-center py-20"><Spinner className="text-honey-600" /></div>;

  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/exhibitors" className="text-sm text-ink-muted hover:text-honey-700">← Exhibitors</Link>
          <h1 className="font-display text-2xl font-bold text-timber-900">{e.company || e.email}</h1>
          <p className="text-sm text-ink-soft">{e.email} · {e.contactName} · {e.country}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge tone={e.active ? 'success' : 'neutral'}>{e.active ? 'Active' : 'Inactive'}</Badge>
          <span className="text-xs text-ink-muted">{e.progress.done}/{e.progress.total} tasks</span>
        </div>
      </div>

      

      <div className="grid gap-5 lg:grid-cols-2">
        <Allocation e={e} onSaved={(ex) => { setE(ex); flash('Allocation saved.'); }} />
        <Review e={e} onSaved={(ex) => { setE(ex); flash('Review saved.'); }} flash={flash} />
      </div>

      <Card>
        <h2 className="font-display text-lg font-semibold text-timber-900">Submitted requirements</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2 text-sm">
          <Detail label="Fascia">{e.r?.fascia || <Muted />}</Detail>
          <Detail label="Guidelines accepted">{e.r?.agree ? 'Yes' : 'No'}</Detail>
          <Detail label="Power">{e.r?.powerChoice === 'yes' ? `build ${e.r.buildKw || 0} kW (${e.r.buildPhase ?? e.r.phase ?? '—'}) · show ${e.r.showKw || 0} kW (${e.r.showPhase ?? e.r.phase ?? '—'}) · gen ${e.r.generator}` : e.r?.powerChoice === 'no' ? 'None' : <Muted />}</Detail>
          <Detail label="Form B contact">{[e.r?.powerDesignation,e.r?.powerTelephone,e.r?.powerDate].filter(Boolean).join(" · ") || <Muted />}</Detail>
          <Detail label="Lighting connections">{e.r?.lightingConnections || 0}</Detail>
          <Detail label="Extras">{e.r?.extraChoice === 'yes' ? Object.entries(e.r.extras || {}).filter(([, v]) => Number(v) > 0).map(([k, v]) => `${k}×${v}`).join(', ') || 'none selected' : e.r?.extraChoice === 'no' ? 'None' : <Muted />}</Detail>
          <Detail label="Branding">{e.r?.brandChoice === 'yes' ? Object.entries(e.r.branding || {}).filter(([, v]) => Number(v) > 0).map(([k, v]) => `${k}×${v}`).join(', ') || 'none selected' : e.r?.brandChoice === 'no' ? 'None' : <Muted />}</Detail>
        </div>
        {e.scheme === 'Bare' && (
          <div className="mt-4 rounded-ui bg-birch-50 p-3 text-sm">
            <p className="font-medium text-timber-900">Stall design (Form C)</p>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              <Detail label="Fabricator">{e.r?.fabricator?.name || <Muted />} {e.r?.fabricator?.phone && `· ${e.r.fabricator.phone}`}</Detail>
              <Detail label="On-site manager">{e.r?.fabricator?.onsiteManager || <Muted />} {e.r?.fabricator?.onsitePhone && `· ${e.r.fabricator.onsitePhone}`}</Detail>
              <Detail label="Height">{e.r?.heightM ? `${e.r.heightM} m` : <Muted />}</Detail>
              <Detail label="Materials">{e.r?.materials || <Muted />}</Detail>
            </div>
            <div className="mt-2 flex flex-wrap gap-3">
              {e.r?.designLink && <a href={e.r.designLink} target="_blank" rel="noopener noreferrer" className="text-honey-700 underline">Layout Drive link</a>}
              {e.r?.electricalLink && <a href={e.r.electricalLink} target="_blank" rel="noopener noreferrer" className="text-honey-700 underline">Electrical Drive link</a>}
              {e.r?.designId && <a href={`/api/files/${e.r.designId}`} target="_blank" rel="noreferrer" className="font-medium text-honey-700 hover:underline">View layout drawing</a>}
              {e.r?.electricalId && <a href={`/api/files/${e.r.electricalId}`} target="_blank" rel="noreferrer" className="font-medium text-honey-700 hover:underline">View electrical drawing</a>}
              {(e.r?.artworkIds ?? []).map((a: string, i: number) => <a key={a} href={`/api/files/${a}`} target="_blank" rel="noreferrer" className="font-medium text-honey-700 hover:underline">Artwork {i + 1}</a>)}
            </div>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-3 text-sm">{e.r?.artworkLink && <a href={e.r.artworkLink} target="_blank" rel="noopener noreferrer" className="text-honey-700 underline">Artwork Drive link</a>}{(e.scheme !== 'Bare' ? e.r?.artworkIds ?? [] : []).map((a:string,i:number)=><a key={a} href={`/api/files/${a}`} target="_blank" rel="noreferrer" className="text-honey-700 underline">Artwork {i+1}</a>)}</div>
        {e.r?.team && <Detail label="On-site team" className="mt-3">{e.r.team}</Detail>}
        <div className="mt-4 border-t border-birch-200 pt-3 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><b className="tabular-nums">{inr(e.quote.subtotalINR)}</b></div>
          <div className="flex justify-between"><span>{e.quote.taxLabel} ({e.quote.taxRatePct}%)</span><b className="tabular-nums">{inr(e.quote.taxINR)}</b></div>
          <div className="flex justify-between font-display text-base font-bold text-timber-900"><span>Total</span><b className="tabular-nums">{inr(e.quote.totalINR)}</b></div>
        </div>
      </Card>

      <Card><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-lg font-semibold">Exhibitor badges</h2><p className="text-sm text-ink-muted">{e.r?.badges?.length ?? 0} staff registered</p></div><Link href={`/admin/exhibitors/${id}/badges`} className="rounded-ui bg-honey-600 px-4 py-2 text-sm text-white">View / print badges</Link></div><div className="mt-3 grid gap-2">{(e.r?.badges??[]).map((p:{name:string;designation:string;email:string},i:number)=><div key={i} className="rounded-ui border border-birch-200 p-3 text-sm"><b>{p.name}</b> · {p.designation || "Staff"}{p.email&&<div className="text-ink-muted">{p.email}</div>}</div>)}</div></Card>
      <Card>
        <h2 className="font-display text-lg font-semibold text-timber-900">Audit trail</h2>
        <ul className="mt-3 space-y-1 text-sm text-ink-soft">
          {(e.history ?? []).slice().reverse().map((h, i) => (
            <li key={i} className="flex gap-2"><span className="text-ink-muted tabular-nums">{new Date(h.at).toLocaleString()}</span><span className="font-medium">{h.action}</span><span className="text-ink-muted">{h.detail} · {h.by}</span></li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Muted() { return <span className="text-ink-muted">not provided</span>; }
function Detail({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return <div className={className}><div className="text-xs text-ink-muted">{label}</div><div className="mt-0.5 text-ink">{children}</div></div>;
}

function Allocation({ e, onSaved }: { e: ExView; onSaved: (ex: ExView) => void }) {
  const [scheme, setScheme] = useState<string>(e.scheme ?? '');
  const [area, setArea] = useState(String(e.area || ''));
  const [stalls, setStalls] = useState<Stall[]>(e.stalls.length ? e.stalls : [{ hall: '', stall: '' }]);
  const [active, setActive] = useState(e.active);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function save() {
    setBusy(true); setErr('');
    try {
      const cleanStalls = stalls.filter((s) => s.hall.trim() && s.stall.trim());
      const res = await api.patch<{ exhibitor: ExView }>(`/api/exhibitors/${e.id}`, { scheme: scheme || null, area: Number(area) || 0, stalls: cleanStalls, active });
      onSaved(res.exhibitor);
    } catch (er) { setErr(er instanceof ApiError ? er.message : 'Save failed.'); } finally { setBusy(false); }
  }
  return (
    <Card>
      <h2 className="font-display text-lg font-semibold text-timber-900">Allocation</h2>
      <p className="mb-3 text-xs text-ink-muted">Owned by the organizer. The exhibitor cannot change this.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Scheme"><Select value={scheme} onChange={(ev) => setScheme(ev.target.value)}><option value="">Unallocated</option><option value="Shell">Shell</option><option value="Bare">Bare</option></Select></Field>
        <Field label="Total area (sqm)"><Input type="number" min={0} value={area} onChange={(ev) => setArea(ev.target.value)} /></Field>
      </div>
      <div className="mt-3">
        <span className="nw-label">Stalls (hall / number)</span>
        {stalls.map((s, i) => (
          <div key={i} className="mb-2 flex gap-2">
            <Input placeholder="Hall" value={s.hall} onChange={(ev) => setStalls(stalls.map((x, j) => j === i ? { ...x, hall: ev.target.value } : x))} />
            <Input placeholder="Stall" value={s.stall} onChange={(ev) => setStalls(stalls.map((x, j) => j === i ? { ...x, stall: ev.target.value } : x))} />
            <Button variant="ghost" size="sm" onClick={() => setStalls(stalls.filter((_, j) => j !== i))} aria-label="Remove">✕</Button>
          </div>
        ))}
        <Button variant="secondary" size="sm" onClick={() => setStalls([...stalls, { hall: '', stall: '' }])}>+ Add stall</Button>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" checked={active} onChange={(ev) => setActive(ev.target.checked)} /> Active (can access portal)</label>
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}
      <Button className="mt-4" onClick={save} disabled={busy}>{busy ? <Spinner /> : 'Save allocation'}</Button>
    </Card>
  );
}

function Review({ e, onSaved, flash }: { e: ExView; onSaved: (ex: ExView) => void; flash: (m: string) => void }) {
  const [approval, setApproval] = useState(e.approval);
  const [payment, setPayment] = useState(e.payment);
  const [remarks, setRemarks] = useState(e.remarks);
  const [received,setReceived]=useState(e.powerSettlement?.receivedINR?.toString() ?? '');
  const [refund,setRefund]=useState(e.powerSettlement?.refundINR?.toString() ?? '');
  const [signedBy,setSignedBy]=useState(e.powerSettlement?.signedBy ?? '');
  const [depositPaid, setDepositPaid] = useState(Boolean(e.r?.depositPaid));
  const [busy, setBusy] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [manualBusy, setManualBusy] = useState(false);
  const [manual, setManual] = useState<{email:string;temporaryPassword:string;expires:string}|null>(null);
  async function generateTemporary() {
    if (manualBusy || !window.confirm('Generate a new temporary password? Existing passwords, invitations and sessions will be revoked.')) return;
    setManualBusy(true); setManual(null);
    try { setManual(await api.post<{email:string;temporaryPassword:string;expires:string}>(`/api/exhibitors/${e.id}/temporary-password`)); }
    catch {} finally { setManualBusy(false); }
  }
  async function copyCredentials() {
    if (!manual) return;
    try { await navigator.clipboard.writeText(`Email: ${manual.email}\nTemporary password: ${manual.temporaryPassword}\nSign in: ${window.location.origin}/sign-in`); notify('Credentials copied.'); }
    catch { notify('Select and copy the credentials manually.', 'warning'); }
  }
  async function save() {
    setBusy(true);
    try { const res = await api.post<{ exhibitor: ExView; emailStatus?: string }>(`/api/exhibitors/${e.id}/approval`, { approval, payment, remarks, depositPaid, ...(e.r?.powerChoice === 'yes' || e.powerSettlement ? {powerSettlement:{receivedINR:received.trim()===''?null:Number(received),refundINR:refund.trim()===''?null:Number(refund),signedBy}}:{}) }); onSaved(res.exhibitor); if (res.emailStatus) flash(`Review saved; email ${res.emailStatus}.`); }
    catch (er) { flash(er instanceof ApiError ? er.message : 'Save failed.'); } finally { setBusy(false); }
  }
  async function resend(kind: 'welcome' | 'renewal') {
    setInviteBusy(true);
    try { const res = await api.post<{ emailStatus: string }>(`/api/exhibitors/${e.id}/invite`, { kind }); flash(`Invitation ${res.emailStatus}.`); }
    catch (er) { flash(er instanceof ApiError ? er.message : 'Failed.'); } finally { setInviteBusy(false); }
  }
  return (
    <Card>
      <h2 className="font-display text-lg font-semibold text-timber-900">Review & status</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Design approval"><Select value={approval} onChange={(ev) => setApproval(ev.target.value)}><option>Pending</option><option>Approved</option><option>Changes required</option></Select></Field>
        <Field label="Payment"><Select value={payment} onChange={(ev) => setPayment(ev.target.value)}><option>Pending</option><option>Paid</option><option>Not required</option></Select></Field>
      </div>
      <Field label="Remarks to exhibitor" htmlFor="rem"><Textarea id="rem" rows={2} value={remarks} onChange={(ev) => setRemarks(ev.target.value)} /></Field>
      {e.scheme === 'Bare' && <label className="mt-1 flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" checked={depositPaid} onChange={(ev) => setDepositPaid(ev.target.checked)} /> Security deposit received</label>}
      {(e.r?.powerChoice==='yes'||e.powerSettlement)&&<div className="mt-4 border-t border-birch-200 pt-4"><h3 className="font-semibold text-sm mb-3">Form B — organizer payment record</h3><div className="grid gap-3 sm:grid-cols-2"><Field label="Payment received (INR)"><Input type="number" min={0} step="0.01" value={received} onChange={ev=>setReceived(ev.target.value)}/></Field><Field label="Amount to return (INR)"><Input type="number" min={0} step="0.01" value={refund} onChange={ev=>setRefund(ev.target.value)}/></Field><Field label="Stall number"><Input readOnly value={e.stalls.map(s=>`${s.hall}/${s.stall}`).join(', ')}/></Field><Field label="Recorded / signed by"><Input maxLength={200} value={signedBy} onChange={ev=>setSignedBy(ev.target.value)}/></Field></div></div>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={save} disabled={busy}>{busy ? <Spinner /> : 'Save review'}</Button>
        <Button variant="secondary" onClick={() => resend('welcome')} disabled={inviteBusy}>{inviteBusy ? <Spinner/> : 'Resend invitation'}</Button>
        <Button variant="secondary" onClick={() => resend('renewal')} disabled={inviteBusy}>Send password reset link</Button>
      </div>
      <div className="mt-5 border-t border-birch-200 pt-4">
        <h3 className="mb-2 text-sm font-semibold">Manual account access</h3>
        <Button variant="secondary" disabled={manualBusy || !e.active} onClick={generateTemporary}>{manualBusy ? <Spinner /> : 'Generate temporary password'}</Button>
        {manual && <div className="mt-3 grid gap-3 rounded-ui border border-birch-200 bg-birch-50 p-3"><Field label="Email"><Input readOnly value={manual.email} /></Field><Field label="Temporary password"><Input readOnly value={manual.temporaryPassword} onFocus={ev=>ev.target.select()} /></Field><p className="text-xs text-ink-muted">Valid until {new Date(manual.expires).toLocaleString()}. Share privately; the exhibitor must set a new password.</p><div className="flex flex-wrap gap-2"><Button onClick={copyCredentials}>Copy credentials</Button><Button variant="ghost" onClick={()=>setManual(null)}>Hide</Button></div></div>}
      </div>
      <p className="mt-2 text-xs text-ink-muted">Approving or requesting changes emails the exhibitor automatically with your remarks.</p>
    </Card>
  );
}
