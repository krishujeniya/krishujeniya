.PHONY: dev lint typecheck build test-e2e test-smoke verify-docs backend-verify docker-up docker-down

dev:
	cd frontend && npm run dev

lint:
	cd frontend && npm run lint

typecheck:
	cd frontend && npm run typecheck

build:
	cd frontend && npm run build

test-e2e:
	cd frontend && npm run test:e2e

test-smoke:
	cd frontend && npm run test:smoke

verify-docs:
	cd frontend && npm run verify:docs

backend-verify:
	cd backend && uv run ruff check api tests && uv run pytest --cov=api.index --cov-report=term-missing --cov-fail-under=80

docker-up:
	docker compose -f deploy/docker-compose.yml up --build -d

docker-down:
	docker compose -f deploy/docker-compose.yml down
