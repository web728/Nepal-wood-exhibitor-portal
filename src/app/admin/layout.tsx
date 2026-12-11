import { redirect } from 'next/navigation';
import { BrandLink } from '@/components/Brand';
import { SignOutButton } from '@/components/SignOutButton';
import { AdminNav } from '@/components/AdminNav';
import { currentUser } from '@/lib/session';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect('/sign-in');
  if (user.role !== 'admin') redirect('/portal');

  return (
    <div className="min-h-dvh bg-birch-100">
      <header className="sticky top-0 z-30 border-b border-birch-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[var(--container-site)] items-center justify-between px-[var(--spacing-gutter)]">
          <BrandLink href="/admin" />
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-ink-muted sm:inline">{user.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-[var(--container-site)] flex-col gap-4 md:flex-row md:gap-6 px-[var(--spacing-gutter)] py-6">
        <AdminNav />
        <main id="main" className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
