"""The flower drawn by a cogwheel, checked: two entries of a table made for the real toy's rings, the rounds and the wheel's own turns until the
line closes, the ellipse of a wheel half as large as its ring; and, derived, how far out the pen comes."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import spirograph as engine

_TABLE = Source(
    cite="XXIIVV, “spirograph”, a table for rings of 96 and 105 teeth and thirteen wheels (its “turns” are the wheel’s in the ring, a petal each)",
    url="https://wiki.xxiivv.com/site/spirograph.html",
    quote="The formula to find how many turns it will take to close a line is R/gcd(r, R), where R is the outer ring, and r the inner gear.",
)
_SEVEN_HALVES = Source(
    cite="K. Steckles, “The Mathematics of Spirograph”, The Aperiodical, 21 December 2021",
    url="https://aperiodical.com/2021/12/the-mathematics-of-spirograph/",
    quote="It’ll bounce off and keep going round, until you’ve done two full revolutions, and there’ll be a total of 7 lobes, or points, or "
    "whatever the repeated shape is.",
)
_ELLIPSE = Source(
    cite="Wikipedia, “Hypotrochoid”",
    url="https://en.wikipedia.org/wiki/Hypotrochoid",
    quote="Special cases include the hypocycloid with d = r and the ellipse with R = 2r and d ≠ r. The eccentricity of the ellipse is "
    "e = 2√(d/r) / (1+(d/r))",
)
_TURNS = Source(
    cite="Wikipedia, “Hypocycloid”, for R/r = p/q in lowest terms",
    url="https://en.wikipedia.org/wiki/Hypocycloid",
    quote="To close the curve and complete the 1st repeating pattern: θ=0 to q rotations, α=0 to p rotations, total rotations of rolling "
    "circle=p-q rotations",
)
_CURVE = Source(
    cite="Wikipedia, “Hypotrochoid”, the parametric equations",
    url="https://en.wikipedia.org/wiki/Hypotrochoid",
    quote="x(θ) = (R − r) cos θ + d cos((R − r)/r · θ), y(θ) = (R − r) sin θ − d sin((R − r)/r · θ)",
)

_PAGE = engine.Setup()
_DENSE = engine.Setup(105, 52)
_TWICE = engine.Setup(105, 30)
_HALF = engine.Setup(96, 48, 25.0)


def _eccentricity() -> float:
    f = engine.figures(_HALF)
    return math.sqrt(1 - (f.near_pct / f.far_pct) ** 2)


CASES: tuple[Case, ...] = (
    Case(
        key="eight",
        unit="",
        expected=lambda: 8,
        measured=lambda: engine.figures(_PAGE).petals,
        tolerance=1e-9,
        sources=(_TABLE,),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="dense",
        unit="",
        expected=lambda: 105,
        measured=lambda: engine.figures(_DENSE).petals,
        tolerance=1e-9,
        sources=(_TABLE,),
        setting=dict(asdict(_DENSE)),
    ),
    Case(
        key="twice",
        unit="",
        expected=lambda: 2,
        measured=lambda: engine.figures(_TWICE).rounds,
        tolerance=1e-9,
        sources=(_SEVEN_HALVES,),
        setting=dict(asdict(_TWICE)),
    ),
    Case(
        key="own_turns",
        unit="",
        expected=lambda: 8 - 5,
        measured=lambda: engine.figures(_PAGE).own_turns,
        tolerance=1e-9,
        sources=(_TURNS,),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="ellipse",
        unit="",
        expected=lambda: 2 * math.sqrt(0.25) / (1 + 0.25),
        measured=_eccentricity,
        tolerance=1e-9,
        sources=(_ELLIPSE,),
        setting=dict(asdict(_HALF)),
    ),
    Case(
        key="farthest",
        unit="%",
        expected=lambda: 100 * (96 - 60 + 0.7 * 60) / 96,
        measured=lambda: engine.figures(_PAGE).far_pct,
        tolerance=1e-9,
        sources=(_CURVE,),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
