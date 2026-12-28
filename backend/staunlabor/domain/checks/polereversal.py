"""The compass that turns round, checked: a million years at the Mid-Atlantic Ridge, the Juan de Fuca Ridge as Vine and Wilson read it, the
central stripe of a fast ridge, and of Rikitake's machine its standstill, two discs alike, and the run with every current the other way.

Read on 2026-12-28: USGS, "This Dynamic Earth" ("Understanding plate motions", "Magnetic stripes and isotopic clocks"); F. J. Vine and J. T.
Wilson, Science 150, 485 (1965); Wikipedia, "Geomagnetic reversal", "Seafloor spreading", "East Pacific Rise"; M.-F. Danca and S. Codreanu,
"Finding the Rikitake's attractors by parameter switching" (arXiv:1102.2164).

What is measured is the engine's (:mod:`rikitake_dynamo`), which the browser port (``simulate/polereversal.ts``) is held to. The expected values
are worked by hand from the sources' figures and formulas, never by the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rikitake_dynamo as engine

_DANCA = "https://arxiv.org/abs/1102.2164"
_ATLANTIC = Source(
    cite="U.S. Geological Survey, “This Dynamic Earth”, Understanding plate motions",
    url="https://pubs.usgs.gov/gip/dynamic/understanding.html",
    quote="The rate of spreading along the Mid-Atlantic Ridge averages about 2.5 centimeters per year (cm/yr), or 25 km in a million years.",
)
_JUAN = Source(
    cite="F. J. Vine and J. T. Wilson, “Magnetic anomalies over a young oceanic ridge off Vancouver Island”, Science 150, 485 (1965), p. 487",
    url="https://www.mantleplumes.org/WebDocuments/Vine1965.pdf",
    quote="This implies that the central 120 km or so of the crustal material over the crest of this new ridge has been formed within the past 4 "
    "million years.",
)
_HALF = Source(
    cite="Wikipedia, “Seafloor spreading”, Significance",
    url="https://en.wikipedia.org/wiki/Seafloor_spreading",
    quote="By identifying a reversal with a known age and measuring the distance of that reversal from the spreading center, the spreading "
    "half-rate could be computed.",
)
_PACIFIC = Source(
    cite="Wikipedia, “East Pacific Rise”",
    url="https://en.wikipedia.org/wiki/East_Pacific_Rise",
    quote="is considered a fast-spreading ridge, and it has had a full rate of spreading of around ~110 mm/yr for the past 2 million years.",
)
_LAST = Source(
    cite="Wikipedia, “Geomagnetic reversal”, table of the chrons, 2020 estimates",
    url="https://en.wikipedia.org/wiki/Geomagnetic_reversal",
    quote="C1n | 0.773 | Brunhes",
)
_STILL = Source(
    cite="M.-F. Danca and S. Codreanu, “Finding the Rikitake’s attractors by parameter switching” (2011), section 1",
    url=_DANCA,
    quote="The equilibrium points are X_{1,2} (±k, ±1/k, a k²), with k² = (1/2a)(p + √(p² + 4a²))",
)
_MIRROR = Source(
    cite="M.-F. Danca and S. Codreanu, “Finding the Rikitake’s attractors by parameter switching” (2011), section 1",
    url=_DANCA,
    quote="The system is invariant under the change (x1, x2, x3) ↦ (−x1, −x2, x3).",
)


def _sea(rate_mm: float, ship_km: float) -> dict[str, float | str]:
    return {"part": "sea", "rate_mm": rate_mm, "ship_km": ship_km}


def _discs(apart: float) -> dict[str, float | str]:
    return {"part": "discs", "apart": apart}


def _balance() -> float:
    s = engine.Setup()
    return engine.story(s, engine.course(s), engine.course(s, nudged=True)).balance


def _mirrored() -> float:
    """The furthest the run with both currents the other way is from being the run's mirror image."""
    run = engine.course(engine.Setup())
    other = engine._course(engine.Setup().apart, -engine.START, -engine.START, engine.START)
    return max(abs(a + b) for a, b in zip(run.first, other.first, strict=True))


CASES: tuple[Case, ...] = (
    Case(
        key="atlantic",
        unit="Ma",
        expected=lambda: 25 / 25,
        measured=lambda: engine.floor_age(engine.Setup(25, 12.5)),
        tolerance=1e-9,
        sources=(_ATLANTIC,),
        setting=_sea(25, 12.5),
    ),
    Case(
        key="juan",
        unit="Ma",
        # 120 km across in 4 million years, at the 3 cm a year the authors read from the stripes; half of it lies on each side.
        expected=lambda: 4.0,
        measured=lambda: engine.floor_age(engine.Setup(30, 60)),
        tolerance=1e-9,
        sources=(_JUAN,),
        setting=_sea(30, 60),
    ),
    Case(
        key="centre",
        unit="km",
        expected=lambda: 110 * 0.773,
        measured=lambda: 2 * engine.stripes(engine.Setup(110))[0].far_km,
        tolerance=1e-9,
        sources=(_HALF, _LAST, _PACIFIC),
        setting=_sea(110, 42),
        derived=True,
    ),
    Case(
        key="still",
        unit="",
        expected=lambda: math.sqrt((3.75 + math.sqrt(3.75**2 + 4)) / 2),
        measured=_balance,
        tolerance=1e-9,
        sources=(_STILL,),
        setting=_discs(3.75),
    ),
    Case(
        key="alike",
        unit="",
        # The formula at p = 0: the start is the standstill, and the run must stay there.
        expected=lambda: 1.0,
        measured=lambda: engine.course(engine.Setup(apart=0)).first[-1],
        tolerance=1e-9,
        sources=(_STILL,),
        setting=_discs(0),
    ),
    Case(
        key="mirror",
        unit="",
        # Not nearly naught, exactly: a sign costs no rounding.
        expected=lambda: 0.0,
        measured=_mirrored,
        tolerance=1e-12,
        sources=(_MIRROR,),
        setting=_discs(3.75),
    ),
)
