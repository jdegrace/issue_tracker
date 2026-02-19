// components/IssueTable.tsx
import React from "react";

type IssueState = "open" | "in_progress" | "resolved" | "closed";
type Risk = "low" | "medium" | "high";

export type Issue = {
  id: string;
  key: string;
  project: string;
  summary: string;
  platform: string;
  saRisk: Risk;
  state: IssueState;
  pr?: string | null;
  owner?: string | null;
  tags?: string[];
  description?: string | null;
  updatedAt: string;
  history?: Array<{ id: string; at: string; by: string; event: string }>;
};

function stateLabel(s: IssueState) {
  switch (s) {
    case "open":
      return "Open";
    case "in_progress":
      return "In Progress";
    case "resolved":
      return "Resolved";
    case "closed":
      return "Closed";
  }
}

function fmtWhen(iso: string) {
  const d = new Date(iso);
  const date = d.toLocaleDateString();
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return `${date} ${time}`;
}

function isSummaryUpdateEvent(raw: string) {
  const s = (raw ?? "").trim();
  if (!s) return false;
  const low = s.toLowerCase();

  if (low === "created" || low === "edited") return false;
  if (low.startsWith("previous:")) return false;

  if (low.includes("summary update")) return false;
  if (low.includes('summary: "')) return false;
  if (low.includes("->") || low.includes("→")) return false;
  if (low.startsWith("state")) return false;

  return true;
}

function displaySummaryEvent(raw: string) {
  const s = (raw ?? "").trim();
  return s.replace(/^update:\s*/i, "");
}

export default function IssueTable({
  issues,
  onStateChange,
  onEdit,
  onDelete,
}: {
  issues: Issue[];
  onStateChange: (id: string, newState: IssueState) => void;
  onEdit: (issue: Issue) => void;
  onDelete: (issue: Issue) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase tracking-wide text-slate-400 border-b">
          <tr>
            <th className="py-3 pr-4">Project</th>
            <th className="py-3 pr-4">Summary</th>
            <th className="py-3 pr-4">Platform</th>
            <th className="py-3 pr-4">SA Risk</th>
            <th className="py-3 pr-4">State</th>
            <th className="py-3 pr-4">Date</th>
            <th className="py-3 pr-2">Actions</th>
          </tr>
        </thead>

        <tbody>
          {issues.map((it) => {
            const summaryUpdates = (it.history ?? [])
              .filter((h) => isSummaryUpdateEvent(h.event))
              .slice(0, 4);

            return (
              <tr key={it.id} className="border-b last:border-b-0 align-top">
                <td className="py-4 pr-4">
                  <div className="font-medium">{it.project}</div>
                  <div className="text-slate-400 text-xs">{it.key}</div>
                </td>

                <td className="py-4 pr-4">
                  <div className="font-medium">{it.summary}</div>
                  {it.pr ? <div className="text-slate-400 text-xs">{it.pr}</div> : null}

                  {summaryUpdates.length > 0 ? (
                    <div className="mt-2 space-y-1">
                      {summaryUpdates.map((h) => (
                        <div key={h.id} className="text-xs text-slate-500">
                          <span className="whitespace-nowrap">{fmtWhen(h.at)}</span>{" "}
                          <span className="text-slate-400">•</span>{" "}
                          <span className="text-slate-600">{displaySummaryEvent(h.event)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-slate-400">No summary updates yet</div>
                  )}
                </td>

                <td className="py-4 pr-4">{it.platform}</td>

                <td className="py-4 pr-4">
                  <Pill tone={it.saRisk === "high" ? "amber" : it.saRisk === "medium" ? "slate" : "emerald"}>
                    {it.saRisk}
                  </Pill>
                </td>

                <td className="py-4 pr-4">
                  <Pill
                    tone={
                      it.state === "open"
                        ? "rose"
                        : it.state === "in_progress"
                          ? "amber"
                          : it.state === "resolved"
                            ? "emerald"
                            : "slate"
                    }
                  >
                    {stateLabel(it.state)}
                  </Pill>
                </td>

                <td className="py-4 pr-4 text-slate-500">{new Date(it.updatedAt).toLocaleDateString()}</td>

                <td className="py-4 pr-2">
                  <div className="flex items-center gap-2">
                    <select
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                      value={it.state}
                      onChange={(e) => onStateChange(it.id, e.target.value as IssueState)}
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>

                    <button
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50"
                      onClick={() => onEdit(it)}
                    >
                      Edit
                    </button>

                    <button
                      className="rounded-lg border border-rose-200 px-2 py-1 text-xs text-rose-700 hover:bg-rose-50"
                      onClick={() => {
                        const ok = confirm(
                          `Delete ${it.key}? This will permanently delete the issue and all history entries.`
                        );
                        if (ok) onDelete(it);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}

          {issues.length === 0 ? (
            <tr>
              <td colSpan={7} className="py-10 text-center text-slate-400">
                No issues match your filters.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}

function Pill({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: "rose" | "amber" | "emerald" | "slate";
}) {
  const cls =
    tone === "rose"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : tone === "amber"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : tone === "emerald"
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-slate-50 text-slate-700 border-slate-200";

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${cls}`}>
      {children}
    </span>
  );
}




