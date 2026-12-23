# Local Setup

## Frontend (`frontend/`)
```bash
cd frontend
cp .env.example .env.local # optional overrides
npm ci
npm run dev
```

Or from repo root using `Makefile`:
```bash
make dev
```

## Backend (`backend/`)
Python tooling uses `uv` exclusively:
```bash
cd backend
cp .env.example .env # configure secrets locally; never commit .env
uv sync --extra dev
uv run ruff check api tests
uv run pytest
```

## Verification
All lint, typecheck, build, container, and Obscura E2E verification runs on GitHub Actions CI (`.github/workflows/`).

## Deployment
See [deployment.md](deployment.md).
