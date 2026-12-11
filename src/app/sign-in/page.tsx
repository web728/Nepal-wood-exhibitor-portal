'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandLink } from '@/components/Brand';
import { Button, Field, Input, Spinner } from '@/components/ui';
import { api, notify } from '@/lib/client';
import Link from 'next/link';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [reset, setReset] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (busy) return; setBusy(true);
    try {
      if (reset) {
        const res = await api.post<{ message: string }>('/api/auth/renew', { email });
        notify(res.message, 'warning'); setReset(false);
      } else {
        const res = await api.post<{ role: string }>('/api/auth/login', { email, password });
        notify('Signed in successfully.'); router.replace(res.role === 'admin' ? '/admin' : '/portal');
      }
    } catch { /* shared API error notification */ } finally { setBusy(false); }
  }
  return <div className="flex min-h-dvh flex-col bg-birch-100">
    <header className="border-b border-birch-200 bg-white"><div className="mx-auto flex min-h-16 max-w-[var(--container-site)] flex-wrap items-center justify-between gap-2 px-[var(--spacing-gutter)] py-2"><BrandLink /><Link href="/info" className="text-sm text-honey-700">Event information</Link></div></header>
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-[var(--spacing-gutter)] py-10">
      <div className="nw-card border-t-4 border-t-honey-600 p-5 sm:p-8">
        <h1 className="mb-1 text-2xl font-semibold">{reset ? 'Reset password' : 'Sign in'}</h1>
        <p className="mb-6 text-sm text-ink-muted">{reset ? 'Enter your registered exhibitor email.' : 'Nepal Wood Exhibitor Portal'}</p>
        <form onSubmit={submit} className="grid gap-4">
          <Field label="Email address" htmlFor="email" required><Input id="email" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required /></Field>
          {!reset && <Field label="Password" htmlFor="password" required><div className="relative"><Input id="password" className="pr-16" type={show?'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required /><button type="button" className="absolute inset-y-0 right-2 px-2 text-xs font-medium text-honey-700" onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></div></Field>}
          <Button type="submit" disabled={busy}>{busy ? <><Spinner /> {reset?'Sending…':'Signing in…'}</> : reset?'Send reset link':'Sign in'}</Button>
          <button type="button" disabled={busy} className="text-left text-sm font-medium text-honey-700 hover:underline" onClick={()=>{setReset(!reset);setPassword('');}}>{reset?'Back to sign in':'Forgot password?'}</button>
        </form>
      </div><p className="mt-5 text-center text-xs text-ink-muted">28–31 January 2027 · Bhrikuti Mandap, Kathmandu</p>
    </main></div>;
}
