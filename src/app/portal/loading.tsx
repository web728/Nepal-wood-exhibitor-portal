export default function Loading() {
  return <div role="status" aria-label="Loading workspace" className="mx-auto grid w-full max-w-[var(--container-site)] gap-5 p-5"><div className="h-7 w-48 animate-pulse rounded-ui bg-birch-300"/><div className="grid gap-3 sm:grid-cols-3">{[0,1,2].map(i=><div key={i} className="nw-card h-24 animate-pulse bg-birch-50"/>)}</div><div className="nw-card h-56 animate-pulse bg-birch-50"/><span className="sr-only">Loading workspace…</span></div>;
}
