# Shann drug doses

Phone web app for searching *Drug Doses* (Frank Shann) and working out weight-based paediatric doses.

**Open it:** https://jw887.github.io/shann-doses/

## How it works
- On first open, tap **Choose PDF** and pick your own copy of the book. It is read in the browser and kept on that device (IndexedDB). **The book is not in this repo and is never uploaded.**
- Enter **weight** (kg) or **age** (days / months / years). With age only, weight is estimated from the book's front-cover age–weight table and shown as an estimate.
- Search a drug. Per-kg doses such as `15mg/kg (max 500mg)` are worked out inline and capped at the stated max or adult dose.
- Each entry shows the original scanned page with the entry boxed in red.

## Safety
- The text comes from OCR of a scanned book. Figures the OCR could not read cleanly (e.g. `1Omg/kg`) are shown in amber and **not calculated**. Always confirm on the page image.
- The 17th edition (2017) states it should not be used after Dec 2020. Check against a current formulary before prescribing.

## Code
- `src/parse.js`: splits the PDF text layer into drug entries
- `src/calc.js`: dose maths, OCR-unit fixes, age→weight estimate
- `src/app.tpl.html`: the page; `python3 build.py` rebuilds `index.html`
- PDF reading uses pdf.js 3.11.174 from cdnjs.
