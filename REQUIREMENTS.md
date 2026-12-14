# Form Filler — Product Requirements (v0.1 Draft)

> Working doc. Captures scope, decisions, and open questions so nothing gets lost.
> Owner: Eyuel · Last updated: 2026-12-14

---

## 0. One-line pitch

A trusted vault + smart autofill that turns messy inputs (paste, PDF, photo) into
clean reusable profiles, then populates any web/mobile form — synced across devices,
built for **staff who fill forms for others** (agencies) as much as individual applicants.

**Architecture decision (LOCKED): horizontal engine, vertical "Modes" UX.**
One engine (vault + autofill + mapping + sync) works on any form. The UX wears a
vertical face via Modes that pre-load field templates + relevant portals + tailored copy.

**Modes to support (DECIDED 2026-12-14):**
- ✅ **Agency / Clients** — multi-profile, intake links, shared workspace *(primary revenue)*
- ✅ **Visa & Government Forms** — passport/ID/address-history fields, sensitive vault
- ✅ **Personal / Everything** — raw horizontal mode
- ❌ **Job Applications — OUT.** Deliberately excluded: most crowded, lowest revenue
  (job seekers churn on hire). Revisit later only as a free top-of-funnel if needed.

**Primary wedge to launch first (DECIDED 2026-12-14): B — Visa & Government Forms.**
Rationale: field requirements are PUBLIC & standardized (knowable without domain
access), "enter once / fill many" pain is extreme, families multiply the re-entry,
willingness to pay is high. Risk mitigated by no-auto-submit + sensitive-field vault.
Agency mode ships second on the same engine.

---

## 1. Goals & Non-Goals

### Goals (MVP)
- Capture data from multiple messy sources and turn it into structured profiles.
- Let users keep multiple profiles and switch instantly.
- Autofill arbitrary web forms via browser extension, with **review-before-fill**.
- Real-time sync between desktop browser and mobile (PWA) in < 1s.
- Earn trust on sensitive data (encryption of sensitive fields, clear preview).

### Non-Goals (explicitly OUT for MVP)
- Native iOS/Android OS-level autofill (Phase 2).
- Full E2E encryption of ALL data (blocks sync/search — see §7).
- Auto-submit forms (we fill + preview; user submits). Reduces liability & distrust.
- Payment/credit-card autofill (password managers own this; don't compete).

---

## 2. Target Users & Jobs-to-be-Done

| Persona | Job | Success looks like |
|---|---|---|
| **Staff / agency user** (primary payer) | Fill the same person's data into many portals fast, without re-keying | Fills a Workday/portal form in <30s with confidence it's correct |
| **Applicant** (data owner) | Hand over my info once, keep it current, fill my own forms | Scans a doc, profile auto-builds, fills a form on first try |
| **Admin / agency owner** | Oversee team, control access, prove what was done | Audit log, per-seat control, shared workspace |

---

## 3. Core MVP Features (prioritized)

### P0 — must ship
1. **Auth & accounts** (Supabase Auth: email + Google).
2. **Multi-source ingestion ("Drop Zone")**
   - Paste messy text → structured JSON.
   - Upload PDF (resume/doc) → extract fields.
   - Photo upload (mobile) → OCR + extract.
   - Each extracted field shows **source snippet** (traceability/trust).
3. **Profile vault**
   - Multiple named profiles per user (e.g. "Applicant – Frontend", "Client – Acme").
   - Fields as key/value with types (text, date, email, phone, long-text, enum).
   - Edit/add/delete fields; completeness % indicator.
4. **Browser extension (WXT)**
   - Scan page `<input>`, `<textarea>`, `<select>`, contenteditable.
   - Map field labels/placeholders/aria to active profile fields.
   - **Preview badge per field BEFORE filling** (confidence + proposed value).
   - Dispatch native `input`/`change`/`blur` events (React/Vue register it).
   - One-click "fill all" + per-field accept/skip.
5. **Real-time sync** (Supabase Realtime): edits on mobile appear in extension <1s.

### P1 — strong differentiators (build right after P0)
6. **Field-mapping memory** — remember per-domain corrections; (later) crowd-share anonymized maps. *This is the data moat.*
7. **Review/confidence UX** — flag mismatches ("form wants legal name, profile has preferred").
8. **Shared workspaces** (staff) — multiple profiles, roles, applicant-intake links.
9. **Sensitive-field encryption** (passport/ID/tax) with user passphrase (see §7).

### P2 — later
10. Native mobile autofill (Expo React Native: Android AutofillService / iOS AutoFill).
11. Crowd-sourced mapping marketplace / template library.
12. API / white-label for agencies.

---

## 4. Key Flows

**A. Build a profile**
Paste/upload/photo → AI extract → review extracted fields (with source) → save to profile.

**B. Fill a form**
Open any form → extension scans → shows preview badges → user reviews → fill all / per-field → user submits manually.

**C. Request info (staff)**
Staff creates intake link → applicant opens on phone, fills friendly form / snaps docs → data lands structured in staff workspace.

---

## 5. Tech Stack (confirmed from plan)

- **Monorepo**: TypeScript (pnpm/turbo). Shared `types` + `supabase` client package.
- **Web + PWA**: Next.js + Tailwind + shadcn/ui on Vercel.
- **Extension**: WXT (Vite) — Chrome/Edge/Firefox.
- **Backend/DB/Auth/Realtime**: Supabase (Postgres + RLS).
- **AI extraction**: Claude API. Route heavy/bulk extraction to a cheaper/faster model
  (Haiku-class); reserve stronger model for ambiguous docs. Consider regex/heuristics
  first-pass to cut cost.
- **OCR**: start with model vision on image; evaluate dedicated OCR only if needed.

---

## 6. Data Model (first pass — Supabase)

```
users            (Supabase auth)
workspaces        id, owner_id, name, plan
workspace_members workspace_id, user_id, role (owner|admin|member)
profiles          id, workspace_id, owner_id, name, kind (applicant|client), completeness
profile_fields    id, profile_id, key, label, value, type, is_sensitive, source_snippet
field_mappings    id, domain, selector_hint, label_text, mapped_key, confidence, votes
intake_links      id, workspace_id, profile_id(nullable), token, expires_at
ingestions        id, profile_id, source_type (paste|pdf|photo), raw_ref, status
audit_log         id, workspace_id, actor_id, action, target, created_at
```

RLS: every row scoped to workspace membership. Sensitive fields encrypted client-side (§7).

---

## 7. Security Decision (IMPORTANT — don't over-encrypt)

- **Encrypt only sensitive fields** (passport #, national ID, tax ID, DOB maybe) using
  Web Crypto with a key derived from a user passphrase. Store ciphertext in Postgres.
- **Keep normal fields server-readable** so sync, search, and field-mapping work.
- Decide key recovery: passphrase lost = sensitive fields lost (document this clearly),
  OR offer optional recovery key. **Do NOT E2E-encrypt everything** — it breaks §3.5/§3.6.
- TLS everywhere, RLS enforced, audit log on sensitive reads.

---

## 8. Monetization (plan)

- **Free**: 1 profile, extension, N AI extractions/mo. (Acquisition + mapping data.)
- **Pro ~$8–12/mo**: unlimited profiles, doc scanning, sensitive vault.
- **Team/Agency ~$15–25/seat/mo** (primary revenue): shared workspaces, intake links,
  audit log, admin controls.
- **Later**: API / white-label.

---

## 9. Differentiation Summary (the moat)

1. **Review-before-fill + confidence** = trust on high-stakes forms.
2. **Crowd-sourced field mapping** = data moat that compounds with users.
3. **Staff collaboration + intake links** = team product agencies pay for.
4. **Doc→profile with source traceability** = wow + trust.

---

## 10. Execution Plan (revised weekend-by-weekend)

- **Weekend 1 — Foundation**: Supabase (tables + RLS + auth), Next.js app shell,
  profile CRUD, paste→AI→structured ingestion.
- **Weekend 2 — Extension**: WXT scaffold, page scanner, label→field mapping,
  preview badges, native-event fill, connect to Supabase + active profile.
- **Weekend 3 — Trust & Sync**: Realtime sync, PDF/photo ingestion, sensitive-field
  encryption, review/confidence UX polish.
- **Weekend 4 — Teams (if wedge = agency)**: workspaces, roles, intake links, audit log.

---

## 11. OPEN QUESTIONS (updated — most now decided by Claude)

1. ✅ **Launch wedge**: DECIDED — B, Visa & Government Forms (see §0, §13).
2. ✅ **First target forms**: DECIDED by Claude — see §13.4. (Eyuel may override.)
3. **Mobile MVP = PWA only?** Recommended yes. (Native → Phase 2.) — confirm when back.
4. Solo build or collaborators? (affects monorepo tooling) — assume SOLO unless told.
5. Budget ceiling for AI calls / month (shapes free-tier limits & model routing). — needs Eyuel.
6. Compliance: immigration = PII/GDPR heavy. Plan in §7 + §13.5. — needs Eyuel sign-off.
7. Brand/name? (affects extension store listing) — needs Eyuel.

---

## 12. Risks

- Commodity perception vs free password managers → mitigated by vertical wedge + trust UX.
- Form portals change DOM / anti-bot → mapping memory + graceful re-scan.
- AI extraction cost at scale → model routing + heuristics + caching.
- Encryption vs sync tension → resolved by field-level encryption (§7).
- Solo burnout → strict phase gating; PWA before native.

---

## 13. DOMAIN KNOWLEDGE — Visa & Government Forms (Claude-supplied)

> You said you don't know these workflows. This section is the knowledge so you don't
> have to. It's enough to build the "Visa & Gov" Mode's field template and onboarding.

### 13.1 The workflow (what actually happens)
1. An applicant (or a family) decides to apply for a visa / permit / gov service.
2. They face a LONG online form (US DS-160 ≈ 100+ fields, UK/Schengen similar) plus
   several *adjacent* forms: embassy appointment portal, travel insurance, bank letter,
   accommodation booking, sometimes a sponsor/employer form.
3. **The same core data (name, passport, address, travel dates) is re-typed into every
   one of these.** For a family of 4, multiply by 4 — they re-enter shared data (address,
   trip, sponsor) four times. This repetition is the pain we kill.
4. Forms time out / lose progress; sensitive numbers (passport, national ID) make people
   nervous. Mistakes can mean refusal, so **review-before-submit matters enormously.**

### 13.2 What users expect from a tool here
- Enter my data ONCE, reuse across every form and every family member.
- NEVER auto-submit — let me check each field (visa mistakes are costly).
- Keep my passport/ID numbers safe (encrypted, visible only to me).
- Pull data from my passport photo / existing docs instead of typing.
- Separate profiles per family member that share household/trip data.

### 13.3 Core field schema (the "Visa & Gov" template pack)
Group fields; `sensitive: true` = client-side encrypted (§7). This is the template the
Mode pre-loads; the AI extractor maps messy input into these keys.

**Personal / Identity**
- surname / family_name, given_names, full_name_native_script (optional)
- other_names_used (maiden, aliases)
- sex, marital_status
- date_of_birth, place_of_birth_city, place_of_birth_country
- nationality, other_nationalities
- national_id_number `sensitive`

**Passport / Travel Document**
- passport_number `sensitive`, passport_type
- passport_issuing_country, passport_issue_date, passport_expiry_date
- passport_place_of_issue

**Contact & Address**
- email, phone_mobile, phone_home
- home_address_line1/line2, city, state_province, postal_code, country
- mailing_address (if different)

**Trip / Purpose** (often shared across a family group)
- purpose_of_trip, intended_arrival_date, intended_departure_date, length_of_stay
- address_in_destination (hotel/host), who_is_paying (self/sponsor/employer)
- ports_of_entry

**Travel Companions / Family**
- traveling_with (names + relationships)
- father_full_name, father_date_of_birth
- mother_full_name, mother_date_of_birth
- spouse_full_name, spouse_date_of_birth, spouse_nationality
- children (array: name, dob)

**Work / Education**
- current_employer_name, occupation, employer_address, employer_phone, monthly_income
- previous_employers (array)
- highest_education, institution_name, field_of_study, graduation_year

**Previous Travel / History**
- previous_visits_to_country (dates), previous_visa_numbers, visa_refusals (yes/no + detail)
- countries_visited_last_5y

**Security / Eligibility questions**
- Long list of yes/no declarations (criminal, health, immigration-violation, etc.).
- STORE the answers so they prefill, but FLAG them for manual review every time —
  never silently autofill a legal declaration.

### 13.4 First target forms to support (Claude's pick, build in this order)
1. **US DS-160** (Nonimmigrant Visa) — highest volume & pain; huge repetitive form.
2. **UK visa application (Visas & Immigration / Access UK)** — large English-speaking market.
3. **Schengen visa online forms** (France/Germany consulate portals) — shared schema, EU volume.
4. **Embassy appointment portals** (VFS Global / TLScontact) — the adjacent re-entry forms.
5. One **gov service portal** per target country (e.g. tax/benefit) to prove horizontal reuse.

> NOTE: some of these have anti-automation. Our stance = *assistant that fills + previews,
> user clicks submit*. We do NOT bypass captchas or auto-submit. Keep this clean legally.

### 13.5 Compliance notes (don't skip)
- This is **special-category / sensitive PII** (passport, national ID, possibly biometrics-adjacent).
- GDPR applies for EU users: lawful basis = consent; support data export + delete.
- Encrypt sensitive fields client-side (§7); minimize what the server can read.
- Clear privacy policy + "we never auto-submit / never sell data" trust messaging.
- Avoid storing document *images* longer than needed — extract then discard/opt-in retain.
