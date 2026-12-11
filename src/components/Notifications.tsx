'use client';
import { useEffect, useState } from 'react';
import type { Notice } from '@/lib/client';
export function Notifications() {
  const [items,setItems]=useState<Notice[]>([]);
  useEffect(()=>{const timers=new Set<ReturnType<typeof setTimeout>>();const listener=(event:Event)=>{const n=(event as CustomEvent<Notice>).detail;setItems(old=>[...old.filter(x=>x.id!==n.id),n].slice(-4));if(n.kind!=='loading'){const t=setTimeout(()=>{setItems(old=>old.filter(x=>x.id!==n.id));timers.delete(t);},n.kind==='error'?8500:4500);timers.add(t);}};const remove=(event:Event)=>{const id=(event as CustomEvent<string>).detail;setItems(old=>old.filter(x=>x.id!==id));};window.addEventListener('nw:notice',listener);window.addEventListener('nw:dismiss',remove);return()=>{window.removeEventListener('nw:notice',listener);window.removeEventListener('nw:dismiss',remove);timers.forEach(clearTimeout);};},[]);
  return <div className="nw-notifications" aria-live="polite" aria-atomic="false">{items.map(n=><div key={n.id} role={n.kind==='error'?'alert':'status'} className={`nw-notice nw-notice-${n.kind}`}><span aria-hidden className="nw-notice-icon">{n.kind==='loading'?'…':n.kind==='error'?'!':n.kind==='warning'?'!':'✓'}</span><span className="min-w-0 flex-1 break-words">{n.message}</span><button aria-label="Dismiss notification" type="button" onClick={()=>setItems(old=>old.filter(x=>x.id!==n.id))}>×</button></div>)}</div>;
}
