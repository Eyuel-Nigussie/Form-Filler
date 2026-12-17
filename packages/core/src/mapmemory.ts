// Field-mapping memory — the data moat (REQUIREMENTS §3 P1.6).
//
// The heuristic matcher (match.ts) is good but never perfect: every real government form
// has an oddly-named field it gets wrong, or an over-eager match it should leave alone.
// When a user *corrects* a mapping (reassigns a field to the right schema key, or says
// "never fill this one"), we remember it, scoped to the site. Next visit, the correction
// is applied automatically with near-certain confidence. The memory compounds per domain
// and — once synced — across users: the more forms are filled, the better the matcher gets.
//
// Pure + serializable so the extension can persist it in browser.storage and the web app
// can later sync it to Supabase. No browser-only globals.
import type { DomFieldInfo } from "./match";

/** One remembered correction for a single field on a single domain. */
export interface MappingEntry {
  /** Schema key the user confirmed, or `null` = "never fill this field". */
  key: string | null;
  /** How many times the user has reaffirmed this mapping — a trust/strength signal. */
  count: number;
  /** ISO timestamp of the last confirmation. */
  updatedAt: string;
}

/** Serializable memory: domain → fingerprint → entry. Safe to JSON.stringify. */
export type MappingStore = Record<string, Record<string, MappingEntry>>;

function normSignal(s: string | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .replace(/[_\-./]+/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A stable identity for a DOM field, used as the memory key. We take the single most
 * reliable signal available rather than combining them, so a cosmetic change to one
 * signal (e.g. a reworded label) doesn't lose the memory. Government forms almost always
 * expose a stable `name` or `id`. The signal type is part of the fingerprint so a later
 * `name` can't silently collide with an earlier `label`.
 *
 * Returns "" when the field has no stable signal — such a field can't be memorized.
 */
export function fieldFingerprint(info: DomFieldInfo): string {
  const pick = (sig: string, raw: string | undefined): string => {
    const n = normSignal(raw);
    return n ? `${sig}:${n}` : "";
  };
  return (
    pick("name", info.name) ||
    pick("id", info.id) ||
    pick("ac", info.autocomplete) ||
    pick("label", info.label) ||
    pick("ph", info.placeholder) ||
    ""
  );
}

/** A per-domain store of user-confirmed field mappings. In-memory; serialize via toJSON(). */
export class MappingMemory {
  private store: MappingStore;

  constructor(store: MappingStore = {}) {
    this.store = store;
  }

  /** Rehydrate from a previously serialized store (e.g. from browser.storage). */
  static fromJSON(store: MappingStore | undefined | null): MappingMemory {
    return new MappingMemory(store ?? {});
  }

  /** The remembered entry for this field on this domain, or null if none. */
  recall(domain: string, info: DomFieldInfo): MappingEntry | null {
    const fp = fieldFingerprint(info);
    if (!fp) return null;
    return this.store[domain]?.[fp] ?? null;
  }

  /**
   * Record a correction: map this field to `key`, or to `null` to suppress filling it.
   * Reaffirming the same key bumps `count`; changing it resets the count to 1.
   * Returns false if the field has no stable fingerprint (nothing to remember).
   */
  remember(domain: string, info: DomFieldInfo, key: string | null, now = nowIso()): boolean {
    const fp = fieldFingerprint(info);
    if (!fp) return false;
    const byDomain = (this.store[domain] ??= {});
    const prev = byDomain[fp];
    byDomain[fp] = {
      key,
      count: prev && prev.key === key ? prev.count + 1 : 1,
      updatedAt: now,
    };
    return true;
  }

  /** Drop a remembered mapping (back to pure-heuristic for this field). */
  forget(domain: string, info: DomFieldInfo): void {
    const fp = fieldFingerprint(info);
    const byDomain = this.store[domain];
    if (fp && byDomain) {
      delete byDomain[fp];
      if (Object.keys(byDomain).length === 0) delete this.store[domain];
    }
  }

  /** Number of remembered fields on a domain (useful for UI badges / debugging). */
  size(domain: string): number {
    return Object.keys(this.store[domain] ?? {}).length;
  }

  /** The raw serializable store — safe to JSON.stringify and persist. */
  toJSON(): MappingStore {
    return this.store;
  }
}

function nowIso(): string {
  return new Date().toISOString();
}
