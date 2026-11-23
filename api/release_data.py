"""Release the notebook results into api/data, the only folder the API reads.

Run from the repository root:

    python api/release_data.py

It copies the committed outputs of notebooks 01-05 (data/labels, data/area,
data/features, data/model, data/tier2) into api/data under the SPECS §3 file
names, and builds lakes.geojson (one point per lake) from lakes.csv. Nothing
is computed here: every number comes from a notebook output, so the API keeps
its rule "never compute anything". The CSV copies are used, not the parquet
files, because Colab's newer pyarrow writes parquet that the pinned pyarrow
cannot read.
"""

from __future__ import annotations

import csv
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
OUT = ROOT / "api" / "data"

#: released file name -> committed notebook output
COPIES = {
    "lakes.csv": DATA / "labels" / "lakes.csv",
    "events.csv": DATA / "labels" / "events.csv",
    "lake_area_yearly.csv": DATA / "area" / "lake_area_yearly.csv",
    "lake_year.csv": DATA / "features" / "lake_year.csv",
    "lake_week.csv": DATA / "features" / "lake_week.csv",
    "ranking.csv": DATA / "model" / "ranking.csv",
    "shap_top.csv": DATA / "model" / "shap_top.csv",
    "alerts.csv": DATA / "tier2" / "alerts.csv",
    "metrics.json": DATA / "tier2" / "metrics.json",     # Tier 1 + Tier 2 combined by notebook 05
}


def lakes_geojson(lakes_csv: Path) -> dict:
    """One point per lake (its centroid) with the lake's attributes (SPECS §3)."""
    features = []
    with lakes_csv.open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            features.append({
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [float(r["lon"]), float(r["lat"])]},
                "properties": {
                    "lake_id": r["lake_id"],
                    "name": r["name"] or None,
                    "basin": r["basin"],
                    "area_ref_km2": float(r["area_ref_km2"]),
                    "dam_type": r["dam_type"],
                    "glacier_id": r["glacier_id"],
                    "tier2": r["tier2"] == "True",
                },
            })
    return {"type": "FeatureCollection", "features": features}


def main() -> None:
    missing = [str(src) for src in COPIES.values() if not src.is_file()]
    if missing:
        raise SystemExit("notebook outputs missing:\n  " + "\n  ".join(missing))
    OUT.mkdir(exist_ok=True)
    for name, src in COPIES.items():
        shutil.copyfile(src, OUT / name)
    (OUT / "lakes.geojson").write_text(
        json.dumps(lakes_geojson(OUT / "lakes.csv")) + "\n", encoding="utf-8")
    metrics = json.loads((OUT / "metrics.json").read_text(encoding="utf-8"))
    print(f"released {len(COPIES) + 1} files to {OUT} "
          f"(data_version {metrics['data_version']}, model_version {metrics['model_version']})")


if __name__ == "__main__":
    main()
