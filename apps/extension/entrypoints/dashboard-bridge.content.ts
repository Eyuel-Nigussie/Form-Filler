// Runs ONLY on the dashboard origin. Copies the dashboard's active profile out of its
// localStorage into extension storage, so the filler content script can read it on any
// website. This is the local-first sync bridge; Supabase Realtime replaces it later
// (REQUIREMENTS §3 P0.5, §5).
import { defineContentScript } from "#imports";
import { browser } from "#imports";
import type { Profile } from "@form-filler/core";

const PROFILES_KEY = "form-filler.profiles.v1";
const ACTIVE_KEY = "form-filler.activeProfile.v1";

export default defineContentScript({
  matches: ["http://localhost/*", "http://127.0.0.1/*"],
  main() {
    let lastSerialized = "";

    const sync = () => {
      try {
        const raw = window.localStorage.getItem(PROFILES_KEY);
        if (!raw) return;
        const profiles = JSON.parse(raw) as Profile[];
        const activeId = window.localStorage.getItem(ACTIVE_KEY);
        const active = profiles.find((p) => p.id === activeId) ?? profiles[0];
        if (!active) return;
        const serialized = JSON.stringify(active);
        if (serialized === lastSerialized) return;
        lastSerialized = serialized;
        void browser.storage.local.set({
          activeProfile: active,
          activeProfileName: active.name,
          syncedAt: new Date().toISOString(),
        });
      } catch {
        /* ignore malformed storage */
      }
    };

    sync();
    // localStorage 'storage' events don't fire in the same tab, so poll lightly.
    setInterval(sync, 1500);
  },
});
