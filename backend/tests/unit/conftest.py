"""The unit tests' shared fixture: the exhibits' check results, computed once per
run and exhibit.

The cases run the engine's time loops, minutes in all. ``pytest -n auto`` spreads
``test_checks.py``'s cases and ``test_checks_file.py``'s exhibits over the workers,
and each worker that drew one computed its exhibit anew. So the first to need an
exhibit's results writes them where the run's other workers read them. Two at the
same moment both compute them, which costs time and changes nothing."""

from __future__ import annotations

import os
import pickle
from collections.abc import Callable
from functools import cache
from pathlib import Path

import pytest

from staunlabor.domain import checks


@pytest.fixture(scope="session")
def check_results(tmp_path_factory: pytest.TempPathFactory) -> Callable[[str], tuple[checks.Result, ...]]:
    """``checks.results``, each exhibit computed once in this run."""
    if "PYTEST_XDIST_WORKER" not in os.environ:
        # One process: its folder's parent outlives the run, and an old answer must not.
        return cache(checks.results)
    # Held now: test_checks_file.py puts this fixture in the function's own place.
    compute = checks.results
    shared: Path = tmp_path_factory.getbasetemp().parent / "check-results"
    shared.mkdir(exist_ok=True)

    @cache
    def results(exhibit: str) -> tuple[checks.Result, ...]:
        held = shared / exhibit
        if held.exists():
            return pickle.loads(held.read_bytes())
        found = compute(exhibit)
        # Under another name first: a reader must never meet half a file.
        part = shared / f"{exhibit}.{os.environ['PYTEST_XDIST_WORKER']}"
        part.write_bytes(pickle.dumps(found))
        part.replace(held)
        return found

    return results
