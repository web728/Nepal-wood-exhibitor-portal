import { redirect } from 'next/navigation';
import { WorkspaceShell } from '@/components/WorkspaceShell';
import { currentUser } from '@/lib/session';
import { getExhibitor } from '@/lib/exhibitors';
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
 const user=await currentUser(); if(!user)redirect('/sign-in'); if(user.role!=='exhibitor')redirect('/admin');
 const exhibitor=await getExhibitor(user.exhibitorId ?? '');
 return <WorkspaceShell role="exhibitor" email={user.email} allocated={Boolean(exhibitor?.scheme&&exhibitor.stalls?.length)} scheme={exhibitor?.scheme}>{children}</WorkspaceShell>;
}
