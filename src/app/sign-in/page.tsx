'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button, Field, Input, Spinner } from '@/components/ui';
import { api, notify } from '@/lib/client';
import Link from 'next/link';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [reset, setReset] = useState(false);
  const [setup, setSetup] = useState(false);
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [navigating, setNavigating] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (busy || navigating) return;
    if (setup && (next !== confirm || next === password)) { notify('Choose a different password and make sure both entries match.', 'error'); return; }
    setBusy(true);
    try {
      if (reset) {
        const res = await api.post<{ message: string }>('/api/auth/renew', { email });
        notify(res.message); setReset(false);
      } else {
        const res = await api.post<{ role?: string; requiresPassword?: boolean }>('/api/auth/login', { email, password, ...(setup ? { newPassword: next } : {}) });
        if (res.requiresPassword) { setSetup(true); return; }
        setNavigating(true); notify('Signed in successfully.');
        router.replace(res.role === 'admin' ? '/admin' : '/portal');
      }
    } catch { /* shared API error notification */ } finally { setBusy(false); }
  }
  function back() { setSetup(false); setReset(false); setPassword(''); setNext(''); setConfirm(''); }
  return <main id="main" className="nw-login">
    <section className="nw-login-story">
      <div className="nw-story-inner">
        <a href="https://nepalwood.com.np/" className="nw-login-logo"><Image src="/logo/nepal-wood-expo-logo-color-and-white.png" alt="Nepal Wood International Expo" width={320} height={143} priority className="h-auto w-full object-contain" /></a>
        <div className="nw-story-copy"><p className="nw-edition">12th edition / 2027</p><h1>Where Nepal’s wood industry does business.</h1><p>Woodworking machinery, furniture hardware, plywood, laminates and raw materials.</p></div>
        <div className="nw-event-details"><div><span>28–31 January 2027</span><small>Four days of business</small></div><div><span>Bhrikuti Mandap</span><small>Kathmandu, Nepal</small></div></div>
        <a className="nw-site-link" href="https://nepalwood.com.np/">Visit official website <span aria-hidden="true">↗</span></a>
      </div>
    </section>
    <section className="nw-login-form-side">
      <div className="nw-login-top"><span>Exhibitor portal</span><Link href="/info">Event information ↗</Link></div>
      <div className="nw-login-form">
        <p className="nw-form-kicker">NEPAL WOOD 2027</p>
        <h2>{setup ? 'Set your password' : reset ? 'Reset password' : 'Welcome back'}</h2>
        <p className="mb-7 text-sm text-ink-muted">{setup ? 'Create your own password to continue.' : reset ? 'Enter your registered exhibitor email.' : 'Sign in to manage your exhibition.'}</p>
        <form onSubmit={submit} className="grid gap-5">
          <Field label="Email address" htmlFor="email" required><Input id="email" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required disabled={setup || busy || navigating} placeholder="you@company.com" /></Field>
          {setup ? <><Field label="New password" htmlFor="new-password" hint="At least 6 characters" required><Input id="new-password" type="password" minLength={6} maxLength={256} autoComplete="new-password" value={next} onChange={e=>setNext(e.target.value)} required /></Field><Field label="Confirm password" htmlFor="confirm-password" required><Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required /></Field></> : !reset && <Field label="Password" htmlFor="password" required><div className="relative"><Input id="password" className="pr-16" type={show?'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Enter your password" /><button type="button" className="absolute inset-y-0 right-2 px-2 text-xs font-medium text-honey-700" onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></div></Field>}
          <Button className="min-h-12" type="submit" disabled={busy || navigating}>{busy || navigating ? <><Spinner /> {navigating?'Opening dashboard…':reset?'Sending…':setup?'Saving…':'Signing in…'}</> : setup?'Set password & sign in':reset?'Send reset link':'Sign in'}</Button>
          <button type="button" disabled={busy || navigating} className="text-left text-sm font-medium text-honey-700 hover:underline" onClick={()=>{if(setup || reset) back();else {setReset(true);setPassword('');}}}>{setup || reset?'Back to sign in':'Forgot password?'}</button>
        </form>
      </div>
      <footer className="nw-login-footer">© Nepal Wood International Expo</footer>
    </section>
  </main>;
}
