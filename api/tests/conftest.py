import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# The API tests run on the small, known sample data, not on the real release.
SAMPLE_DIR = Path(__file__).resolve().parent / "sample_data"
os.environ["KARAGLOF_DATA_DIR"] = str(SAMPLE_DIR)

from app import main  # noqa: E402  (must be imported after the data folder is set)


@pytest.fixture(scope="session")
def client():
    # The context manager runs the app lifespan, which loads the sample data.
    with TestClient(main.app) as c:
        yield c
