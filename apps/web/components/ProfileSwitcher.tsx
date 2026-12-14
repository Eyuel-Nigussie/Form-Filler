"use client";

import type { Profile } from "@form-filler/core";

export function ProfileSwitcher({
  profiles,
  activeId,
  onSelect,
  onCreate,
}: {
  profiles: Profile[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {profiles.map((p) => {
        const active = p.id === activeId;
        return (
          <button
            key={p.id}
            onClick={() => onSelect(p.id)}
            className="rounded-full border px-3 py-1.5 text-sm transition"
            style={{
              background: active ? "var(--accent)" : "var(--panel)",
              color: active ? "#06142e" : "var(--text)",
              borderColor: active ? "var(--accent)" : "var(--border)",
              fontWeight: active ? 600 : 400,
            }}
          >
            {p.name}
          </button>
        );
      })}
      <button
        onClick={onCreate}
        className="rounded-full border border-dashed px-3 py-1.5 text-sm"
        style={{ color: "var(--muted)" }}
      >
        + New profile
      </button>
    </div>
  );
}
