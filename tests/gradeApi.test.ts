import { expect, test } from 'vitest';
import handler, { validateGradeResponse } from '../api/grade.js';
import { GradeApiResponseSchema } from '../src/schemas/marketplaceSchemas';
import { generateAIPreGrade } from '../src/services/aiPreGrader';

function makeMockRes() {
  return {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: null as unknown,
    setHeader(k: string, v: string) {
      this.headers[k] = v;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
}

test('GradeApiResponseSchema and validateGradeResponse accept valid & unsure payloads', () => {
  const valid = {
    grade_range: ['B', 'A'],
    confidence: 'medium',
    reasons: ['Clean grain heap', 'Moisture 13.6% within Grade A'],
    photo_quality: 'good',
    needs_retake: false,
  };
  expect(GradeApiResponseSchema.safeParse(valid).success).toBe(true);
  expect(validateGradeResponse(valid).ok).toBe(true);

  const blurry = {
    grade_range: ['unsure'],
    confidence: 'low',
    reasons: ['Photo is too blurry to inspect grain edges'],
    photo_quality: 'poor',
    needs_retake: true,
  };
  expect(GradeApiResponseSchema.safeParse(blurry).success).toBe(true);
  expect(validateGradeResponse(blurry).ok).toBe(true);

  const invalid = { grade_range: ['Z'], confidence: 'certain', reasons: [], needs_retake: 'no' };
  expect(GradeApiResponseSchema.safeParse(invalid).success).toBe(false);
  expect(validateGradeResponse(invalid).ok).toBe(false);
});

test('api/grade.js rejects non-POST, missing image, unsupported mime, and missing key safely', async () => {
  const resGet = makeMockRes();
  await handler({ method: 'GET', headers: {}, body: {} }, resGet);
  expect(resGet.statusCode).toBe(405);

  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  const resNoKey = makeMockRes();
  await handler(
    {
      method: 'POST',
      headers: {},
      socket: { remoteAddress: '10.0.0.1' },
      body: { imageBase64: 'A'.repeat(40), mimeType: 'image/jpeg' },
    },
    resNoKey,
  );
  expect(resNoKey.statusCode).toBe(503);
  process.env.GEMINI_API_KEY = prevKey;

  process.env.GEMINI_API_KEY = 'dummy-test-key-not-real';
  const resMissingImg = makeMockRes();
  await handler(
    {
      method: 'POST',
      headers: {},
      socket: { remoteAddress: '10.0.0.2' },
      body: { mimeType: 'image/jpeg' },
    },
    resMissingImg,
  );
  expect(resMissingImg.statusCode).toBe(400);

  const resBadMime = makeMockRes();
  await handler(
    {
      method: 'POST',
      headers: {},
      socket: { remoteAddress: '10.0.0.3' },
      body: { imageBase64: 'A'.repeat(40), mimeType: 'application/pdf' },
    },
    resBadMime,
  );
  expect(resBadMime.statusCode).toBe(400);

  const resOversized = makeMockRes();
  await handler(
    {
      method: 'POST',
      headers: {},
      socket: { remoteAddress: '10.0.0.4' },
      body: { imageBase64: 'A'.repeat(2_900_000), mimeType: 'image/jpeg' },
    },
    resOversized,
  );
  expect(resOversized.statusCode).toBe(413);
  if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = prevKey;
});

test('generateAIPreGrade falls back to offline checklist on fetch failure', async () => {
  const result = await generateAIPreGrade({
    crop: 'Paddy',
    checklist: {
      moisturePct: 13.5,
      brokenPct: 2.5,
      foreignMatterPct: 0.8,
      discoloredPct: 1.0,
      uniformity: 'High',
    },
    photoDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(64),
    endpointUrl: 'http://127.0.0.1:1/nonexistent-api-grade',
  });

  expect(result.source).toBe('offline-checklist');
  expect(result.primaryGrade).toBe('A');
  expect(result.fallbackMessage).toBeTruthy();
});
