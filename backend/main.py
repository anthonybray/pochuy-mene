"""Pochuy mene (Почуй mene) — backend.

Serves the bilingual question tree, the curated seed of support services, and a
needs->service matching/report engine. Also serves the built React frontend.

Data sources (loaded at startup):
  - config/pochuy_mene_tree.json  (the question tree)
  - docs/seed-data.yaml           (the curated seed of services)

Design notes:
  - The intake "story" is WITNESSED, not parsed: it is reflected back verbatim.
  - Matching = needs(categories) + location(coverage) + language + urgency + tags,
    with rule-based caveats. Adapted from StoryworldDT's config structure (read-only
    reference; separate project — no code is imported).
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import yaml
from fastapi import FastAPI
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

BASE = Path(__file__).resolve().parent.parent
TREE_PATH = BASE / "config" / "pochuy_mene_tree.json"
SEED_PATH = BASE / "docs" / "seed-data.yaml"
FRONTEND_DIST = BASE / "frontend" / "dist"

app = FastAPI(title="Pochuy mene", version="0.1.0")

# ----------------------------------------------------------------------------
# Bilingual region list for the location picker (Ukraine oblasts + Crimea + the
# two cities with special status). Best-effort reference data for the demo.
# ----------------------------------------------------------------------------
REGIONS: list[dict[str, str]] = [
    {"id": "cherkasy", "uk": "Черкаська", "en": "Cherkasy"},
    {"id": "chernihiv", "uk": "Чернігівська", "en": "Chernihiv"},
    {"id": "chernivtsi", "uk": "Чернівецька", "en": "Chernivtsi"},
    {"id": "dnipropetrovsk", "uk": "Дніпропетровська", "en": "Dnipropetrovsk"},
    {"id": "donetsk", "uk": "Донецька", "en": "Donetsk"},
    {"id": "ivano_frankivsk", "uk": "Івано-Франківська", "en": "Ivano-Frankivsk"},
    {"id": "kharkiv", "uk": "Харківська", "en": "Kharkiv"},
    {"id": "kherson", "uk": "Херсонська", "en": "Kherson"},
    {"id": "khmelnytskyi", "uk": "Хмельницька", "en": "Khmelnytskyi"},
    {"id": "kirovohrad", "uk": "Кіровоградська", "en": "Kirovohrad"},
    {"id": "kyiv_city", "uk": "Київ", "en": "Kyiv (city)"},
    {"id": "kyiv_oblast", "uk": "Київська", "en": "Kyiv (oblast)"},
    {"id": "luhansk", "uk": "Луганська", "en": "Luhansk"},
    {"id": "lviv", "uk": "Львівська", "en": "Lviv"},
    {"id": "mykolaiv", "uk": "Миколаївська", "en": "Mykolaiv"},
    {"id": "odesa", "uk": "Одеська", "en": "Odesa"},
    {"id": "poltava", "uk": "Полтавська", "en": "Poltava"},
    {"id": "rivne", "uk": "Рівненська", "en": "Rivne"},
    {"id": "sumy", "uk": "Сумська", "en": "Sumy"},
    {"id": "ternopil", "uk": "Тернопільська", "en": "Ternopil"},
    {"id": "vinnytsia", "uk": "Вінницька", "en": "Vinnytsia"},
    {"id": "volyn", "uk": "Волинська", "en": "Volyn"},
    {"id": "zakarpattia", "uk": "Закарпатська", "en": "Zakarpattia"},
    {"id": "zaporizhzhia", "uk": "Запорізька", "en": "Zaporizhzhia"},
    {"id": "zhytomyr", "uk": "Житомирська", "en": "Zhytomyr"},
    {"id": "crimea", "uk": "Автономна Республіка Крим", "en": "Autonomous Republic of Crimea"},
    {"id": "sevastopol", "uk": "Севастополь", "en": "Sevastopol"},
]


def _load_tree() -> dict[str, Any]:
    return json.loads(TREE_PATH.read_text(encoding="utf-8"))


def _load_seed() -> dict[str, Any]:
    return yaml.safe_load(SEED_PATH.read_text(encoding="utf-8"))


# ----------------------------------------------------------------------------
# Matching helpers
# ----------------------------------------------------------------------------
def _norm(s: str) -> str:
    return re.sub(r"[^a-zа-яїієґ'\s-]", "", (s or "").lower()).strip()


def _service_location_text(svc: dict[str, Any]) -> str:
    parts = [str(svc.get("regions", "")), " ".join(svc.get("cities", []) or [])]
    return _norm(" ".join(p for p in parts if p))


def _location_matches(svc: dict[str, Any], location: str) -> bool:
    """Best-effort: does the selected region/city appear in the service's coverage?"""
    if not location:
        return True  # no location chosen -> don't filter
    loc = _norm(location)
    if not loc:
        return True
    cov = str(svc.get("coverage", "")).lower()
    if cov == "national":
        return True
    hay = _service_location_text(svc)
    # match if any token of the location appears in the service coverage text
    return any(tok and tok in hay for tok in loc.split())


def _language_rank(svc: dict[str, Any], lang: str) -> int:
    """0 = delivered in lang, 1 = materials in lang, 2 = neither."""
    langs = svc.get("languages", {}) or {}
    delivery = [str(x).lower() for x in langs.get("delivery", []) or []]
    materials = [str(x).lower() for x in langs.get("materials", []) or []]
    l = (lang or "").lower()
    if l in delivery:
        return 0
    if l in materials:
        return 1
    return 2


def _availability_rank(svc: dict[str, Any], urgency: str) -> int:
    if urgency != "now":
        return 0
    avail = svc.get("availability", {}) or {}
    # 24/7 or walk-in first when help is needed now
    if avail.get("24_7") or avail.get("walk_in"):
        return 0
    return 1


def _tag_overlap(svc: dict[str, Any], tags: list[str]) -> int:
    svc_tags = {str(t).lower() for t in (svc.get("tags", []) or [])}
    return len(svc_tags & {str(t).lower() for t in tags})


CATEGORY_ORDER = ["housing", "legal", "counselling", "work"]


def build_report(payload: dict[str, Any]) -> dict[str, Any]:
    """Turn a set of answers into a personalised, grouped service report."""
    seed = _load_seed()
    tree = _load_tree()
    services = seed.get("services", []) or []

    answers = payload.get("answers", {}) or {}
    story = (payload.get("story") or "").strip()

    sel_categories = [str(c).lower() for c in answers.get("categories", []) or []]
    tags = answers.get("tags", []) or []
    location = answers.get("location", "") or ""
    help_lang = (answers.get("help_language", "") or "").lower()
    urgency = (answers.get("urgency", "") or "").lower()

    # No categories selected (or "not sure") -> widest range: show all categories.
    show_all = not sel_categories
    active_categories = CATEGORY_ORDER if show_all else [c for c in CATEGORY_ORDER if c in sel_categories]

    matched: list[dict[str, Any]] = []
    for svc in services:
        cats = [str(c).lower() for c in svc.get("categories", []) or []]
        if not show_all and not (set(cats) & set(sel_categories)):
            continue
        if not _location_matches(svc, location):
            continue
        matched.append(svc)

    # Rank: language fit, then urgency fit, then tag overlap.
    def rank(svc: dict[str, Any]) -> tuple:
        return (
            _language_rank(svc, help_lang),
            _availability_rank(svc, urgency),
            -_tag_overlap(svc, tags),
        )

    matched.sort(key=rank)

    # Group by category (in the canonical order), keeping rank order within.
    # A service matching several categories is listed ONCE, under its first
    # matching group (otherwise the all-categories report repeats services 2-3x).
    groups: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    for cat in active_categories:
        in_cat = []
        for s in matched:
            cats = [str(c).lower() for c in s.get("categories", []) or []]
            if cat in cats and s.get("id") not in seen_ids:
                seen_ids.add(str(s.get("id")))
                in_cat.append(s)
        if in_cat:
            groups.append({"category": cat, "services": in_cat})

    # Rule-based caveats (lifted StoryworldDT `rules` pattern).
    caveats: list[dict[str, Any]] = []
    for rule in tree.get("rules", []) or []:
        when = rule.get("when", {}) or {}
        fires = True
        for key, vals in when.items():
            actual = answers.get(key)
            if isinstance(vals, list):
                if actual is None:
                    fires = False
                    break
                # `flags`/`tags` are lists on the answer side; compare membership
                if isinstance(actual, list):
                    if not (set(map(str, vals)) & set(map(str, actual))):
                        fires = False
                        break
                else:
                    if actual not in vals:
                        fires = False
                        break
            else:
                if actual != vals:
                    fires = False
                    break
        if fires:
            caveats.append(
                {
                    "id": rule.get("id"),
                    "watch_out": rule.get("watch_out"),
                    "next_step": rule.get("next_step"),
                }
            )

    # Unique services matched (a service may appear in several category groups,
    # so the headline count must not double-count it).
    total = len(matched)
    return {
        "story": story,
        "witnessed": bool(story),
        "total_services": total,
        "show_all_categories": show_all,
        "groups": groups,
        "caveats": caveats,
        "generated_from": {"tree": tree.get("tree_id"), "seed_version": seed.get("meta", {}).get("schema_version")},
    }


# ----------------------------------------------------------------------------
# API routes
# ----------------------------------------------------------------------------
@app.get("/api/tree")
def get_tree() -> JSONResponse:
    return JSONResponse(_load_tree())


@app.get("/api/services")
def get_services() -> JSONResponse:
    seed = _load_seed()
    return JSONResponse({"services": seed.get("services", []), "meta": seed.get("meta", {})})


@app.get("/api/regions")
def get_regions() -> JSONResponse:
    return JSONResponse(REGIONS)


@app.post("/api/report")
def post_report(payload: dict[str, Any]) -> JSONResponse:
    return JSONResponse(build_report(payload))


@app.get("/health")
def health() -> JSONResponse:
    return JSONResponse({"ok": True, "service": "pochuy-mene"})


# ----------------------------------------------------------------------------
# Frontend (built React app). Served after the API routes so /api/* wins.
# ----------------------------------------------------------------------------
if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}")
    def spa(full_path: str):
        # Serve a real static file if it exists, else the SPA entry.
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
else:  # pragma: no cover - dev fallback
    @app.get("/")
    def root_dev():
        return JSONResponse({"message": "Pochuy mene API. Frontend not built (dev mode)."})