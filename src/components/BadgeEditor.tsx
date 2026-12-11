'use client';
import { useState } from 'react';
import { api,notify } from '@/lib/client';
import { Button,Card,Field,Input,Spinner } from './ui';
export type BadgePerson = {name:string;designation:string;email:string};
export function BadgeEditor({initial,onSaved}:{initial:BadgePerson[];onSaved:(people:BadgePerson[])=>void}) {
 const [people,setPeople]=useState<BadgePerson[]>(initial);const [busy,setBusy]=useState(false);
 const edit=(i:number,k:keyof BadgePerson,v:string)=>setPeople(old=>old.map((p,j)=>i===j?{...p,[k]:v}:p));
 return <Card><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Exhibitor badges</h2><p className="text-sm text-ink-muted">Register staff names for organizer badge printing.</p></div><Button variant="secondary" disabled={busy||people.length>=50} onClick={()=>setPeople(old=>[...old,{name:'',designation:'',email:''}])}>+ Add person</Button></div>
 <form className="mt-5 grid gap-3" onSubmit={async e=>{e.preventDefault();if(busy)return;if(people.some(p=>!p.name.trim())){notify('Enter every staff member’s name.','error');return;}setBusy(true);try{const res=await api.patch<{badges:BadgePerson[]}>('/api/me/badges',{badges:people});setPeople(res.badges);onSaved(res.badges);}catch{/* global feedback */}finally{setBusy(false);}}}>
 {people.length===0&&<p className="rounded-ui border border-dashed border-birch-300 p-5 text-sm text-ink-muted">No staff registered yet.</p>}
 {people.map((p,i)=><div key={i} className="rounded-ui border border-birch-200 p-4"><div className="mb-3 flex items-center justify-between"><strong>Staff member {i+1}</strong><Button variant="ghost" size="sm" disabled={busy} onClick={()=>setPeople(old=>old.filter((_,j)=>i!==j))}>Remove</Button></div><div className="grid gap-3 sm:grid-cols-2"><Field label="Full name" required><Input required maxLength={120} value={p.name} onChange={e=>edit(i,'name',e.target.value)}/></Field><Field label="Designation"><Input maxLength={120} value={p.designation} onChange={e=>edit(i,'designation',e.target.value)}/></Field><Field label="Email (optional)"><Input type="email" maxLength={200} value={p.email} onChange={e=>edit(i,'email',e.target.value)}/></Field></div></div>)}
 <div><Button type="submit" disabled={busy}>{busy?<Spinner/>:'Save badge details'}</Button></div></form></Card>;
}
