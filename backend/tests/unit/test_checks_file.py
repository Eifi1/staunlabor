"""``checks/<exhibit>.json``, which the pages read their cases from, are what the engine
and the cases answer now: an engine change that moves a check fails here
until the file is written again (``scripts/write-checks.py``)."""

from __future__ import annotations

import json
import math
from collections.abc import Callable
from typing import Any

import pytest

from staunlabor.domain import checks
from tests.unit.written_files import differences, load_script


@pytest.fixture(scope="module")
def writer() -> Any:
    return load_script("write-checks.py")


@pytest.fixture(scope="module")
def stored(writer: Any) -> dict[str, Any]:
    return writer.stored()


def test_every_exhibit_with_cases_has_its_file_and_no_other_does(stored: dict[str, Any]) -> None:
    assert sorted(stored) == sorted(checks.exhibits())


@pytest.mark.parametrize("exhibit", checks.exhibits())
def test_the_pages_checks_are_what_the_engine_and_the_cases_answer(
    writer: Any,
    stored: dict[str, Any],
    check_results: Callable[[str], tuple[checks.Result, ...]],
    monkeypatch: pytest.MonkeyPatch,
    exhibit: str,
) -> None:
    # The run's results, computed once beside test_checks.py's, not a second time.
    monkeypatch.setattr(writer.checks, "results", check_results)
    held = [dict(case) for case in stored.get(exhibit, [])]
    # Through JSON, as the files went.
    fresh = json.loads(json.dumps(writer.everything([exhibit])[exhibit]))
    # The margin is a peak search's, not the last bit's: a golden-section
    # search finds a maximum only to some √ε ≈ 1.5e-8 of its place, the curve
    # being flat there, and CI's libm moved the string's searched pull by
    # 1e-9 relatively (PR #9). 1e-7 holds that with room; an engine change
    # that matters moves a check far more.
    margin = 1e-7
    # A deviation is |measured − expected| / |expected|, a small difference of
    # two near numbers: it carries the measured value's relative error as an
    # absolute one, so it is held absolutely, to the same margin.
    found = []
    for i, (a, b) in enumerate(zip(held, fresh, strict=False)):
        was, now = a.pop("deviation"), b.pop("deviation")
        if not math.isclose(was, now, rel_tol=0, abs_tol=margin):
            found.append(f"[{i}].deviation: {was!r} in the file, {now!r} now")
    # The file keeps twelve significant digits (write-checks.py's _number).
    found += differences(held, fresh, rel_tol=margin, abs_tol=1e-14)
    assert not found, (
        f"checks/{exhibit}.json is not what the cases answer; run "
        f"`cd backend && uv run python ../scripts/write-checks.py --only {exhibit}`:\n" + "\n".join(found[:20])
    )


def test_every_case_in_the_file_is_within_its_tolerance(writer: Any) -> None:
    stored = writer.stored()
    for exhibit, cases in stored.items():
        for case in cases:
            assert case["deviation"] <= case["tolerance"], f"{exhibit}.{case['key']}"
