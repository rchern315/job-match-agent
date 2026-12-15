"use client";

import { useState } from "react";
import type { MatchRow } from "@/lib/types";

type State = Pick<MatchRow, "status" | "tailored_resume" | "cover_letter" | "changes">;

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function MatchReview({ id, applyUrl, initial }: { id: string; applyUrl: string | null; initial: State }) {
  const [state, setState] = useState<State>(initial);
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState<"" | "tailor" | "save">("");
  const [error, setError] = useState("");

  async function tailor() {
    setBusy("tailor");
    setError("");
    try {
      const res = await fetch(`/api/matches/${id}/tailor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Tailoring failed.");
      setState(body);
      setInstruction("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Tailoring failed.");
    } finally {
      setBusy("");
    }
  }

  async function update(patch: Partial<State>) {
    setBusy("save");
    setError("");
    try {
      const res = await fetch(`/api/matches/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Couldn't save.");
      setState((s) => ({ ...s, ...body }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setBusy("");
    }
  }

  const hasDocs = !!state.tailored_resume;
  const approved = state.status === "approved" || state.status === "applied";

  return (
    <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">Your application</h2>
        <span className="rounded-full bg-stone-100 px-2 py-1 text-xs text-stone-600">{state.status}</span>
      </div>

      {!hasDocs ? (
        <div className="space-y-3">
          <p className="text-sm text-stone-600">
            I&apos;ll reorder and reword your resume for this job and write a cover letter. Nothing new gets added, and
            every change shows which line of your resume it came from.
          </p>
          <input
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Optional: anything to emphasize? e.g. lead with my Azure security work"
            className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button onClick={tailor} disabled={!!busy} className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              {busy === "tailor" ? "Writing… (about 30 seconds)" : "Tailor my resume and cover letter"}
            </button>
            <button onClick={() => update({ status: "skipped" })} disabled={!!busy} className="rounded-md border border-stone-300 px-4 py-2 text-sm">
              Skip this job
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <label className="block">
            <span className="text-sm font-medium">Tailored resume (you can edit it)</span>
            <textarea
              value={state.tailored_resume ?? ""}
              onChange={(e) => setState((s) => ({ ...s, tailored_resume: e.target.value }))}
              rows={18}
              disabled={approved}
              className="mt-1 w-full rounded-md border border-stone-300 p-3 font-mono text-xs"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Cover letter</span>
            <textarea
              value={state.cover_letter ?? ""}
              onChange={(e) => setState((s) => ({ ...s, cover_letter: e.target.value }))}
              rows={10}
              disabled={approved}
              className="mt-1 w-full rounded-md border border-stone-300 p-3 text-sm"
            />
          </label>

          {state.changes && state.changes.length > 0 && (
            <details className="rounded-md bg-stone-50 p-3 text-sm">
              <summary className="cursor-pointer font-medium">What changed, and where it came from ({state.changes.length})</summary>
              <ul className="mt-2 space-y-2">
                {state.changes.map((c, i) => (
                  <li key={i}>
                    <div>{c.change}</div>
                    <div className="text-xs text-stone-500">From your resume: &ldquo;{c.source}&rdquo;</div>
                  </li>
                ))}
              </ul>
            </details>
          )}

          {!approved ? (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  placeholder="Ask for changes, e.g. make the cover letter shorter"
                  className="flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
                <button onClick={tailor} disabled={!!busy || !instruction.trim()} className="rounded-md border border-stone-300 px-4 py-2 text-sm disabled:opacity-50">
                  {busy === "tailor" ? "Rewriting…" : "Rewrite"}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    update({ status: "approved", tailored_resume: state.tailored_resume ?? "", cover_letter: state.cover_letter ?? "" })
                  }
                  disabled={!!busy}
                  className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  onClick={() => update({ tailored_resume: state.tailored_resume ?? "", cover_letter: state.cover_letter ?? "" })}
                  disabled={!!busy}
                  className="rounded-md border border-stone-300 px-4 py-2 text-sm"
                >
                  Save my edits
                </button>
                <button onClick={() => update({ status: "skipped" })} disabled={!!busy} className="rounded-md px-4 py-2 text-sm text-stone-500">
                  Skip this job
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-md bg-brand-soft p-4 text-sm">
              <p>Approved. Download your documents, then apply on the company&apos;s page.</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => download("resume.md", state.tailored_resume ?? "")} className="rounded-md border border-stone-300 bg-white px-3 py-2">
                  Download resume
                </button>
                <button onClick={() => download("cover-letter.txt", state.cover_letter ?? "")} className="rounded-md border border-stone-300 bg-white px-3 py-2">
                  Download cover letter
                </button>
                {applyUrl && (
                  <a href={applyUrl} target="_blank" rel="noopener noreferrer" className="rounded-md bg-brand px-3 py-2 font-medium text-white">
                    Open application page
                  </a>
                )}
                {state.status !== "applied" && (
                  <button onClick={() => update({ status: "applied" })} disabled={!!busy} className="rounded-md border border-stone-300 bg-white px-3 py-2">
                    I applied
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      {error && <p className="text-sm text-red-700">{error}</p>}
    </section>
  );
}
