# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

This deliverable is a self-contained static HTML/CSS mock (single file, no build), chosen by the user for fast visual review. The production target recorded in `PLAN.md` is React 19 + TanStack Start (client-only SPA) + TanStack Query/Table + Tailwind CSS + shadcn/ui on Radix, backed by FastAPI + SQLAlchemy async + PostgreSQL 16.

## Users

Students preparing for the Romanian Bacalaureat (and their peers juggling exams, homework, and required literature), primarily on desktop and laptop. They have a fixed set of deadlines across a short horizon and need to turn a pile of tasks into a day-by-day study timetable they can actually follow.

## Product Purpose

StudyPlanner turns a list of exams, homework, and Bac literature works into a concrete study schedule: which task, on which day, in which time block, with breaks, and what cannot fit. Success is a student who stops guessing how to divide study time and instead opens a schedule that respects deadlines, importance, and daily capacity.

## Positioning

The scheduling mechanism is a combined A+B scheduler (feasibility check + importance/slack ordering) ported from a validated notebook, generating persisted, immutable plan snapshots. Neighboring to-do apps sort by date; StudyPlanner produces a timed, break-aware timetable and reports per-deadline deficits and late blocks.

## Operating Context

Users work in Romanian and the Bac catalog uses canonical Romanian literature titles. The existing Tkinter app in `rebeca/` is the behavioral reference: task kinds (Examen, Temă, Altă activitate, Operă pentru Bac), importance 1–3, durations in minutes, and the seeded Bac works with approximate study minutes. Study sessions are configured by start date, number of days, daily start time, total daily minutes, max block length, and break length.

## Capabilities and Constraints

Confirmed capabilities: email/password auth with JWT cookies; per-user tasks, Bac catalog import, and plan snapshots; task create/edit/delete with done toggles; catalog multi-select import; plan generation with feasibility reporting, per-day timelines, late flags, totals, pending remainder, and history. Constraints: no OAuth, no SMTP/verification, no self-service password reset; plans are immutable snapshots that survive task deletion; frontend performs no client-side validation (backend errors are surfaced). Undecided: exact production copy beyond the recorded screen behavior.

## Brand Commitments

Working name StudyPlanner. UI language is Romanian. Visual direction is pinned by `PLAN.md` as neobrutalist: hard black 3–4px borders, offset solid shadows (6px 6px 0), zero radius, flat saturated palette (yellow, pink, cyan, lime, paper, black), and heavy display typography. This is a binding visual constraint from the brief, not a suggestion.

## Evidence on Hand

Real seeded Bac works and durations in `rebeca/study.py` (lines 9–24); task kinds and importance labels (lines 7–8); the legacy Tkinter UI and copy in `rebeca/app.py`; the full-stack plan in `PLAN.md`. No user accounts, logos, testimonials, or production data exist; mock content must be labeled as illustrative.

## Product Principles

1. A schedule must be followable, not just sorted: time blocks, breaks, and daily capacity are first-class.
2. Report reality: show what fits, what is late, and what cannot be scheduled rather than hiding it.
3. Plans are history: a generated snapshot stays readable even after tasks change or disappear.
4. Romanian-first language and real Bac canon, not generic task-app filler.
5. The interface stays out of the way of the timetable; density and scanability over decoration.

## Accessibility & Inclusion

Keyboard-navigable controls, visible focus rings, and WCAG AA contrast on the saturated palette are required. The neobrutalist look must not trade away readability: body text stays high-contrast and controls keep clear labels.
