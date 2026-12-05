# WHAT IS DONE

> **Snapshot Date:** 5 December 2026  
> **Event:** PromptWars x Quad Patna (Hack2Skill — AgriTech Bihar)

## 1. Project Overview
- **Purpose:** Help small farmers and FPOs in Bihar compare buyer offers by **estimated net payout**, understand quality criteria, and lock grade-to-price rules before inspection.
- **Problem:** Weak local price discovery after Bihar's 2006 APMC repeal, e-NAM assaying credibility gaps, post-inspection price renegotiation, and patchy rural internet on basic Android smartphones.
- **Current Architecture:** React 19 + TypeScript + Vite 8 PWA (`src/`) + Dexie.js IndexedDB (`src/db/mandifairDb.ts`) + Vercel Serverless AI function (`api/grade.js`) + prepared Render PostgreSQL schema (`db/migrations/001_initial_schema.sql`).
- **Technology Stack:** React 19, TypeScript (`strict: true`), Vite 8, Tailwind CSS v4, `vite-plugin-pwa` (Workbox), `dexie`, `zod`, `lucide-react`, `vitest`.

## 2. Completed Features

### Authentication
- **Login & Signup (`src/components/AuthView.tsx`, `src/services/authService.ts`):** Email/password validation (`LoginSchema`, `SignupSchema`), password visibility toggle, Remember Me (`localStorage` vs `sessionStorage`), password strength indicator (`Weak`/`Fair`/`Strong`), and role selection (`farmer` vs `buyer`).
- **Sessions & Roles:** `canPerformAction()` enforces farmer vs buyer role checks in `src/App.tsx`. *(Limitation: in this static PWA build without a live backend auth server, accounts and sessions are stored locally in the browser using `SHA-256` hashes.)*
- **Demo Accounts:** Visible on the Login page under *"Want to explore? Try the demo"* with Copy & Fill buttons (`farmer.demo@mandifair.in` / `FarmerDemo#2026` and `buyer.demo@mandifair.in` / `BuyerDemo#2026`).

### Farmer Features
- **4-Step Crop Listing Wizard (`src/components/SellTab.tsx`):** Crop icon picker -> Quantity & expected price + harvest date -> District & village -> Optional compressed photo, moisture/broken checklist, or manual grade skip.
- **Offer Comparison & Net Payout (`src/services/matching.ts`):** Ranks buyer offers by `netPayoutPerQuintal` after transport (`distance × ₹2.5/km/Q`), mandi fee `%`, and credit-delay cost `%`, with Green/Amber/Red signals.
- **Offline Drafts & Sync Status:** `Save Draft Offline` persists drafts in IndexedDB across reloads.

### Buyer Features
- **Procurement Requirements (`src/components/BuyerTab.tsx`):** Buyers publish crop, quantity range, distance, payment terms, mandi fee %, Grade A/B prices, and Floor price + quality rule.
- **Inspection & Deal Management (`src/components/ContractsTab.tsx`):** Buyers record inspected grade (`A`, `B`, `Below Floor`); system auto-computes headline & net payout from the locked schedule; sellers accept or dispute with a saved record.

### Marketplace
- **Discovery & Transparency:** Paginated offer comparison, bundled sample reference prices (`src/data/seedData.ts`) with source & "as of" date, and phone numbers masked until both sides accept (`maskPhone()`).

### AI Features
- **Serverless Preliminary Pre-Grade (`api/grade.js`, `src/services/aiPreGrader.ts`):** Calls `POST /api/grade` with `{ imageBase64, mimeType, checklist }` (zero personal data). Labelled `"AI estimate, confirm at inspection"`, pre-fills grade + rule price, flags overrides/mismatches, shows retake warnings for poor photos, and falls back to `runOfflineChecklistPreGrade()` on error/timeout/offline.

### Offline Capabilities
- **PWA & IndexedDB:** Workbox precaching (`dist/sw.js`), `public/offline.html` fallback, Android install guide (`ConnectivityBanner.tsx`), Dexie stores (`listings`, `buyerRequirements`, `contracts`, `referencePrices`, `pendingPhotos`, `syncQueue`), WebP/JPEG compression (`<= 1000 px`), `photoHash` deduplication, idempotent `operationId` queue, exponential backoff (`computeBackoffMs`), and conflict protection (`mergeContractSafely`).

## 3. UI/UX Improvements
- **Design System (`src/index.css`, `index.html`):** Warm off-white (`#FAF8F4` / `#F2EFE7`), deep forest green (`#143D2B`), muted earth (`#8C6D46`), `Newsreader` headings + `DM Sans` UI + `Noto Sans Devanagari` Hindi.
- **Landing Page (`src/components/LandingSection.tsx`):** Headline `"Know what your crop is actually worth before you sell."`, Farmer & Buyer entry cards, 3-step `How It Works`, live Headline vs. Net Payout preview, and Trust & Transparency section.
- **Mobile & Bilingual:** Mobile-first layout, large touch targets, English default with Hindi toggle (`src/i18n/translations.ts`).

## 4. Backend and Database
- **Implemented (`api/` Vercel Serverless Functions):**
  - `GET /api/health` (`api/health.js`): Returns `status: "ok"`, `mode: "seeded-demo-no-db"`, `databaseConfigured: false`, and `aiConfigured`.
  - `GET /api/demo` (`api/demo.js`): Serves the clearly labelled read-only demo dataset (`isDemo: true`, `persistence: "client-indexeddb-only"`).
  - `POST /api/grade` (`api/grade.js`): Server-side Gemini pre-grader with `2 MB` payload limit, `15 req/min` IP rate limit, `15s` timeout, CORS headers, and schema validation.
- **Database Status (Skipped by Design):** External database deployment is intentionally excluded. `db/migrations/001_initial_schema.sql` and `db/seed.sql` are preserved in the repository for future reference only; all demo persistence runs locally in IndexedDB (`Dexie.js`).

## 5. Engineering Quality
- Modular separation: `schemas/` (`marketplaceSchemas.ts`), `repositories/` (`marketplaceRepository.ts` with atomic Dexie transactions), `hooks/` (`useMarketplaceSync.ts`), `services/`, and reusable UI primitives (`WarningBanner.tsx`, `GradeScheduleBar.tsx`).
- Strict TypeScript (`"strict": true`), zero `any` types, `.env` in `.gitignore`, `.env.example`, and `LICENSE` (MIT).

## 6. Deployment Status
- **Frontend:** **Implemented & Built** (`dist/` ready for Vercel) — **Not yet deployed** to a live URL.
- **Backend AI (`api/grade.js`):** **Implemented** — **Not yet verified on live Vercel** (requires `GEMINI_API_KEY` and `GEMINI_MODEL` in Vercel env vars; local `.env` currently has `VITE_GEMINI_API_KEY` instead of `GEMINI_API_KEY`).
- **Database (Render PostgreSQL):** **SQL Schema & Seed Prepared** (`db/`) — **Not yet provisioned/deployed**.

## 7. Testing Report
- **TypeScript (`npx tsc --noEmit -p tsconfig.app.json`):** **Passed** (`0` errors).
- **Unit Tests (`npx vitest run`):** **Passed** (`4` files, `15` tests — net payout, conflict protection, backoff, photo hash, Zod schemas, auth/role guards, `api/grade.js` validation, and fallback).
- **Production Build (`npm run build`):** **Passed** (`dist/sw.js` + `dist/manifest.webmanifest` generated).
- **Secret Scan (`dist/`, `src/`, git history):** **Passed** (no API keys in bundle or repo).
- **Eval Script (`node scripts/eval-grade.mjs`):** **Ran cleanly** (`No /test_photos folder found — accuracy not yet measured.`).
- **Lint (`npm run lint` / `oxlint`):** **Blocked** (Windows Application Control blocked `oxlint` native `.node` binary).
- **Live Browser / E2E / Mobile `360 px` / Lighthouse / Live Gemini Call:** **Not run** in this terminal session.

## 8. Demo Data
- **Accounts:** Farmer (`farmer.demo@mandifair.in` / `FarmerDemo#2026`), Buyer (`buyer.demo@mandifair.in` / `BuyerDemo#2026`).
- **Seed & Reset:** Seeded once into IndexedDB on startup (`marketplaceRepository.seedIfEmpty()`); reset by clearing site storage (`IndexedDB` + `localStorage`).
- **Disclaimer:** All sample listings, offers, and reference prices are clearly labelled *Demo Data — For demonstration purposes only.*

## 9. Known Limitations
- Seeded sample data only; no live Agmarknet feed, payments, or logistics.
- Auth and marketplace sync run locally in the browser until connected to a live backend + PostgreSQL instance.
- AI field accuracy is **not yet measured**; physical inspection decides final grade.
- Some secondary UI strings remain English-only when Hindi is toggled.

## 10. Remaining Tasks

### Critical (Before 2:00 PM)
1. Rename `VITE_GEMINI_API_KEY` -> `GEMINI_API_KEY` and add `GEMINI_MODEL=gemini-2.5-flash` in `.env` and Vercel Environment Variables.
2. Push to a public GitHub repo and deploy on Vercel.
3. Smoke-test the live Vercel URL in a private browser window (`360 px` mobile, login/demo accounts, Airplane Mode sync, and 1 real photo upload to `/api/grade`).

### High Priority (Post-Hackathon)
- Provision Render PostgreSQL, apply `db/migrations/001_initial_schema.sql`, and connect `VITE_SYNC_ENDPOINT` with server-side JWT/session auth.
- Complete full Hindi translation coverage and run Lighthouse + E2E Playwright tests.

### Medium Priority & Future Roadmap
- Live Agmarknet feed, FPO/expert AI accuracy testing (`/test_photos`), ratings, payment escrow, logistics partners, Bhojpuri/Maithili, and WhatsApp/IVR access.
