"use client";

import React, { useEffect, useMemo, useState } from "react";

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
};

type Props = {
  open: boolean;
  issue: Issue | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
};

export default function EditIssueModal({
  open,
  issue,
  onClose,
  onSaved,
}: Props) {
  // 🔥 THIS prevents the lingering overlay fade bug
  if (!open || !issue) return null;

  const initial = useMemo(
    () => ({
      project: issue.project ?? "",
      platform: issue.platform ?? "",
      saRisk: issue.saRisk ?? "medium",
      state: issue.state ?? "open",
      pr: issue.pr ?? "",
      owner: issue.owner ?? "",
      tags: Array.isArray(issue.tags) ? issue.tags.join(", ") : "",
      description: issue.description ?? "",
      summary: issue.summary ?? "",
    }),
    [issue]
  );

  const [form, setForm] = useState(initial);
  const [summaryUpdate, setSummaryUpdate] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingSummary, setIsUpdatingSummary] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(initial);
    setSummaryUpdate("");
    setErrorMsg(null);
    setIsSaving(false);
    setIsUpdatingSummary(false);
  }, [initial]);

  // Save non-summary fields
  async function saveChanges() {
    setIsSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/issues/${issue.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project: form.project,
          platform: form.platform,
          saRisk: form.saRisk,
          state: form.state,
          pr: form.pr,
          owner: form.owner,
          tags: form.tags,
          description: form.description,
          event: "edited",
          by: "user",
        }),
      });

      if (!res.ok) {
        const txt = await res.text();
        setErrorMsg(txt || "Save failed");
        setIsSaving(false);
        return;
      }

      setIsSaving(false);
      await onSaved();
      onClose();
    } catch (e: any) {
      setErrorMsg(e?.message ?? "Save failed");
      setIsSaving(false);
    }
  }

  // Add summary update (creates audit trail + updates summary)
  async function addSummaryUpdate() {
    const next = summaryUpdate.trim();
    if (!next) return;

    setIsUpdatingSummary(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/issues/${issue.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: next,
          event: next,
          by: "user",
        }),
      });

      if (!res.ok) {
        const txt = await res.text();
        setErrorMsg(txt || "Update failed");
        setIsUpdatingSummary(false);
        return;
      }

      setForm((f) => ({ ...f, summary: next }));
      setSummaryUpdate("");
      setIsUpdatingSummary(false);
      await onSaved();
    } catch (e: any) {
      setErrorMsg(e?.message ?? "Update failed");
      setIsUpdatingSummary(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 grid place-items-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-lg overflow-hidden">
        <div className="flex items-start justify-between p-5 border-b border-slate-100">
          <div>
            <div className="text-lg font-semibold">Edit Issue</div>
            <div className="text-sm text-slate-500">{issue.key}</div>
          </div>
          <button
            className="text-slate-500 hover:text-slate-800"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Project" value={form.project} onChange={(v) => setForm({ ...form, project: v })} />
            <Field label="Platform" value={form.platform} onChange={(v) => setForm({ ...form, platform: v })} />

            <SelectField
              label="SA Risk"
              value={form.saRisk}
              options={["high", "medium", "low"]}
              onChange={(v) => setForm({ ...form, saRisk: v as Risk })}
            />

            <SelectField
              label="State"
              value={form.state}
              options={["open", "in_progress", "resolved", "closed"]}
              onChange={(v) => setForm({ ...form, state: v as IssueState })}
            />

            <Field label="PR (optional)" value={form.pr} onChange={(v) => setForm({ ...form, pr: v })} />
            <Field label="Owner (optional)" value={form.owner} onChange={(v) => setForm({ ...form, owner: v })} />
          </div>

          <div>
            <label className="text-xs text-slate-500">Current Summary</label>
            <div className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
              {form.summary}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4">
            <div className="font-medium">Add Summary Update</div>
            <textarea
              className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              rows={3}
              value={summaryUpdate}
              onChange={(e) => setSummaryUpdate(e.target.value)}
              placeholder="Enter new summary..."
            />
            <div className="mt-3 flex justify-end">
              <button
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800 disabled:opacity-40"
                disabled={!summaryUpdate.trim() || isUpdatingSummary}
                onClick={addSummaryUpdate}
              >
                {isUpdatingSummary ? "Adding..." : "Add Update"}
              </button>
            </div>
          </div>

          <Field
            label="Tags (comma-separated)"
            value={form.tags}
            onChange={(v) => setForm({ ...form, tags: v })}
          />

          <div>
            <label className="text-xs text-slate-500">Description</label>
            <textarea
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="p-5 border-t border-slate-100 flex justify-end gap-2">
          <button
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm hover:bg-slate-50"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800 disabled:opacity-40"
            disabled={isSaving}
            onClick={saveChanges}
          >
            {isSaving ? "Saving..." : "Save Changes"}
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
        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="text-xs text-slate-500">{label}</label>
      <select
        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o.replace("_", " ")}
          </option>
        ))}
      </select>
    </div>
  );
}
