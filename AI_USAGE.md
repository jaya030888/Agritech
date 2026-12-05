# AI Usage & Safety Rules

> **Core Principle:** **AI assists, humans decide.**

## What the AI Does
- Provides an optional preliminary quality estimate (**"AI estimate, confirm at inspection"**) from a compressed crop photo and the farmer's quality checklist (`moisturePct`, `brokenPct`, `foreignMatterPct`, `discoloredPct`, `uniformity`).
- Outputs a **grade range** (`Grade A–B` or `Grade B (confirm vs Floor)`), a **confidence score** (`0–100%`), and **plain-text reasons**.

## What the AI Does NOT Do
- It **never** sets a final trade grade or contract price.
- It **never** measures grain moisture from a photo (moisture must come from a meter or farmer entry).
- It **never** replaces physical inspection by the buyer or acceptance/dispute by the seller.

## Prompt & Safety Rules (`src/services/aiPreGrader.ts`)

When online with a photo and Gemini API key, the app sends:
- Crop, variety, and meter/farmer-entered checklist values.
- Explicit instruction: *"Do NOT claim to measure moisture from the photo. Do NOT claim field accuracy. Return ONLY valid JSON with primaryGrade, gradeRange, confidence (50–90), and reasons."*

## Override & Failure Fallback
- **Skip / Manual Override:** In Step 4 of `SellTab.tsx`, the user can check *"Skip AI pre-grade & enter grade manually"* and pick `Manual Grade A` or `Manual Grade B`.
- **Timeout & Offline Fallback:** The Gemini `fetch` uses an `8000 ms` `AbortController` timeout. On offline state, missing key, missing photo, HTTP error, or timeout, the app falls back to `runOfflineChecklistPreGrade()`.

## Accuracy Notice
**Field accuracy has not been measured.** No accuracy percentage is claimed for Bihar farm photos in this project.
