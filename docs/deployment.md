# Deployment — Pochuy mene

Live: **https://pochuymene.app.velesnexus.com** (deployed 2026-12-20, commit `88e40ae`)

## What runs where

- **Domovoy** (Contabo VPS `vmi3710929`; Coolify + Traefik + Docker) serves the app under `*.app.velesnexus.com` — the wildcard DNS already resolves, and the Let's Encrypt cert issued automatically (CN=pochuymene.app.velesnexus.com).
- One Docker container, multi-stage build (see `Dockerfile` at the repo root):
  1. `node:22-slim` — `npm ci` + `vite build` → the React SPA (`frontend/dist`).
  2. `python:3.12-slim` — FastAPI + uvicorn + pyyaml; serves `/api/*` and the built SPA; listens on **8000**.
- Data is baked into the image at build time: `config/pochuy_mene_tree.json` + `docs/seed-data.yaml` (the file-based demo store from the approved design; Postgres later).

## Coolify identifiers

- App: `pochuy-mene`, uuid `wdqiw3qeseolstyfhtnbwvf4`
- Project: `Pochuy mene`, uuid `sigavbtv5bxddoybahf685k9`
- Server: `localhost`, uuid `q53tjee7wybracq5q9vwfdfe`
- Domain set via the API field `domains` (NOT `fqdn`): `https://pochuymene.app.velesnexus.com`
- Build pack: `dockerfile`, dockerfile location `/Dockerfile`, exposed port `8000`
- Health check: enabled, path `/health` (Coolify status should read `running:healthy`)
- GitHub: `anthonybray/pochuy-mene` — **PUBLIC on purpose** (Coolify clones plain HTTPS, no deploy key). Branch: `main`.

## API access (for redeloys)

- Base URL (from the Hermes VM / tailnet): `http://100.68.22.29:8000/api/v1` — `allowed_ips` includes the tailnet, so the VM calls it directly.
- Auth: `Authorization: Bearer *** — token name `pochuy-mene-deploy`, **id 93**, abilities `deploy,read,write,delete`, no expiry.
- The plaintext lives at: Domovoy `/root/pochuy-coolify-cred.txt` (chmod 600) and the Hermes VM `~/.hermes/knowledge/environment.md` §PochuyMene. **Never commit the plaintext** — this repo is public.
- The DB stores only `sha256(plaintext)`; a token cannot be recovered from the DB.

## Redeploy after a change

1. Push to `main` (from the iMac: `git push origin main`). **No webhook is configured — a push does NOT auto-deploy.**
2. Trigger: `POST http://100.68.22.29:8000/api/v1/deploy?uuid=wdqiw3qeseolstyfhtnbwvf4` (uuid as a QUERY param, Bearer auth).
3. Watch: `application_deployment_queues` in `coolify-db` (`status` goes in_progress→finished|failed; `logs` is a JSON array; filter with `application_id IN (SELECT id::text FROM applications WHERE uuid='wdqiw3qeseolstyfhtnbwvf4')` — the id is stored as varchar).
4. Verify by content, not status: `curl https://pochuymene.app.velesnexus.com/health`, then check a marker in the served HTML/JS.
- The old container keeps serving until the new build swaps; a `failed` build is not an outage.
- The first build took ~2 minutes end-to-end (2026-12-20).

## Local development

- Backend (from the repo root): `pip install fastapi uvicorn pyyaml` then `uvicorn backend.main:app --reload --port 8000` — expects `config/` and `docs/seed-data.yaml` in place.
- Frontend: `cd frontend && npm install && npm run dev` (Vite proxies `/api` → `localhost:8000`).
- Full local prod sim: `docker build -t pochuy-mene . && docker run -p 8011:8000 pochuy-mene`.

## What "working" means (verification checklist)

- `GET /health` → `{"ok":true,"service":"pochuy-mene"}`
- `GET /api/tree` → tree JSON (`pochuy_mene_v1`)
- `GET /api/services` → 24 services, schema 0.2
- `POST /api/report` (answers + story) → matched groups, caveats, witnessed-story echo
- `GET /` → the SPA shell, title `Почуй mene · Pochuy mene`

## Known cosmetic gaps / next content tasks

- Seed service names + notes are English-only (the UI is fully bilingual) — per-locale service content is a curation task (hybrid i18n design).
- Tree copy is marked "Draft for build — content for Anthony's review" in `config/pochuy_mene_tree.json`.
- No webhook → redeploys are manual (above). An auto-deploy webhook can be enabled in Coolify if wanted.