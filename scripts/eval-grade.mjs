import fs from 'node:fs';
import path from 'node:path';
import handler from '../api/grade.js';

const TEST_DIR = path.join(process.cwd(), 'test_photos');
const GRADE_ORDER = { A: 1, B: 2, C: 3 };

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

async function main() {
  if (!fs.existsSync(TEST_DIR)) {
    console.log('No /test_photos folder found — accuracy not yet measured.');
    process.exit(0);
  }

  const samples = [];
  for (const label of ['A', 'B', 'C']) {
    const dir = path.join(TEST_DIR, label);
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|webp|png)$/i.test(f));
    for (const file of files) {
      samples.push({ label, filePath: path.join(dir, file) });
    }
  }

  if (samples.length === 0) {
    console.log('No labelled photos found in /test_photos — accuracy not yet measured.');
    process.exit(0);
  }

  let exactMatch = 0;
  let withinOne = 0;
  let evaluated = 0;

  for (const sample of samples) {
    const buf = fs.readFileSync(sample.filePath);
    const ext = path.extname(sample.filePath).toLowerCase();
    const mimeType = ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : 'image/jpeg';

    const req = {
      method: 'POST',
      headers: {},
      socket: { remoteAddress: '127.0.0.1' },
      body: {
        imageBase64: buf.toString('base64'),
        mimeType,
        checklist: { crop: 'Paddy', moisturePct: 14.0, brokenPct: 3.0, foreignMatterPct: 1.0 },
      },
    };
    const res = createMockRes();
    await handler(req, res);

    if (res.statusCode === 200 && res.body) {
      evaluated += 1;
      const predicted = res.body.grade_range[0];
      if (predicted === sample.label) exactMatch += 1;
      if (
        GRADE_ORDER[predicted] !== undefined &&
        Math.abs(GRADE_ORDER[predicted] - GRADE_ORDER[sample.label]) <= 1
      ) {
        withinOne += 1;
      }
      console.log(`${path.basename(sample.filePath)} | actual=${sample.label} | pred=${res.body.grade_range.join(',')} (${res.body.confidence})`);
    } else {
      console.log(`${path.basename(sample.filePath)} | error=${res.statusCode}`);
    }
  }

  if (evaluated === 0) {
    console.log('No photos succeeded — accuracy not yet measured.');
    process.exit(1);
  }

  console.log(`\nEvaluated: ${evaluated}/${samples.length}`);
  console.log(`Exact-match rate: ${((exactMatch / evaluated) * 100).toFixed(1)}%`);
  console.log(`Within-one-grade rate: ${((withinOne / evaluated) * 100).toFixed(1)}%`);
}

main();
