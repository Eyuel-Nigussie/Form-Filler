// Map a real DOM form field to a schema key. Shared by the extension (to decide what to
// fill) and, later, the crowd-sourced mapping memory (REQUIREMENTS §3 P1.6 — the data moat).
import type { FieldDef } from "./types";
import type { MappingMemory } from "./mapmemory";

export interface DomFieldInfo {
  label?: string;
  placeholder?: string;
  name?: string;
  id?: string;
  ariaLabel?: string;
  autocomplete?: string;
  type?: string;
}

export interface FieldMatch {
  key: string;
  confidence: number;
  /** Which signal produced the match — useful for debugging + mapping memory. */
  via: string;
}

function norm(s: string | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .replace(/[_\-./]+/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Browser autocomplete tokens → our schema keys. Highest-confidence signal when present.
const AUTOCOMPLETE_MAP: Record<string, string> = {
  "given-name": "given_names",
  "family-name": "surname",
  email: "email",
  "tel": "phone_mobile",
  "tel-national": "phone_mobile",
  bday: "date_of_birth",
  "street-address": "home_address_line1",
  "address-line1": "home_address_line1",
  "address-line2": "home_address_line2",
  "address-level2": "city",
  "address-level1": "state_province",
  "postal-code": "postal_code",
  country: "country",
  "country-name": "country",
  "organization": "current_employer_name",
  "organization-title": "occupation",
};

/**
 * Score a DOM field against the schema. Signals, strongest first:
 *   1. autocomplete attribute (explicit, high trust)
 *   2. exact match of a field's key/label/alias in the combined haystack
 *   3. token-overlap fallback
 * Returns the best match above threshold, or null.
 */
export function matchField(info: DomFieldInfo, fields: FieldDef[]): FieldMatch | null {
  // 1) autocomplete attribute.
  const ac = norm(info.autocomplete).replace(/ /g, "-");
  if (ac && AUTOCOMPLETE_MAP[ac]) {
    const key = AUTOCOMPLETE_MAP[ac]!;
    if (fields.some((f) => f.key === key)) return { key, confidence: 0.97, via: `autocomplete=${ac}` };
  }

  const haystack = norm(
    [info.label, info.ariaLabel, info.placeholder, info.name, info.id].filter(Boolean).join(" "),
  );
  if (!haystack) return null;
  const hayTokens = new Set(haystack.split(" "));

  const scored: FieldMatch[] = [];

  for (const fd of fields) {
    const needles = [fd.label, fd.key.replace(/_/g, " "), ...(fd.aliases ?? [])].map(norm);
    for (const needle of needles) {
      if (!needle) continue;
      // 2) whole-phrase containment (word-boundary-ish).
      if (haystack === needle) scored.push({ key: fd.key, confidence: 0.95, via: `exact:${needle}` });
      else if (new RegExp(`\\b${needle.replace(/ /g, "\\s+")}\\b`).test(haystack)) {
        // Longer needles are more specific → higher confidence.
        const conf = Math.min(0.9, 0.6 + needle.length / 50);
        scored.push({ key: fd.key, confidence: conf, via: `contains:${needle}` });
      }
    }
    // 3) token overlap fallback (e.g. label "Family name (surname)").
    const needleTokens = norm(fd.label).split(" ").filter((t) => t.length > 2);
    if (needleTokens.length) {
      const overlap = needleTokens.filter((t) => hayTokens.has(t)).length / needleTokens.length;
      if (overlap >= 0.75) {
        scored.push({ key: fd.key, confidence: 0.55 + overlap * 0.2, via: `tokens:${overlap.toFixed(2)}` });
      }
    }
  }

  const best = scored.reduce<FieldMatch | null>(
    (acc, m) => (!acc || m.confidence > acc.confidence ? m : acc),
    null,
  );
  return best && best.confidence >= 0.5 ? best : null;
}

/** Confidence reported for a memory-driven match — above every heuristic signal (max 0.97). */
export const MEMORY_CONFIDENCE = 0.99;

/**
 * Match a DOM field, consulting mapping memory first (the data moat, REQUIREMENTS §3 P1.6).
 *   - A remembered key wins over any heuristic (confidence {@link MEMORY_CONFIDENCE}).
 *   - A remembered suppression (`key: null`) returns null even if the heuristic would match.
 *   - Otherwise falls through to the heuristic {@link matchField}.
 */
export function matchWithMemory(
  info: DomFieldInfo,
  fields: FieldDef[],
  memory: MappingMemory,
  domain: string,
): FieldMatch | null {
  const entry = memory.recall(domain, info);
  if (entry) {
    if (entry.key === null) return null; // user said: never fill this field here
    if (fields.some((f) => f.key === entry.key)) {
      return { key: entry.key, confidence: MEMORY_CONFIDENCE, via: `memory×${entry.count}` };
    }
    // Remembered key no longer exists in the schema — ignore it, fall back to heuristic.
  }
  return matchField(info, fields);
}
