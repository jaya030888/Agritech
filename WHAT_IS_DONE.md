# What Is Done — MandiFair Bihar

> **Snapshot Date:** 5 December 2026  
> **Event:** PromptWars x Quad Patna (Hack2Skill — AgriTech Bihar)

---

## 1. Core Marketplace & Selling Features
- **Net Payout Comparison (Offline Arithmetic):** Ranks buyer offers by what the farmer actually receives after transport (`distance × ₹2.5/km/Q`), mandi/weighing fees (`%`), and payment-delay credit cost (`0%`, `1.5%`, `3%`), with Green / Amber / Red signals (`src/services/matching.ts`, `src/components/SellTab.tsx`).
- **Pre-Agreed Grade-to-Price Contracts:** Buyers lock Grade A, Grade B, and Floor prices plus a Floor quality rule *before* inspection (`src/components/BuyerTab.tsx`).
- **Inspection, Auto-Pricing & Accept/Dispute:** Buyer records the inspected grade, net payout auto-computes from the locked contract, and the seller accepts or disputes with a saved record and 6-stage status trail (`src/components/ContractsTab.tsx`).
- **Shared Reference Price Panel:** Shows sample MSP and Bihar market ranges with source, "as of" date, and `Sample Data` labels (`src/data/seedData.ts`).
- **AI Pre-Grade Estimate (`AI assists, humans decide`):** Optional Gemini Vision + checklist pre-screen labelled *"AI estimate, confirm at inspection"* with grade range, confidence %, reasons, manual skip, and `8000 ms` timeout fallback (`src/services/aiPreGrader.ts`).

## 2. Offline-First PWA & Low-Bandwidth Support
- **Installable PWA:** `vite-plugin-pwa` with `manifest.webmanifest`, Workbox precaching (`dist/sw.js`), `public/offline.html` fallback, and Android Chrome install instructions (`vite.config.ts`, `src/components/ConnectivityBanner.tsx`).
- **IndexedDB Persistence (Dexie.js):** Stores listings, drafts, buyer requirements, contracts, reference prices, pending photos, and an idempotent `syncQueue` (`src/db/mandifairDb.ts`, `src/repositories/marketplaceRepository.ts`).
- **Deferred Photo Uploads:** Resizes photos to `<= 1000 px`, compresses to WebP/JPEG, deduplicates via `photoHash`, tracks upload progress, and supports manual retry (`src/services/imageCompress.ts`).
- **Sync & Conflict Protection:** 5-state connectivity banner (`ONLINE`, `OFFLINE`, `SYNC_PENDING`, `SYNCING`, `SYNCED`), `HEAD` reachability probe, exponential backoff, and `mergeContractSafely` so `accepted` or `disputed` deals are never silently overwritten (`src/services/syncEngine.ts`).

## 3. Authentication, Roles & Demo Accounts
- **Login & Signup (`src/components/AuthView.tsx`, `src/services/authService.ts`):** Email/password validation (Zod), `SHA-256` password hashing, visibility toggle, Remember Me, password strength meter, and role selection (`Farmer` vs `Buyer`).
- **Demo Credentials Box on Login:**
  - **Farmer Demo:** `farmer.demo@mandifair.in` / `FarmerDemo#2026`
  - **Buyer Demo:** `buyer.demo@mandifair.in` / `BuyerDemo#2026`
  - Includes Copy buttons and a `Fill demo credentials` button.
- **Role-Based Guards:** Enforces farmer vs buyer permissions for listing creation, buyer offer publishing, inspection recording, and deal acceptance/dispute (`canPerformAction` in `src/App.tsx`).

## 4. UI / UX & Editorial Redesign
- **Design System:** Warm off-white (`#FAF8F4` / `#F2EFE7`), deep forest green (`#143D2B`), muted earth (`#8C6D46`), `Newsreader` + `DM Sans` + `Noto Sans Devanagari` (`src/index.css`, `index.html`).
- **Landing Overview:** Hero with lightweight SVG illustration (`public/hero-field.svg`), 3-step `How It Works`, live Headline vs. Net Payout comparison table, and Trust & Transparency section (`src/components/LandingSection.tsx`).
- **Trust & Safety:** KVK agronomy notice, listing/buyer validation warnings (`WarningBanner`), phone numbers masked until both sides accept, and `Demo Data — For demonstration purposes only.` labels.
- **Bilingual Toggle:** English default with Hindi (`हिन्दी`) toggle (`src/i18n/translations.ts`).

## 5. Engineering Quality, Docs & Verification
- **Architecture:** Modular separation (`schemas/`, `repositories/`, `hooks/`, `services/`, `components/ui/`), strict TypeScript (`"strict": true` in `tsconfig.app.json`), `.env.example`, `.gitignore` updated for `.env`, `LICENSE` (MIT), and Git initialized (commit `7cb1de9`).
- **Verified Checks:**
  - `npx tsc --noEmit -p tsconfig.app.json` — **Passed (`0` errors)**
  - `npx vitest run` — **Passed (`3` test files, `12` tests)** (`tests/offlineAndSync.test.ts`, `tests/schemas.test.ts`, `tests/authAndPermissions.test.ts`)
  - `npm run build` — **Passed (`417 ms`)**, generated `dist/sw.js`, `dist/manifest.webmanifest`, and 18 precached entries (`557.67 KiB`).
- **Documentation Created:** `README.md`, `ARCHITECTURE.md`, `USER_FLOW.md`, `NET_PAYOUT_AND_GRADE_LOGIC.md`, `AI_USAGE.md`, `DATA_SOURCES.md`, `LIMITATIONS.md`, `BUSINESS_MODEL.md`, `COMPETITOR_ANALYSIS.md`, `ROADMAP.md`, `TESTING.md`, `DEMO_SCRIPT.md`, `LINKEDIN_POST.md`, `SUBMISSION_CHECKLIST.md`, `CHANGELOG.md`, and `WHAT_IS_DONE.md`.

## 6. Still Remaining (Manual Before 2:00 PM)
- Push local Git repo to a **public** GitHub repository and fill `[ADD REPO URL]`.
- Deploy `dist/` to Vercel / Netlify / Cloudflare Pages and fill `[ADD DEPLOY URL]`.
- Smoke-test the deployed URL in a private browser window (`360 px` mobile view, login/demo accounts, Airplane Mode sync, Hindi toggle).
- Publish LinkedIn post and submit all 3 links on Hack2Skill before **2:00 PM**.
