"""The sail in one's own wind, checked: a flat sail takes back what the fan gave (the University of Maryland's
demonstration), a jet turned by 120° pushes with half its force and, measured, with 39 per cent (NACA, 1954); and the fan's
push, the share a sail must catch and the time for the first metre (derived).

The measured 39 per cent is where the page's share of kept speed comes from, so it is no test of the model but of its use. No source read has a
force measured on a classroom's cart with a sail. Expected values are the sources' readings or their formulas worked by
hand, the run in small steps.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fan_and_sail as engine

_FLAT = Source(
    cite="University of Maryland, Physics Lecture Demonstration Facility, “The Coyote Should Have Studied Physics: An "
    "Experiment With The Fan Cart” (6 March 2015)",
    url="https://lecdem.physics.umd.edu/question-of-the-week-archive/234-qotw-050-with-answer.html",
    quote="However, that same air strikes the sail such that its motion from left to right is changed to motion outward, "
    "parallel to the sail. Thus the sail experiences a force to the right that is equal in magnitude to the leftward "
    "reaction force on the fan.",
)
_SMALL = Source(
    cite=_FLAT.cite,
    url=_FLAT.url,
    quote="On the other hand, a sail so small that it failed to catch all of the air from the fan would not cancel all of "
    "the force on the propeller, so the cart would move to the left.",
)
_HALF = Source(
    cite="F. W. Steffen, H. G. Krull, C. C. Ciepluch, “Preliminary Investigation of Several Target-Type Thrust-Reversal "
    "Devices”, NACA RM E53L15b (1954)",
    url="https://ntrs.nasa.gov/citations/19930088074",
    quote="It is interesting to note that If no pressure loss occurred in turning, a 120° turn would produce 50-percent "
    "reversal.",
)
_MEASURED = Source(
    cite=_HALF.cite,
    url=_HALF.url,
    quote="A 1.5-diameter hemispherical deflector […] produced 39 percent reversal at a nozzle pressure ratio of 2.0 by "
    "turning the jet 120°.",
)
_COSINE = Source(
    cite="F. W. Steffen, J. G. McArdle, J. W. Coats, “Performance Characteristics of Hemispherical Target-Type Thrust "
    "Reversers”, NACA RM E55E18 (1955)",
    url="https://ntrs.nasa.gov/citations/19930088748",
    quote="Theoretically, the reverse-thrust ratio would be expected to vary as the cosine of the supplement of the turn "
    "angle from 0 to 100 percent",
)
_THRUST = Source(
    cite="NASA Glenn Research Center, “Propeller Thrust”",
    url="https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/propeller-thrust/",
    quote="The thrust (F) is equal to the mass flow rate (ṁ) times the difference in velocity (V).",
)
_CART = Source(
    cite="PASCO scientific, instruction sheet 012-05307E, “Fan Cart”, model ME-9485 (1993)",
    url="https://www.conatex.com/out/media/BLEN_1041569.pdf",
    quote="Approximate mass of fan cart including 4 alkaline batteries = 580g […] Approximate mass of sail = 225g.",
)

_PAGE = engine.Cart()
_IDEAL = engine.Cart(turn_deg=120.0, kept=1.0)
_CUP = engine.Cart(turn_deg=120.0)
_DOWN = engine.Cart(caught=0.0)


def _setting(cart: engine.Cart) -> dict[str, float | str]:
    return dict(asdict(cart))


def _fan_n() -> float:
    """``ρ·A·v²``: 1.2041 kg/m³ through a circle of 0.1 m radius at 3 m/s."""
    return 1.2041 * math.pi * 0.1**2 * 3.0**2


def _metre_s() -> float:
    """The cupped sail's first metre, stepped a millisecond at a time with the speed in each step's middle."""
    air, push = _fan_n() / 3.0, 0.39 * _fan_n() - 0.02
    step, seconds, speed, way = 1e-3, 0.0, 0.0, 0.0
    while True:
        middle = speed + step / 2 * (push - air * speed) / 0.805
        if way + middle * step >= 1:
            return seconds + (1 - way) / middle
        speed += step * (push - air * middle) / 0.805
        way += middle * step
        seconds += step


CASES: tuple[Case, ...] = (
    Case(
        key="flat",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_PAGE).sail_n / engine.figures(_PAGE).fan_n,
        tolerance=1e-9,
        sources=(_FLAT,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="half",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: 100 * engine.figures(_IDEAL).share,
        tolerance=1e-9,
        sources=(_HALF, _COSINE),
        setting=_setting(_IDEAL),
    ),
    Case(
        key="cup",
        unit="%",
        expected=lambda: 39.0,
        measured=lambda: 100 * engine.figures(_CUP).share,
        # Met by choice: the share of speed kept is 39 over 50.
        tolerance=1e-9,
        sources=(_MEASURED,),
        setting=_setting(_CUP),
    ),
    Case(
        key="fan",
        unit="N",
        expected=_fan_n,
        measured=lambda: -engine.figures(_DOWN).net_n,
        tolerance=1e-9,
        sources=(_THRUST,),
        derived=True,
        setting=_setting(_DOWN),
    ),
    Case(
        key="enough",
        unit="%",
        # The cup gives the caught air 1.39 times the fan's push: naught is left at one over that.
        expected=lambda: 100 / 1.39,
        measured=lambda: 100 * engine.figures(_CUP).enough,
        tolerance=1e-9,
        sources=(_SMALL, _MEASURED),
        derived=True,
        setting=_setting(_CUP),
    ),
    Case(
        key="metre",
        unit="s",
        expected=_metre_s,
        measured=lambda: engine.figures(_CUP).metre_s or 0.0,
        tolerance=1e-6,
        sources=(_CART, _THRUST, _MEASURED),
        derived=True,
        setting=_setting(_CUP),
    ),
)
