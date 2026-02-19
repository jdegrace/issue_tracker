"use client";

import React, { useEffect, useState } from "react";

type IssueState = "open" | "in_progress" | "resolved" | "closed";
type Risk = "low" | "medium" | "high";

const defaultForm = {
  project: "",
  summary: "",
  platform: "",
  saRisk: "medium" as Risk,
  state: "open" as IssueState,
  pr: "",
  owner: "",
  tags: "",
  description: "",
};

export default function LogIssueModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState(defaultForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(defaultForm);
      setErrorMsg(null);
      setIsSubmitting(false);
    }
  }, [open]);

  async function create() {
    if (!form.project.trim() || !form.summary.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, tags: form.tags }),
      });

      if (!res.ok) {
        const text = await res.text();
        setErrorMsg(text || `Create failed (HTTP ${res.status})`);
        setIsSubmitting(false);
        return;
      }

      setForm(defaultForm);
      setIsSubmitting(false);
      onCreated();
    } catch (e: any) {
      setErrorMsg(e?.message ?? "Create failed");
      setIsSubmitting(false);
    }
  }

  if (!open) return null;

  const canCreate = !!form.project.trim() && !!form.summary.trim() && !isSubmitting;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 grid place-items-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-lg">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-lg font-semibold">Log Issue</div>
            <div className="text-sm text-slate-500">Create a new issue record</div>
          </div>
          <button
            className="text-slate-500 hover:text-slate-800"
            onClick={() => {
              setForm(defaultForm);
              setErrorMsg(null);
              setIsSubmitting(false);
              onClose();
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Project" value={form.project} onChange={(v) => setForm({ ...form, project: v })} />
          <Field label="Platform" value={form.platform} onChange={(v) => setForm({ ...form, platform: v })} />

          <div>
            <label className="text-xs text-slate-500">SA Risk</label>
            <select
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={form.saRisk}
              onChange={(e) => setForm({ ...form, saRisk: e.target.value as Risk })}
            >
              <option value="high">high</option>
              <option value="medium">medium</option>
              <option value="low">low</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-500">State</label>
            <select
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value as IssueState })}
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <Field label="PR (optional)" value={form.pr} onChange={(v) => setForm({ ...form, pr: v })} />
          <Field label="Owner (optional)" value={form.owner} onChange={(v) => setForm({ ...form, owner: v })} />
        </div>

        <div className="mt-3">
          <Field label="Summary" value={form.summary} onChange={(v) => setForm({ ...form, summary: v })} />
        </div>

        <div className="mt-3">
          <Field label="Tags (comma-separated)" value={form.tags} onChange={(v) => setForm({ ...form, tags: v })} />
        </div>

        <div className="mt-3">
          <label className="text-xs text-slate-500">Description (optional)</label>
          <textarea
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        {errorMsg ? (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {errorMsg}
          </div>
        ) : null}

        <div className="mt-5 flex items-center justify-end gap-2">
          {!form.project.trim() || !form.summary.trim() ? (
            <div className="mr-auto text-xs text-slate-500">Project and Summary are required.</div>
          ) : null}

          <button
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm hover:bg-slate-50 disabled:opacity-40"
            onClick={() => {
              setForm(defaultForm);
              setErrorMsg(null);
              setIsSubmitting(false);
              onClose();
            }}
            disabled={isSubmitting}
          >
            Cancel
          </button>

          <button
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800 disabled:opacity-40"
            disabled={!canCreate}
            onClick={create}
          >
            {isSubmitting ? "Creating..." : "Create Issue"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="text-xs text-slate-500">{label}</label>
      <input
        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-200"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

