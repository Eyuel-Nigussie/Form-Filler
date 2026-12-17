# Form Filler

Trusted vault + smart autofill for **visa & government forms** (launch wedge), built on a
horizontal engine that extends to agency and personal modes later. See
[`REQUIREMENTS.md`](./REQUIREMENTS.md) for the full product spec and domain knowledge.

## What works today (Weekend-1 foundation)

- **Multi-profile vault** — create profiles (you, spouse, each child, a client) and switch
  in one click. Persisted locally (localStorage); swappable to Supabase later.
- **Drop Zone** — paste any messy text (WhatsApp message, email signature, bio) → it extracts
  structured fields → you **review & accept before saving**. Nothing is auto-submitted.
- **Visa field schema** — the full §13.3 template (Identity, Passport, Contact, Trip, Family,
  Work, History, Eligibility) with 🔒 sensitive and ⚠ always-review flags.
- **Completeness ring** — shows how complete the active profile is.
- **Zero-config** — runs with no API keys via a heuristic extractor. Add a Claude key for
  much better extraction.

## Run it

```bash
pnpm install
pnpm dev          # http://localhost:3000 (or next free port)
```

### Enable Claude-powered extraction (optional)

```bash
cp .env.example apps/web/.env.local
# then edit apps/web/.env.local and set ANTHROPIC_API_KEY=sk-ant-...
```

Without a key, extraction uses the built-in heuristic (regex + alias matching).

## Browser extension (the autofill)

Scans any form, maps fields to your active profile, previews, and fills with native
events (so React/Vue forms register them). **Never auto-submits.**

**Learns from your corrections** — if a field maps to the wrong thing (or shouldn't be
filled at all), hit "Wrong field? Fix" in the preview and pick the right one. The correction
is remembered per-site, so next time that form fills correctly with no fuss. This per-domain
mapping memory is the data moat (REQUIREMENTS §3 P1.6) — it compounds the more forms you fill.

```bash
pnpm --filter @form-filler/extension build
# then in Chrome: chrome://extensions → enable Developer mode →
# "Load unpacked" → select apps/extension/.output/chrome-mv3
```

Or run it live-reloading: `pnpm --filter @form-filler/extension dev`.

**How it gets your data:** open the dashboard (`pnpm dev`) once with the extension
installed — a content script mirrors your active profile into the extension. Then on any
form page, click the extension → "Scan & fill this page" → review the preview → Fill.
(This local bridge is replaced by Supabase sync later.)

## Structure

```
packages/core     Shared types, visa Mode schema, extraction engine, field matcher
apps/web          Next.js dashboard — vault, Drop Zone, extract API route
apps/extension    WXT browser extension — DOM scanner, matcher, preview-fill
```

## What's next (per REQUIREMENTS §10)

- Supabase sync + auth (replace the local bridge), PDF/photo ingestion, sensitive-field
  encryption.
- Agency mode — shared workspaces, applicant intake links, audit log.
- Sync the (currently local) field-mapping memory to Supabase so corrections are shared
  across devices and — eventually, anonymized — across users. Local learning already works.
