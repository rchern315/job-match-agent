"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ResumeUpload({ hasResume }: { hasResume: boolean }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData();
    if (file) form.set("file", file);
    if (text.trim()) form.set("text", text);
    try {
      const res = await fetch("/api/profile/resume", { method: "POST", body: form });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Upload failed.");
      setFile(null);
      setText("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-white p-5">
      <label className="block">
        <span className="text-sm font-medium">{hasResume ? "Replace your resume" : "Upload your resume"} (PDF or .docx)</span>
        <input
          type="file"
          accept=".pdf,.docx,application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="mt-1 block text-sm"
        />
      </label>
      <details>
        <summary className="cursor-pointer text-sm text-stone-600">Or paste it as text</summary>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          className="mt-2 w-full rounded-md border border-stone-300 p-3 text-sm"
          placeholder="Paste your full resume here"
        />
      </details>
      <button
        disabled={busy || (!file && text.trim().length < 200)}
        className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {busy ? "Reading your resume…" : "Save resume"}
      </button>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </form>
  );
}
