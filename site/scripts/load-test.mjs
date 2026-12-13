// Static-site load test against a local server (never the public host).
// Usage: node scripts/load-test.mjs [baseUrl] [requests] [concurrency] [jsonOut]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';

const BASE = (process.argv[2] || 'http://127.0.0.1:3101').replace(/\/$/, '');
const TOTAL = Number(process.argv[3] || 4000);
const CONCURRENCY = Number(process.argv[4] || 32);
const TODAY = new Date().toISOString().slice(0, 10);
const JSON_OUT = process.argv[5]
  ? resolve(process.argv[5])
  : fileURLToPath(new URL(`../../evidence/site-loadtest-${TODAY}.json`, import.meta.url));
const PATHS = ['/', '/docs/', '/benchmarks/'];

const timer = () => process.hrtime.bigint();
const ms = (start) => Number(process.hrtime.bigint() - start) / 1e6;
// python http.server speaks HTTP/1.0 and closes after each response, so a
// keep-alive pool would race those closes; one connection per request instead.
const agent = new http.Agent({ keepAlive: false, maxSockets: CONCURRENCY });
const errorKinds = new Map();

function request(path) {
  return new Promise((done) => {
    let settled = false;
    const start = timer();
    const finish = (result) => {
      if (settled) return;
      settled = true;
      done(result);
    };
    const failWith = (kind, bytes) => {
      if (settled) return;
      errorKinds.set(kind, (errorKinds.get(kind) || 0) + 1);
      finish({ ok: false, status: 0, ms: ms(start), bytes });
    };
    const req = http.get(`${BASE}${path}`, { agent, headers: { Connection: 'close' } }, (res) => {
      let bytes = 0;
      res.on('data', (chunk) => {
        bytes += chunk.length;
      });
      res.on('error', (error) => failWith(error.code || 'error', bytes));
      res.on('end', () => finish({ ok: res.statusCode === 200, status: res.statusCode, ms: ms(start), bytes }));
    });
    req.on('error', (error) => failWith(error.code || 'error', 0));
    req.setTimeout(15_000, () => {
      const error = new Error('timeout');
      error.code = 'timeout';
      req.destroy(error);
    });
  });
}

const latencies = [];
let completed = 0;
let errors = 0;
let bytes = 0;
const started = timer();

async function worker() {
  while (completed < TOTAL) {
    const index = completed;
    completed += 1;
    const result = await request(PATHS[index % PATHS.length]);
    latencies.push(result.ms);
    bytes += result.bytes;
    if (!result.ok) errors += 1;
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
const elapsed = ms(started);
agent.destroy();

latencies.sort((a, b) => a - b);
const pick = (p) => latencies[Math.min(latencies.length - 1, Math.max(0, Math.ceil((p / 100) * latencies.length) - 1))];
const report = {
  target: BASE,
  generatedAt: new Date().toISOString(),
  requests: TOTAL,
  concurrency: CONCURRENCY,
  elapsedSec: Number((elapsed / 1000).toFixed(2)),
  rps: Number((TOTAL / (elapsed / 1000)).toFixed(1)),
  errors,
  errorRate: Number((errors / TOTAL).toFixed(4)),
  errorKinds: Object.fromEntries(errorKinds),
  bytesTotal: bytes,
  latencyMs: {
    p50: Number(pick(50).toFixed(2)),
    p95: Number(pick(95).toFixed(2)),
    p99: Number(pick(99).toFixed(2)),
    max: Number(latencies[latencies.length - 1].toFixed(2)),
  },
  note: 'Local node static server (scripts/serve-static.mjs, no gzip) on the static export; production is a GitHub CDN, so this is a floor, not a production capacity claim.',
};
mkdirSync(dirname(JSON_OUT), { recursive: true });
writeFileSync(JSON_OUT, `${JSON.stringify(report, null, 2)}\n`);console.log(JSON.stringify(report, null, 2));
process.exit(errors === 0 ? 0 : 1);
