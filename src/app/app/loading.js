export default function Loading() {
  return (
    <div role="status" className="animate-pulse space-y-5">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-56 rounded-lg bg-brand-100" />
      <div className="h-80 rounded-xl bg-brand-100" />
      <div className="grid gap-4 md:grid-cols-3">{[1, 2, 3].map((i) => <div key={i} className="h-40 rounded-xl bg-brand-100" />)}</div>
    </div>
  );
}
