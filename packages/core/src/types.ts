// Core domain types shared by the web app and (later) the browser extension.
// See REQUIREMENTS.md §6 (data model) and §13.3 (visa field schema).

export type FieldType =
  | "text"
  | "longtext"
  | "email"
  | "phone"
  | "date"
  | "enum"
  | "yesno"
  | "number";

/** A single definition in a Mode's template pack (what a field *is*). */
export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  group: string;
  /** Encrypt client-side before it ever leaves the device (REQUIREMENTS §7). */
  sensitive?: boolean;
  /** Prefill is allowed but ALWAYS flag for manual review (e.g. legal declarations). */
  reviewAlways?: boolean;
  /** For enum/yesno. */
  options?: string[];
  /** Helper text shown in the vault UI. */
  hint?: string;
  /** Synonyms used by the form-field matcher (extension) and extractor. */
  aliases?: string[];
}

/** A concrete value a user has stored for a field. */
export interface ProfileField {
  key: string;
  value: string;
  /** Where this value came from — traceability/trust (REQUIREMENTS §3 P0.2). */
  sourceSnippet?: string;
  /** 0..1 extractor confidence; drives the review UI. */
  confidence?: number;
  updatedAt: string;
}

export type ProfileKind = "applicant" | "client" | "family_member" | "self";

export interface Profile {
  id: string;
  name: string;
  kind: ProfileKind;
  /** Which Mode template this profile is built against. */
  mode: ModeId;
  fields: Record<string, ProfileField>;
  createdAt: string;
  updatedAt: string;
}

export type ModeId = "visa" | "agency" | "personal";

export interface ModeDef {
  id: ModeId;
  label: string;
  blurb: string;
  fields: FieldDef[];
}

/** Result of parsing messy input into structured fields, pre-save. */
export interface ExtractionResult {
  fields: Array<{
    key: string;
    value: string;
    confidence: number;
    sourceSnippet?: string;
  }>;
  /** Keys the model saw but couldn't map to the schema. */
  unmapped?: Array<{ label: string; value: string }>;
  engine: "claude" | "heuristic";
}
