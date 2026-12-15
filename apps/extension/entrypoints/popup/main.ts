import { browser } from "#imports";
import { getMode, type Profile } from "@form-filler/core";

const DASHBOARD_URL = "http://localhost:3000";
const TOTAL_FIELDS = getMode("visa").fields.length;

async function render() {
  const { activeProfile } = (await browser.storage.local.get("activeProfile")) as {
    activeProfile?: Profile;
  };
  const box = document.getElementById("profile")!;
  if (!activeProfile) return;
  const filled = Object.values(activeProfile.fields).filter((f) => f.value?.trim()).length;
  const pct = Math.round((filled / TOTAL_FIELDS) * 100);
  box.innerHTML = `
    <div class="name">${escapeHtml(activeProfile.name)}</div>
    <div class="meta">${filled}/${TOTAL_FIELDS} fields · ${pct}% complete</div>`;
}

document.getElementById("fill")!.addEventListener("click", async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id == null) return;
  try {
    await browser.tabs.sendMessage(tab.id, { type: "FF_SCAN_FILL" });
    window.close();
  } catch {
    // Content script not present (e.g. chrome:// pages).
    const box = document.getElementById("profile")!;
    box.innerHTML = `<div class="name">Can't fill here</div>
      <div class="meta">Open a normal web page with a form and try again.</div>`;
  }
});

document.getElementById("dash")!.addEventListener("click", () => {
  void browser.tabs.create({ url: DASHBOARD_URL });
});

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

void render();
