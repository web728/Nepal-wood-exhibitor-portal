import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BrandLink } from '@/components/Brand';
import { SignOutButton } from '@/components/SignOutButton';
import { currentUser } from '@/lib/session';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect('/sign-in');
  if (user.role !== 'exhibitor') redirect('/admin');

  return (
    <div className="min-h-dvh bg-birch-100">
      <header className="sticky top-0 z-30 border-b border-birch-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[var(--container-site)] items-center justify-between px-[var(--spacing-gutter)]">
          <BrandLink href="/portal" />
          <nav className="flex items-center gap-1">
            <Link href="/info" className="hidden rounded-ui px-3 py-2 text-sm font-medium text-ink-soft hover:bg-birch-100 hover:text-honey-700 sm:block">Information centre</Link>
            <Link href="/info" className="rounded-ui px-2 py-2 text-sm font-medium text-ink-soft hover:bg-birch-100 hover:text-honey-700 sm:hidden" aria-label="Information centre">Info</Link>
            <SignOutButton />
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[var(--container-site)] px-[var(--spacing-gutter)] py-6">{children}</main>
    </div>
  );
}
