'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/exhibitors', label: 'Exhibitors' },
  { href: '/admin/reminders', label: 'Reminders & email' },
  { href: '/admin/reports', label: 'Reports' },
  { href: '/admin/settings', label: 'Settings' },
  { href: '/info', label: 'Information centre' },
];

export function AdminNav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));
  return (
    <nav aria-label="Organizer sections" className="shrink-0">
      <ul className="flex gap-1 overflow-x-auto pb-1 md:w-52 md:flex-col md:overflow-visible md:pb-0">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className={`block whitespace-nowrap rounded-ui px-3 py-2 text-sm font-medium transition-colors ${
                isActive(l.href) ? 'bg-timber-900 text-birch-50' : 'text-ink-soft hover:bg-white hover:text-honey-700'
              }`}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
