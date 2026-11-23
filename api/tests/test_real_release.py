"""Smoke test of the API on the real released data in api/data (run
`python api/release_data.py` first). Skipped if the release is absent."""

import json
import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import main
from app.store import DataStore

REAL = Path(__file__).resolve().parents[1] / "data"
pytestmark = pytest.mark.skipif(not (REAL / "metrics.json").exists(),
                                reason="no release in api/data")
SHISPER = "KG-HUN-363"


@pytest.fixture(scope="module")
def real():
    mp = pytest.MonkeyPatch()
    mp.setattr(main, "DATA_DIR", REAL)
    with TestClient(main.app) as c:
        yield c
    mp.undo()
    # give the shared app its sample data back, so other test files are unaffected
    main.app.state.store = DataStore.load(Path(os.environ["KARAGLOF_DATA_DIR"]))


def test_every_endpoint_answers_with_valid_json(real):
    for url in ["/api/v1/health", "/api/v1/lakes", "/api/v1/lakes.geojson?year=2022",
                f"/api/v1/lakes/{SHISPER}", f"/api/v1/lakes/{SHISPER}/explain?year=2022",
                "/api/v1/rankings?year=2022", f"/api/v1/alerts/{SHISPER}", "/api/v1/cases",
                "/api/v1/metrics"]:
        r = real.get(url)
        assert r.status_code == 200, (url, r.text[:200])
        json.loads(r.text)                      # strict JSON: no NaN anywhere


def test_real_release_contents(real):
    assert len(real.get("/api/v1/lakes").json()["lakes"]) == 552
    top = real.get("/api/v1/rankings?year=2022&limit=3").json()["items"]
    assert top[0]["lake_id"] == SHISPER         # notebook 04: Shisper ranked 1st in 2022
    url = f"/api/v1/alerts/{SHISPER}?from=2022-04-18&to=2022-05-02"
    weeks = real.get(url).json()["items"]
    assert [w["level"] for w in weeks] == ["no_data", "green", "no_data"]   # notebook 05
    assert weeks[0]["area_km2"] is None
    assert {c["case_id"] for c in real.get("/api/v1/cases").json()["cases"]} >= {"shisper-2022"}
