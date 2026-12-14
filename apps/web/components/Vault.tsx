"use client";

import { useMemo } from "react";
import type { FieldDef, Profile } from "@form-filler/core";

export function Vault({
  fields,
  profile,
  onChange,
}: {
  fields: FieldDef[];
  profile: Profile;
  onChange: (key: string, value: string) => void;
}) {
  const groups = useMemo(() => {
    const m = new Map<string, FieldDef[]>();
    for (const f of fields) {
      const arr = m.get(f.group) ?? [];
      arr.push(f);
      m.set(f.group, arr);
    }
    return [...m.entries()];
  }, [fields]);

  return (
    <div className="space-y-5">
      {groups.map(([group, defs]) => (
        <section key={group} className="rounded-xl border p-4" style={{ background: "var(--panel)" }}>
          <h3 className="mb-3 text-sm font-semibold" style={{ color: "var(--accent)" }}>
            {group}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {defs.map((fd) => (
              <FieldRow
                key={fd.key}
                def={fd}
                value={profile.fields[fd.key]?.value ?? ""}
                onChange={(v) => onChange(fd.key, v)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function FieldRow({
  def,
  value,
  onChange,
}: {
  def: FieldDef;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1.5 text-xs" style={{ color: "var(--muted)" }}>
        {def.label}
        {def.sensitive && <Badge color="var(--warn)" title="Encrypted on device">🔒 sensitive</Badge>}
        {def.reviewAlways && <Badge color="var(--danger)" title="Always review manually">⚠ review</Badge>}
      </span>
      {def.type === "longtext" ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={def.hint ?? ""}
          className="h-16 w-full resize-y rounded-lg border p-2 text-sm outline-none"
          style={{ background: "var(--panel-2)", color: "var(--text)" }}
        />
      ) : def.type === "enum" || def.type === "yesno" ? (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border p-2 text-sm outline-none"
          style={{ background: "var(--panel-2)", color: "var(--text)" }}
        >
          <option value="">—</option>
          {(def.type === "yesno" ? ["Yes", "No"] : def.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={def.type === "date" ? "date" : "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={def.hint ?? ""}
          className="w-full rounded-lg border p-2 text-sm outline-none"
          style={{ background: "var(--panel-2)", color: "var(--text)" }}
        />
      )}
    </label>
  );
}

function Badge({ children, color, title }: { children: React.ReactNode; color: string; title: string }) {
  return (
    <span title={title} className="rounded px-1 text-[10px]" style={{ color, border: `1px solid ${color}` }}>
      {children}
    </span>
  );
}
