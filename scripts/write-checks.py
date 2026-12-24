"""The exhibits' checks as the pages show them: every case computed, with its
sources, into ``frontend/src/features/experiments/checks/<exhibit>.json``.

The cases' runs take seconds (a swing timed over six periods, a car run for
twenty), too dear for a public route; a page reads them from its exhibit's file,
which ``backend/tests/unit/test_checks_file.py`` holds to the engine. Run it after a
change to an engine module with checks or to its cases:

    cd backend && uv run python ../scripts/write-checks.py

``--only <exhibit>`` works out one exhibit's cases and writes only its file.
"""

from __future__ import annotations

import json
import sys
from collections.abc import Iterable
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
# `backend/` is not an installed package; the tests find it as their rootdir.
sys.path.insert(0, str(ROOT / "backend"))

from staunlabor.domain import checks  # noqa: E402

TARGET = ROOT / "frontend" / "src" / "features" / "experiments" / "checks"


def _number(x: float) -> float:
    """Twelve significant digits: what a page shows is four, and a rerun on
    another machine must not change the file in its last bits."""
    return float(f"{x:.12g}")


def everything(exhibits: Iterable[str] | None = None) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for exhibit in checks.exhibits() if exhibits is None else exhibits:
        out[exhibit] = [
            {
                "key": r.key,
                "unit": r.unit,
                "expected": _number(r.expected),
                "measured": _number(r.measured),
                "deviation": _number(r.deviation),
                "tolerance": r.tolerance,
                "derived": r.derived,
                "setting": dict(r.setting),
                "sources": [{"cite": s.cite, "url": s.url, "quote": s.quote} for s in r.sources],
            }
            for r in checks.results(exhibit)
        ]
    return out


def stored() -> dict[str, Any]:
    """Every exhibit's cases as the files have them."""
    return {file.stem: json.loads(file.read_text(encoding="utf-8")) for file in sorted(TARGET.glob("*.json"))}


def write(exhibits: Iterable[str] | None = None) -> None:
    """One file per exhibit; the whole run also takes out a file whose exhibit is gone."""
    written = everything(exhibits)
    for exhibit, cases in written.items():
        text = json.dumps(cases, indent=1, ensure_ascii=False) + "\n"
        (TARGET / f"{exhibit}.json").write_text(text, encoding="utf-8")
    if exhibits is None:
        for file in TARGET.glob("*.json"):
            if file.stem not in written:
                file.unlink()


if __name__ == "__main__":
    write([sys.argv[2]] if sys.argv[1:2] == ["--only"] else None)
    print(f"wrote {TARGET.relative_to(ROOT)}")
