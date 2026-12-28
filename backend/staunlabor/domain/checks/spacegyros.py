"""Four gyros turn a space station, checked: what the four hold together, what one of them turns the station with, and the
attitude the station flew in against the balance of its masses (all sourced); gravity's torque on the tilted station, a turn
without gravity, and that a turn by half a circle gives back what it took (derived)."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import control_moment_gyros as engine

_POWER = "https://ntrs.nasa.gov/api/citations/20030038806/downloads/20030038806.pdf"
_POWER_CITE = (
    "C. M. Roithmayr and others, “Dynamics and Control of Attitude, Power, and Momentum …”, NASA/TP-2003-212178"
)
_LESSONS = "https://ntrs.nasa.gov/api/citations/20100021932/downloads/20100021932.pdf"
_FLIGHT = "https://ntrs.nasa.gov/api/citations/20080012664/downloads/20080012664.pdf"
_FLIGHT_CITE = (
    "N. Bedrossian and others, “Zero Propellant Maneuver Flight Results for 180° ISS Rotation”, NASA/CP-2007-214158"
)

_FOUR = Source(
    cite=f"{_POWER_CITE}, § 4.1",
    url=_POWER,
    quote="Each CMG possesses 4,745 N-m-s (3,500 ft-lbf-s) of momentum, therefore the magnitude of the resultant momentum of "
    "4 CMGs is limited to 18,981 N-m-s (14,000 ft-lbf-s).",
)
_GYRO = Source(
    cite="C. Gurrisi and others, “Space Station Control Moment Gyroscope Lessons Learned”, NASA/CP-2010-216272, abstract",
    url=_LESSONS,
    quote="These CMGs with a life expectancy of approximately 10 years contain a flywheel spinning at 691 rad/s (6600 rpm) and "
    "can produce an output torque of 258 Nm (190 ft-lbf)",
)
_HOLDS = Source(
    cite="C. Gurrisi and others, “Space Station Control Moment Gyroscope Lessons Learned”, NASA/CP-2010-216272, abstract",
    url=_LESSONS,
    quote="Four 4760 Nms (3510 ft-lbf-s) Double Gimbal Control Moment Gyroscopes (DGCMG) with unlimited gimbal freedom about "
    "each axis were adopted by the International Space Station (ISS) Program",
)
_GIMBAL = Source(
    cite=f"{_POWER_CITE}, § 2.3",
    url=_POWER,
    quote="typical gimbal speeds are reported to be 3.5×10−3 rad/s (0.2 deg/s), with maximum gimbal speeds of 5.4×10−2 rad/s "
    "(3.1 deg/s)",
)
_ATTITUDE = Source(
    cite=f"{_FLIGHT_CITE}, § IV",
    url=_FLIGHT,
    quote="The initial and final LVLH attitude targets were [5 − 8.5 − 2] degrees and [− 175 − 8 − 2] degrees (YPR order and "
    "sequence) respectively.",
)
_MASSES = Source(
    cite=f"{_FLIGHT_CITE}, table 1",
    url=_FLIGHT,
    quote="Inertia [slug-ft^2] 19,886,842 2,530,940 3,039,659 / 2,530,940 27,966,826 -729,378 / 3,039,659 -729,378 40,507,299",
)
_GRADIENT = Source(
    cite=f"{_POWER_CITE}, § 2.3, on equation 2.77",
    url=_POWER,
    quote="One may regard M as the sum of two terms, the gravitational moment exerted on S, and all other contributions to M. "
    "Using an approximate expression for gravitational moment … and the vector w to represent the remaining contributions, "
    "Eqs. (2.76) can be rewritten as … + 3n² r̂ × I · r̂ …",
)
_ORBIT = Source(
    cite="S. Zhang and others, “Robust Tracking Guidance for Zero Propellant Maneuver”, arXiv:1706.03448, § 4",
    url="https://arxiv.org/abs/1706.03448",
    quote="The orbital rotation rate is n =1.1461×10-3 rad/s",
)

_LEANING = engine.Turn(angle_deg=45.0, minutes=30.0)
_STILL = engine.Turn(minutes=209.0, pull="off")
_PAGE = engine.Turn()
#: Table 1's moments of inertia, slug·ft², and a slug·ft² in kg·m²: written out again, not the engine's.
_X, _Y, _Z, _XZ, _METRIC = 19_886_842, 27_966_826, 40_507_299, 3_039_659, 1.3558179483


def _main_difference() -> float:
    """The difference of the two main moments of inertia in the plane of the turn: the roots of their quadratic, kg·m²."""
    return math.sqrt((_X + _Z) ** 2 - 4 * (_X * _Z - _XZ**2)) * _METRIC


CASES: tuple[Case, ...] = (
    Case(
        key="capacity",
        unit="N·m·s",
        expected=lambda: 18_981.0,
        measured=lambda: engine.course(_PAGE).capacity_nms,
        # The two NASA papers give a gyro 4745 and 4760 N·m·s.
        tolerance=0.005,
        sources=(_FOUR, _HOLDS),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="torque",
        unit="N·m",
        expected=lambda: 258.0,
        measured=lambda: engine.gyro_torque_nm(3.1),
        # 3.1 degrees a second is rounded.
        tolerance=0.005,
        sources=(_GYRO, _GIMBAL),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="balance",
        unit="°",
        expected=lambda: 8.5,
        measured=engine.equilibrium_deg,
        # The station's own balance reckons with the thin air's push too; before the turn it flew at 8.5 degrees, after it at 8.
        tolerance=0.05,
        sources=(_ATTITUDE, _MASSES),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="hold",
        unit="N·m",
        expected=lambda: 1.5 * 1.1461e-3**2 * _main_difference(),
        measured=lambda: engine.course(_LEANING).hold_nm,
        tolerance=1e-9,
        sources=(_GRADIENT, _MASSES, _ORBIT),
        setting=dict(asdict(_LEANING)),
        derived=True,
    ),
    Case(
        key="still",
        unit="N·m·s",
        expected=lambda: 2 * _Y * _METRIC * math.pi / (209 * 60),
        measured=lambda: engine.course(_STILL).most_nms,
        tolerance=1e-9,
        sources=(_MASSES,),
        setting=dict(asdict(_STILL)),
        derived=True,
    ),
    Case(
        key="back",
        unit="N·m·s",
        expected=lambda: 0.0,
        measured=lambda: engine.course(_PAGE).held_nms[-1],
        # Naught up to rounding: compared absolutely.
        tolerance=1e-6,
        sources=(_GRADIENT,),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
