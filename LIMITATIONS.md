# Limitations

1. **Seeded Data Only:** Listings, 3 buyer offers, and reference MSP/market ranges are bundled sample data (`src/data/seedData.ts`). No live Agmarknet feed is connected.
2. **No Deployed Persistent Database or Payments:** No external database (PostgreSQL, MySQL, Supabase) is deployed (`databaseConfigured: false`). Server endpoints (`api/health.js`, `api/demo.js`, `api/grade.js`) are stateless. Local listings, drafts, and demo interactions persist in the browser's IndexedDB only — not permanently on a server. There is no live UPI/escrow payment settlement.
3. **Browser-Side AI Key Risk:** Calling Gemini directly from the browser (`src/services/aiPreGrader.ts`) exposes any build-time `VITE_GEMINI_API_KEY` in client JS. A serverless proxy is required before production deployment.
4. **AI Estimate Is Not a Certificate:** Field accuracy on Bihar farm photos has not been measured. Quality is verified by physical buyer inspection.
5. **Cold-Start & Scale:** Zero existing buyer/FPO network, no physical collection centres, and no logistics fleet.
6. **Leakage (Disintermediation) Risk:** Buyers and sellers may bypass the platform after matching.
7. **Digital Literacy:** Individual smallholders face literacy and device barriers; FPOs and village aggregators are the realistic first users.
8. **Audit Gaps (Incomplete i18n, No License/Env Example, Unverified Live Browser Tests):**
   - Several strings in `SellTab.tsx`, `BuyerTab.tsx`, `ContractsTab.tsx`, and `ResearchTab.tsx` are still hardcoded in English when Hindi is toggled.
   - `LICENSE`, `.env.example`, and a Git remote/deployed URL are not yet set up.
   - `oxlint` failed in this environment due to Windows Application Control blocking its native binding.
   - Live Lighthouse scores, 360 px mobile viewport rendering, and real Android device offline tests are **NOT VERIFIED** in this session.
