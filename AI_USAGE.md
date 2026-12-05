# AI Usage & Safety Rules

> **Core Principle:** **AI assists, humans decide.**

## Architecture (Serverless Only)
- Browser compresses the photo (`<= 1000 px`, WebP/JPEG) and sends `{ imageBase64, mimeType, checklist }` to the Vercel serverless function `POST /api/grade` ([api/grade.js](./api/grade.js)).
- **No personal data** (names, phone numbers, or locations) is sent to the model.
- `GEMINI_API_KEY` and `GEMINI_MODEL` (default `gemini-2.5-flash`) live **only on the server** — the browser never receives the API key.

## What the AI Does & Does Not Do
- **Does:** Returns an unverified pre-grade estimate (`grade_range`, `confidence`, `reasons`, `photo_quality`, `needs_retake`), pre-fills the listing's grade selector, displays the grade-rule price, and flags mismatches if the seller overrides it.
- **Does NOT:** Never gives a price, never claims a final grade, never measures moisture from a photo, and never replaces physical inspection.
- **Poor/Blurry Photos:** Instructed to return `grade_range: ["unsure"]`, `confidence: "low"`, `photo_quality: "poor"`, and `needs_retake: true`.

## Fallback & Override
- **Timeout & Limits:** `api/grade.js` enforces a `2 MB` image cap, `15 req/min` per-IP rate limit, `15,000 ms` timeout, and strict JSON schema validation.
- **Graceful Fallback:** On offline state, timeout, or any server error, the frontend falls back to `runOfflineChecklistPreGrade()` with a clear message and manual grade buttons.

## Accuracy Measurement
**Accuracy not yet measured.** No `/test_photos` dataset was provided in this repo; run `node scripts/eval-grade.mjs` once labelled photos are added.
