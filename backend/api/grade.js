import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/webp', 'image/png']);
const MAX_BASE64_LENGTH = 2_800_000; // ~2 MB decoded image cap
const REQUEST_TIMEOUT_MS = 15_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 15;

const ipBuckets = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = ipBuckets.get(ip);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    ipBuckets.set(ip, { windowStart: now, count: 1 });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    const retryAfterSec = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - entry.windowStart)) / 1000);
    return { allowed: false, retryAfterSec: Math.max(1, retryAfterSec) };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function validateGradeResponse(obj) {
  if (!obj || typeof obj !== 'object') return { ok: false, error: 'Response is not an object' };
  const validGradeTokens = new Set(['A', 'B', 'C', 'unsure']);
  const validConfidence = new Set(['low', 'medium', 'high']);
  const validQuality = new Set(['poor', 'ok', 'good']);

  if (
    !Array.isArray(obj.grade_range) ||
    obj.grade_range.length < 1 ||
    obj.grade_range.length > 2 ||
    !obj.grade_range.every((g) => validGradeTokens.has(g))
  ) {
    return { ok: false, error: 'Invalid grade_range' };
  }
  if (!validConfidence.has(obj.confidence)) {
    return { ok: false, error: 'Invalid confidence' };
  }
  if (!Array.isArray(obj.reasons) || obj.reasons.length < 1 || obj.reasons.length > 5) {
    return { ok: false, error: 'Invalid reasons' };
  }
  if (!validQuality.has(obj.photo_quality)) {
    return { ok: false, error: 'Invalid photo_quality' };
  }
  if (typeof obj.needs_retake !== 'boolean') {
    return { ok: false, error: 'Invalid needs_retake' };
  }

  return {
    ok: true,
    data: {
      grade_range: obj.grade_range,
      confidence: obj.confidence,
      reasons: obj.reasons.slice(0, 5).map((r) => String(r).slice(0, 200)),
      photo_quality: obj.photo_quality,
      needs_retake: obj.needs_retake,
    },
  };
}

function loadFewShotParts() {
  const refDir = path.join(process.cwd(), 'reference_photos');
  if (!fs.existsSync(refDir)) return [];
  const parts = [];
  for (const grade of ['A', 'B']) {
    const gradeDir = path.join(refDir, grade);
    if (!fs.existsSync(gradeDir)) continue;
    const files = fs
      .readdirSync(gradeDir)
      .filter((f) => /\.(jpe?g|webp|png)$/i.test(f))
      .slice(0, 2);
    for (const file of files) {
      const buf = fs.readFileSync(path.join(gradeDir, file));
      if (buf.length > 400_000) continue;
      const ext = path.extname(file).toLowerCase();
      const mime = ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : 'image/jpeg';
      parts.push({ text: `Reference example for Grade ${grade}:` });
      parts.push({ inline_data: { mime_type: mime, data: buf.toString('base64') } });
    }
  }
  return parts;
}

export default async function handler(req, res) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN?.trim() || '*';
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const clientIp =
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  if (!apiKey) {
    return res.status(503).json({ error: 'AI grading service is not configured.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { imageBase64, mimeType, checklist } = body;

  if (typeof imageBase64 !== 'string' || imageBase64.trim().length < 32) {
    return res.status(400).json({ error: 'Missing or invalid imageBase64.' });
  }
  if (imageBase64.length > MAX_BASE64_LENGTH) {
    return res.status(413).json({ error: 'Image is too large. Please compress below 2 MB.' });
  }
  if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
    return res.status(400).json({ error: 'Unsupported mimeType. Use JPEG, WebP, or PNG.' });
  }

  const safeChecklist = checklist && typeof checklist === 'object' ? checklist : {};
  const promptText = [
    'You are an agricultural grain pre-screener in Bihar, India.',
    'Rules:',
    '1. Use ONLY what is visible in the photo and the checklist numbers provided.',
    '2. NEVER give a price or currency amount.',
    '3. NEVER claim a final grade — this is a preliminary estimate only.',
    '4. If the photo is blurry, dark, or unclear, return grade_range: ["unsure"], confidence: "low", photo_quality: "poor", needs_retake: true.',
    '5. Do NOT claim to measure grain moisture from a photo.',
    `Checklist: crop=${String(safeChecklist.crop || 'grain').slice(0, 30)}, moisturePct=${Number(safeChecklist.moisturePct ?? 0)}, brokenPct=${Number(safeChecklist.brokenPct ?? 0)}, foreignMatterPct=${Number(safeChecklist.foreignMatterPct ?? 0)}, uniformity=${String(safeChecklist.uniformity || 'unknown').slice(0, 20)}.`,
  ].join('\n');

  const fewShotParts = loadFewShotParts();
  const parts = [
    { text: promptText },
    ...fewShotParts,
    { text: 'Evaluate this farmer grain photo:' },
    { inline_data: { mime_type: mimeType, data: imageBase64 } },
  ];

  const payload = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          grade_range: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
          confidence: { type: 'STRING' },
          reasons: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
          photo_quality: { type: 'STRING' },
          needs_retake: { type: 'BOOLEAN' },
        },
        required: ['grade_range', 'confidence', 'reasons', 'photo_quality', 'needs_retake'],
      },
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (upstream.status === 429) {
      return res.status(429).json({ error: 'AI quota reached. Please use manual grading.' });
    }
    if (!upstream.ok) {
      return res.status(502).json({ error: 'AI service unavailable. Use manual grading.' });
    }

    const json = await upstream.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return res.status(502).json({ error: 'AI returned an empty response.' });
    }

    const parsed = JSON.parse(rawText);
    const validated = validateGradeResponse(parsed);
    if (!validated.ok) {
      return res.status(502).json({ error: 'AI response failed schema validation.' });
    }

    return res.status(200).json(validated.data);
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return res.status(504).json({ error: 'AI request timed out. Use manual grading.' });
    }
    return res.status(502).json({ error: 'AI grading failed. Please enter grade manually.' });
  } finally {
    clearTimeout(timer);
  }
}
