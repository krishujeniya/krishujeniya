# Architecture

## Overview

This repository houses a static-exported Next.js portfolio paired with Cloudflare edge APIs and an optional FastAPI contact backend.

```mermaid
flowchart LR
  User["Visitor Browser"] --> Pages["Cloudflare Pages / GitHub Pages (frontend/out)"]
  Pages --> Worker["Cloudflare Worker API (deploy/edge/worker.ts)"]
  Pages --> Functions["Cloudflare Pages Functions (deploy/functions/api/*)"]
  Worker --> D1["D1 Database (shared-production-db)"]
  Worker --> KV["KV Namespace (SHARED_CONFIG_KV)"]
  Worker --> AI["Workers AI"]
  Worker --> Resend["Resend Email API"]
  Backend["FastAPI Contact API (backend/)"] --> Mongo["MongoDB (optional)"]
  Docs["docs/resources/*"] --> Manifest["frontend/public/docs-manifest.json (SHA-256)"]
```

## Directories
- `frontend/` — Next.js App Router static export (`output: 'export'`), Tailwind CSS, GSAP/Canvas motion, Playwright/Obscura E2E tests.
- `backend/` — FastAPI contact service managed with `uv` (`pyproject.toml`, Ruff, Pytest).
- `deploy/` — Cloudflare Pages config (`wrangler.toml`), Worker config (`wrangler.worker.jsonc`), edge entrypoint (`edge/worker.ts`), Pages Functions (`functions/api/`), Docker/Nginx configs.
- `docs/` — Architecture, setup, deployment docs, setup guides (`guides/`), and verified resource archive (`resources/`).
- `assets/` — Brand banners and SVG badges referenced by `README.md`.
- `scripts/` — Document integrity verifier, responsive image generator, project cover generator, static server, and smoke test.
