"""Save every API answer the website needs as a static JSON file.

Run from the repository root (after `python api/release_data.py`):

    python api/export_static.py [output_dir]      # default: web/public/data

Why: the API never computes anything (it only serves released files), so all its
answers can be saved in advance. The website then reads these files directly and
can be hosted for free on GitHub Pages, with no server to keep awake. The answers
are produced by the real FastAPI app (same code, same validation), not rebuilt
by hand, so the static site and the API can never disagree.
"""

from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent))
from app import main  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
BASINS = ["", "hunza", "shimshal", "shigar"]
DOWNLOADS = ["lakes", "events", "lake_year", "ranking"]


def export(out: Path, data_dir: Path | None = None) -> int:
    if data_dir is not None:
        main.DATA_DIR = data_dir
    if out.exists():
        shutil.rmtree(out)
    n = 0

    def save(rel: str, payload) -> None:
        nonlocal n
        path = out / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
        n += 1

    with TestClient(main.app) as c:
        def get(url: str):
            r = c.get(f"/api/v1{url}")
            r.raise_for_status()
            return r.json()

        save("metrics.json", get("/metrics"))
        save("cases.json", get("/cases"))
        lakes = get("/lakes")
        save("lakes.json", lakes)
        years = c.app.state.store.ranking_years
        for y in years:
            save(f"geo/{y}.json", get(f"/lakes.geojson?year={y}"))
            for b in BASINS:
                query = f"/rankings?year={y}&limit=10" + (f"&basin={b}" if b else "")
                save(f"rankings/{y}_{b or 'all'}.json", get(query))
        for lake in lakes["lakes"]:
            lid = lake["lake_id"]
            save(f"lake/{lid}.json", get(f"/lakes/{lid}"))
            drivers = {str(y): get(f"/lakes/{lid}/explain?year={y}")["items"] for y in years}
            save(f"explain/{lid}.json", drivers)
            if lake["tier2"]:
                save(f"alerts/{lid}.json", get(f"/alerts/{lid}"))
        for name in DOWNLOADS:
            path = out / "downloads" / f"{name}.csv"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(c.get(f"/api/v1/downloads/{name}").content)
            n += 1
    return n


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "web" / "public" / "data"
    count = export(target)
    size = sum(p.stat().st_size for p in target.rglob("*") if p.is_file()) / 1e6
    print(f"exported {count} files ({size:.1f} MB) to {target}")
