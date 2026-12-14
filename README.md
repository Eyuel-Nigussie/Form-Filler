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

## Structure

```
packages/core     Shared types, the visa Mode schema, extraction engine
apps/web          Next.js dashboard — vault, Drop Zone, extract API route
apps/extension    (next) WXT browser extension — DOM scanner + fill
```

## What's next (per REQUIREMENTS §10)

- Weekend 2: WXT browser extension — scan form fields, map to profile, preview-before-fill.
- Weekend 3: Supabase sync + auth, PDF/photo ingestion, sensitive-field encryption.
- Weekend 4: Agency mode — shared workspaces, applicant intake links, audit log.
