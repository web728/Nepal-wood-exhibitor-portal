import { redirect } from 'next/navigation';
import { WorkspaceShell } from '@/components/WorkspaceShell';
import { currentUser } from '@/lib/session';
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
 const user=await currentUser(); if(!user)redirect('/sign-in'); if(user.role!=='admin')redirect('/portal');
 return <WorkspaceShell role="admin" email={user.email}>{children}</WorkspaceShell>;
}
