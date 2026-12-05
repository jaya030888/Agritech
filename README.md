# MandiFair Bihar

A lightweight, offline-first PWA marketplace that ranks crop offers by **net payout in hand** and locks **grade-to-price rules before inspection** for small farmers, FPOs, and local buyers in Bihar.

- **Deployed App:** `[ADD DEPLOY URL]`
- **GitHub Repo:** `[ADD REPO URL]`
- **Event:** PromptWars x Quad Patna (Hack2Skill, Google for Developers, Quad AI — 5 December 2026)

---

## The Problem

- **Weak local price discovery after APMC repeal:** Bihar repealed its APMC (mandi) law in 2006. Studies by NCAER (reported by *Down To Earth* and *The Wire*) and an arXiv diagnostic paper on Bihar agriculture found that expected private market infrastructure did not materialize broadly, leaving many smallholders selling to local aggregators without open price discovery.
- **Assaying credibility gaps on e-NAM:** Evaluations by ICAR-NAARM (2020), *Ideas for India*, and IMPRI reported slow manual assaying and quality-trust barriers on e-NAM, causing high-quality sellers to revert to offline channels. A 2021 Rajya Sabha answer (older record) also noted no e-NAM integration proposal from Bihar at that time.
- **Low digital literacy & patchy connectivity:** An IFPRI digital needs assessment and a survey of 240 Bihar farmers identify device cost, limited digital literacy, and local-language gaps as key barriers.

## Who It Is For

- **Primary first users:** Farmer Producer Organisations (FPOs) and village aggregators in Bihar operating on basic Android smartphones with patchy internet.
- **Buyers:** Local rice mills, private mandis, and bulk commodity traders.

## Solution & Key Features

1. **Net Payout Comparison (Offline Arithmetic):** Ranks offers by what the farmer actually receives after transport (`distance × ₹2.5/km/Q`), mandi/weighing fees (`%`), and payment credit delay cost (`%`), not just headline price.
2. **Pre-Agreed Price Per Grade:** Buyers publish Grade A, Grade B, and Floor prices plus a floor quality rule *before* inspection. Once the inspected grade is recorded, the price is computed automatically.
3. **Accept or Dispute Record:** Saves the locked rules, inspected grade, computed net payout, and final outcome (`Accepted` or `Disputed`). Phone numbers stay masked until both sides agree.
4. **Shared Reference Price Panel:** Shows MSP and Bihar sample market range with source and "as of" date to both sides, clearly labelled as sample data.
5. **AI Pre-Grade Estimate (`AI assists, humans decide`):** Optional Gemini Vision + checklist pre-screen labelled *"AI estimate, confirm at inspection"* with grade range, confidence, and reasons. Can be skipped for manual grade entry.
6. **Offline-First PWA & Bilingual UI:** IndexedDB (`Dexie.js`) storage for listings, drafts, and compressed WebP/JPEG photos; automatic sync queue; English default with a Hindi (`हिन्दी`) toggle.

## Demo Walkthrough

1. Open `[ADD DEPLOY URL]`.
2. View the seeded Nalanda FPO Paddy listing (100 Q) and 3 buyer offers: `[ADD SCREENSHOT: Net Payout Ranking]`.
3. Notice how **Patna Private Mandi** has the highest headline price (`₹2,380/Q`) but ranks **#3** in net payout (`₹2,148/Q`), while **Nalanda Agro Rice Mill** (`₹2,320/Q` headline) ranks **#1** (`₹2,300/Q` in hand).
4. Toggle **Demo Airplane Mode**, post a new listing in 4 taps, and turn connectivity back on to see automatic sync: `[ADD SCREENSHOT: Offline Queue & Sync]`.
5. Open **3. Inspection & Deal** to inspect, auto-compute net payout, and **Accept** (revealing phone numbers) or **Dispute**.

## How It Works (Human in the Loop)

**AI assists, humans decide.** AI never sets a trade price or final grade. It provides an unverified pre-screen estimate; physical inspection by the buyer and acceptance/dispute by the seller determine the outcome.

## How Offline Works

- Workbox service worker (`vite-plugin-pwa`) caches the app shell and `public/offline.html`.
- `Dexie.js` (IndexedDB) stores listings, drafts, compressed photos, buyer offers, contracts, and an idempotent `syncQueue`.
- Sync runs on app open, when connectivity returns (verified by a `HEAD` probe, not just `navigator.onLine`), and on **Sync Now**.

## Tech Stack & Backend Architecture

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react`, `vite-plugin-pwa` (Workbox), `dexie` (IndexedDB)
- **Backend (Vercel Serverless Functions):**
  - `GET /api/health` — Backend health & configuration check (`mode: "seeded-demo-no-db"`)
  - `GET /api/demo` — Read-only seeded demo dataset (`isDemo: true`)
  - `POST /api/grade` — Server-side Gemini Vision pre-grader (`GEMINI_API_KEY` stays private on server)
- **Persistence:** No external database is deployed. Demo data is bundled and served read-only; farmer drafts and demo interactions persist locally in browser IndexedDB (`Dexie.js`). SQL schema files in `db/` are preserved for future reference.

## Setup & Run Instructions

```bash
git clone [ADD REPO URL]
cd agritech
npm install
npm run dev       # Local development server
npm run build     # Type-check + production PWA build (dist/)
npm run preview   # Preview production PWA locally
npx vitest run    # Run unit tests
```

## Environment Variables

Set these **server-side only** in your Vercel Project Settings -> Environment Variables (never prefix with `VITE_`):
- `GEMINI_API_KEY`: Google Gemini API key used exclusively by `api/grade.js`.
- `GEMINI_MODEL`: Gemini model ID (default `gemini-2.5-flash`).
- `VITE_SYNC_ENDPOINT` *(optional)*: Remote REST endpoint for idempotent sync.

*(Note: AI accuracy on real Bihar farm photos is **not yet measured**; AI runs through `POST /api/grade` and falls back to manual checklist grading offline.)*

## Demo Credentials & Access

Two seeded demonstration accounts are available on the **Login** screen (`Want to explore? Try the demo`, with Copy and Fill buttons). Note: in this static PWA build without a remote auth server, accounts and sessions are stored locally in the browser (`SHA-256` hashed).

- **Farmer Demo:** `farmer.demo@mandifair.in` / `FarmerDemo#2026`
- **Buyer Demo:** `buyer.demo@mandifair.in` / `BuyerDemo#2026`

*All sample farmers, buyers, prices, and contracts are labelled: **Demo Data — For demonstration purposes only.***

## Project Structure

```text
public/
  favicon.svg
  offline.html
src/
  components/
    BuyerTab.tsx
    ConnectivityBanner.tsx
    ContractsTab.tsx
    ResearchTab.tsx
    SellTab.tsx
  data/seedData.ts
  db/mandifairDb.ts
  i18n/translations.ts
  services/
    aiPreGrader.ts
    imageCompress.ts
    matching.ts
    syncEngine.ts
  App.tsx
  types.ts
tests/offlineAndSync.test.ts
```

## Supporting Documentation

- **Architecture & Offline Sync:** [ARCHITECTURE.md](./ARCHITECTURE.md)
- **Net Payout & Grade Pricing Logic:** [NET_PAYOUT_AND_GRADE_PRICING.md](./NET_PAYOUT_AND_GRADE_PRICING.md)
- **AI Usage & Safety Guardrails:** [AI_USAGE.md](./AI_USAGE.md)
- **Data Sources (Sample / Seeded):** [DATA_SOURCES.md](./DATA_SOURCES.md)
- **Testing & Verification:** [TESTING.md](./TESTING.md)
- **Honest Limitations:** [LIMITATIONS.md](./LIMITATIONS.md)
- **Research & Strategy:** [Business Model](./docs/research/BUSINESS_MODEL.md) · [Competitor Analysis](./docs/research/COMPETITOR_ANALYSIS.md)
- **Internal & Hackathon Ops:** [What Is Done](./docs/internal/WHAT_IS_DONE.md) · [Quality Assurance](./docs/internal/QUALITY_ASSURANCE.md) · [Roadmap](./docs/internal/ROADMAP.md) · [Demo Script](./docs/internal/DEMO_SCRIPT.md)

## Sources

- NCAER findings on Bihar APMC repeal via *Down To Earth* and *The Wire*; arXiv diagnostic paper on Bihar agriculture (`2108.03912`, unverified full text in this session).
- e-NAM official portal (`enam.gov.in`), PIB documents, ICAR-NAARM 2020 report, *Ideas for India*, IMPRI analysis, and 2021 Rajya Sabha unstarred question 1321 (older record).
- Digital literacy in Bihar: IFPRI digital needs assessment and survey of 240 Bihar farmers.

## License & Author

- **License:** [MIT](./LICENSE)
- **Author:** `[ADD YOUR NAME]`
