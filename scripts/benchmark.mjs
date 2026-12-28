// Local-only HTTP smoke/load benchmark: no external music services are contacted.
import { performance } from "node:perf_hooks";
const target = new URL(process.env.BENCHMARK_URL || "http://127.0.0.1:4175/login");
if (!["127.0.0.1", "localhost"].includes(target.hostname)) throw new Error("Use a disposable local server.");
const requests = Number(process.env.BENCHMARK_REQUESTS || 100);
const concurrency = Number(process.env.BENCHMARK_CONCURRENCY || 10);
if (!Number.isInteger(requests) || !Number.isInteger(concurrency) || requests < 1 || concurrency < 1) {
  throw new Error("Positive integer request and concurrency counts required.");
}
const durations = [];
let errors = 0, next = 0;
const start = performance.now();
await Promise.all(Array.from({ length: Math.min(requests, concurrency) }, async () => {
  for (;;) {
    if (next++ >= requests) return;
    const at = performance.now();
    try {
      const response = await fetch(target, { signal: AbortSignal.timeout(10000) });
      await response.arrayBuffer();
      if (!response.ok) errors++;
    } catch { errors++; }
    durations.push(performance.now() - at);
  }
}));
durations.sort((a, b) => a - b);
const percentile = p => Number(durations[Math.ceil(durations.length * p) - 1].toFixed(2));
console.log(JSON.stringify({
  endpoint: target.pathname, requests, concurrency, errors, p50_ms: percentile(.5),
  p95_ms: percentile(.95), requests_per_second: Number((requests / ((performance.now() - start) / 1000)).toFixed(2)),
}, null, 2));
if (errors) process.exitCode = 1;
