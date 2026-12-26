"""Rolling, not sliding, checked: how far the cage gets in one turn of the shaft, how often a ball rolls over the rings, how many
balls pass a spot of the standing ring (a test rig's list), the cage of a hub that turns round its axle, what the most heavily loaded
of nine balls carries (NASA's equations), and how long the wheel coasts (derived).

The rig's list gives multiples of the shaft's speed to four or five digits for a ball of 0.3126 inches; the page sets it as 7.94 mm.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ball_bearing as engine

_RIG = Source(
    cite="Case Western Reserve University, Bearing Data Center, “Bearing Information”",
    url="https://engineering.case.edu/bearingdatacenter/bearing-information",
    quote="Drive end bearing: 6205-2RS JEM SKF, deep groove ball bearing. Size: (inches) Inside Diameter 0.9843, Outside Diameter 2.0472, "
    "Thickness 0.5906, Ball Diameter 0.3126, Pitch Diameter 1.537. Defect frequencies: (multiple of running speed in Hz) "
    "Inner Ring 5.4152, Outer Ring 3.5848, Cage Train 0.39828, Rolling Element 4.7135",
)
_HAMROCK = "B. J. Hamrock, W. J. Anderson, Rolling-Element Bearings, NASA Reference Publication 1105 (1983)"
_HAMROCK_URL = "https://ntrs.nasa.gov/api/citations/19830018943/downloads/19830018943.pdf"
_TURNING = Source(
    cite=f"{_HAMROCK}, p. 15, equation (31) for β = 0",
    url=_HAMROCK_URL,
    quote="For a cylindrical roller bearing, β = 0° and equations (31), (32), (34), and (35) become, if d is roller diameter, "
    "ω_c = ½[ω_i(1 − d/d_e) + ω_o(1 + d/d_e)]",
)
_LOADS = Source(
    cite="F. B. Oswald, E. V. Zaretsky, J. V. Poplawski, Effect of Internal Clearance on Load Distribution and Life of Radially Loaded "
    "Ball and Roller Bearings, NASA/TM—2012-217115, equations (8a) to (9) and table I",
    url="https://ntrs.nasa.gov/api/citations/20120008398/downloads/20120008398.pdf",
    quote="P_r = P_1[1 + 2(cos β)^(5/2) + 2(cos 2β)^(5/2) + … + 2(cos nβ)^(5/2)] (8a) P_r = P_1Q (8b) … Table I: number of balls 9, "
    "ball angle 40°, value of n 2, load distribution factor Q 2.052, Stribeck number 4.39",
)
_FRICTION = Source(
    cite=f"{_HAMROCK}, p. 27",
    url=_HAMROCK_URL,
    quote="As a rough but useful guide, we can use the friction coefficients given by Palmgren (1959). … Single-row, deep-groove ball "
    "0.0015 … All of these friction coefficients are referenced to the bearing bore.",
)

_START = engine.Bearing()
_HUB = engine.Bearing(driven="outer", ball_mm=10.0)
_HEAVY = engine.Bearing(mass_kg=200.0)
_FAST = engine.Bearing(turns_min=600.0)


def _coasting() -> float:
    """The disc's angular momentum over the friction's moment, both written out for 100 kg."""
    momentum = 0.5 * 100 * 0.2**2 * (2 * math.pi * 10)
    return momentum / (0.0015 * 100 * 9.81 * 0.0125)


CASES: tuple[Case, ...] = (
    Case(
        key="cage",
        unit="",
        expected=lambda: 0.39828,
        measured=lambda: engine.figures(_START).cage_ratio,
        # The list's last digit and the ball rounded to 7.94 mm.
        tolerance=2e-4,
        sources=(_RIG,),
        setting=dict(asdict(_START)),
    ),
    Case(
        key="spin",
        unit="",
        expected=lambda: 4.7135,
        # In one turn about itself a spot on the ball meets both rings.
        measured=lambda: 2 * engine.figures(_START).ball_ratio,
        tolerance=2e-4,
        sources=(_RIG,),
        setting=dict(asdict(_START)),
    ),
    Case(
        key="passes",
        unit="1/s",
        # Ten turns a second.
        expected=lambda: 10 * 3.5848,
        measured=lambda: engine.figures(_FAST).passes_hz,
        tolerance=2e-4,
        sources=(_RIG,),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="hub",
        unit="",
        expected=lambda: 0.5 * (1 + 10 / (1.537 * 25.4)),
        measured=lambda: engine.figures(_HUB).cage_ratio,
        tolerance=1e-9,
        sources=(_TURNING,),
        setting=dict(asdict(_HUB)),
    ),
    Case(
        key="heaviest",
        unit="N",
        expected=lambda: 200 * 9.81 / 2.052,
        measured=lambda: engine.figures(_HEAVY).heaviest_n,
        # The table gives four digits.
        tolerance=5e-4,
        sources=(_LOADS,),
        setting=dict(asdict(_HEAVY)),
    ),
    Case(
        key="coast",
        unit="s",
        expected=_coasting,
        measured=lambda: engine.figures(_FAST).rolling_s,
        tolerance=1e-6,
        sources=(_FRICTION,),
        setting=dict(asdict(_FAST)),
        derived=True,
    ),
)
