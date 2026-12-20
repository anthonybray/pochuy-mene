# Scope — DRAFT (for Anthony to confirm)

> This is the keystone decision. Everything downstream (design, data, build) hangs off it. Refine freely.

## One-line

Pochuy mene proves that a modern-slavery survivor in Ukraine can answer a short, guided set of questions — in Ukrainian or English — and get back a personalised, relevant list of help, showing that **being heard and believed is the first step to being helped**.

## What the demo proves

- A survivor can move through a short guided tree of questions.
- They receive a personalised report/list of support options relevant to their situation.
- It works in Ukrainian and English.

## In scope for the demo

- A guided question tree (adapted from StoryworldDT's tree/report engine).
- A curated seed of verified support services for Ukraine — housing, legal status, counselling/mental health, language, work rights.
- Bilingual Ukrainian/English.
- A personalised output (report/list).

## Out of scope for the demo (later)

- Full admin source-ingest + approve workflow.
- User accounts / login.
- Usage analytics.
- Deployment polish beyond a working demo on Domovoy.

## Open decisions to settle before build

- i18n approach: parallel per-locale content vs a translation layer.
- The final list of support-service categories for the seed data.