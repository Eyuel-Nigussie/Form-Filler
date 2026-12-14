"use client";

import { useState } from "react";
import type { ExtractionResult, FieldDef } from "@form-filler/core";

type Proposed = ExtractionResult["fields"][number] & { accepted: boolean };

export function DropZone({
  fields,
  onApply,
}: {
  fields: FieldDef[];
  onApply: (accepted: ExtractionResult["fields"]) => void;
}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [engine, setEngine] = useState<ExtractionResult["engine"] | null>(null);
  const [proposed, setProposed] = useState<Proposed[]>([]);
  const labelFor = (key: string) => fields.find((f) => f.key === key)?.label ?? key;

  async function run() {
    if (!text.trim()) return;
    setLoading(true);
    setProposed([]);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, mode: "visa" }),
      });
      const data = (await res.json()) as ExtractionResult;
      setEngine(data.engine);
      setProposed(data.fields.map((f) => ({ ...f, accepted: true })));
    } finally {
      setLoading(false);
    }
  }

  function apply() {
    const accepted = proposed.filter((p) => p.accepted);
    onApply(accepted);
    setProposed([]);
    setText("");
    setEngine(null);
  }

  return (
    <section
      className="rounded-xl border p-4"
      style={{ background: "var(--panel)" }}
    >
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Drop Zone — paste messy text</h2>
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          WhatsApp msg · email signature · bio · OCR&apos;d doc
        </span>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste anything with personal details here…"
        className="h-28 w-full resize-y rounded-lg border p-3 text-sm outline-none"
        style={{ background: "var(--panel-2)", color: "var(--text)" }}
      />
      <div className="mt-2 flex items-center gap-3">
        <button
          onClick={run}
          disabled={loading || !text.trim()}
          className="rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
          style={{ background: "var(--accent)", color: "#06142e" }}
        >
          {loading ? "Extracting…" : "Extract fields"}
        </button>
        {engine && (
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            via {engine === "claude" ? "Claude" : "heuristic (add API key for better results)"}
          </span>
        )}
      </div>

      {proposed.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs" style={{ color: "var(--muted)" }}>
            Review before saving — uncheck anything wrong. Nothing is auto-submitted.
          </p>
          <ul className="space-y-1.5">
            {proposed.map((p, i) => (
              <li
                key={`${p.key}-${i}`}
                className="flex items-center gap-3 rounded-lg border p-2 text-sm"
                style={{ background: "var(--panel-2)" }}
              >
                <input
                  type="checkbox"
                  checked={p.accepted}
                  onChange={(e) =>
                    setProposed((prev) =>
                      prev.map((x, j) => (j === i ? { ...x, accepted: e.target.checked } : x)),
                    )
                  }
                />
                <span className="w-44 shrink-0" style={{ color: "var(--muted)" }}>
                  {labelFor(p.key)}
                </span>
                <span className="flex-1 truncate">{p.value}</span>
                <ConfidenceBadge value={p.confidence} />
              </li>
            ))}
          </ul>
          <button
            onClick={apply}
            className="mt-3 rounded-lg px-4 py-2 text-sm font-semibold"
            style={{ background: "var(--accent-2)", color: "#06231a" }}
          >
            Save {proposed.filter((p) => p.accepted).length} field(s) to profile
          </button>
        </div>
      )}
    </section>
  );
}

function ConfidenceBadge({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = value >= 0.8 ? "var(--accent-2)" : value >= 0.6 ? "var(--warn)" : "var(--danger)";
  return (
    <span className="rounded px-1.5 py-0.5 text-xs" style={{ color, border: `1px solid ${color}` }}>
      {pct}%
    </span>
  );
}
