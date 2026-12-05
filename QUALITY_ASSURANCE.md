# QUALITY ASSURANCE AND ENGINEERING STANDARDS

## 1. Overview
- **Project Purpose:** Help small farmers and FPOs in Bihar compare crop buyer offers by estimated net payout in hand, lock grade-wise prices before inspection, and work reliably on basic Android phones with patchy internet.
- **Quality Objectives:** Strict TypeScript type safety, clean separation of concerns, zero secret leakage, offline-first data durability, accessible mobile-first UI, and honest problem-statement alignment.
- **Scope of Audit:** Frontend (`src/`), Vercel serverless AI endpoint (`api/grade.js`), PostgreSQL migration/seed SQL (`db/`), PWA configuration (`vite.config.ts`), unit tests (`tests/`), and documentation.
- **Date of Audit:** 5 December 2026.

## 2. Code Quality
- **Architecture:** Modular separation across `src/schemas/` (Zod), `src/repositories/` (Dexie IndexedDB transactions), `src/hooks/` (`useMarketplaceSync`), `src/services/` (`matching`, `syncEngine`, `authService`, `aiPreGrader`, `imageCompress`), `src/components/ui/` (`WarningBanner`, `GradeScheduleBar`), and `api/grade.js`.
- **SOLID, DRY & KISS:** Business rules (net payout math, conflict protection, grade validation) live outside UI components; repeated warning and grade-schedule markup was extracted into reusable components; no unnecessary class hierarchies.
- **TypeScript Standards:** `"strict": true`, `"noUnusedLocals": true`, `"noUnusedParameters": true` enabled in `tsconfig.app.json`. Zero `: any` or `as any` occurrences found in `src/`.
- **Error Handling & Refactoring:** Added user-visible error feedback in `SellTab.tsx` when photo compression fails instead of silently clearing loading state.
- **Verification Evidence:** `npx tsc --noEmit -p tsconfig.app.json` passed with `0` errors. `npm run lint` (`oxlint`) was **BLOCKED** by Windows Application Control on its native `.node` binary.

## 3. Security
- **Authentication & Authorisation:** Login/Signup validated via Zod (`LoginSchema`, `SignupSchema`) in `src/services/authService.ts`; passwords hashed with `SHA-256`; role permissions (`farmer` vs `buyer`) checked via `canPerformAction()` in `src/App.tsx`. *(Limitation: browser-local auth only in static PWA mode until connected to a live backend.)*
- **API & Input Validation (`api/grade.js`):** Enforces `POST`-only (`405`), `2 MB` base64 cap (`413`), allowed image MIME types (`400`), `15 req/min` per-IP rate limit (`429`), `15,000 ms` timeout (`504`), and strict `validateGradeResponse()` schema check with no stack traces returned.
- **Secret Management:** `GEMINI_API_KEY` and `GEMINI_MODEL` are server-side only; browser-side key modal and `VITE_GEMINI_API_KEY` usage were removed. `.env` is in `.gitignore`; `.env.example` contains empty placeholders only. Secret scans of `src/`, `public/`, `tests/`, `dist/`, and git history found **no exposed keys**.
- **Database Protection:** `db/migrations/001_initial_schema.sql` is prepared for Render PostgreSQL (never accessed directly from browser).
- **Offline Data Security:** No passwords or API keys are stored in IndexedDB (`mandifairDb.ts`). Conflict protection (`mergeContractSafely`) prevents silently overwriting `accepted` or `disputed` contracts.
- **Dependency Audit (`npm audit --audit-level=moderate`):** Found 4 moderate dev-dependency advisories in `glob` / `minimatch` (via `vite-plugin-pwa` -> `workbox-build`); not shipped in runtime browser JS (`dist/`).

## 4. Efficiency and Performance
- **Frontend Optimisation:** Lazy-loaded tabs (`React.lazy` + `Suspense`) in `src/App.tsx`; offer pagination (`3` per page + `Show more offers`) in `SellTab.tsx`; `loading="lazy"` on preview images; zero heavy animations or autoplay video.
- **Image Compression:** `compressPhotoOnPhone()` (`src/services/imageCompress.ts`) resizes photos to `<= 1000 px` wide, prefers WebP (`0.72` quality) with JPEG fallback, and deduplicates uploads via `photoHash`.
- **Caching & Low-Bandwidth:** Workbox precaching (`dist/sw.js`), `public/offline.html` fallback, Dexie IndexedDB local storage, `3500 ms` `HEAD` reachability probe, `15,000 ms` AI timeout, and exponential backoff (`computeBackoffMs`).
- **Database Optimisation:** Indexes defined in `db/migrations/001_initial_schema.sql` (`idx_listings_crop_district`, `idx_buyer_req_crop_district`, `idx_contracts_listing_status`).
- **Measured Build Sizes (`npm run build`):** `index.html` (`1.07 kB` / `0.56 kB` gzip), `index.css` (`22.79 kB` / `5.41 kB` gzip), main `index.js` (`477.33 kB` / `147.15 kB` gzip), lazy chunks `1.42–9.44 kB` gzip; PWA precache `16 entries` (`559.00 KiB`). *Lighthouse and throttled-network browser runs were not executed in this session.*

## 5. Testing and Reliability
- **Unit & API Tests (`npx vitest run`):** **PASSED** (`4` files, `15` tests):
  - `tests/offlineAndSync.test.ts` (6 tests): net-payout rank flip, green/amber/red signals, conflict protection, exponential backoff, photo hash deduplication, listing/buyer validators.
  - `tests/authAndPermissions.test.ts` (3 tests): demo account schema/strength, signup password match, farmer vs buyer role permissions.
  - `tests/gradeApi.test.ts` (3 tests): `GradeApiResponseSchema`, `api/grade.js` (`405`/`503`/`400`/`413`), and `generateAIPreGrade()` offline/error fallback.
  - `tests/schemas.test.ts` (3 tests): Zod runtime validation schemas.
- **AI Evaluation Script (`node scripts/eval-grade.mjs`):** Ran cleanly (`No /test_photos folder found — accuracy not yet measured.`).
- **E2E, Live Browser Offline, and Physical Device Tests:** **NOT RUN** in this terminal session.

## 6. Accessibility
- **Visual & Keyboard:** Added `:focus-visible` `2px` forest-green outline in `src/index.css`; large `>= 44 px` touch targets (`.field`, `.btn-primary`, `.btn-secondary`); `16px` minimum input font size to prevent iOS/Android auto-zoom; status badges pair text with colour.
- **Dialogs & Screen Readers:** Added `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape` key closing, and `aria-label` on close button in `ConnectivityBanner.tsx`.
- **Hindi Usability:** `Noto Sans Devanagari` font stack configured; core navigation, landing, and farmer wizard support Hindi, though some secondary strings in `ContractsTab.tsx`, `BuyerTab.tsx`, and `ResearchTab.tsx` remain English-only (**remaining limitation**).
- **WCAG 2.2 AA Assessment:** **PARTIALLY VERIFIED** by code inspection; automated axe/Lighthouse and screen-reader spot checks were not run.

## 7. Problem Statement Alignment
- **Original Problem:** Farmers cannot easily compare offers because headline prices hide transport, mandi fees, credit-delay deductions, and post-inspection grade renegotiation.

| Feature | Classification | Problem Addressed |
|---|---|---|
| Net payout calculator & offer ranking (`matching.ts`) | **CORE** | Shows actual cash in hand after transport, fees, and payment delay |
| Pre-agreed Grade A/B/Floor prices (`BuyerTab.tsx`) | **CORE** | Prevents post-trip price renegotiation |
| Inspect, auto-price, accept/dispute record (`ContractsTab.tsx`) | **CORE** | Transparent deal outcome & phone reveal gate |
| Bundled MSP & market reference panel (`seedData.ts`) | **SUPPORTING** | Shared baseline with source, date, and `Sample Data` label |
| Offline-first IndexedDB, drafts & sync (`mandifairDb.ts`, `syncEngine.ts`) | **SUPPORTING** | Works in patchy rural connectivity on basic Android phones |
| Bilingual EN/HI toggle & 4-step wizard (`SellTab.tsx`) | **SUPPORTING** | Reduces literacy & typing friction |
| Optional AI photo pre-grade (`api/grade.js`) | **OPTIONAL** | Pre-screens photo as unverified estimate; skippable; humans decide |
| Chat, live payments, logistics fleet | **OUT OF SCOPE** | Excluded to avoid complexity and unverified claims |

## 8. Evidence and Verification

| Check | Method | Result | Evidence | Status |
|---|---|---|---|---|
| TypeScript strictness | `npx tsc --noEmit -p tsconfig.app.json` | 0 errors | Terminal command exit code `0` | **PASSED** |
| Unit & serverless validation tests | `npx vitest run` | 15/15 passed | `4` test files in `tests/` | **PASSED** |
| Production PWA build | `npm run build` | Built in `1.48s` | `dist/sw.js`, `16` precache entries (`559.00 KiB`) | **PASSED** |
| Secret scan | Regex scan on `src/`, `dist/`, git history | 0 keys found | `REAL KEY NOT FOUND` / `NO SECRETS IN DIST` | **PASSED** |
| Dependency audit | `npm audit --audit-level=moderate` | 4 moderate dev-only | `glob`/`minimatch` via `vite-plugin-pwa` | **PARTIAL** |
| Linter | `npm run lint` (`oxlint`) | Blocked by OS policy | Windows App Control blocked `.node` binary | **BLOCKED** |
| Live E2E / Lighthouse / 360px / Live Gemini | Browser & device testing | Not executed here | Manual verification required post-deploy | **NOT RUN** |

## 9. Issues Found
1. **Missing `:focus-visible` outline & dialog ARIA attributes** (Medium, Accessibility) — `src/index.css`, `ConnectivityBanner.tsx` -> **Fixed** (added `:focus-visible`, `role="dialog"`, `aria-modal`, `Escape` handler, `aria-label`). **Verified** via `tsc` & `npm run build`.
2. **Silent catch on photo compression error** (Low, Reliability) — `src/components/SellTab.tsx` -> **Fixed** (surfaces clear user message). **Verified** via `tsc` & `npm run build`.
3. **4 moderate dev-dependency advisories (`glob`/`minimatch`)** (Low, Security) — `vite-plugin-pwa` transitive devDependencies -> **Documented** (dev/build-only; fixing via `--force` downgrades `vite-plugin-pwa` to `1.1.0`).
4. **Incomplete Hindi translation on secondary tabs & unprovisioned live DB/deploy** (Medium, Usability/Ops) -> **Documented** in Remaining Technical Debt.

## 10. Remaining Technical Debt
1. **Critical:** Rename `VITE_GEMINI_API_KEY` -> `GEMINI_API_KEY` and set `GEMINI_MODEL=gemini-2.5-flash` in `.env` and Vercel; deploy and smoke-test live URL.
2. **High:** Provision Render PostgreSQL (`db/migrations/001_initial_schema.sql`), connect `VITE_SYNC_ENDPOINT`, and move auth/sessions from browser `localStorage` to server-side HTTP-only cookies/JWT.
3. **Medium:** Complete Hindi translations for `ContractsTab.tsx`, `BuyerTab.tsx`, and `ResearchTab.tsx`; run Lighthouse, `360 px` mobile, and Playwright E2E tests.

## 11. Final Quality Assessment
- **Code quality:** **VERIFIED** (`strict: true` TypeScript `0` errors, modular repository/hook/schema separation, `0` `any` types).
- **Security:** **PARTIALLY VERIFIED** (server-side AI key isolation, Zod/API validation, and secret scans passed; live server-side auth/DB enforcement is pending Render backend deployment).
- **Efficiency:** **PARTIALLY VERIFIED** (lazy-loaded chunks, WebP/JPEG compression, pagination, and PWA precache built; live Lighthouse & Slow-3G runs not executed).
- **Testing:** **PARTIALLY VERIFIED** (15/15 Vitest unit/API tests passed; live E2E and `oxlint` not run/blocked).
- **Accessibility:** **PARTIALLY VERIFIED** (`:focus-visible`, dialog ARIA, `16px` inputs, and large touch targets implemented; automated axe/screen-reader check not run; Hindi coverage incomplete on secondary tabs).
- **Problem alignment:** **VERIFIED** (every core screen focuses on net payout transparency, pre-agreed grade pricing, honest AI limits, and offline resilience).
