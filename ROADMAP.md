# Roadmap

Everything listed below is **not yet built** and is planned for post-hackathon iterations:

1. **Live Agmarknet Data:** Replace seeded MSP/market ranges with periodic live Agmarknet mandi price feeds and cached timestamps.
2. **AI Accuracy Testing:** Evaluate photo pre-grading on real Bihar grain heaps alongside FPOs and agricultural experts before making any accuracy claims.
3. **Serverless AI & Backend Sync:** Route Gemini Vision calls through a server/serverless function (removing client-side API key exposure) and connect `VITE_SYNC_ENDPOINT` to a persistent backend (e.g., Supabase/Postgres).
4. **Full Hindi i18n + Regional Languages:** Complete Hindi translation of all remaining UI strings, then add **Bhojpuri** and **Maithili** support.
5. **Ratings & Deal History:** Track buyer inspection fairness and seller lot consistency over time.
6. **Payment Protection & Logistics Partners:** Add escrow/UPI settlement protection and local transport partner quotes.
7. **Low-Literacy Access Channels:** Add **SMS**, **IVR (voice)**, and **WhatsApp** bot workflows for farmers without smartphones.
8. **FPO & Buyer Partnerships:** Onboard Bihar FPOs, village aggregators, and regional mills (and explore Bihar Krishi integration).
