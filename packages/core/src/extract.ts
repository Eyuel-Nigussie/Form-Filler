// Turn messy text (pasted WhatsApp msg, email signature, bio, OCR'd doc) into
// structured fields. Two engines:
//   - "claude": high quality, used when ANTHROPIC_API_KEY is set (server-side).
//   - "heuristic": zero-dependency regex/alias fallback so the app runs with no keys.
// REQUIREMENTS §3 P0.2, §5.
import type { ExtractionResult, FieldDef } from "./types";

/** Build the system prompt + tool schema hint for Claude extraction. */
export function buildExtractionPrompt(fields: FieldDef[]): string {
  const lines = fields.map(
    (fd) => `- ${fd.key} (${fd.type}${fd.sensitive ? ", sensitive" : ""}): ${fd.label}`,
  );
  return [
    "You extract personal data from messy, unstructured text into a fixed schema for a",
    "visa/government form-filling tool. Only output values you are reasonably confident are",
    "present in the input. Never invent data. For each extracted field include a short",
    "`sourceSnippet` (the exact substring you drew it from) and a `confidence` in [0,1].",
    "Normalize dates to YYYY-MM-DD when unambiguous. Put anything that looks like personal",
    "data but doesn't fit a schema key into `unmapped`.",
    "",
    "Schema keys:",
    ...lines,
  ].join("\n");
}

/** JSON schema the Claude tool call must satisfy. */
export const EXTRACTION_TOOL_SCHEMA = {
  type: "object",
  properties: {
    fields: {
      type: "array",
      items: {
        type: "object",
        properties: {
          key: { type: "string" },
          value: { type: "string" },
          confidence: { type: "number" },
          sourceSnippet: { type: "string" },
        },
        required: ["key", "value", "confidence"],
      },
    },
    unmapped: {
      type: "array",
      items: {
        type: "object",
        properties: { label: { type: "string" }, value: { type: "string" } },
        required: ["label", "value"],
      },
    },
  },
  required: ["fields"],
};

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/;
// dd/mm/yyyy, yyyy-mm-dd, 12 Jan 1990, Jan 12 1990
const DATE_RE =
  /\b(\d{4}-\d{2}-\d{2}|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4})\b/;

/**
 * Best-effort extraction with no network. Catches the high-value, unambiguous fields
 * (email, phone, dates, and label:value lines matching schema aliases). Everything the
 * Claude engine would catch, this intentionally leaves for the review step.
 */
export function heuristicExtract(text: string, fields: FieldDef[]): ExtractionResult {
  const out: ExtractionResult["fields"] = [];
  const taken = new Set<string>();
  const push = (key: string, value: string, confidence: number, sourceSnippet?: string) => {
    if (taken.has(key) || !value.trim()) return;
    taken.add(key);
    out.push({ key, value: value.trim(), confidence, sourceSnippet });
  };

  // 1) Strong patterns.
  const email = text.match(EMAIL_RE)?.[0];
  if (email) push("email", email, 0.95, email);
  // Phone: first match that is NOT a date and has enough digits to be a real number.
  if (fields.some((f) => f.key === "phone_mobile")) {
    const candidates = text.match(new RegExp(PHONE_RE, "g")) ?? [];
    const phone = candidates.find(
      (c) => !DATE_RE.test(c.trim()) && (c.match(/\d/g)?.length ?? 0) >= 10,
    );
    if (phone) push("phone_mobile", phone.trim(), 0.6, phone.trim());
  }

  // 2) "Label: value" segments matched against schema labels/aliases.
  // Split on newlines, bullets, pipes, semicolons AND sentence boundaries (". "),
  // so "Surname: Johnson. Given names: Sarah" yields two matchable segments.
  for (const rawLine of text.split(/[\n;•|]|\.\s+/)) {
    const m = rawLine.match(/^\s*([A-Za-z][A-Za-z /'-]{1,40})\s*[:=\-–]\s*(.+?)\s*$/);
    if (!m) continue;
    const label = m[1]!.toLowerCase().trim();
    const value = m[2]!.trim();
    const match = fields.find(
      (fd) =>
        fd.label.toLowerCase() === label ||
        fd.key.replace(/_/g, " ") === label ||
        (fd.aliases ?? []).some((a) => a.toLowerCase() === label),
    );
    if (match) {
      const conf = match.type === "date" && !DATE_RE.test(value) ? 0.5 : 0.8;
      push(match.key, value, conf, rawLine.trim());
    }
  }

  return { fields: out, engine: "heuristic" };
}
