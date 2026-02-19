// app/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import IssueTable, { Issue } from "@/components/IssueTable";
import StatCards from "@/components/StatCards";
import LogIssueModal from "@/components/LogIssueModal";
import EditIssueModal from "@/components/EditIssueModal";

type IssueState = "open" | "in_progress" | "resolved" | "closed";

export default function Page() {
  const [tab, setTab] = useState<"active" | "history">("active");
  const [q, setQ] = useState("");
  const [state, setState] = useState<string>("all");
  const [risk, setRisk] = useState<string>("all");

  const [issues, setIssues] = useState<Issue[]>([]);
  const [counts, setCounts] = useState<Record<IssueState, number>>({
    open: 0,
    in_progress: 0,
    resolved: 0,
    closed: 0,
  });

  const [logOpen, setLogOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<Issue | null>(null);

  async function load() {
    const params = new URLSearchParams({ tab, q, state, risk });
    const res = await fetch(`/api/issues?${params.toString()}`, { cache: "no-store" });
    const json = await res.json();
    setIssues(json.issues ?? []);
    setCounts(json.counts ?? counts);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, q, state, risk]);

  const issueCountLabel = useMemo(
    () => `${issues.length} issue${issues.length === 1 ? "" : "s"}`,
    [issues.length]
  );

  async function onStateChange(id: string, newState: IssueState) {
    await fetch(`/api/issues/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ state: newState, event: "edited", by: "user" }),
    });
    await load();
  }

  function onEdit(issue: Issue) {
    setEditing(issue);
    setEditOpen(true);
  }

  async function onDelete(issue: Issue) {
    const ok = confirm(`Delete ${issue.key}? This permanently deletes the issue and all history.`);
    if (!ok) return;

    const res = await fetch(`/api/issues/${issue.id}`, { method: "DELETE" });
    if (!res.ok) {
      const txt = await res.text();
      alert(txt || "Delete failed");
      return;
    }
    await load();
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-slate-900 text-white grid place-items-center text-xl">
              !
            </div>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Issue Tracker</h1>
              <p className="text-slate-500">Track, manage, and close issues</p>
            </div>
          </div>

          <button
            className="rounded-2xl bg-slate-900 px-4 py-2 text-white hover:bg-slate-800"
            onClick={() => setLogOpen(true)}
          >
            + Log Issue
          </button>
        </div>

        <div className="mt-8">
          <StatCards counts={counts} />
        </div>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="p-5">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-2xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setTab("active")}
                  className={[
                    "rounded-xl px-4 py-2 text-sm transition",
                    tab === "active"
                      ? "bg-white shadow-sm text-slate-900"
                      : "text-slate-600 hover:text-slate-900",
                  ].join(" ")}
                >
                  Active
                </button>

                <button
                  type="button"
                  onClick={() => setTab("history")}
                  className={[
                    "rounded-xl px-4 py-2 text-sm transition",
                    tab === "history"
                      ? "bg-white shadow-sm text-slate-900"
                      : "text-slate-600 hover:text-slate-900",
                  ].join(" ")}
                >
                  History
                </button>
              </div>

              <div className="text-slate-500 text-sm">{issueCountLabel}</div>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-200"
                placeholder="Search by project or summary..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />

              <div className="flex items-center gap-2">
                <select
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                >
                  <option value="all">All States</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>

                <select
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={risk}
                  onChange={(e) => setRisk(e.target.value)}
                >
                  <option value="all">All Risks</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>

            <div className="mt-5">
              <IssueTable issues={issues} onStateChange={onStateChange} onEdit={onEdit} onDelete={onDelete} />
            </div>
          </div>
        </div>
      </div>

      <LogIssueModal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        onCreated={async () => {
          setLogOpen(false);
          await load();
        }}
      />

      <EditIssueModal
        open={editOpen}
        issue={editing as any}
        onClose={() => {
          setEditOpen(false);
          setEditing(null);
        }}
        onSaved={load}
      />
    </main>
  );
}

