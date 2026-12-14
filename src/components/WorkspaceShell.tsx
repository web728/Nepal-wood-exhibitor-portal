'use client';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState, createContext, useContext, type ReactNode } from 'react';
import { SignOutButton } from './SignOutButton';
const SectionContext = createContext('overview');
export const useWorkspaceSection = () => useContext(SectionContext);
type NavItem = { href: string; label: string; icon: string };
const admin: NavItem[] = [
 {href:'/admin',label:'Dashboard',icon:'grid'}, {href:'/admin/exhibitors',label:'Exhibitors',icon:'users'}, {href:'/admin/badges',label:'Exhibitor badges',icon:'badge'}, {href:'/admin/reminders',label:'Communications',icon:'mail'}, {href:'/admin/reports',label:'Reports & exports',icon:'chart'}, {href:'/admin/settings',label:'Settings',icon:'settings'}, {href:'/info',label:'Information centre',icon:'info'},
];
const portal: NavItem[] = [
 {href:'/portal#overview',label:'Dashboard',icon:'grid'}, {href:'/portal#profile',label:'Company profile',icon:'users'}, {href:'/portal#fascia',label:'Fascia name',icon:'file'}, {href:'/portal#extras',label:'Furniture & extras',icon:'box'}, {href:'/portal#power',label:'Power · Form B',icon:'zap'}, {href:'/portal#design',label:'Stall design · Form C',icon:'file'}, {href:'/portal#branding',label:'Venue branding',icon:'image'}, {href:'/portal#badges',label:'Exhibitor badges',icon:'badge'}, {href:'/portal#guidelines',label:'Guidelines & team',icon:'check'}, {href:'/portal#orders',label:'Order summary',icon:'chart'}, {href:'/info',label:'Information centre',icon:'info'},
];
const paths: Record<string,string> = { grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-4 M16 3a4 4 0 0 1 0 8',mail:'M3 5h18v14H3z M3 6l9 7 9-7',chart:'M4 3v18h17 M8 16v-5 M13 16V6 M18 16v-8',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2',info:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20 M12 11v6 M12 7h.01',file:'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8',box:'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',zap:'M13 2L3 14h8l-1 8 11-13h-8z',image:'M3 3h18v18H3z M3 17l6-6 5 5 3-3 4 4 M16 7h.01',badge:'M3 5h18v14H3z M7 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M4 16a3 3 0 0 1 6 0 M13 9h5 M13 14h5',check:'M5 3h14v18H5z M8 12l3 3 5-6'};
function Glyph({name}:{name:string}) {return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]??paths.file}/></svg>}
export function WorkspaceShell({role,email,children,allocated=false,scheme=null}:{role:'admin'|'exhibitor';email:string;children:ReactNode;allocated?:boolean;scheme?:string|null}) {
 const pathname=usePathname(); const [section,setSection]=useState('overview'); const [open,setOpen]=useState(false);
 useEffect(()=>{const sync=()=>{const key=window.location.hash.slice(1);if(!key||portal.some(i=>i.href===`/portal#${key}`)){setSection(key||'overview');if(key)window.scrollTo({top:0,behavior:'auto'});}setOpen(false);};sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)},[]);
 useEffect(()=>{setOpen(false)},[pathname]);
 useEffect(()=>{if(!open)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[open]);
 const items=role==='admin'?admin:portal.filter(i=>{const key=i.href.split('#')[1];return !key||['overview','profile','badges','orders'].includes(key)||(allocated&&(key!=='fascia'||scheme==='Shell')&&(key!=='design'||scheme==='Bare'))});
 const active=(i:NavItem)=>role==='admin'?(i.href==='/admin'?pathname===i.href:pathname.startsWith(i.href)):i.href===`/portal#${section}`;
 const title=items.find(active)?.label??'Dashboard';
 return <SectionContext.Provider value={section}><div className="nw-workspace">
  {open&&<button className="nw-nav-overlay" aria-label="Close navigation" onClick={()=>setOpen(false)}/>}
  <aside className={`nw-sidebar ${open?'nw-sidebar-open':''}`} id="workspace-navigation">
   <Link className="nw-sidebar-brand" href={role==='admin'?'/admin':'/portal#overview'}><Image src="/logo/nepal-wood-expo-logo-color-and-white.png" width={210} height={86} alt="Nepal Wood International Expo" unoptimized/></Link>
   <div className="nw-role"><span className="nw-role-icon"><Glyph name={role==='admin'?'settings':'badge'}/></span><div><strong>{role==='admin'?'Organizer':'Exhibitor'}</strong><small>Nepal Wood 2027</small></div></div>
   <nav aria-label="Workspace sections" className="nw-side-links"><div className="nw-nav-label">WORKSPACE</div>{items.map(i=><Link key={i.href} href={i.href} scroll={false} aria-current={active(i)?'page':undefined} className={active(i)?'nw-nav-active':''} onClick={()=>{if(i.href.includes('#')){setSection(i.href.split('#')[1]);window.scrollTo({top:0,behavior:'auto'});}setOpen(false);}}><Glyph name={i.icon}/><span>{i.label}</span>{active(i)&&<span className="nw-nav-arrow">›</span>}</Link>)}</nav>
   <div className="nw-side-account"><div className="nw-account-line"><span className="nw-avatar">{email.slice(0,2).toUpperCase()}</span><div><strong>{role==='admin'?'Organizer account':'Exhibitor account'}</strong><small>{email}</small></div></div><SignOutButton/></div>
 <div
  className="nw-organizer-credit"
  style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    textAlign: 'center',
  }}
>
  <span>ORGANIZED BY</span>
  <Image
    src="/logo/futurex-logo.png"
    width={135}
    height={60}
    alt="Futurex"
    unoptimized
    style={{ display: 'block', margin: '0 auto', height: 'auto', maxWidth: '100%' }}
  />
</div>
  </aside>
  <div className="nw-workspace-body"><header className="nw-workspace-header"><button className="nw-menu-toggle" aria-controls="workspace-navigation" aria-expanded={open} aria-label="Open navigation" onClick={()=>setOpen(!open)}><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button><div><small>Workspace / {role==='admin'?'Organizer':'Exhibitor'}</small><strong>{title}</strong></div><div className="nw-header-user"><span className="nw-avatar">{email.slice(0,2).toUpperCase()}</span><div><strong>{role==='admin'?'Organizer':'Exhibitor'}</strong><small>{email}</small></div></div></header><main id="main" className="nw-workspace-main">{children}</main></div>
 </div></SectionContext.Provider>;
}
