import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { currentUser } from "@/lib/session";
import { getExhibitor } from "@/lib/exhibitors";
import { PrintButton } from "@/components/PrintButton";
export default async function PrintBadges({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const u = await currentUser();
  if (!u || u.role !== "admin") redirect("/sign-in");
  const { id } = await params;
  const e = await getExhibitor(id);
  if (!e) notFound();
  const badges = e.r?.badges ?? [];
  return (
    <div className="grid gap-5">
      <div className="nw-no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/admin/exhibitors/${id}`}
            className="text-sm text-honey-700"
          >
            ← Exhibitor details
          </Link>
          <h1 className="text-2xl font-bold">Print exhibitor badges</h1>
          <p className="text-sm text-ink-muted">
            {e.company} · {badges.length} registered staff
          </p>
        </div>
        {e.active && e.scheme && e.stalls?.length > 0 && badges.length > 0 && (
          <PrintButton />
        )}
      </div>
      {!e.active || !e.scheme || !e.stalls?.length ? (
        <p>
          Activate the exhibitor and allocate a stall before printing badges.
        </p>
      ) : badges.length === 0 ? (
        <p>No badge details submitted.</p>
      ) : (
        <div className="nw-badge-print">
          {badges.map((p, i) => (
            <article className="nw-print-badge" key={i}>
              <Image
                src="/logo/logo.jpg"
                width={135}
                height={60}
                alt="Nepal Wood"
                unoptimized
              />
              <h2>{p.name}</h2>
              <p>{p.designation}</p>
              <p className="font-semibold">{e.company}</p>
              <p className="text-sm">
                {e.stalls.map((s) => `${s.hall}/${s.stall}`).join(", ")}
              </p>
              <p className="nw-badge-kind">EXHIBITOR</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
