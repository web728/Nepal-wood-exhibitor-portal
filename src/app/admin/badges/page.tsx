import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import { COLLECTIONS, getDb } from '@/lib/db';
import type { ExhibitorDoc } from '@/lib/types';
import { Card, Badge } from '@/components/ui';
export default async function AdminBadges(){
 const user=await currentUser();if(!user||user.role!=='admin')redirect('/sign-in');
 const db=await getDb();const rows=await db.collection<ExhibitorDoc>(COLLECTIONS.exhibitors).find({'r.badges.0':{$exists:true}}).project<Pick<ExhibitorDoc,'_id'|'company'|'email'|'active'|'scheme'|'stalls'|'r'>>({company:1,email:1,active:1,scheme:1,stalls:1,'r.badges':1}).sort({company:1}).toArray();
 return <div className="grid gap-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Exhibitor badges</h1><p className="text-sm text-ink-muted">{rows.reduce((n,e)=>n+(e.r?.badges?.length??0),0)} staff registered</p></div><Link href="/admin/reports" className="rounded-ui border border-birch-300 bg-white px-4 py-2 text-sm font-medium">Excel reports</Link></div><Card><div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead><tr className="border-b border-birch-200 text-ink-muted"><th className="p-3">Company</th><th className="p-3">Hall / Stall</th><th className="p-3">Staff</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead><tbody>{rows.map(e=><tr key={String(e._id)} className="border-b border-birch-100"><td className="p-3 font-medium">{e.company||e.email}</td><td className="p-3">{(e.stalls??[]).map(s=>`${s.hall}/${s.stall}`).join(', ')||'—'}</td><td className="p-3">{e.r?.badges?.length??0}</td><td className="p-3"><Badge tone={e.active&&e.scheme&&e.stalls?.length?'success':'warning'}>{e.active&&e.scheme&&e.stalls?.length?'Allocated':'Not allocated / inactive'}</Badge></td><td className="p-3"><Link className="text-honey-700 underline" href={`/admin/exhibitors/${String(e._id)}/badges`}>View / print</Link></td></tr>)}</tbody></table>{rows.length===0&&<p className="p-5 text-ink-muted">No badge registrations yet.</p>}</div></Card></div>;
}
