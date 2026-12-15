import { defineConfig } from "wxt";

// WXT builds a Chrome/Edge/Firefox MV3 extension. Run `pnpm --filter
// @form-filler/extension dev` to launch, or `build` to emit .output/chrome-mv3.
export default defineConfig({
  manifest: {
    name: "Form Filler — Visa & Gov autofill",
    description:
      "Scan any form, map fields to your saved profile, preview, and fill. Never auto-submits.",
    permissions: ["storage", "activeTab", "tabs", "scripting"],
    host_permissions: ["<all_urls>"],
    action: { default_title: "Form Filler" },
  },
});
