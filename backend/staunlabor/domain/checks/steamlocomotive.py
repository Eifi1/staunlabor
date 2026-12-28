"""The steam works on after it is shut off, checked: Thurston's steam shut off at a quarter, the two worked examples of Machinery's
Reference Series, a steam table's density, and one derived: the mean pressure added up slice by slice.

What is measured is the engine's :func:`steam_engine_cutoff.figures`, which the browser port (``simulate/steamlocomotive.ts``) is held to.
The locomotive of Illinois is no case: it needs a good deal more steam than the model, as the page shows (``docs/experiments.md``).
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import steam_engine_cutoff as engine

_THURSTON = Source(
    cite="R. H. Thurston, “A History of the Growth of the Steam-Engine” (1878), on Watt’s cut-off at a quarter of the stroke",
    url="https://www.gutenberg.org/ebooks/35916",
    quote="For the case assumed and illustrated, the work done during expansion is one and two-fifths times that done previous to cutting "
    "off the steam, and the work done per pound of steam is 2.4 times that done without expansion.",
)
_BOOK = "“Steam Engines”, Machinery’s Reference Series 70 (New York 1911), chapter II"
_BOOK_URL = "https://www.gutenberg.org/ebooks/34701"
_OPEN = Source(
    cite=_BOOK + ", example 1; gauge pressure plus 15, 17 pounds of back pressure",
    url=_BOOK_URL,
    quote="A non-condensing engine having 3 per cent clearance, cuts off at 1/3 stroke; the initial pressure is 90 pounds gage. What is "
    "the M. E. P.? […] Applying the rule we have: (105 x 0.71) - 17 = 57.5 pounds per square inch.",
)
_VACUUM = Source(
    cite=_BOOK + ", example 2",
    url=_BOOK_URL,
    quote="A condensing engine has a clearance of 5 per cent. It is supplied with steam at 140 pounds gage pressure, and has a ratio of "
    "expansion of 6. What is the M. E. P.? […] which gives (155 x 0.5) - 3 = 74.5 pounds per square inch.",
)
_TABLE = Source(
    cite="Wikipedia, “Water (data page)”, steam table (after Lange’s Handbook of Chemistry, 1999), the row for 200 °C",
    url="https://en.wikipedia.org/wiki/Water_(data_page)",
    quote="200 | 1554.3 | 851.9 | 1937.3 | 195.6 | 7.868",
)
_LAW = Source(
    cite="R. H. Thurston, “A History of the Growth of the Steam-Engine” (1878)",
    url="https://www.gutenberg.org/ebooks/35916",
    quote="The pressure is always nearly equal to the product of the initial pressure and volume divided by the volume at the given "
    "instant.",
)

_PSI = 0.0689476
_QUARTER = engine.Setup(cutoff_pct=25.0, clearance_pct=0.0, back_bar=0.0)
_SIMPLE = engine.Setup(cutoff_pct=100 / 3, pressure_bar=105 * _PSI, clearance_pct=3.0, back_bar=17 * _PSI)
_CONDENSING = engine.Setup(cutoff_pct=100 / 6, pressure_bar=155 * _PSI, clearance_pct=5.0, back_bar=3 * _PSI)
_FILLED = engine.Setup(cutoff_pct=100.0, pressure_bar=15.543, clearance_pct=0.0, back_bar=0.0)
_PAGE = engine.Setup()
_SLICES = 20_000


def _gain() -> float:
    f = engine.figures(_QUARTER)
    return f.full_kg_kwh / f.steam_kg_kwh


def _after_to_before() -> float:
    share = engine.figures(_QUARTER).expansion_pct
    return share / (100 - share)


def _filled_kg_m3() -> float:
    """The steam of a cylinder filled to its end, over the cylinder's room."""
    return engine.figures(_FILLED).steam_g / 1000 / (math.pi / 4 * (22 * 0.0254) ** 2 * 30 * 0.0254)


def _mean_by_slices() -> float:
    """14.8 bar up to 30 per cent, then by the volume, 11 per cent of clearance, less 1.2 bar: 20 000 slices, each at its middle."""
    ways = ((k + 0.5) / _SLICES for k in range(_SLICES))
    return math.fsum(14.8 * min(1.0, 0.41 / (way + 0.11)) for way in ways) / _SLICES - 1.2


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="",
        expected=lambda: 2.4,
        measured=_gain,
        # The source rounds 1 + ln 4 = 2.386.
        tolerance=0.007,
        sources=(_THURSTON,),
        setting=asdict(_QUARTER),
    ),
    Case(
        key="share",
        unit="",
        expected=lambda: 1.4,
        measured=_after_to_before,
        # "One and two-fifths" for ln 4 = 1.386.
        tolerance=0.011,
        sources=(_THURSTON,),
        setting=asdict(_QUARTER),
    ),
    Case(
        key="simple",
        unit="bar",
        expected=lambda: 57.5 * _PSI,
        measured=lambda: engine.figures(_SIMPLE).mean_bar,
        # The source's factor from its table is rounded to 0.71.
        tolerance=0.006,
        sources=(_OPEN,),
        setting=asdict(_SIMPLE),
    ),
    Case(
        key="condensing",
        unit="bar",
        expected=lambda: 74.5 * _PSI,
        measured=lambda: engine.figures(_CONDENSING).mean_bar,
        # The source's table has 0.50 where its own rule gives 0.509.
        tolerance=0.02,
        sources=(_VACUUM,),
        setting=asdict(_CONDENSING),
    ),
    Case(
        key="density",
        unit="kg/m³",
        expected=lambda: 7.868,
        measured=_filled_kg_m3,
        # The power law beside the table.
        tolerance=0.007,
        sources=(_TABLE,),
        setting=asdict(_FILLED),
    ),
    Case(
        key="mean",
        unit="bar",
        expected=_mean_by_slices,
        measured=lambda: engine.figures(_PAGE).mean_bar,
        tolerance=1e-6,
        sources=(_LAW,),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
