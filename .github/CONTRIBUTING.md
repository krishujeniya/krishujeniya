# Contributing

Thank you for contributing to this repository.

## Layout
- `frontend/` — Next.js static export portfolio UI and Playwright/Obscura E2E tests
- `backend/` — FastAPI contact service managed with `uv`
- `deploy/` — Cloudflare Pages/Workers configs, Functions, and Docker/Nginx setup
- `docs/` — Architecture, setup, deployment guides, and resource library
- `scripts/` — Repository verification and image generation utilities

## Workflow
1. Keep commits small, focused, and trunk-based against `main`.
2. Never commit secrets, `.env` files, or local tooling metadata.
3. Verify changes through GitHub Actions CI before merging.
