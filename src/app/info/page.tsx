import Link from 'next/link';
import { BrandLink } from '@/components/Brand';
import { InfoCenter } from '@/components/InfoCenter';
import { INFO_SECTIONS } from '@/lib/content';
import { CONTACTS, HOTELS, SCHEDULE, type Contact, type Hotel, type ScheduleItem } from '@/lib/defaults';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function InfoPage() {
  let contacts: Contact[] = CONTACTS;
  let hotels: Hotel[] = HOTELS;
  let schedule: ScheduleItem[] = SCHEDULE;
  try {
    const s = await getSettings();
    contacts = s.contacts;
    hotels = s.hotels;
    schedule = s.schedule;
  } catch {
    // DB unavailable — fall back to the static operational data.
  }

  return (
    <div className="min-h-dvh bg-birch-100">
      <header className="sticky top-0 z-30 border-b border-birch-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[var(--container-site)] items-center justify-between px-[var(--spacing-gutter)]">
          <BrandLink />
          <Link href="/" className="text-sm font-medium text-ink-soft hover:text-honey-700">← Home</Link>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[var(--container-site)] px-[var(--spacing-gutter)] py-6">
        <div className="mb-5">
          <h1 className="font-display text-2xl font-bold text-timber-900">Information centre</h1>
          <p className="text-sm text-ink-soft">Schedule, venue rules, contacts, travel and logistics.</p>
        </div>
        <InfoCenter sections={INFO_SECTIONS} contacts={contacts} hotels={hotels} schedule={schedule} />
      </main>
    </div>
  );
}
