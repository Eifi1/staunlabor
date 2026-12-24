"""The well that flows by itself, checked: a well's cone against a worked exercise of the US Geological Survey's; twice
the take, twice the lowering, as its course book says of such a layer; what comes in over the hill's line against what
is taken (derived, from the image well); what the well gives by itself with the neighbour's open too (derived, Thiem's
formula for both, set right in turns); the take at which the neighbour's runs dry (derived); and the water's years on
its way (derived, from Darcy's law and the share of pores).

The task named Wikipedia's articles only. The course book, Open-File Report 90-183, was read as a scan with a text layer
and its exercise looked at as a picture: point T lies one square of 500 ft across and one up from the well.

There is no time loop: the page draws the browser port (``simulate/wellwater.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' formulas worked by hand here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import artesian_well as engine

_OFR = (
    "O. L. Franke, T. E. Reilly, R. J. Haefner, D. L. Simmons, “Study Guide for a Beginning Course in Ground-Water "
    "Hydrology: Part I – Course Participants”, U.S. Geological Survey Open-File Report 90-183 (1990)"
)
_URL_OFR = "https://pubs.usgs.gov/of/1990/ofr90-183/pdf/ofr_90-183_e.pdf"

_EXERCISE = Source(
    cite=_OFR + ", exercise 4-4, pp. 151–152",
    url=_URL_OFR,
    quote="This form of the Thiem equation gives the drawdown, s1, at any radial distance, r1, from the pumping well. … "
    "Assume that there is no drawdown at a distance, re, of 5,000 ft, for a well pumping at 9,090 ft3/d. The "
    "transmissivity of the aquifer is 1,000 ft2/d. … The drawdown at reference point T is 2.84 ft.",
)
_LINEAR = Source(
    cite=_OFR + ", exercise 4-2, p. 142",
    url=_URL_OFR,
    quote="For example, in a linear system, doubling the pumping rate of a given well in steady-state conditions, "
    "doubles the drawdown at every point in the neighborhood of that well.",
)
_SUM = Source(
    cite=_OFR + ", note 4-5, p. 150",
    url=_URL_OFR,
    quote="The theory of superposition states that, for linear systems, the solution to a problem involving multiple "
    "inputs (or stresses) is equal to the sum of the solutions for each individual input or stress.",
)
_IMAGE = Source(
    cite="NPTEL, module 3, “Well Hydraulics”, lecture 21, Well near a stream",
    url="https://archive.nptel.ac.in/content/storage2/courses/105103026/module3/lec21/2.html",
    quote="In this case, the actual drawdown at the stream boundary will be zero as stream is considered as an infinite "
    "source. In order to maintain zero drawdown, an imaginary recharge well is considered at a distance equal to the "
    "distance between the pumping well and the stream boundary.",
)
_THIEM = Source(
    cite="Wikipedia, “Aquifer test”, §Steady-state Thiem solution",
    url="https://en.wikipedia.org/wiki/Aquifer_test",
    quote="In this expression h0 is the background hydraulic head, h0-h is the drawdown at the radial distance r from "
    "the pumping well, Q is the discharge rate of the pumping well (at the origin), T is the transmissivity, and R is "
    "the radius of influence, or the distance at which the head is still h0.",
)
_FLOWING = Source(
    cite="Wikipedia, “Potentiometric surface”",
    url="https://en.wikipedia.org/wiki/Potentiometric_surface",
    quote="If the potentiometric surface lies above the ground surface, a flowing artesian well results.",
)
_PORES = Source(
    cite="Wikipedia, “Darcy's law”, §Description",
    url="https://en.wikipedia.org/wiki/Darcy%27s_law",
    quote="Notice that the quantity q, often referred to as the Darcy flux or Darcy velocity, is not the velocity at "
    "which the fluid is travelling through the pores. … The flow velocity (u) is related to the flux (q) by the "
    "porosity (φ) with the following equation: q = φ u.",
)

#: The exercise in metres and seconds: a foot, a day, and point T one square across and one up.
_FOOT = 0.3048
_DAY = 86_400.0
_T_FOOT = 500 * math.sqrt(2)

#: The page's land, written out again by hand: 20 m of sand at 0.0001 m/s, the head 60 m at the hill and falling 2 m a
#: kilometre, the wells of 15 cm at 5 and 6.75 km, the ground there 30 m and 48 + 18 cos(250°) m.
_T = 1e-4 * 20
_R = 0.15
_MINE, _NEXT = 5000.0, 6750.0
_SPARE_MINE = 60 - 0.002 * _MINE - 30
_SPARE_NEXT = 60 - 0.002 * _NEXT - (48 + 18 * math.cos(math.radians(250)))


def _setting(place: float = 5.0, take: float = 10.0) -> dict[str, float | str]:
    return {"place_km": place, "take_l_s": take, "sand_m_s": 1e-4}


def _doubled() -> float:
    """How many times as far the head at the reader's well falls from its natural height at twice the take."""
    once, twice = (engine.figures(engine.Setup(6.5, take)) for take in (20.0, 40.0))
    return (twice.natural_m - twice.level_m) / (once.natural_m - once.level_m)


def _over_the_line() -> float:
    """The flow in over the hill's line that a well 5 km from it causes, l/s: Darcy's law with the head's fall over the
    first metre, summed along the whole line in equal angles as seen from the well."""
    well, near, steps = 5000.0, 1.0, 400
    total = 0.0
    for k in range(steps):
        angle = math.pi * ((k + 0.5) / steps - 0.5)
        along = well * math.tan(angle)
        piece = well / math.cos(angle) ** 2 * math.pi / steps
        image, real = math.hypot(well + near, along), math.hypot(well - near, along)
        total += _T * engine.drawdown_m(0.010, _T, image, real) / near * piece
    return total * 1000


def _both_by_hand() -> float:
    """The two open wells set right in turns: each gives what holds its head at its mouth beside the other's cone."""
    per = 1 / (2 * math.pi * _T)
    mutual = per * math.log((_MINE + _NEXT) / (_NEXT - _MINE))
    mine = beside = 0.0
    for _ in range(60):
        mine = (_SPARE_MINE - mutual * beside) / (per * math.log(2 * _MINE / _R))
        beside = (_SPARE_NEXT - mutual * mine) / (per * math.log(2 * _NEXT / _R))
    return mine * 1000


def _dry_take() -> float:
    """The least take at which the neighbour's well gives nothing any more, halved in on, l/s."""
    low, high = 0.0, 60.0
    for _ in range(60):
        middle = (low + high) / 2
        if engine.figures(engine.Setup(take_l_s=middle)).neighbour_l_s > 0:
            low = middle
        else:
            high = middle
    return high


CASES: tuple[Case, ...] = (
    Case(
        key="exercise",
        unit="m",
        # 2.84 ft, a foot being 0.3048 m.
        expected=lambda: 2.84 * _FOOT,
        measured=lambda: engine.drawdown_m(
            9090 * _FOOT**3 / _DAY, 1000 * _FOOT**2 / _DAY, 5000 * _FOOT, _T_FOOT * _FOOT
        ),
        # The formula gives 2.830 ft: the source's 2.84 is 0.4 % more, a rounding of its worksheet's.
        tolerance=0.005,
        sources=(_EXERCISE,),
        setting=_setting(),
    ),
    Case(
        key="double",
        unit="",
        expected=lambda: 2.0,
        measured=_doubled,
        # Twice the same product; at both takes the neighbour's well is dry.
        tolerance=1e-12,
        sources=(_LINEAR,),
        setting=_setting(6.5, 40.0),
    ),
    Case(
        key="hill",
        unit="l/s",
        # All that is taken comes in over the hill's line.
        expected=lambda: 10.0,
        measured=_over_the_line,
        # The fall over a metre stands for the slope: (1 m / 5000 m)², 4·10⁻⁸.
        tolerance=1e-6,
        sources=(_IMAGE, _THIEM),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="free",
        unit="l/s",
        # 22.4 l/s by itself, with the neighbour's 1.4.
        expected=_both_by_hand,
        measured=lambda: engine.figures(engine.Setup()).free_l_s,
        # Each turn leaves 4 % of the error.
        tolerance=1e-10,
        sources=(_FLOWING, _THIEM, _SUM, _IMAGE),
        derived=True,
        setting=_setting(5.0, 22.0),
    ),
    Case(
        key="neighbour",
        unit="l/s",
        # 4.66 m of head to spare, 2πT and ln(11.75/1.75): 30.7 l/s.
        expected=lambda: 1000 * 2 * math.pi * _T * _SPARE_NEXT / math.log((_NEXT + _MINE) / (_NEXT - _MINE)),
        measured=_dry_take,
        # Halved in on to the last bits.
        tolerance=1e-10,
        sources=(_THIEM, _IMAGE, _SUM),
        derived=True,
        setting=_setting(5.0, 30.8),
    ),
    Case(
        key="years",
        unit="a",
        # 5000 m · 0.25 / (0.0001 m/s · 0.002) = 6.25·10⁹ s, 198 years of 365.25 days.
        expected=lambda: 5000 * 0.25 / (1e-4 * 0.002) / (365.25 * _DAY),
        measured=lambda: engine.figures(engine.Setup()).years,
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_PORES,),
        derived=True,
        setting=_setting(),
    ),
)
