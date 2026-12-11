'use client';

import { useMemo, useState } from 'react';

interface Section { id: string; title: string; category: string; points: string[] }
interface Contact { group: string; name: string; role?: string; phone?: string; email?: string; address?: string }
interface Hotel { name: string; location?: string; contactName?: string; phone?: string; email?: string; note?: string }
interface ScheduleItem { date: string; time: string; description: string; phase: string }

export function InfoCenter({ sections, contacts, hotels, schedule }: { sections: Section[]; contacts: Contact[]; hotels: Hotel[]; schedule: ScheduleItem[] }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const categories = useMemo(() => ['All', ...Array.from(new Set(sections.map((s) => s.category)))], [sections]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return sections.filter((s) => {
      if (cat !== 'All' && s.category !== cat) return false;
      if (!needle) return true;
      return s.title.toLowerCase().includes(needle) || s.points.some((p) => p.toLowerCase().includes(needle));
    });
  }, [sections, q, cat]);

  return (
    <div className="grid gap-5">
      <div className="nw-card p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <input className="nw-input" placeholder="Search the information centre…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
          <select className="nw-input sm:w-56" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-ink-muted">No topics match “{q}”.</p>
      ) : (
        <div className="grid gap-3">
          {filtered.map((s) => (
            <details key={s.id} className="nw-card overflow-hidden p-0" open={Boolean(q)}>
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-display text-base font-semibold text-timber-900 hover:bg-birch-50">
                <span>{s.title}</span>
                <span className="rounded-full bg-birch-200 px-2 py-0.5 text-xs font-medium text-ink-muted">{s.category}</span>
              </summary>
              <ul className="list-disc space-y-1.5 border-t border-birch-200 px-9 py-4 text-sm text-ink-soft">
                {s.points.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </details>
          ))}
        </div>
      )}

      {(cat === 'All' || cat === 'Schedule') && (
        <section className="nw-card p-5">
          <h2 className="font-display text-lg font-semibold text-timber-900">Full event schedule</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead><tr className="border-b border-birch-200 text-left text-ink-muted"><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Time</th><th className="py-2 pr-3">Phase</th><th className="py-2">Activity</th></tr></thead>
              <tbody>
                {schedule.map((s, i) => (
                  <tr key={i} className="border-b border-birch-100"><td className="py-2 pr-3 whitespace-nowrap">{s.date}</td><td className="py-2 pr-3 whitespace-nowrap">{s.time}</td><td className="py-2 pr-3 capitalize">{s.phase}</td><td className="py-2">{s.description}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="nw-card p-5">
        <h2 className="font-display text-lg font-semibold text-timber-900">Contacts</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {contacts.map((c, i) => (
            <div key={i} className="rounded-ui border border-birch-200 p-3 text-sm">
              <div className="text-xs font-medium uppercase tracking-wide text-ink-muted">{c.group}</div>
              <div className="font-semibold text-timber-900">{c.name}</div>
              {c.role && <div className="text-ink-muted">{c.role}</div>}
              {c.phone && <div className="mt-1">📞 {c.phone.split(',').map((p, j) => <a key={j} href={`tel:${p.replace(/[^+\d]/g, '')}`} className="text-honey-700 hover:underline">{p.trim()}{j < c.phone!.split(',').length - 1 ? ', ' : ''}</a>)}</div>}
              {c.email && <div>✉ <a href={`mailto:${c.email}`} className="text-honey-700 hover:underline">{c.email}</a></div>}
              {c.address && <div className="mt-1 text-ink-muted">{c.address}</div>}
            </div>
          ))}
        </div>
      </section>

      <section className="nw-card p-5">
        <h2 className="font-display text-lg font-semibold text-timber-900">Partner hotels</h2>
        <p className="mt-1 text-xs text-ink-muted">Confirm current rates and availability directly with each hotel.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {hotels.map((h, i) => (
            <div key={i} className="rounded-ui border border-birch-200 p-3 text-sm">
              <div className="font-semibold text-timber-900">{h.name}</div>
              {h.location && <div className="text-ink-muted">{h.location}</div>}
              {h.contactName && <div className="mt-1">{h.contactName}</div>}
              {h.phone && <div>📞 <a href={`tel:${h.phone.replace(/[^+\d]/g, '')}`} className="text-honey-700 hover:underline">{h.phone}</a></div>}
              {h.email && <div>✉ <a href={`mailto:${h.email}`} className="text-honey-700 hover:underline">{h.email}</a></div>}
              {h.note && <div className="mt-1 text-xs text-ink-muted">{h.note}</div>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
