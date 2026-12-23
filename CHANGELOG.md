# Changelog

All notable changes to this repository are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed
- Reorganized repository layout into `frontend/`, `backend/`, `deploy/`, `docs/`, `assets/`, `scripts/`, and `.github/` governance files.
- Consolidated duplicate `wrangler.jsonc` into `deploy/wrangler.toml` and moved edge/Worker/Docker configs into `deploy/`.
- Moved `Docs/` setup guides to `docs/guides/` and resource collections to `docs/resources/` while preserving pinned `docs-manifest.json` SHA-256 hashes.
- Added `.editorconfig`, `Makefile`, `CHANGELOG.md`, `.github/workflows/ci.yml`, `.github/workflows/codeql.yml`, and community health files.

### Fixed
- Eliminated fast touchpad scrolling lag and stuck reveal animations via batched `IntersectionObserver`, `scrollend` settling, scroll-paused batched Canvas 2D drawing, compositor-only cursor hover scaling, radial-gradient ambient glows, and below-the-fold `content-visibility: auto`.
