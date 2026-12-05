/**
 * Read-only seeded demo dataset served through the backend API.
 * No persistent database is attached; client drafts and edits persist in IndexedDB.
 */
const DEMO_PAYLOAD = {
  isDemo: true,
  notice: 'DEMO DATA — For demonstration purposes only. Not live market transactions.',
  persistence: 'client-indexeddb-only',
  generatedAt: '2026-12-05T08:00:00+05:30',
  referencePrices: {
    Paddy: {
      crop: 'Paddy',
      mspPerQuintal: 2300,
      mspSource: 'CACP / Govt of India MSP (DEMO Sample)',
      mspDate: 'Kharif 2025-26 (Checked Dec 2026)',
      biharMarketRange: [1950, 2380],
      marketSource: 'Illustrative Bihar village-aggregator range (DEMO)',
      marketDate: 'Dec 2026 (Seeded)',
    },
    Wheat: {
      crop: 'Wheat',
      mspPerQuintal: 2425,
      mspSource: 'CACP / Govt of India MSP (DEMO Sample)',
      mspDate: 'Rabi 2025-26 (Checked Dec 2026)',
      biharMarketRange: [2200, 2550],
      marketSource: 'Illustrative Bihar mandi range (DEMO)',
      marketDate: 'Dec 2026 (Seeded)',
    },
    Maize: {
      crop: 'Maize',
      mspPerQuintal: 2225,
      mspSource: 'CACP / Govt of India MSP (DEMO Sample)',
      mspDate: 'Kharif 2025-26 (Checked Dec 2026)',
      biharMarketRange: [1900, 2340],
      marketSource: 'Illustrative Koshi/Purnia feed-mill range (DEMO)',
      marketDate: 'Dec 2026 (Seeded)',
    },
  },
  counts: {
    listings: 1,
    buyerRequirements: 3,
    contracts: 1,
  },
};

export default function handler(req, res) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN?.trim() || '*';
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'public, max-age=300');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  return res.status(200).json(DEMO_PAYLOAD);
}
