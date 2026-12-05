# Architecture

## Overview

MandiFair is a React + TypeScript Progressive Web App (PWA) with Vercel serverless backend endpoints (`api/health.js`, `api/demo.js`, `api/grade.js`) and client-side IndexedDB (`Dexie.js`) persistence. **No external persistent database is deployed** (`databaseConfigured: false`); `db/migrations/001_initial_schema.sql` and `db/seed.sql` are preserved for future reference only.

## Backend Endpoints (`api/`)

- `GET /api/health`: Returns service health, `mode: "seeded-demo-no-db"`, `databaseConfigured: false`, and `aiConfigured`.
- `GET /api/demo`: Serves the read-only, clearly labelled seeded demo reference dataset (`isDemo: true`, `persistence: "client-indexeddb-only"`).
- `POST /api/grade`: Validates `{ imageBase64, mimeType, checklist }`, calls Gemini `gemini-2.5-flash` server-side using `GEMINI_API_KEY`, and enforces `2 MB` size limit, `15 req/min` IP rate limit, and `15s` timeout.

## Components

- `src/App.tsx`: Root shell, IndexedDB seeding/loading, 5-state connectivity monitoring (`ONLINE`, `OFFLINE`, `SYNC_PENDING`, `SYNCING`, `SYNCED`), lazy-loaded tabs (`BuyerTab`, `ContractsTab`, `ResearchTab`).
- `src/components/ConnectivityBanner.tsx`: Live connectivity status bar, manual `Sync Now` trigger, and Android `beforeinstallprompt` / manual Chrome install guide.
- `src/components/SellTab.tsx`: 4-step farmer listing wizard (Crop -> Quantity/Price/Date -> District/Village -> Photo/Moisture/Skip AI), Best Offer card, Deferred Photo Uploads queue, Reference Price panel, and paginated Net Payout offers.
- `src/components/BuyerTab.tsx`: Form to publish Grade A, Grade B, and Floor prices + payment terms + mandi fee %.
- `src/components/ContractsTab.tsx`: 6-stage status trail, buyer inspection grade entry, automatic net-payout computation, accept/dispute actions, and masked phone reveal gate.
- `src/components/ResearchTab.tsx`: Summary of research context, competitor limits, and disclaimers.

## Data Model (`src/types.ts` & `src/db/mandifairDb.ts`)

Dexie database `MandiFairBiharDB` (version 1) stores:
- `listings`: `FarmerListing` (includes `operationId`, `syncStatus`: `'draft' | 'local' | 'syncing' | 'synced'`, `cachedAt`)
- `buyerRequirements`: `BuyerRequirement`
- `contracts`: `DealContract`
- `referencePrices`: `ReferencePrice`
- `pendingPhotos`: `PendingPhoto` (`photoHash`, `uploadStatus`, `progressPct`, `retryCount`)
- `syncQueue`: `SyncQueueItem` (`&operationId` unique index, `entityType`, `entityId`, `status`, `retryCount`, `nextRetryAt`)

## Offline & Sync Design (`src/services/syncEngine.ts`)

1. Connectivity is checked via `navigator.onLine` **and** a `HEAD` request (`3500 ms` timeout) to `VITE_SYNC_ENDPOINT` or `/manifest.webmanifest`.
2. Actions created offline get a device-generated `operationId` (`crypto.randomUUID()`) and are stored in `syncQueue`.
3. Sync runs on app open, on `online` event, and on `Sync Now`, using exponential backoff (`computeBackoffMs`, capped at `30s`).
4. `mergeContractSafely()` prevents overwriting `accepted` or `disputed` contracts.
5. If `VITE_SYNC_ENDPOINT` is not set, sync commits validated local records inside IndexedDB as `synced` (no fake remote server is simulated).

## AI Integration & Fallback (`src/services/aiPreGrader.ts`)

- If online, photo attached, and API key provided (`VITE_GEMINI_API_KEY` or user modal), sends a `POST` request to Gemini `gemini-2.5-flash` with an `8000 ms` `AbortController` timeout.
- On offline state, missing key, missing photo, HTTP error, or timeout, falls back to `runOfflineChecklistPreGrade()`.
- Users can also check **"Skip AI pre-grade & enter grade manually"**.

## Reference Data

Bundled in `src/data/seedData.ts` (`REFERENCE_PRICES`, `SEEDED_LISTINGS`, `SEEDED_BUYER_REQUIREMENTS`, `SEEDED_CONTRACTS`) and cached into IndexedDB on first launch so net-payout calculations work offline.
