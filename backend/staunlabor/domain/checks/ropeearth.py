"""One more metre of rope round the Earth, checked: the gap under a rope a metre longer, and the rope a gap of a metre asks for, against
Wikipedia; the belt with six metres more, pulled up at one point, against IBM Research's puzzle; a football, reckoned from its girth
(derived); a millimetre more, from another author's 0.75 mm for a metre of height (derived); and the metre pulled up at one point, by halving
the angle instead of Newton's rule (derived).

Checked is what the page shows: the engine's :func:`figures`. The expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rope_around_earth as engine

_GIRDLE = "https://en.wikipedia.org/wiki/String_girdling_Earth"
_BELT = "https://research.ibm.com/haifa/ponderthis/solutions/May1998.html"

_GAP = Source(
    cite="Wikipedia, “String girdling Earth”, §Solution",
    url=_GIRDLE,
    quote="The answer is that a cat will easily pass through the gap, the size of which will be 1/2π metres or about 16 cm.",
)
_LONGER = Source(
    cite="Wikipedia, “String girdling Earth”, §Solution",
    url=_GIRDLE,
    quote="As the string must be raised all along the entire 40,000 km circumference, one might expect several kilometres of additional "
    "string. Surprisingly, the answer is 2π m or around 6.3 m.",
)
_FOOTBALL = Source(
    cite="The IFAB, Laws of the Game, Law 2, The Ball",
    url="https://www.theifab.com/laws/latest/the-ball/",
    quote="of a circumference of between 68 cm (27 ins) and 70 cm (28 ins)",
)
_PUZZLE = Source(
    cite="IBM Research, “Ponder This”, May 1998, assumptions",
    url=_BELT,
    quote="The radius of the Earth denoted r, is 6,400 km. The additional belt length, denoted d is 6 meters, or .006 kilometers.",
)
_ANSWER = Source(
    cite="IBM Research, “Ponder This”, May 1998, solution",
    url=_BELT,
    quote="and some simple algebra to compute h = 402 meters.",
)
_TANGENT = Source(
    cite="Colin Wright, “The Other Rope Around The Earth”, 15 January 2019",
    url="https://www.solipsys.co.uk/new/TheOtherRopeAroundTheEarth.html",
    quote="That means that the tangent on each side must be 3 metres longer than the arc length, so we have this equation: R tan(θ) − Rθ = 3",
)
_THIN = Source(
    cite="“Around the Earth”, sigh.github.io/puzzles, §Pulled rope",
    url="https://sigh.github.io/puzzles/around-the-earth",
    quote="Adding 0.75 mm is sufficient to lift the rope up 1m!",
)


def _setting(**changed: float | str) -> dict[str, float | str]:
    return {"ball": "earth", "extra_m": 1.0, "lift": "even"} | changed


def _by_halving(radius: float, extra: float) -> float:
    """The highest point, m: the angle whose tangent is longer than its arc by half the added rope, found by halving."""
    least, most = 0.0, 1.0
    for _ in range(100):
        middle = (least + most) / 2
        if 2 * radius * (math.tan(middle) - middle) < extra:
            least = middle
        else:
            most = middle
    return radius * (1 / math.cos(least) - 1)


CASES: tuple[Case, ...] = (
    Case(
        key="cat",
        unit="cm",
        expected=lambda: 100 / (2 * math.pi),
        measured=lambda: 100 * engine.figures(engine.Setup()).height_m,
        tolerance=1e-12,
        sources=(_GAP,),
        setting=_setting(),
    ),
    Case(
        key="metre",
        unit="m",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(engine.Setup(extra_m=6.283)).height_m,
        # The slider's 6.283 m for 2π m.
        tolerance=1e-4,
        sources=(_LONGER,),
        setting=_setting(extra_m=6.283),
    ),
    Case(
        key="belt",
        unit="m",
        expected=lambda: 402.0,
        measured=lambda: engine.figures(engine.Setup(extra_m=6.0, lift="point")).height_m,
        # The puzzle takes the radius as 6400 km and gives whole metres; the page's Earth has 6378 km.
        tolerance=5e-3,
        sources=(_PUZZLE, _ANSWER),
        setting=_setting(extra_m=6.0, lift="point"),
    ),
    Case(
        key="football",
        unit="cm",
        # A girth of 169 cm less one of 69 cm, each as a radius.
        expected=lambda: 169 / (2 * math.pi) - 69 / (2 * math.pi),
        measured=lambda: 100 * engine.figures(engine.Setup("football")).height_m,
        tolerance=1e-12,
        sources=(_FOOTBALL, _GAP),
        derived=True,
        setting=_setting(ball="football"),
    ),
    Case(
        key="millimetre",
        unit="m",
        # The height goes with the added rope to the power 2/3.
        expected=lambda: (1 / 0.75) ** (2 / 3),
        measured=lambda: engine.figures(engine.Setup(extra_m=0.001, lift="point")).height_m,
        # The source gives its 0.75 mm to two digits: up to 0.7 % of rope, 0.45 % of height.
        tolerance=5e-3,
        sources=(_THIN,),
        derived=True,
        setting=_setting(extra_m=0.001, lift="point"),
    ),
    Case(
        key="tent",
        unit="m",
        expected=lambda: _by_halving(6_378_137.0, 1.0),
        measured=lambda: engine.figures(engine.Setup(lift="point")).height_m,
        # Tangent less arc is a difference of nearly equal numbers and keeps some ten digits.
        tolerance=1e-9,
        sources=(_TANGENT,),
        derived=True,
        setting=_setting(lift="point"),
    ),
)
