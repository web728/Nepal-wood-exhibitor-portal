'use client';
import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandMark } from '@/components/Brand';
import { Button, Field, Input, LinkButton, Spinner } from '@/components/ui';
import { api, notify } from '@/lib/client';

export default function AccessPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params); const router = useRouter();
  const [info,setInfo] = useState<{email:string;temporaryPassword:string}|null>(null);
  const [step,setStep] = useState(0); const [busy,setBusy] = useState(true); const [linkError,setLinkError] = useState('');
  const [temporary,setTemporary] = useState(''); const [password,setPassword] = useState(''); const [confirm,setConfirm] = useState('');
  useEffect(() => {
    let active = true;
    api.post<{email:string;temporaryPassword:string}>('/api/auth/access',{token,action:'reveal'}).then(value=>{if(active){setInfo(value);setStep(1);}}).catch(err=>{if(active)setLinkError(err instanceof Error?err.message:'Link unavailable.');}).finally(()=>{if(active)setBusy(false);});
    return ()=>{active=false;};
  },[token]);
  async function copy() { if(!info)return;try{await navigator.clipboard.writeText(info.temporaryPassword);notify('Temporary password copied.');}catch{notify('Select and copy the password manually.','error');} }
  async function submit(e:React.FormEvent){e.preventDefault();if(busy)return;if(password!==confirm){notify('Passwords do not match.','error');return;}setBusy(true);try{await api.post('/api/auth/access',{token,action:'setup',temporaryPassword:temporary,password});notify('Password saved. You are signed in.');router.replace('/portal');}catch{}finally{setBusy(false);} }
  return <main id="main" className="grid min-h-dvh place-items-center bg-birch-100 px-[var(--spacing-gutter)] py-8"><div className="nw-card w-full max-w-md border-t-4 border-t-honey-600 p-5 sm:p-8"><div className="mb-6"><BrandMark /></div>
    {step===0 ? <div className="grid gap-4"><h1 className="text-xl font-semibold">Activate your account</h1>{busy ? <p className="flex items-center gap-2 text-sm text-ink-muted"><Spinner /> Checking invitation…</p> : <p role="alert" className="text-sm text-danger">{linkError || 'Link unavailable. Request a new link from sign in.'}</p>}</div> : step===1 && info ? <div className="grid gap-4"><h1 className="text-xl font-semibold">Temporary password</h1><p className="break-all text-sm text-ink-muted">{info.email}</p><Field label="Copy this password" htmlFor="temporary-display"><Input id="temporary-display" readOnly value={info.temporaryPassword} onFocus={e=>e.target.select()} /></Field><Button variant="secondary" onClick={copy}>Copy password</Button><Button onClick={()=>setStep(2)}>Next: Set new password</Button></div> : <form onSubmit={submit} className="grid gap-4"><h1 className="text-xl font-semibold">Set your password</h1><Field label="Temporary password" htmlFor="temporary" required><Input id="temporary" value={temporary} onChange={e=>setTemporary(e.target.value)} required autoComplete="off" /></Field><Field label="New password" htmlFor="new-password" hint="At least 12 characters" required><Input id="new-password" type="password" minLength={12} maxLength={256} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required /></Field><Field label="Confirm password" htmlFor="confirm-password" required><Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required /></Field><Button disabled={busy} type="submit">{busy?<><Spinner/> Saving…</>:'Set password & sign in'}</Button><Button type="button" variant="secondary" onClick={()=>setStep(1)} disabled={busy}>Back</Button></form>}
    <LinkButton href="/sign-in" variant="ghost" className="mt-5">Back to sign in</LinkButton></div></main>;
}
