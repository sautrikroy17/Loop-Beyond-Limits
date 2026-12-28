# Engineering architecture and verification

The TanStack Start server renders the route and exposes typed server functions. Browser playback state is managed in Zustand. Supabase handles OAuth, data persistence, and realtime cross-device broadcasts. PostgreSQL policies restrict six user-owned tables; playlist track access inherits playlist ownership.

The request limiter keys the four main playback/search endpoints and additional search endpoints by caller address and endpoint within a process. It is a per-instance fixed-window limiter, not a globally distributed rate limit. The local production preview serves the generated Vercel web-handler and static assets without a deployed backend. Third-party playback services are not called by the load benchmark.

## Verification

- `npm ci --legacy-peer-deps`
- `npm run typecheck` and `npm run test:coverage`
- `docker compose up -d --wait` and `npm run test:rls`
- `npm run build`
- `npx playwright install chromium` and `npm run test:e2e`
- `docker compose down -v` after verification

The RLS suite executes the repository schema on PostgreSQL 16 in a disposable transaction, simulates authenticated and anonymous roles, and rolls back synthetic data. The playback and auth suites use injected transport/session fixtures, not live Google OAuth or a live Supabase Realtime project.

## Local performance checks

After a production build, run `npm run preview` to serve the Vercel artifact on loopback. In a separate terminal run `npm run benchmark` to issue 100 HTTP requests at concurrency 10 against the login route. Use a local Chrome installation and Lighthouse's performance category for a browser audit. This measures a local login page rather than streaming, user adoption or production capacity.

The PWA icon files now match their advertised dimensions (180, 192 and 512 pixels). Actual audio playback, external provider throughput and production scaling remain separate verification surfaces.
