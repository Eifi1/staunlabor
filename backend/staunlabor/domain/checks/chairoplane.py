"""The swing ride, checked: the plain conical pendulum against Wikipedia's period; two real rides against Ann-Marie Pendrill's table; one
ride timed by hand against the load an accelerometer read on it; a turn worked from her equation; and two riders of different weight.

Pendrill's paper is read in the author's copy at tivoli.fysik.org (*Physics Education* 51, 015014, 2016). Her table's angles and times
are worked out from the measured load, so the two table cases hold the engine to her reckoning; the timed ride holds it to two
measurements. What is measured is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import swing_ride as engine

_PAPER = "Pendrill, Rotating swings - a theme with variations (author's copy; Physics Education 51, 015014, 2016)"
_PAPER_URL = "https://tivoli.fysik.org/fileadmin/tivolifysik/Liseberg/waveswinger/chainflyer_rev.pdf"

_CONE = Source(
    cite="Wikipedia, Conical pendulum",
    url="https://en.wikipedia.org/wiki/Conical_pendulum",
    quote="the time required for the bob to travel one revolution is … t = 2π √(L cos θ / g)",
)
_TABLE = Source(
    cite=f"{_PAPER}, table 1",
    url=_PAPER_URL,
    quote="Himmelskibet … Slänggungan … Diameter at rest, Dr (m) 14 … 10; Chain length, L (m) 8 … 5.5; G - ”g-factor” 1.67 … 1.54; "
    "θ = arccos(1/G) (°) 53 … 50; T (s) 6.3 … 5.6",
)
_TIMED = Source(
    cite=f"{_PAPER}, section 4",
    url=_PAPER_URL,
    quote="The time to complete one full turn can be measured relatively easily from the ground for the wave swinger, where a person "
    "wearing e.g. a brightly coloured jacket can be easily recognized. A rotation period of T = 5.5 s was obtained in this way.",
)
_PERIOD = Source(
    cite=f"{_PAPER}, equation 2",
    url=_PAPER_URL,
    quote="From the relation ac = r (2π/T)² we then get an expression for the period T. T = 2π √(r/ac) = 2π √((Dr/2 + L sin θ)/(g tan θ))",
)
_SAME = Source(
    cite="Bagge and Pendrill, Classical physics experiments in the amusement park, Physics Education 37, 507 (2002)",
    url="https://physics.gu.se/LISEBERG/L/physed_nov.pdf",
    quote="To their surprise they find that all swings (at the same radius) hang at the same angle, independent of the load.",
)

#: 8 m of chain hooked on at the axis itself, made to turn in the time that Wikipedia's formula gives for 45 degrees.
_CONE_S = 2 * math.pi * math.sqrt(8 * math.cos(math.pi / 4) / 9.80665)
_PENDULUM = engine.Setup(turns_min=60 / _CONE_S, arm_m=0.0, chain_m=8.0)
_COPENHAGEN = engine.Setup(turns_min=60 / 6.3, arm_m=7.0, chain_m=8.0)
_GOTHENBURG = engine.Setup(turns_min=60 / 5.6, arm_m=5.0, chain_m=5.5)
_BY_HAND = engine.Setup(turns_min=60 / 5.5, arm_m=5.0, chain_m=5.5)
#: 3 m of arm and 5 m of chain at 30 degrees: the seat runs 3 + 2.5 = 5.5 m from the axis, and tan 30° is 1/√3.
_TURN_S = 2 * math.pi * math.sqrt(5.5 * math.sqrt(3) / 9.80665)
_TURN = engine.Setup(turns_min=60 / _TURN_S, arm_m=3.0, chain_m=5.0)
_TWO = engine.Setup(child_kg=20.0, adult_kg=100.0)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {
        "turns_min": s.turns_min,
        "arm_m": s.arm_m,
        "chain_m": s.chain_m,
        "child_kg": s.child_kg,
        "adult_kg": s.adult_kg,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="pendulum",
        unit="°",
        expected=lambda: 45.0,
        measured=lambda: engine.figures(_PENDULUM).angle_deg,
        tolerance=1e-9,
        sources=(_CONE,),
        setting=_setting(_PENDULUM),
    ),
    Case(
        key="copenhagen",
        unit="°",
        # The table's angle; its time is given to 0.1 s, which is some 0.6° here, and the angle to a whole degree.
        expected=lambda: 53.0,
        measured=lambda: engine.figures(_COPENHAGEN).angle_deg,
        tolerance=0.02,
        sources=(_TABLE,),
        setting=_setting(_COPENHAGEN),
    ),
    Case(
        key="gothenburg",
        unit="°",
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_GOTHENBURG).angle_deg,
        tolerance=0.02,
        sources=(_TABLE,),
        setting=_setting(_GOTHENBURG),
    ),
    Case(
        key="timed",
        unit="g",
        # The accelerometer's 1.54 against the 5.5 s of the stopwatch: 1.588, two measurements on separate rides.
        expected=lambda: 1.54,
        measured=lambda: engine.figures(_BY_HAND).felt_g,
        tolerance=0.04,
        sources=(_TIMED, _TABLE),
        setting=_setting(_BY_HAND),
    ),
    Case(
        key="turn",
        unit="°",
        # 6.19 s for a turn at 30°: put in as the rate, the engine has to come back to the angle.
        expected=lambda: 30.0,
        measured=lambda: engine.figures(_TURN).angle_deg,
        tolerance=1e-9,
        sources=(_PERIOD,),
        derived=True,
        setting=_setting(_TURN),
    ),
    Case(
        key="riders",
        unit="",
        # Five times the mass: if the angle is the same, the chain pulls five times as hard.
        expected=lambda: 100.0 / 20.0,
        measured=lambda: engine.figures(_TWO).adult_pull_n / engine.figures(_TWO).child_pull_n,
        tolerance=1e-9,
        sources=(_SAME, _CONE),
        derived=True,
        setting=_setting(_TWO),
    ),
)
