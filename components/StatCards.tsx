export default function StatCards({
  counts,
}: {
  counts: { open: number; in_progress: number; resolved: number; closed: number };
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card title="Open" value={counts.open} tone="rose" />
      <Card title="In Progress" value={counts.in_progress} tone="amber" />
      <Card title="Resolved" value={counts.resolved} tone="emerald" />
      <Card title="Closed" value={counts.closed} tone="slate" />
    </div>
  );
}

function Card({ title, value, tone }: { title: string; value: number; tone: "rose" | "amber" | "emerald" | "slate" }) {
  const bg =
    tone === "rose" ? "bg-rose-50 border-rose-100" :
    tone === "amber" ? "bg-amber-50 border-amber-100" :
    tone === "emerald" ? "bg-emerald-50 border-emerald-100" :
    "bg-slate-50 border-slate-100";

  return (
    <div className={`rounded-2xl border ${bg} p-5`}>
      <div className="text-xs tracking-widest text-slate-400 uppercase">{title}</div>
      <div className="mt-2 text-4xl font-semibold">{value}</div>
    </div>
  );
}
