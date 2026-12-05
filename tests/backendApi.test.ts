import { expect, test } from 'vitest';
import demoHandler from '../api/demo.js';
import healthHandler from '../api/health.js';

function makeMockRes() {
  return {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: null as unknown,
    ended: false,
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
    end() {
      this.ended = true;
      return this;
    },
  };
}

test('GET /api/health returns ok with databaseConfigured=false and CORS headers', () => {
  const res = makeMockRes();
  healthHandler({ method: 'GET' }, res);
  expect(res.statusCode).toBe(200);
  expect(res.headers['Access-Control-Allow-Origin']).toBe('*');
  const body = res.body as { status: string; mode: string; databaseConfigured: boolean };
  expect(body.status).toBe('ok');
  expect(body.mode).toBe('seeded-demo-no-db');
  expect(body.databaseConfigured).toBe(false);

  const resPost = makeMockRes();
  healthHandler({ method: 'POST' }, resPost);
  expect(resPost.statusCode).toBe(405);
});

test('GET /api/demo returns clearly labelled demo data and rejects non-GET', () => {
  const res = makeMockRes();
  demoHandler({ method: 'GET' }, res);
  expect(res.statusCode).toBe(200);
  const body = res.body as {
    isDemo: boolean;
    persistence: string;
    referencePrices: Record<string, unknown>;
  };
  expect(body.isDemo).toBe(true);
  expect(body.persistence).toBe('client-indexeddb-only');
  expect(Object.keys(body.referencePrices)).toEqual(['Paddy', 'Wheat', 'Maize']);

  const resPost = makeMockRes();
  demoHandler({ method: 'POST' }, resPost);
  expect(resPost.statusCode).toBe(405);
});
