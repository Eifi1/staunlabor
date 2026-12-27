"""What the tests of the written files share: loading a ``scripts/write-*.py`` by
its path, and naming every place a stored file and a fresh answer disagree.

The scripts are not a package (their names have hyphens, and ``backend/`` is not
installed), so each is loaded from its file, as ``uv run python ../scripts/…``
runs it."""

from __future__ import annotations

import importlib.util
import json
import math
import sys
from functools import cache
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[3]


def load_script(name: str) -> Any:
    """``scripts/<name>`` as a module, its ``__main__`` block not run."""
    script = ROOT / "scripts" / name
    spec = importlib.util.spec_from_file_location(script.stem.replace("-", "_"), script)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    # A dataclass looks its own module up here.
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def is_thinned(value: Any) -> bool:
    """A curve as the writers thin it: ``{"at", "length", "values"}``."""
    return isinstance(value, dict) and sorted(value) == ["at", "length", "values"]


def _numbers(value: Any) -> list[float]:
    if isinstance(value, bool):
        return []
    if isinstance(value, (int, float)):
        return [abs(value)]
    if isinstance(value, list):
        return [n for item in value for n in _numbers(item)]
    return []


def differences(
    stored: Any,
    fresh: Any,
    where: str = "",
    *,
    rel_tol: float = 1e-12,
    abs_tol: float = 1e-300,
    curves: bool = False,
) -> list[str]:
    """Every place the two disagree, numbers within ``rel_tol`` (and ``abs_tol``
    near zero). A file written with ``repr`` is equal on the machine that wrote
    it; the margin is for a platform whose ``cos`` rounds its last bit the other
    way, or for a file that rounds its numbers itself.

    ``curves``: a point of a thinned curve is held within ``rel_tol`` of the
    curve's largest value, as ``simulate.test.ts`` holds the ports. A point
    where the curve crosses zero is a difference of large numbers there, so a
    last bit rounded the other way left a ``2.8e-17`` where this machine wrote
    ``1.4e-17``, and no margin of its own could tell that from a change."""
    if isinstance(stored, dict) and isinstance(fresh, dict):
        if stored.keys() != fresh.keys():
            return [f"{where}: keys {sorted(stored.keys() ^ fresh.keys())}"]
        found = []
        for key in stored:
            tol = abs_tol
            if curves and key == "values" and is_thinned(stored):
                scale = max(_numbers(stored["values"]) + _numbers(fresh["values"]), default=0.0)
                tol = max(abs_tol, rel_tol * scale)
            found += differences(stored[key], fresh[key], f"{where}.{key}", rel_tol=rel_tol, abs_tol=tol, curves=curves)
        return found
    if isinstance(stored, list) and isinstance(fresh, list):
        if len(stored) != len(fresh):
            return [f"{where}: {len(stored)} entries, now {len(fresh)}"]
        return [
            d
            for i, (a, b) in enumerate(zip(stored, fresh, strict=True))
            for d in differences(a, b, f"{where}[{i}]", rel_tol=rel_tol, abs_tol=abs_tol, curves=curves)
        ]
    if isinstance(stored, float) or isinstance(fresh, float):
        numbers = isinstance(stored, (int, float)) and isinstance(fresh, (int, float))
        if numbers and math.isclose(stored, fresh, rel_tol=rel_tol, abs_tol=abs_tol):
            return []
        return [f"{where}: {stored!r} in the file, {fresh!r} now"]
    return [] if stored == fresh else [f"{where}: {stored!r} in the file, {fresh!r} now"]


@cache
def words_of(language: str) -> dict[str, Any]:
    """A language's whole catalogue: the site's words, and each exhibit's from
    its own file (`locales/exhibits/<exhibit>/<language>.json`)."""

    def lay(into: dict[str, Any], more: dict[str, Any]) -> None:
        for key, value in more.items():
            if isinstance(value, dict):
                lay(into.setdefault(key, {}), value)
            else:
                into[key] = value

    locales = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
    words: dict[str, Any] = json.loads((locales / f"{language}.json").read_text(encoding="utf-8"))
    for file in sorted(locales.glob(f"exhibits/*/{language}.json")):
        lay(words, json.loads(file.read_text(encoding="utf-8")))
    return words
