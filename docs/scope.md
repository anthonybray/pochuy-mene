# Scope — CONFIRMED by Anthony 2026-12-20

> Confirmed, with one refinement settled same day (see "Language" below). This is the keystone: everything downstream (design, data, build) hangs off it.

## One-line

Pochuy mene proves that a modern-slavery survivor in Ukraine can answer a short, guided set of questions — in Ukrainian or English — and get back a personalised, relevant list of help, showing that **being heard and believed is the first step to being helped**.

## What the demo proves

- A survivor can move through a short guided tree of questions.
- They receive a personalised report/list of support options relevant to their situation.
- It works in Ukrainian and English.

## In scope for the demo

- A guided question tree (adapted from StoryworldDT's tree/report engine).
- A curated seed of verified support services for Ukraine across **four categories**: housing, legal status, counselling/mental health, work rights.
- **Language is a cross-cutting attribute, not a fifth category** (Anthony's decision, 2026-12-20): every service is tagged with the language(s) it is offered in — Ukrainian / Russian / English — so people can find help in their language.
- Bilingual Ukrainian/English tool.
- A personalised output (report/list).

## Out of scope for the demo (later)

- Full admin source-ingest + approve workflow.
- User accounts / login.
- Usage analytics.
- Deployment polish beyond a working demo on Domovoy.

## Open decisions to settle before build

- i18n approach for the tool's own UI: parallel per-locale content vs a translation layer.
- ~~The final list of support-service categories~~ — settled: four service categories + language as a cross-cutting attribute.