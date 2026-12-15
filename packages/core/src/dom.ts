// Pure DOM helpers for reading form fields: label discovery + field description.
// Extracted from the extension so they can be unit-tested with jsdom and reused by the
// (later) crowd-sourced mapping memory. No browser-only globals — everything takes the
// element (and Document) explicitly.
import type { DomFieldInfo } from "./match";

export type Fillable = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export const SKIP_INPUT_TYPES = new Set([
  "hidden", "submit", "button", "image", "file", "password", "checkbox", "radio", "reset",
]);

function clean(s: string): string {
  return s.replace(/\s+/g, " ").replace(/\*$/, "").trim();
}

function cssEscape(s: string): string {
  const C = (globalThis as { CSS?: { escape?: (v: string) => string } }).CSS;
  return C?.escape ? C.escape(s) : s.replace(/"/g, '\\"');
}

/** Find the human label for a field, trying the strongest signals first. */
export function fieldLabel(el: Fillable, doc: Document): string {
  // 1) <label for="id">
  if (el.id) {
    const byFor = doc.querySelector<HTMLLabelElement>(`label[for="${cssEscape(el.id)}"]`);
    if (byFor?.textContent) return clean(byFor.textContent);
  }
  // 2) wrapping <label>
  const wrap = el.closest("label");
  if (wrap?.textContent) return clean(wrap.textContent);
  // 3) aria-labelledby
  const labelledby = el.getAttribute("aria-labelledby");
  if (labelledby) {
    const text = labelledby
      .split(/\s+/)
      .map((id) => doc.getElementById(id)?.textContent ?? "")
      .join(" ");
    if (text.trim()) return clean(text);
  }
  // 4) nearest preceding label-ish sibling
  const prev = el.previousElementSibling;
  if (prev && /label|span|div|p/i.test(prev.tagName) && prev.textContent) {
    const t = clean(prev.textContent);
    if (t.length <= 60) return t;
  }
  return "";
}

/** Gather all the signals the matcher uses, from one field element. */
export function describeField(el: Fillable, doc: Document): DomFieldInfo {
  return {
    label: fieldLabel(el, doc),
    placeholder: (el as HTMLInputElement).placeholder || undefined,
    name: el.getAttribute("name") || undefined,
    id: el.id || undefined,
    ariaLabel: el.getAttribute("aria-label") || undefined,
    autocomplete: el.getAttribute("autocomplete") || undefined,
    type: (el as HTMLInputElement).type || el.tagName.toLowerCase(),
  };
}

/** Should this element be considered for filling at all (ignores visibility). */
export function isFillableType(el: Fillable): boolean {
  if (el instanceof HTMLInputElement && SKIP_INPUT_TYPES.has(el.type)) return false;
  if (el.disabled || (el as HTMLInputElement).readOnly) return false;
  return true;
}
