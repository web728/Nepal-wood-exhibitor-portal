'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, notify } from '@/lib/client';
import { Button, Spinner } from '@/components/ui';
export function SignOutButton() {
  const router = useRouter(); const [busy,setBusy]=useState(false);
  async function signOut() { if(busy)return;setBusy(true);try{await api.post('/api/auth/logout');notify('Signed out.');router.replace('/sign-in');}catch{}finally{setBusy(false);} }
  return <Button variant="ghost" size="sm" disabled={busy} onClick={signOut}>{busy?<Spinner/>:'Sign out'}</Button>;
}
