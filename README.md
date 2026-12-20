# Pochuy mene (Почуй mene)

> *"Hear me."* — a help-finding tool for modern-slavery survivors in Ukraine.

**Status: built & deployed — live demo at https://pochuymene.app.velesnexus.com (2026-12-20)**

## What it is

Pochuy mene helps a modern-slavery survivor in Ukraine find the help that is actually available to them. They answer a short, guided set of questions — in Ukrainian or English — and receive a personalised list of support that fits their situation. The tool leads with listening, not interviewing: no "tell me your story" up front, because most survivors are too frightened to narrate themselves first — being heard and believed is still the first step to being helped.

The name carries the emotional core. *Почуй mene* ("hear me") is the plea to be heard and believed — the deepest wound for survivors, who are so often disbelieved or dismissed. A tool that listens first and then answers is a tool that says *I believe you*.

## Bilingual from day one

Ukrainian and English are first-class, not an afterthought. The i18n approach is settled and built: **hybrid** — a translation layer for the tool UI plus curated per-locale service content (Ukrainian-native; English where organisations provide it).

## Approach

Built by lifting the proven patterns from **StoryworldDT** — the decision-tree/report engine and its config structure — rather than forking it. Film-specific scaffolding is left behind. The points→outcome engine is adapted to **needs + location + language → matched service list**.

StoryworldDT remains a **separate GitHub repo**; Pochuy mene is its own project with its own repo and its own Domovoy address. It is not a branch, fork, or subfolder of StoryworldDT.

## The live demo

- **URL:** https://pochuymene.app.velesnexus.com
- **Flow:** welcome → situation → needs → location & language → circumstances → personalised report (matched services grouped by need, fit notes, safety caveats, clickable contact links).
- **Stack:** FastAPI (matching engine + API) + React/TS/Vite (UI), one Docker container on Coolify/Domovoy, port 8000.
- **Data:** `docs/seed-data.yaml` (24 curated verified services, schema v0.3 — bilingual name/eligibility/notes/contact) + `config/pochuy_mene_tree.json` (4 areas / 8 nodes / 3 rules). File-based for the demo; Postgres later.
- **Design:** warm earth palette (terracotta/ochre/sage/cream), Cyrillic-first humanist type (Lora + PT Sans).

## Documentation

Written in-repo from day one.

- `docs/scope.md` — the confirmed demo scope.
- `docs/research-support-landscape.md` — Ukraine support-landscape research map.
- `docs/seed-services.md` — verified seed cut (PAGE/SNIPPET/SNAPSHOT verification levels).
- `docs/seed-data.yaml` — the structured seed (schema v0.2) — demo source of truth.
- `docs/design-proposal.md` — signed-off design (matching model, i18n hybrid, approved decisions).
- `docs/deployment.md` — live deployment details + how to redeploy.

## Stage

scope → source research → design → build → deploy: **all done (2026-12-20)**. Next iterations: tree-copy review with Anthony, per-locale service curation, Postgres when the demo graduates.