# Changelog

## 0.2.0 — 2026-12-05
- Added Dexie.js IndexedDB persistence (`listings`, `buyerRequirements`, `contracts`, `referencePrices`, `pendingPhotos`, `syncQueue`).
- Added 4-step thumb-friendly farmer wizard, offline drafts, WebP/JPEG photo compression, and deferred photo upload queue with retry.
- Added 5-state connectivity banner, `public/offline.html` fallback, and Android PWA install instructions.
- Added code-split tabs (`React.lazy`) and offer pagination.
- Added `tests/offlineAndSync.test.ts` (6 Vitest tests).

## 0.1.0 — 2026-12-05
- Initial Vite + React + TypeScript + Tailwind + PWA scaffold.
- Implemented Net Payout comparison, pre-agreed Grade A/B/Floor contracts, AI pre-grade estimate with fallback, bilingual EN/HI toggle, and trust/safety validators.
