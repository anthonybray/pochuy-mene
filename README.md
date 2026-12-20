# Pochuy mene (Почуй mene)

> *"Hear me."* — a help-finding tool for modern-slavery survivors in Ukraine.

**Status:** planning / scope stage — not yet built.

## What it is

Pochuy mene helps a modern-slavery survivor in Ukraine find the help that is actually available to them. They answer a short, guided set of questions — in Ukrainian or English — and receive a personalised list of support that fits their situation.

The name carries the emotional core. *Почуй mene* ("hear me") is the plea to be heard and believed — the deepest wound for survivors, who are so often disbelieved or dismissed. A tool that listens first and then answers is a tool that says *I believe you*.

## Bilingual from day one

Ukrainian and English are first-class, not an afterthought. (The i18n approach — parallel per-locale content vs a translation layer — is settled before build.)

## Approach

Built by lifting the proven patterns from **StoryworldDT** — the decision-tree/report engine, the admin approve-workflow, and the deploy scaffolding — rather than forking it. Film-specific scaffolding is left behind.

StoryworldDT remains a **separate GitHub repo**; Pochuy mene is its own project with its own repo and its own Domovoy address. It is not a branch, fork, or subfolder of StoryworldDT.

## Documentation

Written in-repo from day one.

- `docs/scope.md` — the demo scope (draft, awaiting confirmation).

## Stage

scope → source research → design → build → deploy. Currently at **scope**.