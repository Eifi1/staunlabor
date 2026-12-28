"""Four propellers, four motions, checked against the maker's speed of a hovering propeller, and against five results worked by hand from the
tabled drone: where a tilt, a climb and a turn end, how strong the controller's brake must be, and how fast two propellers alone set the drone
spinning. No source works those five out for this drone.

The expected values are the sources', or their numbers worked by hand, never the engine's. Read: M. Karahan's sections 2 and 3 and table 1; of
C. Luis and J. Le Ny chapter 2; of the "Agilicious" paper the passages on the motors; Wikipedia's "Quadcopter". The maker's own page on the
motors was not found; a shop's page carries its text, for the drone's first version.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quadcopter as engine

_MOTOR = Source(
    cite="Abt Electronics, “Parrot AR.Drone Motor Kit”, product text",
    url="https://www.abt.com/Parrot-AR.-Drone-Motor-Kit-PF070004AB/p/56516.html",
    quote="The motor has a power of 15 Watts and completes 28,000 revolutions per minute (RPM) when hovering. It corresponds to 3,300 RPM on "
    "the propeller.",
)
_TABLE = Source(
    cite="M. Karahan, “Fault Tolerant Super Twisting Sliding Mode Control of a Quadrotor UAV Using Control Allocation”, International Journal "
    "of Robotics and Control Systems 3 (2), 270 (2023), section 2 and table 1",
    url="https://arxiv.org/abs/2304.14350",
    quote="The forces produced by rotors and moments have been explained by (4) and (5) as: F_i = K_f Ω_i², M_i = K_m Ω_i² … Mass of the "
    "quadrotor 0.429 kg … Inertia for z-axes 4.80 x 10⁻³ kg·m² … Thrust factor 8.05 × 10⁻⁶ N/(rad/s)² … Torque factor 2.42 × 10⁻⁷ N·m/(rad/s)²",
)
_LAG = Source(
    cite="P. Foehn et al., “Agilicious: Open-source and open-hardware agile quadrotor for vision-based flight”, Science Robotics 7 (2022)",
    url="https://arxiv.org/abs/2307.06100",
    quote="the motor’s time constant of 39.1ms, which dictates the actuator bandwidth limitations",
)
_WIKI = Source(
    cite="Wikipedia, “Quadcopter”",
    url="https://en.wikipedia.org/wiki/Quadcopter",
    quote="Pitch and roll are controlled by varying the net centre of thrust, with yaw controlled by varying the net torque.",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: hover without a gust, and what the case changes."""
    hover: dict[str, float | str] = {
        "pitch_deg": 0.0,
        "roll_deg": 0.0,
        "turn_deg_s": 0.0,
        "climb_m_s2": 0.0,
        "brake": 10.0,
        "air": "calm",
    }
    return {**hover, **values}


def _swings() -> float:
    """The tilt's second swing to the right after the gust over its first, at the brake's edge."""
    flight = engine.run(engine.Setup(pitch_deg=0.0, brake=0.0391 * 64))
    first, second = ((3.2, 3.6), (3.9, 4.4))
    peak = [max(m.roll_deg for m in flight if since <= m.t <= until) for since, until in (first, second)]
    return peak[1] / peak[0]


CASES: tuple[Case, ...] = (
    Case(
        key="hover",
        unit="1/min",
        expected=lambda: 3300.0,
        measured=lambda: engine.craft().hover_rpm,
        # The source speaks of the first version, the table of the second with its indoor hull.
        tolerance=0.05,
        sources=(_MOTOR, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="flight",
        unit="m",
        expected=lambda: 9.81 * math.tan(math.radians(10)) * 1.0**2,
        measured=lambda: engine.outcome(engine.Setup(pitch_deg=10.0, air="calm")).away_m,
        # By hand the tilt is there at once; in the page it takes a moment, and overshoots.
        tolerance=0.01,
        sources=(_WIKI,),
        setting=_setting(pitch_deg=10.0),
        derived=True,
    ),
    Case(
        key="climb",
        unit="m",
        expected=lambda: 2.0 * 1.0**2,
        measured=lambda: engine.run(engine.Setup(pitch_deg=0.0, climb_m_s2=2.0, air="calm"))[-1].height_m,
        tolerance=1e-6,
        sources=(_WIKI,),
        setting=_setting(climb_m_s2=2.0),
        derived=True,
    ),
    Case(
        key="turn",
        unit="°",
        expected=lambda: 45.0 * 2.0,
        measured=lambda: engine.run(engine.Setup(pitch_deg=0.0, turn_deg_s=45.0, air="calm"))[-1].turned_deg,
        tolerance=1e-6,
        sources=(_WIKI,),
        setting=_setting(turn_deg_s=45.0),
        derived=True,
    ),
    Case(
        key="edge",
        unit="",
        expected=lambda: 1.0,
        measured=_swings,
        # The flight is kept in steps of 20 ms, so a swing's top falls between two of them.
        tolerance=0.01,
        sources=(_LAG,),
        setting=_setting(brake=2.5024, air="gust"),
        derived=True,
    ),
    Case(
        key="spin",
        unit="rad/s²",
        expected=lambda: 0.429 * 9.81 * (2.42e-7 / 8.05e-6) / 4.80e-3,
        measured=lambda: engine.craft().spin_rad_s2,
        tolerance=1e-6,
        sources=(_TABLE,),
        setting=_setting(),
        derived=True,
    ),
)
