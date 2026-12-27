"""The river that sorts its stones, checked: the largest stone a flood rolls and a grain's fall (Wikipedia, "Sediment transport"), the
first kilometre's loss and the ball in the cube (Domokos and others 2014), where the page's stone comes to lie, and where sand stops
floating.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import river_sorting as engine

_WIKI = "https://en.wikipedia.org/wiki/Sediment_transport"
_BED = Source(
    cite="Wikipedia, “Sediment transport”, §Initiation of motion",
    url=_WIKI,
    quote="hS = R D τ_c* This final expression shows the product of the channel depth and slope is equal to the Shield's criterion times the "
    "submerged specific gravity of the particles times the particle diameter.",
)
_MEYER_PETER = Source(
    cite="Wikipedia, “Sediment transport”, §Meyer-Peter Müller and derivatives",
    url=_WIKI,
    quote="Their experimentally determined value for τ*_c is 0.047, and is the third commonly used value for this (in addition to Parker's "
    "0.03 and Shields' 0.06).",
)
_FALL = Source(
    cite="Wikipedia, “Sediment transport”, §Settling velocity (Ferguson and Church)",
    url=_WIKI,
    quote="From these parameters, the fall velocity is given by the expression: w_s = 16.17 D² / (1.8·10⁻⁵ + (12.1275 D³)^(0.5))",
)
_ROUSE = Source(
    cite="Wikipedia, “Sediment transport”, §Rouse number",
    url=_WIKI,
    quote="P = w_s / (κ u_∗) … The upwards velocity on the grain is given as a product of the von Kármán constant, κ = 0.4, and the shear "
    "velocity, u_∗. … Bed load >2.5, <7.5 … Suspended load: 50% Suspended >1.2, <2.5",
)
_ROUND = "Domokos G., Jerolmack D. J., Sipos A. Á., Török Á. (2014), How River Rocks Round, PLoS ONE 9(2), e88657"
_ROUND_URL = "https://doi.org/10.1371/journal.pone.0088657"
_START = {"stone_mm": 200.0, "wear_per_km": 0.01, "depth_m": 2.0, "km": 0.0}


def _end_km() -> float:
    """By hand: ``ln D`` of the stone and of what the river rolls, two straight lines over the kilometres, set equal."""
    ball = math.log(6 / math.pi) / 0.03
    largest = 1000 * 2 * 0.03 / (1.65 * 0.047)
    return (math.log(largest / 200) - 0.01 * ball) / (1 / 35 - 0.01)


def _sand_km() -> float:
    """By hand: the slope at which ``√(g·h·S)`` is the grain's fall speed."""
    fall = 1.65 * 9.81 * 1e-6 / (18e-6 + math.sqrt(0.75 * 1.65 * 9.81 * 1e-9))
    return 35 * math.log(0.03 / (fall**2 / (9.81 * 2)))


CASES: tuple[Case, ...] = (
    Case(
        key="largest",
        unit="mm",
        expected=lambda: 1000 * 2 * 0.03 / (1.65 * 0.047),
        measured=lambda: engine.carried_mm(0, 2),
        tolerance=1e-9,
        sources=(_BED, _MEYER_PETER),
        setting=_START,
    ),
    Case(
        key="fall",
        unit="cm/s",
        # The source takes 9.8 m/s² for the page's 9.81.
        expected=lambda: 100 * 16.17e-6 / (1.8e-5 + math.sqrt(12.1275e-9)),
        measured=lambda: 100 * engine.fall_ms(1.0),
        tolerance=1e-3,
        sources=(_FALL,),
        setting={**_START, "stone_mm": 1.0},
    ),
    Case(
        key="first_km",
        unit="%",
        # "x ~ 1 km" is a rounded figure: the exact way for a tenth is 1.17 km.
        expected=lambda: 10.0,
        measured=lambda: 100 * (1 - engine.at(engine.Setup(wear_per_km=0.03), 1.0).left),
        tolerance=0.15,
        sources=(
            Source(
                cite=_ROUND,
                url=_ROUND_URL,
                quote="we can constrain the minimum volume loss ΔV in Phase I as ΔV>0.1V0; the precise volume ratio depends on initial pebble "
                "shape. Using this value and an upper estimate of α = 0.03 yields a minimal length for Phase I abrasion along the river, "
                "x∼1 km.",
            ),
        ),
        setting={**_START, "wear_per_km": 0.03, "km": 1.0},
    ),
    Case(
        key="ball",
        unit="%",
        # The place is given to a tenth of a kilometre.
        expected=lambda: 100 * math.pi / 6,
        measured=lambda: 100 * engine.at(engine.Setup(), 21.6).left,
        tolerance=2e-3,
        sources=(
            Source(
                cite=_ROUND,
                url=_ROUND_URL,
                quote="rounding of a cube to an inscribed sphere would reduce mass to π/6 of its original value while producing no change in "
                "measured axis lengths",
            ),
        ),
        setting={**_START, "km": 21.6},
    ),
    Case(
        key="end",
        unit="km",
        expected=_end_km,
        measured=lambda: engine.journey(engine.Setup()).end_km,
        tolerance=1e-9,
        sources=(
            _BED,
            _MEYER_PETER,
            Source(
                cite=_ROUND,
                url=_ROUND_URL,
                quote="Volume evolution – but not diameter – may be approximated by a single exponential function throughout the entire "
                "abrasion process.",
            ),
        ),
        setting={**_START, "km": 200.0},
        derived=True,
    ),
    Case(
        key="sand",
        unit="km",
        expected=_sand_km,
        measured=lambda: engine.journey(engine.Setup(stone_mm=1.0)).rolls_km,
        tolerance=1e-9,
        sources=(_ROUSE, _FALL),
        setting={**_START, "stone_mm": 1.0, "km": 100.0},
        derived=True,
    ),
)
