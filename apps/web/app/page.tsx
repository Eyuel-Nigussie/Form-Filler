"use client";

import { useEffect, useMemo, useState } from "react";
import { getMode, type ExtractionResult, type Profile } from "@form-filler/core";
import {
  createProfile,
  getActiveId,
  loadProfiles,
  saveProfiles,
  setActiveId,
  setField,
} from "@/lib/store";
import { ProfileSwitcher } from "@/components/ProfileSwitcher";
import { DropZone } from "@/components/DropZone";
import { Vault } from "@/components/Vault";
import { demoProfiles } from "@/lib/seed";

const MODE = getMode("visa");

export default function Home() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeId, setActive] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Hydrate from localStorage on mount.
  useEffect(() => {
    let loaded = loadProfiles();
    if (loaded.length === 0) {
      const first = createProfile("My profile");
      loaded = [first];
      saveProfiles(loaded);
      setActiveId(first.id);
    }
    const active = getActiveId() ?? loaded[0]!.id;
    setProfiles(loaded);
    setActive(active);
    setReady(true);
  }, []);

  const profile = useMemo(
    () => profiles.find((p) => p.id === activeId) ?? null,
    [profiles, activeId],
  );

  const completeness = useMemo(() => {
    if (!profile) return 0;
    const total = MODE.fields.length;
    const filled = MODE.fields.filter((f) => profile.fields[f.key]?.value?.trim()).length;
    return Math.round((filled / total) * 100);
  }, [profile]);

  function persist(next: Profile[]) {
    setProfiles(next);
    saveProfiles(next);
  }

  function updateField(key: string, value: string) {
    if (!profile) return;
    const updated = setField(profile, key, value);
    persist(profiles.map((p) => (p.id === updated.id ? updated : p)));
  }

  function applyExtraction(accepted: ExtractionResult["fields"]) {
    if (!profile) return;
    let updated = profile;
    for (const f of accepted) {
      updated = setField(updated, f.key, f.value, {
        sourceSnippet: f.sourceSnippet,
        confidence: f.confidence,
      });
    }
    persist(profiles.map((p) => (p.id === updated.id ? updated : p)));
  }

  function handleCreate() {
    const name = window.prompt("Profile name (e.g. 'Spouse', 'Child 1', 'Acme Corp')");
    if (name === null) return;
    const p = createProfile(name);
    const next = [...profiles, p];
    persist(next);
    setActive(p.id);
    setActiveId(p.id);
  }

  function handleSelect(id: string) {
    setActive(id);
    setActiveId(id);
  }

  function handleLoadDemo() {
    const demo = demoProfiles();
    // Keep any existing profiles; append the demo family.
    const next = [...profiles, ...demo];
    persist(next);
    setActive(demo[0]!.id);
    setActiveId(demo[0]!.id);
  }

  if (!ready || !profile) {
    return <main className="p-8 text-sm" style={{ color: "var(--muted)" }}>Loading…</main>;
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">Form Filler</h1>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              {MODE.blurb}
            </p>
          </div>
          <CompletenessRing pct={completeness} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <ProfileSwitcher
            profiles={profiles}
            activeId={activeId}
            onSelect={handleSelect}
            onCreate={handleCreate}
          />
          <button
            onClick={handleLoadDemo}
            className="rounded-full border border-dashed px-3 py-1.5 text-xs"
            style={{ color: "var(--accent-2)" }}
            title="Add a sample family (Sarah + James + Mia) with shared trip data"
          >
            ✨ Load demo family
          </button>
          <a
            href="/test-form"
            className="rounded-full border border-dashed px-3 py-1.5 text-xs"
            style={{ color: "var(--muted)" }}
            title="A sample visa form to test the browser extension"
          >
            🧪 Test form
          </a>
        </div>
      </header>

      <div className="mb-6">
        <DropZone fields={MODE.fields} onApply={applyExtraction} />
      </div>

      <Vault fields={MODE.fields} profile={profile} onChange={updateField} />

      <footer className="mt-8 text-center text-xs" style={{ color: "var(--muted)" }}>
        Local-first MVP · nothing leaves your browser except text you send to extraction ·
        we never auto-submit forms
      </footer>
    </main>
  );
}

function CompletenessRing({ pct }: { pct: number }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="grid h-12 w-12 place-items-center rounded-full text-xs font-bold"
        style={{
          background: `conic-gradient(var(--accent-2) ${pct * 3.6}deg, var(--border) 0deg)`,
          color: "var(--text)",
        }}
      >
        <span className="grid h-9 w-9 place-items-center rounded-full" style={{ background: "var(--bg)" }}>
          {pct}%
        </span>
      </div>
      <span className="text-xs" style={{ color: "var(--muted)" }}>
        profile
        <br />
        complete
      </span>
    </div>
  );
}
