# ⚠️ Action needed from Eyuel

Running note of things only you can do. I'm building around these with mock data so
nothing is blocked. Tick them off whenever you get a moment.

## Blocking real sync / AI (do when ready — not urgent)
- [ ] **Create a free Supabase project** → paste me the Project URL + anon key.
      Unlocks real cross-device sync, accounts, and the mobile PWA. Until then the app
      runs local-first (localStorage) with a local dashboard→extension bridge.
- [ ] **Anthropic API key** → set `ANTHROPIC_API_KEY` in `apps/web/.env.local`.
      Turns on high-quality extraction (paste/PDF/photo → fields). Without it, a built-in
      heuristic extractor is used (works, just less accurate).

## Product decisions (needed before launch, not before building)
- [ ] **Brand / product name** — affects the extension store listing + domain.
- [ ] **AI budget ceiling / month** — shapes free-tier limits + which model we route to.
- [ ] **Compliance sign-off** — immigration data is sensitive PII (GDPR). Confirm we’re
      OK storing passport/ID numbers (encrypted) and the no-auto-submit stance. See
      REQUIREMENTS §7 + §13.5.

## Quick manual smoke test (2 min, when you have a browser)
- [ ] Load the extension unpacked (`apps/extension/.output/chrome-mv3`), open the dashboard
      once, click "Load demo family", then open `/test-form` and hit the extension’s
      "Scan & fill this page". Confirm the preview panel appears and fills correctly.
      (I can’t drive a real browser from here, so this is the one thing I can’t verify.)

## Open questions I’ve parked (answer anytime)
- Mobile MVP = PWA first (recommended), native autofill later? (assuming yes)
- Which real forms to prioritise first? (currently assuming US DS-160 → UK visa → Schengen)

---
_Last updated by Claude: after building seed data + test form._
