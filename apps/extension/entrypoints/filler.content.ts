// The autofill engine. Runs on every site but does nothing until the popup sends
// FF_SCAN_FILL. Then it scans form fields, maps each to the active profile via the shared
// matcher, shows a PREVIEW panel (review-before-fill, REQUIREMENTS §3 P0.4 / §9), and on
// confirm dispatches native input/change/blur so React/Vue forms register the values.
// It never clicks submit.
import { defineContentScript } from "#imports";
import { browser } from "#imports";
import {
  describeField,
  getMode,
  isFillableType,
  matchWithMemory,
  MappingMemory,
  type DomFieldInfo,
  type FieldDef,
  type Fillable,
  type MappingStore,
  type Profile,
} from "@form-filler/core";

interface Candidate {
  el: Fillable;
  /** The field's DOM signals — needed to teach/correct the mapping memory. */
  info: DomFieldInfo;
  def: FieldDef;
  key: string;
  label: string;
  value: string;
  confidence: number;
  reviewAlways: boolean;
  /** This mapping came from a remembered user correction, not the heuristic. */
  fromMemory: boolean;
}

const VISA_FIELDS = getMode("visa").fields;
const MEMORY_KEY = "mappingMemory";

/** The site we're on — mapping memory is scoped per domain. */
function currentDomain(): string {
  return location.hostname || location.origin;
}

async function loadMemory(): Promise<MappingMemory> {
  const stored = (await browser.storage.local.get(MEMORY_KEY)) as { mappingMemory?: MappingStore };
  return MappingMemory.fromJSON(stored.mappingMemory);
}

async function saveMemory(memory: MappingMemory): Promise<void> {
  await browser.storage.local.set({ [MEMORY_KEY]: memory.toJSON() });
}

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_idle",
  main() {
    browser.runtime.onMessage.addListener((msg: { type?: string }) => {
      if (msg?.type === "FF_SCAN_FILL") void scanAndPreview();
    });
  },
});

async function scanAndPreview() {
  const stored = (await browser.storage.local.get("activeProfile")) as { activeProfile?: Profile };
  const profile = stored.activeProfile;
  if (!profile) {
    toast("No profile found. Open the Form Filler dashboard once to sync your profile.");
    return;
  }

  const memory = await loadMemory();
  const candidates = scanPage(profile, memory);
  if (candidates.length === 0) {
    toast("No fillable fields matched this profile on this page.");
    return;
  }
  renderPanel(candidates, profile, memory);
}

function scanPage(profile: Profile, memory: MappingMemory): Candidate[] {
  const domain = currentDomain();
  const els = Array.from(
    document.querySelectorAll<Fillable>("input, textarea, select"),
  );
  const out: Candidate[] = [];
  const usedKeys = new Set<string>();

  for (const el of els) {
    if (!isFillableType(el)) continue;
    if (!isVisible(el)) continue;

    const info = describeField(el, document);
    const match = matchWithMemory(info, VISA_FIELDS, memory, domain);
    if (!match) continue;

    const field = profile.fields[match.key];
    if (!field?.value?.trim()) continue; // nothing stored to fill
    if (usedKeys.has(match.key)) continue; // one DOM field per schema key per pass
    usedKeys.add(match.key);

    const def = VISA_FIELDS.find((f) => f.key === match.key)!;
    out.push({
      el,
      info,
      def,
      key: match.key,
      label: info.label || def.label,
      value: field.value,
      confidence: match.confidence,
      reviewAlways: !!def.reviewAlways,
      fromMemory: match.via.startsWith("memory"),
    });
  }
  return out;
}

// ---- Filling with native events ----------------------------------------------------

function fill(c: Candidate) {
  const el = c.el;
  if (el instanceof HTMLSelectElement) {
    const want = c.value.toLowerCase();
    const opt = Array.from(el.options).find(
      (o) => o.value.toLowerCase() === want || o.textContent?.trim().toLowerCase() === want,
    );
    if (opt) {
      el.value = opt.value;
      dispatch(el);
    }
    flash(el);
    return;
  }
  setNativeValue(el, c.value);
  dispatch(el);
  flash(el);
}

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
}

function dispatch(el: Fillable) {
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.dispatchEvent(new Event("blur", { bubbles: true }));
}

// ---- Preview panel (shadow-isolated-ish, inline styles) ----------------------------

const PANEL_ID = "form-filler-panel";

function renderPanel(candidates: Candidate[], profile: Profile, memory: MappingMemory) {
  const domain = currentDomain();
  document.getElementById(PANEL_ID)?.remove();

  const panel = el("div", {
    id: PANEL_ID,
    style: `all: initial; position: fixed; top: 16px; right: 16px; z-index: 2147483647;
      width: 340px; max-height: 80vh; overflow:auto; background:#121826; color:#e6ecf5;
      font-family: ui-sans-serif, system-ui, sans-serif; border:1px solid #1f2a3d;
      border-radius:12px; box-shadow:0 12px 40px rgba(0,0,0,.5); padding:14px;`,
  });

  const header = el("div", {
    style: "display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;",
  });
  header.appendChild(el("div", { style: "font-weight:700; font-size:14px;", text: `Fill ${candidates.length} field(s)` }));
  const close = el("button", {
    text: "✕",
    style: "all:unset; cursor:pointer; color:#8a98ad; font-size:14px; padding:2px 6px;",
  });
  close.addEventListener("click", () => panel.remove());
  header.appendChild(close);
  panel.appendChild(header);

  panel.appendChild(
    el("div", {
      style: "font-size:11px; color:#8a98ad; margin-bottom:10px;",
      text: "Review before filling. Nothing is submitted. ⚠ fields always need a manual check.",
    }),
  );

  const checks: Array<{ c: Candidate; input: HTMLInputElement }> = [];
  for (const c of candidates) {
    const row = el("div", {
      style: `padding:7px; border:1px solid #1f2a3d; border-radius:8px; margin-bottom:6px; background:#0f1420;`,
    });

    const main = el("label", {
      style: "display:flex; gap:8px; align-items:flex-start; cursor:pointer;",
    });
    const cb = el("input") as HTMLInputElement;
    cb.type = "checkbox";
    cb.checked = !c.reviewAlways; // default-skip legal/eligibility fields
    cb.style.marginTop = "2px";
    checks.push({ c, input: cb });

    const body = el("div", { style: "flex:1; min-width:0;" });
    const top = el("div", { style: "display:flex; justify-content:space-between; gap:6px; align-items:center;" });
    top.appendChild(el("div", { style: "font-size:12px; color:#8a98ad;", text: c.label }));
    top.appendChild(c.fromMemory ? learnedBadge() : confidenceBadge(c.confidence));
    body.appendChild(top);
    const valueEl = el("div", {
      style: "font-size:13px; margin-top:2px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;",
      text: c.reviewAlways ? `⚠ ${c.value}` : c.value,
    });
    body.appendChild(valueEl);
    const mappedEl = el("div", {
      style: "font-size:10px; color:#5a6b85; margin-top:2px;",
      text: `→ ${c.def.label}`,
    });
    body.appendChild(mappedEl);
    main.appendChild(cb);
    main.appendChild(body);
    row.appendChild(main);

    // --- Correction control (teaches the mapping memory) ---------------------------
    const fixBar = el("div", { style: "margin-top:6px; display:none;" });
    const select = buildFieldSelect(c.key) as HTMLSelectElement;
    select.style.cssText =
      "width:100%; font-size:12px; background:#0b101b; color:#e6ecf5; border:1px solid #1f2a3d; border-radius:6px; padding:4px;";
    fixBar.appendChild(select);
    row.appendChild(fixBar);

    const fixLink = el("button", {
      text: "Wrong field? Fix ▾",
      style: "all:unset; cursor:pointer; font-size:10px; color:#5b9dff; margin-top:4px; display:inline-block;",
    });
    fixLink.addEventListener("click", () => {
      fixBar.style.display = fixBar.style.display === "none" ? "block" : "none";
    });
    row.appendChild(fixLink);

    select.addEventListener("change", () => {
      const newKey = select.value || null; // "" option = suppress
      memory.remember(domain, c.info, newKey);
      void saveMemory(memory);

      if (newKey === null) {
        cb.checked = false;
        cb.disabled = true;
        valueEl.style.textDecoration = "line-through";
        valueEl.style.color = "#5a6b85";
        mappedEl.textContent = "→ won't fill (remembered)";
        top.replaceChild(learnedBadge(), top.lastChild!);
        fixBar.style.display = "none";
        return;
      }
      const def = VISA_FIELDS.find((f) => f.key === newKey)!;
      const stored = profile.fields[newKey]?.value?.trim() ?? "";
      c.key = newKey;
      c.def = def;
      c.reviewAlways = !!def.reviewAlways;
      c.value = stored;
      mappedEl.textContent = `→ ${def.label}`;
      valueEl.style.textDecoration = "";
      if (stored) {
        valueEl.style.color = "#e6ecf5";
        valueEl.textContent = def.reviewAlways ? `⚠ ${stored}` : stored;
        cb.disabled = false;
        cb.checked = !def.reviewAlways;
      } else {
        valueEl.style.color = "#5a6b85";
        valueEl.textContent = "(no value stored for this field)";
        cb.disabled = true;
        cb.checked = false;
      }
      top.replaceChild(learnedBadge(), top.lastChild!);
      fixBar.style.display = "none";
    });

    main.addEventListener("mouseenter", () => outline(c.el, true));
    main.addEventListener("mouseleave", () => outline(c.el, false));
    panel.appendChild(row);
  }

  const fillBtn = el("button", {
    text: "Fill selected",
    style: `all:unset; display:block; text-align:center; cursor:pointer; margin-top:8px;
      background:#5b9dff; color:#06142e; font-weight:700; font-size:13px; padding:9px; border-radius:8px;`,
  });
  fillBtn.addEventListener("click", () => {
    let n = 0;
    for (const { c, input } of checks) {
      if (input.checked) {
        fill(c);
        n++;
      }
    }
    panel.remove();
    toast(`Filled ${n} field(s). Review the form, then submit it yourself.`);
  });
  panel.appendChild(fillBtn);

  document.body.appendChild(panel);
}

// ---- small DOM helpers -------------------------------------------------------------

function confidenceBadge(v: number): HTMLElement {
  const pct = Math.round(v * 100);
  const color = v >= 0.8 ? "#3bd0a0" : v >= 0.6 ? "#f0b24a" : "#f06a6a";
  return el("span", {
    text: `${pct}%`,
    style: `font-size:10px; color:${color}; border:1px solid ${color}; border-radius:4px; padding:0 4px; height:fit-content;`,
  });
}

/** Shown when a mapping came from (or was just taught to) the memory — a learned correction. */
function learnedBadge(): HTMLElement {
  return el("span", {
    text: "✓ learned",
    style: `font-size:10px; color:#3bd0a0; border:1px solid #3bd0a0; border-radius:4px; padding:0 4px; height:fit-content;`,
  });
}

/** A <select> of every schema field (grouped), plus a "don't fill" option. */
function buildFieldSelect(selectedKey: string): HTMLSelectElement {
  const sel = document.createElement("select");
  const none = document.createElement("option");
  none.value = "";
  none.textContent = "— Don't fill this field —";
  sel.appendChild(none);

  const byGroup = new Map<string, FieldDef[]>();
  for (const f of VISA_FIELDS) {
    const g = byGroup.get(f.group) ?? [];
    g.push(f);
    byGroup.set(f.group, g);
  }
  for (const [group, defs] of byGroup) {
    const og = document.createElement("optgroup");
    og.label = group;
    for (const f of defs) {
      const o = document.createElement("option");
      o.value = f.key;
      o.textContent = f.label;
      if (f.key === selectedKey) o.selected = true;
      og.appendChild(o);
    }
    sel.appendChild(og);
  }
  return sel;
}

function outline(el: Fillable, on: boolean) {
  el.style.outline = on ? "2px solid #5b9dff" : "";
  if (on) el.scrollIntoView({ block: "center", behavior: "smooth" });
}

function flash(el: Fillable) {
  const prev = el.style.boxShadow;
  el.style.boxShadow = "0 0 0 3px #3bd0a0";
  setTimeout(() => (el.style.boxShadow = prev), 900);
}

function isVisible(el: Element): boolean {
  const r = el.getClientRects();
  if (r.length === 0) return false;
  const style = getComputedStyle(el);
  return style.visibility !== "hidden" && style.display !== "none";
}

function el(
  tag: string,
  opts: { id?: string; style?: string; text?: string } = {},
): HTMLElement {
  const node = document.createElement(tag);
  if (opts.id) node.id = opts.id;
  if (opts.style) node.setAttribute("style", opts.style);
  if (opts.text) node.textContent = opts.text;
  return node;
}

function toast(message: string) {
  const t = el("div", {
    text: message,
    style: `all: initial; position: fixed; bottom: 20px; right: 20px; z-index: 2147483647;
      background:#121826; color:#e6ecf5; border:1px solid #1f2a3d; border-radius:10px;
      padding:12px 14px; max-width:320px; font-family: ui-sans-serif, system-ui, sans-serif;
      font-size:13px; box-shadow:0 12px 40px rgba(0,0,0,.5);`,
  });
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4000);
}
