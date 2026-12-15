"use client";

import { useState } from "react";
import type { Preferences, WatchedCompany } from "@/lib/types";

const lines = (s: string) =>
  s
    .split(/[\n,]/)
    .map((x) => x.trim())
    .filter(Boolean);

// "greenhouse:stripe" or "lever:netflix", one per line.
function parseCompanies(s: string): WatchedCompany[] {
  return s
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .flatMap((l) => {
      const [ats, slug] = l.split(":").map((x) => x.trim());
      return (ats === "greenhouse" || ats === "lever") && slug ? [{ ats, slug }] : [];
    });
}

export function PreferencesForm({ initial }: { initial: Preferences }) {
  const [roles, setRoles] = useState(initial.target_roles.join(", "));
  const [locations, setLocations] = useState(initial.locations.join(", "));
  const [remoteOnly, setRemoteOnly] = useState(initial.remote_only);
  const [minSalary, setMinSalary] = useState(initial.min_salary?.toString() ?? "");
  const [threshold, setThreshold] = useState(initial.match_threshold);
  const [companies, setCompanies] = useState(initial.watched_companies.map((c) => `${c.ats}:${c.slug}`).join("\n"));
  const [dailyQuery, setDailyQuery] = useState(initial.daily_query ?? "");
  const [status, setStatus] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus("Saving…");
    const prefs: Preferences = {
      target_roles: lines(roles),
      locations: lines(locations),
      remote_only: remoteOnly,
      min_salary: minSalary ? Number(minSalary.replace(/[^0-9]/g, "")) || null : null,
      match_threshold: threshold,
      watched_companies: parseCompanies(companies),
      daily_query: dailyQuery.trim() || null,
    };
    const res = await fetch("/api/profile/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(prefs),
    });
    const body = await res.json();
    setStatus(res.ok ? "Saved." : body.error ?? "Couldn't save.");
  }

  const field = "mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm";

  return (
    <form onSubmit={save} className="mt-4 grid gap-5 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2">
      <label className="block">
        <span className="text-sm font-medium">Roles you want</span>
        <input value={roles} onChange={(e) => setRoles(e.target.value)} className={field} placeholder="Cloud security engineer, platform engineer" />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Locations</span>
        <input value={locations} onChange={(e) => setLocations(e.target.value)} className={field} placeholder="Reno, NV" />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Minimum salary (yearly, USD)</span>
        <input value={minSalary} onChange={(e) => setMinSalary(e.target.value)} className={field} placeholder="120000" inputMode="numeric" />
      </label>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" checked={remoteOnly} onChange={(e) => setRemoteOnly(e.target.checked)} />
        Remote only
      </label>
      <label className="block sm:col-span-2">
        <span className="text-sm font-medium">Show matches at or above {threshold}%</span>
        <input
          type="range"
          min={50}
          max={95}
          step={5}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="mt-2 w-full"
        />
      </label>
      <label className="block sm:col-span-2">
        <span className="text-sm font-medium">Companies to watch</span>
        <span className="block text-xs text-stone-500">
          One per line, as greenhouse:company or lever:company (the name in their careers page address).
        </span>
        <textarea value={companies} onChange={(e) => setCompanies(e.target.value)} rows={3} className={field} placeholder={"greenhouse:cloudflare\nlever:netflix"} />
      </label>
      <label className="block sm:col-span-2">
        <span className="text-sm font-medium">Daily search (optional)</span>
        <span className="block text-xs text-stone-500">Runs every morning, so new matches are waiting for you.</span>
        <input value={dailyQuery} onChange={(e) => setDailyQuery(e.target.value)} className={field} placeholder="Remote cloud security roles, $130k+" />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white">Save preferences</button>
        <span className="text-sm text-stone-600">{status}</span>
      </div>
    </form>
  );
}
