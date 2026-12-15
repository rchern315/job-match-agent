"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const EXAMPLES = [
  "Remote cloud security engineer roles, $130k+",
  "Senior front-end jobs in Reno or remote, posted this week",
  "Platform engineering roles using Azure, no travel",
];

export function SearchBox({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Search failed.");
      setNote({
        kind: "ok",
        text:
          body.found === 0
            ? "No new listings matched that search. Try wording it more broadly."
            : `Found ${body.found} listing${body.found === 1 ? "" : "s"} and scored ${body.scored} new one${body.scored === 1 ? "" : "s"}.`,
      });
      router.refresh();
    } catch (err) {
      setNote({ kind: "error", text: err instanceof Error ? err.message : "Search failed." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={run} className="rounded-xl border border-stone-200 bg-white p-5">
      <label htmlFor="q" className="text-sm font-medium">
        What are you looking for?
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={EXAMPLES[0]}
          disabled={disabled || busy}
          className="flex-1 rounded-md border border-stone-300 px-3 py-2 disabled:bg-stone-100"
        />
        <button
          disabled={disabled || busy || query.trim().length < 3}
          className="rounded-md bg-brand px-5 py-2 font-medium text-white disabled:opacity-50"
        >
          {busy ? "Searching…" : "Search"}
        </button>
      </div>
      {busy && <p className="mt-2 text-sm text-stone-500">Finding jobs and scoring each one against your resume. This can take a minute.</p>}
      {note && <p className={`mt-2 text-sm ${note.kind === "error" ? "text-red-700" : "text-stone-700"}`}>{note.text}</p>}
      {!busy && !note && (
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              type="button"
              key={ex}
              onClick={() => setQuery(ex)}
              disabled={disabled}
              className="rounded-full border border-stone-200 px-3 py-1 text-xs text-stone-600 hover:bg-stone-50"
            >
              {ex}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
