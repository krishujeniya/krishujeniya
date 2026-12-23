# Repository Copilot Instructions

- Frontend lives in `frontend/` (Next.js App Router, strict TypeScript, Tailwind CSS).
- Backend lives in `backend/` (FastAPI, Python 3.12, `uv`, Ruff, Pytest).
- Deployment configs live in `deploy/` (`wrangler.toml`, `wrangler.worker.jsonc`, `edge/worker.ts`, `functions/`, `Dockerfile`, `docker-compose.yml`, `nginx.conf`).
- Documentation lives in `docs/` (`architecture.md`, `setup.md`, `deployment.md`, `guides/`, `resources/`).
- Never commit secrets, `.env` files, or local agent metadata.
- Keep `docs/resources/*` paths and bytes intact to preserve `frontend/public/docs-manifest.json` SHA-256 verification.
