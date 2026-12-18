# Paeds Dose

iPhone-friendly paediatric dose calculator. Enter **age** (years by default; months, weeks or days from the wheel), **weight** in kg, then a **medication** and **route**. It works out the amount per dose for each frequency (stat, OD, BD, TDS, QID, 4-hourly) and the daily total, from two sources side by side:

- **Shann**: Frank Shann, *Drug Doses*, 17th ed (2017). Every figure was read from the scanned page images, not OCR text. The PDF page is shown on each card.
- **NAG 2024**: Malaysian *National Antimicrobial Guideline* 2024 (4th ed), Section B Paediatrics, MOH. Antimicrobials only. The NAG section (B1–B14) is shown on each card.

**Open it:** https://jw887.github.io/shann-doses/. On iPhone, tap **Share → Add to Home Screen**. It then opens full-screen and works offline.

## Fluids tab
From the **MOH Paediatric Protocols for Malaysian Hospitals, 5th ed (Oct 2025)**:
- Holliday–Segar maintenance (full, ⅔, 50–80%)
- resuscitation boluses
- dehydration deficit with rates over 12/24 h (48–72 h if Na ≥150)
- gastroenteritis Plans A/B/C
- neonatal empiric ml/kg/day by day of life (term and preterm)

From **Shann**:
- the maintenance table by weight (active / sick / intubated, interpolated between listed weights)
- active neonate ml/kg/hr
- which fluid to use
- water and sodium deficit formulas

Shann's 17th edition (2017) is still the latest. Prof Shann's site says the 18th was delayed by COVID and that the 17th remains safe to use.

## What it calculates
- **mg/kg/dose** regimens give the dose at each listed interval (e.g. 8H → TDS).
- **mg/kg/day in divided doses** regimens split the daily total by each option (e.g. "in 2–3 divided doses" → BD and TDS rows).
- **Caps** are applied and labelled: per-dose max, daily max, or Shann's "(adult X)" dose.
- **Age bands**: regimens for other ages fold away under "Other age groups".
- **m² doses** (aciclovir, nephrotic prednisolone) ask for height and use Mosteller BSA.
- Extra outputs where useful: ml for adrenaline and magnesium, units ↔ mg for benzylpenicillin, and weight-band fixed doses (oseltamivir, cetirizine).

## Coverage
59 drugs, 315 regimens: common antimicrobials, analgesia, emergency/resus drugs, steroids, anticonvulsants/sedation and GI drugs. The full book search is at [/lookup](https://jw887.github.io/shann-doses/lookup/). There you load your own PDF; the book is not in this repo.

## Safety
Decision support only. The 17th edition states it should not be used after Dec 2020. Check every dose against the source and local protocol, and adjust for renal/hepatic function and drug levels. Neonatal intervals that depend on gestation are shown as notes, not auto-selected.

## Code
- `src/drugs.js`: dose data (source, route, indication, age band, basis, caps, page)
- `src/engine.js`: dose maths, no DOM
- `test/engine.test.js`: `node test/engine.test.js`
- `index.html`, `manifest.webmanifest`, `sw.js`, `icons/`: the app
- `lookup/`: the book-search app (`python3 build.py` rebuilds it from `src/app.tpl.html`, `src/parse.js`, `src/calc.js`)
