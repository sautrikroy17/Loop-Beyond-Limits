#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cat tests/rls-bootstrap.sql supabase/schema.sql tests/rls-assertions.sql |
  docker compose exec -T postgres psql -X -v ON_ERROR_STOP=1 -U postgres
