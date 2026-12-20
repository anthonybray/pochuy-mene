# Pochuy mene (Почуй mene) — Design Proposal (DRAFT for review)

> Status: **SIGNED OFF — decisions approved 2026-12-20 (see §9).** This is the design-phase proposal; direction is agreed, build has not started.
> Reference: StoryworldDT is a **read-only pattern reference** (separate project/client — never contaminate). We lift its *patterns*, not its code.

---

## 1. What the demo must prove

A modern-slavery survivor in Ukraine answers a short, guided set of questions — **in Ukrainian or English** — and gets back a **personalised, relevant list of help**. The proof is the thesis: **being heard and believed is the first step to being helped.**

Two things make it *not* a generic directory:
1. The **intake witnesses the person** before it routes them (see §3).
2. The **report reflects them back** — their situation, their language, their location — then shows help that fits.

---

## 2. Design principles

- **Warm, believing, non-institutional.** No bureaucratic tone. Microcopy reassures ("It is not your fault", "We believe you", "You do not need documents to start").
- **Cyrillic-first.** Ukrainian is a primary language, not a fallback. Typography must be genuinely good in Cyrillic *and* Latin.
- **"Not sure" is always a valid answer.** Survivors may not know what they need; the tree must never dead-end.
- **Safety-first.** Some survivors may be at risk of being found by their exploiter. The tool must let people choose how much to reveal, and warn where relevant (a pattern lifted from Free Legal Aid's guidance).
- **Lean for the demo.** A few dozen curated, verified services; no accounts, no analytics, no admin ingest (those are later).

---

## 3. The question tree — structure

**Key difference from StoryworldDT.** StoryworldDT's engine scores answers into `points` and routes the user to one of a few **outcome types** (e.g. "festival-led premiere"), with conditional `rules`. That is a *"which strategic path are you?"* model.

Pochuy mene is a *"what do you need right now?"* model. We do **not** route to a single outcome; we **match a list of services**. So we lift StoryworldDT's *config structure* (areas / nodes / options / rules / intro / disclaimer as JSON) and its *report-assembly* idea, but replace the matching logic:

| StoryworldDT (reference) | Pochuy mene (adapted) |
|---|---|
| points → score dimensions | needs + location + language → **filter/rank services** |
| outcome = one strategic path | outcome = **a personalised service list** |
| rules add watch_out/next_step | rules add **safety/context caveats** (same pattern, kept) |

### Proposed tree (areas → questions)

**Area 0 — Welcome** (intro + disclaimer, lifted pattern). States what the tool does, that it's free/confidential, and that "not sure" is fine. Language choice (UK/EN) up front.

**Area 1 — Your situation (the "being heard" intake).**
- *A witnessed-story field:* "Tell me what happened, in your own words — as much or as little as you like." **This is not parsed or routed.** It is *witnessed*: the report opens by reflecting it back ("You told us: …"). That is the "being heard and believed" thesis, and it needs no NLP. *(Decision: witnessed-only for the demo; parsing/routing the story with an LLM is a later option.)*
- A gentle multiple-choice to aid matching: "Which of these is closest?" (forced labour / sexual exploitation / recruitment fees or deception / domestic violence & migration / control & isolation / not sure / prefer not to say).

**Area 2 — What help do you need?** (multi-select, maps to the four categories)
- A safe place to stay (**housing**) · Legal status & documents (**legal**) · Someone to talk to / emotional support (**counselling**) · Work & income (**work**) · Not sure yet.

**Area 3 — Where, and in what language?**
- Location (city/oblast picker) — drives **coverage** matching (national vs regional vs city services).
- "Which language would you prefer help in?" (Українська / English / Russian) — the **cross-cutting language attribute**, used to filter/rank services by delivery + materials language.
- Urgency: "Do you need help right away?" (yes — now / within a few days / planning ahead) — surfaces 24/7, walk-in and mobile options first.

**Area 4 — Your circumstances (optional, drives caveats & eligibility).**
- Children/dependents? · Do you have documents? · Is there a safety concern (might the person who exploited you find out?): these trigger **rule-based caveats** (e.g. "If revealing this could put you at risk, you do not have to tell the lawyer.").

### Rules (lifted pattern, kept)
Conditional guidance that fires on answer combinations — e.g. *if* frontline region *and* needs shelter → recommend the 3 mobile Survivor Relief Centres; *if* safety concern → show the "don't inform your exploiter" guidance. This is the one StoryworldDT mechanic we keep almost as-is.

---

## 4. The report (output)

A personalised, scannable list — **not** a generic directory:
1. **Reflect-back header** — "You told us: …" (the witnessed story) + a warm, believing line. This is the emotional proof.
2. **Help by need** — services grouped under the categories the person chose, each with: what it offers, who it's for (eligibility), contact + channels, coverage, and the **language it's delivered in**.
3. **Fit note** — one line on *why* each service matched ("National — available anywhere in Ukraine", "Delivered in Ukrainian & English", "Open now, no appointment").
4. **Caveats** — any rule-based safety/context warnings.
5. **Next steps** — 1–3 concrete actions.
Printable / shareable. Bilingual (rendered in the chosen language).

---

## 5. Data shape — schema proposal (DECISION 1)

Building on `docs/seed-data.yaml` v0.1. Proposed additions so the tree can **match**, not just store:

- `tags` — finer matching axes beyond the four categories (e.g. `children`, `documents`, `24_7`, `walk_in`, `women`, `crisis_room`).
- `availability` — structured (`24_7: bool`, `walk_in: bool`, `appointment: bool`) instead of free text, so urgency can match.
- `population` — who it serves (women / children / men / all), since some services are population-specific.
- Keep: `categories`, `coverage` (+`regions`/`cities`), `languages.delivery`/`materials`, `eligibility`, `verification`, `source`, `channels`, `contact`.

**The thin `work` category** (only 4 services vs 17 legal/counselling): two options —
- **(a)** a targeted sourcing pass for dedicated work-rights services (vocational training, employment programmes, IOM economic-empowerment grants as standalone entries); or
- **(b)** explicitly surface the existing sub-programmes (IOM economic empowerment, Libera employment support, Caritas Cash-for-Job/Livelihood) as tagged `work` services.
- *Recommendation: (b) now (cheap, honest), (a) later if the demo needs more depth.* **(DECISION)**

*(Decision: approve this schema, or adjust, before build.)*

---

## 6. i18n approach — recommendation (DECISION 2)

The scope left this open: *parallel per-locale content* vs *a translation layer*. **Recommendation: a hybrid, because the two halves of the content have different natures.**

- **Tool UI (questions, buttons, labels, report templates):** a **translation layer** — locale files (UK + EN), single source, standard tooling (e.g. i18next or a simple locale-JSON map). Easy to maintain, easy to add languages later.
- **Service content (names, summaries, eligibility):** **per-locale curated fields** (`name_uk`, `summary_uk`, optional `name_en`/`summary_en`). This content is *curated data*, not machine-translated — orgs publish in UA (some EN). Default UK; EN curated where the org provides it.
- **Matching:** the language attribute (delivery + materials) filters/ranks services by the user's preferred language.

*Why not pure parallel files:* duplicating the whole tree + UI per language doubles maintenance and invites drift. *Why not pure translation layer:* service content can't be machine-translated without losing accuracy — it needs curation. The hybrid gives us maintainable UI **and** honest, curated service content. **(DECISION: approve the hybrid, or choose differently.)**

---

## 7. Look & feel direction (to be executed in OpenDesign)

- **Palette — warm, fresh earth:** terracotta/clay, ochre, sage/olive, warm cream/sand neutrals, deep umber for text. Fresh, not muddy; **avoid cold blue/grey institutional tones.**
- **Typography — Cyrillic-first, humanist & warm:** a typeface with strong Cyrillic + Latin support (humanist sans or warm serif). Ukrainian must look native, not translated.
- **Tone in design:** reassuring, calm, human. The intake should feel like a conversation, not a form. Generous space, gentle colour, no harsh borders or alert-red.
- **Inclusive cues:** visible "not sure / prefer not to say" options, warm empty-states, no jargon.

*(The actual visual design will be produced in OpenDesign against this direction; this section sets the brief.)*

---

## 8. Tech stack & deployment (DECISION 3)

Lift StoryworldDT's **patterns** (separate codebase — no imports/submodule):
- **Backend:** FastAPI (serves tree config + seed data, runs the match/report engine).
- **Frontend:** React + TypeScript + Vite (tree UI + report).
- **Data for the demo:** `seed-data.yaml` as the source of truth, loaded by the backend (git-versioned, reviewable, enough for ~44 services). **Postgres optional/later** — StoryworldDT uses Postgres 16, but the demo seed is small and curated; file-based is leaner and easier to curate. *(Decision: file-based for the demo, or mirror StoryworldDT with Postgres now?)*
- **Deployment:** a **new Domovoy address** (Coolify), Docker Compose — same shape as StoryworldDT's deploy, separate host/containers/DB.

---

## 9. Decisions — APPROVED by Anthony (2026-12-20)

1. **Schema (§5):** ✅ **APPROVED** — add the matching fields (tags / availability / population) on top of seed-data.yaml. → schema bumped to v0.2.
2. **Thin work category (§5):** ✅ **Option (b)** — surface existing sub-programmes (IOM economic empowerment, Libera employment support, Caritas Livelihood/Cash-for-Job) as tagged `work` services now; sourcing pass (a) later if needed. → added as entries in seed-data.yaml.
3. **i18n (§6):** ✅ **Hybrid approved** — translation layer for the tool UI + curated per-locale fields for service content.
4. **Witnessed story (§3):** ✅ **Witnessed-only for the demo** — the intake story is reflected back, not parsed/routed. LLM routing is a later option.
5. **Data store (§8):** ✅ **File-based YAML for the demo** — seed-data.yaml is the source of truth; Postgres is a later option.

---

## 10. Next steps (after sign-off)

1. Finalise tree config (areas/nodes/options/rules) as JSON, bilingual.
2. Finalise the seed schema + finish the `work` category per the chosen option.
3. Set up i18n locale files (UK/EN) for the UI.
4. Scaffold the repo (FastAPI backend + React frontend), lift the report-engine pattern.
5. Build the tree UI + report; load the seed.
6. Deploy to the new Domovoy/Coolify address; verify endpoints before claiming success.