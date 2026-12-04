# KaraGLOF

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24817380.svg)](https://doi.org/10.5281/zenodo.24817380)

A research-prototype web application for **Glacial Lake Outburst Flood (GLOF) susceptibility** in the
Hunza, Shimshal and Shigar basins of the Karakoram, Pakistan, covering 2000–2025.

> **Research prototype — not an official warning.** KaraGLOF ranks lake *susceptibility* and shows
> weekly *warning signs*. It never predicts floods and is not an official alert system.

**Live site:** https://inamjadoon.github.io/KaraGlof/ (start with *About this project*).

**Cite:** Khan, I. U. (2026). *KaraGLOF: glacial lake outburst susceptibility and warning-sign dataset and code,
Hunza–Shimshal–Shigar (Karakoram), 2000–2025* (v1.0.0). Zenodo. https://doi.org/10.5281/zenodo.24817380

### Key findings
- **Data:** 552 glacial lakes, 20 recorded outbursts (2000–2025), 26 years of lake area, glacier speed and
  climate. An automated check confirms that each year's features use only earlier data (the lake list and the
  weekly-lake outlines still use some later information; see Limitations below).
- **Yearly ranking:** every lake that burst in 2020–2025 was in that year's top 10 (LightGBM PR-AUC 0.48 vs
  0.0015 for a random list and 0.37 for a ranking by the number of past outbursts), but leave-one-lake-out shows the model recognises the lakes that burst again
  and again rather than learning signs that transfer to new lakes. Glacier-surge clues: inconclusive.
- **Weekly warning signs:** with thresholds frozen on 2015–2021, the rules did not warn of the 2022 Shisper
  outburst. They raised amber and red in March–April 2022, but those alerts lapsed, and similar alerts were
  common on ordinary weeks (most raised weeks were false alarms). Optical images under-measured the
  ice-covered lake. Sentinel-1 radar could not map the Shisper lake with a dark-water threshold, although its
  average backscatter was 1–2 dB lower when the lake was full: a lead for future work.
- **Main lesson:** with free satellite data and outbursts at only 3 lakes, neither tier is reliable. Poor
  measurement of ice-covered lakes, cloudy weeks and the few outbursts all contribute; this study does not
  separate their effects.

It has two tiers:

- **Tier 1 — yearly susceptibility:** a LightGBM model ranks every mapped glacial lake each year,
  with SHAP explanations for the top drivers.
- **Tier 2 — weekly warning signs:** transparent rules (lake growth plus heat) are computed each week
  for three lakes with recorded outbursts: Shisper and Khurdopin (ice-dammed) and Passu.

## How it works

All satellite processing and modelling happens **once in Google Colab** (Earth Engine project
`glof-497313`). The deployed app reads only small released files, so hosting is free and fast.

1. **Colab notebooks** (`notebooks/01`–`05`): lakes and labels → lake area (yearly + weekly) →
   features (join + freeze) → Tier 1 model → Tier 2 rules. Each notebook reads the previous one's
   files from Google Drive (`Drive/KaraGlof/`) and must pass its checks before the next starts.
2. **Released files:** notebook outputs are copied into `api/data/`. That folder is the only data
   the web app reads (`ranking.csv`, `shap_top.csv`, `alerts.csv`, `metrics.json`, `lakes.geojson`).
3. **Web app:** a read-only FastAPI service (`api/`) serves the files over `/api/v1`, and a
   React + TypeScript + Leaflet single-page app (`web/`) displays them.

**Publishing:** `api/export_static.py` asks the real FastAPI app for every answer the website needs and
saves them as JSON files; the website is built to read those files and is published on GitHub Pages by
`.github/workflows/pages.yml` on every push to `main`. No server is needed, so the site never sleeps.
`.github/workflows/ci.yml` runs every lint check and test on every push.

## Repository layout

```
KaraGlof/
├── notebooks/            01–05 Colab notebooks (.ipynb)
├── src/karaglof/         shared Python code used by notebooks (features, rules, metrics)
├── data/                 raw/ interim/ processed/  (git-ignored except small CSVs)
├── api/
│   ├── app/              main.py, routers/, schemas.py, store.py
│   ├── data/             released output files the API serves
│   ├── tests/
│   └── Dockerfile
├── web/                  React app (src/pages, src/components, src/api)
├── reports/figures/      plots for the write-up and slides
├── docs/                 PRD.md, SPECS.md, write-up, data dictionary
├── .github/workflows/    ci.yml
├── README.md
└── LICENSE               MIT for code; CC BY 4.0 for data
```

## Setup (local)

Requires Python 3.11+ and Node 20+.

```bash
pip install -r requirements.txt   # pinned versions (NFR-1)
pip install -e .                  # makes the karaglof package importable
```

```bash
python -m pytest                                  # tests
python -m ruff check .                            # lint
python api/release_data.py                        # copy the notebook results into api/data
uvicorn app.main:app --app-dir api --reload       # API at http://localhost:8000/docs
```

Web app (in a second terminal, while the API runs):

```bash
cd web
npm install
npm run dev        # http://localhost:5173 (calls to /api go to the API on port 8000)
npm test           # Vitest
npm run lint       # ESLint
npm run build      # type-check + production build into web/dist
```

## Research integrity

The rules that make this research defensible:

- Time-based split only: train 2000–2017, validate 2018–2019, test 2020–2025; the test set is
  scored once.
- Time lag: a Tier 1 feature for year Y uses only data up to 31 December of year Y−1, checked by an
  automated test. (This test covers feature values only, not the lake list or the Tier 2 outlines.)
- Class imbalance is handled with class weights — never synthetic samples (SMOTE).
- Reported metrics are PR-AUC, recall at top-10, Brier score and bootstrap 95% CIs — never accuracy.
- No Sentinel-2 before 2017; Landsat 5/7/8/9 is used for 2000–2016.
- Tier 2 thresholds are tuned on 2015–2021 and frozen before the Shisper 2022 replay.

## Limitations

- Outbursts come from only 3 lakes, and the test positives from 2 of them, so confidence intervals are wide.
- The lake list uses water seen up to 2021, and the Shisper and Khurdopin outlines were mapped from
  outbursts up to 2022, so some later information enters the inputs.
- The glacier-speed feature was changed after it missed Shisper's 2019 surge.
- 28.5% of measured lake-years have an area of exactly 0 km²; small lakes may be missed.
- Results are an exploratory baseline, not a validated warning system.

## Status

**v1.0.0 (December 2026):** all five notebooks run, the dataset is frozen, both tiers are evaluated, the
website is live on the real results, and the code and data are archived on Zenodo
(doi:10.5281/zenodo.24817380). Next: an EGU27 abstract and a preprint.

## Licence

Code under the [MIT License](LICENSE); derived datasets under CC BY 4.0, except the `river_upa_km2` column in
`data/labels/lakes_excluded.csv`, which comes from MERIT Hydro (Yamazaki et al., 2019,
doi:10.1029/2019WR024873) and stays under MERIT Hydro's licence (CC BY-NC 4.0 or ODbL 1.0). Every data
source is credited on the app's Data page.
