"""The bridge on slanting cables, checked: the pressure in the road as a share of the weight, the harp's material and its best height
from a paper's table, a cable at 30 degrees and the lever of half a bridge (derived).

What is measured is the engine's :func:`cable_stayed.figures`, which the browser port (``simulate/cablestay.ts``) is held to. The
tolerance of ``deck`` is the source's own range, 55 to 65 %, and not to be tightened. The two from the table are marked derived: the
paper prints totals for a road that is half pulled and half pressed, which are put together here from the engine's three amounts.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cable_stayed as engine

_MAGAZINE = "STRUCTURE magazine, “Cable-Stayed Bridges”"
_MAGAZINE_URL = "https://www.structuremag.org/article/cable-stayed-bridges/"
_SHARE = Source(
    cite=f"{_MAGAZINE}, “Conceptual Design”",
    url=_MAGAZINE_URL,
    quote="The compression in the deck-girder due to the horizontal components of cable stays forces is the cumulative sum of these "
    "components, approximately 55 to 65% of the total vertical loads on the main span",
)
_LOADS = Source(
    cite=f"{_MAGAZINE}, “Conceptual Design”",
    url=_MAGAZINE_URL,
    quote="the tension cable force Pcable = Pv/sin α",
)
_BALANCE = Source(
    cite=f"{_MAGAZINE}, “Conceptual Design”",
    url=_MAGAZINE_URL,
    quote="At the tower, the horizontal components of the cables from the main span are in balance with those from the "
    "side/adjacent spans.",
)
_PAPER = (
    "H. E. Fairclough, M. Gilbert, A. V. Pichugin, A. Tyas and I. Firth, Proc. R. Soc. A 474, 20170726 (2018), table 2"
)
_TABLE = Source(
    cite=f"{_PAPER}: volume × wL²/σ₀, weightless cables, span to height 4.4",
    url="https://doi.org/10.1098/rspa.2017.0726",
    quote="cable-stayed (harp) 4.4 6b 1.052273",
)
_BEST = Source(
    cite=f"{_PAPER}: volume × wL²/σ₀, weightless cables, the harp at its best span to height, 4/√3",
    url="https://doi.org/10.1098/rspa.2017.0726",
    quote="optimal (4/√3) — 0.866025",
)

_PAGE = engine.Setup()
_ANGLE = engine.Setup(height_m=100 / math.sqrt(3), spread=1.0)
_LEVER = engine.Setup(arm_m=150.0, height_m=50.0, cables=10, built=10)
_HARP = engine.Setup(height_m=200 / 4.4, spread=1.0)
_HIGH = engine.Setup(height_m=200 * math.sqrt(3) / 4, spread=1.0)


def _share(s: engine.Setup) -> float:
    """The pressure in the road over the weight of a main span, which is what one pylon carries, %."""
    f = engine.figures(s)
    return 100 * f.deck_kn / f.pylon_kn


def _volume(s: engine.Setup) -> float:
    """The paper's volume over wL²/σ₀: with the road free to be pulled in mid-span, half of what pressing alone takes."""
    f = engine.figures(s)
    return (f.cables_kn_m + f.deck_kn_m / 2 + f.pylon_kn_m) / (engine.ROAD_KN_M * (2 * s.arm_m) ** 2)


CASES: tuple[Case, ...] = (
    Case(
        key="deck",
        unit="%",
        expected=lambda: 60.0,
        measured=lambda: _share(_PAGE),
        # The source has 55 to 65: half the range.
        tolerance=0.084,
        sources=(_SHARE,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="angle",
        unit="kN",
        expected=lambda: 2 * 100.0 * 100 / 8,
        measured=lambda: engine.stays(_ANGLE)[-1].pull_kn,
        tolerance=1e-6,
        sources=(_LOADS,),
        derived=True,
        setting=asdict(_ANGLE),
    ),
    Case(
        key="lever",
        unit="kN",
        expected=lambda: 15_000.0 * 75 / 50,
        measured=lambda: engine.figures(_LEVER).deck_kn,
        tolerance=1e-6,
        sources=(_BALANCE,),
        derived=True,
        setting=asdict(_LEVER),
    ),
    Case(
        key="harp",
        unit="",
        expected=lambda: 1.052273,
        measured=lambda: _volume(_HARP),
        tolerance=1e-6,
        sources=(_TABLE,),
        derived=True,
        setting=asdict(_HARP),
    ),
    Case(
        key="best",
        unit="",
        expected=lambda: 0.866025,
        measured=lambda: _volume(_HIGH),
        tolerance=1e-6,
        sources=(_BEST,),
        derived=True,
        setting=asdict(_HIGH),
    ),
)
