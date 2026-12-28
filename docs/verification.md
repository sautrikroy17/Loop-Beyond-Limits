# Verification summary — 2026-12-28

Two local runs with clean Node.js 22 dependencies passed the following checks.

| Check | Run 1 | Run 2 |
|---|---:|---:|
| Vitest security, playback and auth | 35 passed | 35 passed |
| PostgreSQL row-level security assertions | 18 passed | 18 passed |
| Production-build Playwright tests | 2 passed | 2 passed |
| TypeScript typecheck and production build | passed | passed |
| Targeted line coverage | 66.12% | 66.12% |

Actual local production-preview benchmark: 100 HTTP requests at concurrency 10 against the login route, zero HTTP errors in both runs. Lighthouse was run sequentially on the same local preview, using Chrome and the default simulated mobile performance settings.

| Run | HTTP p95 (ms) | Requests/second | Lighthouse performance | LCP (ms) |
|---|---:|---:|---:|---:|
| 1 | 32.06 | 592.54 | 98 | 1957 |
| 2 | 19.91 | 661.47 | 98 | 1954 |

The three PWA icon assets decreased from 2,874,687 bytes to 275,132 bytes (90.43% combined file-size reduction) by resizing to their specified dimensions. This is asset size, not a page-latency improvement.

These are local software and fixture results. They do not represent production traffic, external OAuth, live Supabase broadcasts, streaming availability, or real user counts. See architecture.md for reproduction commands.
