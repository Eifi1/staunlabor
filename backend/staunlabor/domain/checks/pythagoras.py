"""Two squares fill a third, checked: a right triangle whose three sides are whole numbers, against Wikipedia's list; the diagonal a
Babylonian scribe wrote on a clay tablet for a square of 30; the third side without a right angle, against the law of cosines; equilateral
triangles in place of squares, against the theorem for similar figures; the water really poured, against the area of the square on the long
side times the depth (derived); and the strips that are not similar, which must leave water over (derived).

Checked is what the page shows: the engine's :func:`figures` and its :func:`pour`. The expected values are the sources' formulas worked by
hand, never the engine's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import water_pythagoras as engine

_URL = "https://en.wikipedia.org/wiki/Pythagorean_theorem"

_THEOREM = Source(
    cite="Wikipedia, “Pythagorean theorem”, introduction",
    url=_URL,
    quote="It states that the area of the square whose side is the hypotenuse (the side opposite the right angle) is equal to the sum of the "
    "areas of the squares on the other two sides.",
)
_SIMILAR = Source(
    cite="Wikipedia, “Pythagorean theorem”, §Similar figures on the three sides",
    url=_URL,
    quote="If one erects similar figures (see Euclidean geometry) with corresponding sides on the sides of a right triangle, then the sum of "
    "the areas of the ones on the two smaller sides equals the area of the one on the larger side.",
)
_EQUILATERAL = Source(
    cite="Wikipedia, “Equilateral triangle”, §Area",
    url="https://en.wikipedia.org/wiki/Equilateral_triangle",
    quote="The area of an equilateral triangle T with edge length t is a quarter of the square root of three multiplied with a squared side.",
)
_TRIPLE = Source(
    cite="Wikipedia, “Pythagorean triple”, §Special cases",
    url="https://en.wikipedia.org/wiki/Pythagorean_triple",
    quote="There exist infinitely many Pythagorean triples in which the two legs differ by exactly one. For example, 20² + 21² = 29²",
)
_TABLET = Source(
    cite="Wikipedia, “YBC 7289”, §Content",
    url="https://en.wikipedia.org/wiki/YBC_7289",
    quote="The second of the two numbers is 42;25,35 = 30547/720 ≈ 42.426. This number is the result of multiplying 30 by the given "
    "approximation to the square root of two, and approximates 30√2, the length of the diagonal of a square of side length 30.",
)
_COSINES = Source(
    cite="Wikipedia, “Law of cosines”, §Use in solving triangles",
    url="https://en.wikipedia.org/wiki/Law_of_cosines",
    quote="the third side of a triangle if two sides and the angle between them is known: c = √(a² + b² − 2ab cos γ)",
)


def _setting(**changed: float | str) -> dict[str, float | str]:
    return {"a_cm": 30.0, "b_cm": 40.0, "angle_deg": 90.0, "shape": "square", "turn_deg": 180.0} | changed


def _areas_together() -> float:
    shown = engine.figures(engine.Setup(shape="triangle"))
    return shown.area_a_cm2 + shown.area_b_cm2


def _poured(setup: engine.Setup) -> engine.Water:
    """Half a turn from the start, and twelve seconds' wait."""
    shown = engine.figures(setup)
    return engine.pour(setup, 180.0, (shown.a_l, shown.b_l, 0.0), 12.0)


def _left_over() -> float:
    water = _poured(engine.Setup(shape="strip"))
    return water.a_l + water.b_l


CASES: tuple[Case, ...] = (
    Case(
        key="triple",
        unit="cm",
        expected=lambda: 29.0,
        measured=lambda: engine.figures(engine.Setup(20.0, 21.0)).c_cm,
        tolerance=1e-12,
        sources=(_THEOREM, _TRIPLE),
        setting=_setting(a_cm=20.0, b_cm=21.0),
    ),
    Case(
        key="tablet",
        unit="cm",
        # 42;25,35 in sixtieths, as the scribe wrote it.
        expected=lambda: 42 + 25 / 60 + 35 / 3600,
        measured=lambda: engine.figures(engine.Setup(30.0, 30.0)).c_cm,
        # The scribe's last place is a 3600th; the true diagonal lies 0.000018 above his number.
        tolerance=1e-6,
        sources=(_TABLET,),
        setting=_setting(b_cm=30.0),
    ),
    Case(
        key="acute",
        unit="cm",
        # cos 60° = 1/2: 900 + 1600 − 1200.
        expected=lambda: math.sqrt(1300),
        measured=lambda: engine.figures(engine.Setup(angle_deg=60.0)).c_cm,
        tolerance=1e-12,
        sources=(_COSINES,),
        setting=_setting(angle_deg=60.0),
    ),
    Case(
        key="triangles",
        unit="cm²",
        expected=lambda: math.sqrt(3) / 4 * 50**2,
        measured=_areas_together,
        tolerance=1e-12,
        sources=(_SIMILAR, _EQUILATERAL),
        setting=_setting(shape="triangle"),
    ),
    Case(
        key="poured",
        unit="L",
        # 50 cm by 50 cm by 3 cm.
        expected=lambda: 50 * 50 * 3 / 1000,
        measured=lambda: _poured(engine.Setup()).c_l,
        tolerance=1e-9,
        sources=(_THEOREM,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="strips",
        unit="L",
        # Strips 20 cm high and 3 cm deep: 30 + 40 − 50 cm of them too many.
        expected=lambda: (30 + 40 - 50) * 20 * 3 / 1000,
        measured=_left_over,
        tolerance=1e-9,
        sources=(_SIMILAR,),
        derived=True,
        setting=_setting(shape="strip"),
    ),
)
