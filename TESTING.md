# Testing Results

## What Was Tested & Verified

### 1. Automated Unit Tests (`npx vitest run`)
- **Command:** `npx vitest run`
- **Result:** **6 passed (6)** in `tests/offlineAndSync.test.ts` (245 ms):
  1. Net payout arithmetic & headline-vs-net rank flip (`Nalanda Agro Rice Mill` `₹2,300/Q` beats `Patna Private Mandi` `₹2,148/Q` net despite `₹2,380/Q` headline).
  2. Green / Amber / Red offer signal classification (`calculateNetPayout`).
  3. Conflict protection (`mergeContractSafely` preserves `accepted` and `disputed` contracts).
  4. Exponential backoff calculation (`1000ms`, `2000ms`, `4000ms`, capped at `30000ms`).
  5. Photo hash deduplication (`computePhotoHash`).
  6. Listing & buyer price validation warnings (`validateListingWarnings`, `validateBuyerRequirementWarnings`).

### 2. TypeScript & Production PWA Build (`npm run build`)
- **Command:** `npm run build` (`tsc -b && vite build`)
- **Result:** **Passed (exit code 0)**:
  - `dist/index.html`: `0.72 kB` (gzip `0.43 kB`)
  - `dist/assets/index-D6xfdPyR.css`: `27.09 kB` (gzip `5.87 kB`)
  - `dist/assets/index-BJHtQkUz.js`: `396.73 kB` (gzip `123.97 kB`)
  - Lazy chunks: `ResearchTab` (`1.97 kB` gzip), `BuyerTab` (`2.39 kB` gzip), `ContractsTab` (`2.94 kB` gzip)
  - PWA precache: `15 entries` (`456.90 KiB`), `dist/sw.js` generated.

### 3. Linter (`npm run lint`)
- **Result:** **Failed to execute** — `oxlint` native binding was blocked by Windows Application Control in this environment.

## Not Tested in This Session
- **Offline mode in live browser / airplane mode:** Not tested in a live browser.
- **Throttled network (`Slow 3G` / `6x CPU slowdown`):** Not tested.
- **Lighthouse (Performance & PWA scores):** Not tested.
- **Mobile viewport (`360 px` width) & real Android devices:** Not tested.
- **Hindi rendering & full translation coverage:** Not tested in a live browser; code inspection shows some hardcoded English strings remain.
