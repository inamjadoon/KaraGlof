"""The static export (api/export_static.py) writes one file per website request."""

import json
import os
from pathlib import Path

from export_static import export

from app import main
from app.store import DataStore


def test_export_writes_every_file_the_website_reads(tmp_path):
    sample = Path(os.environ["KARAGLOF_DATA_DIR"])
    saved = main.DATA_DIR
    try:
        n = export(tmp_path, data_dir=sample)
    finally:
        main.DATA_DIR = saved
        main.app.state.store = DataStore.load(sample)
    lakes = json.loads((tmp_path / "lakes.json").read_text())["lakes"]
    years = json.loads((tmp_path / "metrics.json").read_text())   # present and valid
    assert years["data_version"]
    for lake in lakes:
        assert (tmp_path / "lake" / f"{lake['lake_id']}.json").exists()
        assert (tmp_path / "explain" / f"{lake['lake_id']}.json").exists()
        assert (tmp_path / "alerts" / f"{lake['lake_id']}.json").exists() == lake["tier2"]
    assert (tmp_path / "rankings" / "2022_all.json").exists()
    assert (tmp_path / "rankings" / "2022_hunza.json").exists()
    assert (tmp_path / "downloads" / "lakes.csv").read_text().startswith("lake_id,")
    assert n == len(list(p for p in tmp_path.rglob("*") if p.is_file()))
