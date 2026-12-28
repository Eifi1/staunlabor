"""Four propellers, four motions (the page ``drone``): how a drone steers with nothing but four thrusts.

The craft is the Parrot AR.Drone 2.0 with its indoor hull, as M. Karahan tabulates it (International Journal of Robotics and Control
Systems 3 (2), 270 (2023), arXiv:2304.14350, table 1): mass, arm, moments of inertia, and the factors of thrust and torque over the square of
a propeller's speed. The slowest and the fastest a propeller turns are the maker's, by way of a shop's text (3300 rpm on the propeller at 28 000 of
the motor, 10 350 to 41 400 of the motor). The four propellers stand at the corners of a square, two forward and two behind, each turning
against its neighbours, with the signs of C. Luis and J. Le Ny's equation 2.2.21 (arXiv:1608.05786). A motor's thrust follows its order with a
lag of the first order, 39.1 ms, the motors' of another small drone (P. Foehn et al., "Agilicious", arXiv:2307.06100).

The order is a tilt forward, a tilt to the right, a turn and a climb. Tilts and climb are held for one second and turned about for a second, so
that the drone comes to a stand; the turn is held for both. The controller asks for a torque: ``I (K_P (order - angle) - K_D rate)`` for the
two tilts, ``I K_R (order - rate)`` for the turn, and for as much thrust as carries the tilted drone. A gust is a torque about the long axis.
Runge and Kutta's step is ``numerics.rk4``'s, the order held over each step.

Assumed: the gains, the gust, and that the tabled moments of inertia hold about the axes forward and sideways. Left out: the air's drag, the
coupling of the three rotations (small tilts), the propellers' own gyroscopic torque, the sensors' errors, the battery.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache
from typing import Literal

from staunlabor.domain.experiments.numerics import rk4

G = 9.81
#: The AR.Drone 2.0 (Karahan 2023, table 1): kg, m, kg m², N/(rad/s)², N m/(rad/s)².
MASS_KG = 0.429
ARM_M = 0.1785
INERTIA_ROLL = 2.24e-3
INERTIA_PITCH = 2.98e-3
INERTIA_TURN = 4.80e-3
THRUST_FACTOR = 8.05e-6
TORQUE_FACTOR = 2.42e-7
#: The propeller's slowest and fastest, rpm: the motor's, geared down as 28 000 to 3300.
LEAST_RPM = 10_350 * 3300 / 28_000
MOST_RPM = 41_400 * 3300 / 28_000
#: The lag of a motor's thrust behind its order, s (Agilicious).
LAG_S = 0.0391

#: The controller, assumed: per s², and for the turn per s.
STIFFNESS = 64.0
TURN_GAIN = 5.0
#: The gust, assumed: a torque to the right, N m, from one moment to another, s.
GUST_NM = 0.05
GUST_S = (3.0, 3.2)
#: When the order begins, turns about and ends; and the run's end, s.
ORDER_S = (0.2, 1.2, 2.2)
END_S = 5.0
#: Beyond this tilt the page stops: the model is one of small tilts.
TIPPED_DEG = 60.0
STEP_S = 0.005
STEPS_A_SAMPLE = 4

TILT_DEG = (-20.0, 20.0)
TURN_DEG_S = (-90.0, 90.0)
CLIMB_M_S2 = (-2.0, 2.0)
BRAKE = (0.0, 20.0)

#: A sideways lever of the square's corners, m; torque for each newton of thrust, m.
LEVER_M = ARM_M / math.sqrt(2)
TORQUE_M = TORQUE_FACTOR / THRUST_FACTOR
#: Front right, back right, back left, front left: what each adds to a tilt forward, a tilt to the right and a turn to the right. The first
#: and the third turn to the left, seen from above, and so push the body to the right.
SIGNS = ((-1, -1, 1), (1, -1, -1), (1, 1, 1), (-1, 1, -1))

Four = tuple[float, float, float, float]
Air = Literal["gust", "calm"]


@dataclass(frozen=True)
class Setup:
    """The page's inputs: tilt forward and to the right, degrees; turn to the right, degrees a second; climb, m/s²; the controller's brake
    ``K_D``, 1/s; and whether the air is calm or a gust comes."""

    pitch_deg: float = 15.0
    roll_deg: float = 0.0
    turn_deg_s: float = 0.0
    climb_m_s2: float = 0.0
    brake: float = 10.0
    air: Air = "gust"

    def __post_init__(self) -> None:
        bounds = {
            "pitch_deg": TILT_DEG,
            "roll_deg": TILT_DEG,
            "turn_deg_s": TURN_DEG_S,
            "climb_m_s2": CLIMB_M_S2,
            "brake": BRAKE,
        }
        for name, (least, most) in bounds.items():
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.air not in ("gust", "calm"):
            raise ValueError("the air is one of gust, calm")


@dataclass(frozen=True)
class Moment:
    """The drone at a moment: the four thrusts, N; its tilts and the turn made, degrees; the way forward (as it stood at the start), to the
    right and up, m; and its speed over the ground, m/s."""

    t: float
    thrust_n: Four
    pitch_deg: float
    roll_deg: float
    turned_deg: float
    ahead_m: float
    aside_m: float
    height_m: float
    speed_m_s: float


@dataclass(frozen=True)
class Craft:
    """What holds for every order: thrust and speed of a propeller in hover, how strong the brake must be at least, how fast the drone tips
    over when one motor stops and nothing answers, and how fast it starts to spin when only two opposite propellers carry it."""

    hover_n: float
    hover_rpm: float
    least_n: float
    most_n: float
    least_brake: float
    tip_s: float
    spin_rad_s2: float


def craft() -> Craft:
    hover = MASS_KG * G / 4
    per_rpm = math.pi / 30
    # One motor off: the opposite one's lever, about the diagonal between: a quarter turn from rest.
    diagonal = (INERTIA_ROLL + INERTIA_PITCH) / 2
    return Craft(
        hover_n=hover,
        hover_rpm=math.sqrt(hover / THRUST_FACTOR) / per_rpm,
        least_n=THRUST_FACTOR * (LEAST_RPM * per_rpm) ** 2,
        most_n=THRUST_FACTOR * (MOST_RPM * per_rpm) ** 2,
        least_brake=LAG_S * STIFFNESS,
        tip_s=math.sqrt(math.pi * diagonal / (hover * ARM_M)),
        spin_rad_s2=MASS_KG * G * TORQUE_M / INERTIA_TURN,
    )


def mix(total_n: float, pitch_nm: float, roll_nm: float, turn_nm: float) -> Four:
    """The four thrusts that make a total thrust and three torques, before the motors' limits."""
    a, b, c, d = (
        total_n / 4 + (p * pitch_nm + r * roll_nm) / (4 * LEVER_M) + y * turn_nm / (4 * TORQUE_M) for p, r, y in SIGNS
    )
    return a, b, c, d


def _order(s: Setup, t: float) -> tuple[float, float, float, float]:
    """The order at ``t``: the two tilts, rad, the turn, rad/s, the climb, m/s²."""
    begins, turns, ends = ORDER_S
    if not begins <= t < ends:
        return 0.0, 0.0, 0.0, 0.0
    way = 1.0 if t < turns else -1.0
    return (
        way * math.radians(s.pitch_deg),
        way * math.radians(s.roll_deg),
        math.radians(s.turn_deg_s),
        way * s.climb_m_s2,
    )


def _rates(s: Setup, t: float, y: tuple[float, ...], bounds: tuple[float, float]) -> tuple[float, ...]:
    """The state's rates: four thrusts; tilt forward, to the right, turn and their rates; place ahead, aside, up and its rates."""
    thrust = y[:4]
    pitch, roll, turned, pitch_rate, roll_rate, turn_rate = y[4:10]
    order = _order(s, t)
    total = MASS_KG * (G + order[3]) / (math.cos(pitch) * math.cos(roll))
    wanted = mix(
        total,
        INERTIA_PITCH * (STIFFNESS * (order[0] - pitch) - s.brake * pitch_rate),
        INERTIA_ROLL * (STIFFNESS * (order[1] - roll) - s.brake * roll_rate),
        INERTIA_TURN * TURN_GAIN * (order[2] - turn_rate),
    )
    least, most = bounds
    follow = [(min(most, max(least, w)) - f) / LAG_S for w, f in zip(wanted, thrust, strict=True)]
    # Front and back apart, so that equal pairs cancel to the last digit.
    pull = [[sign[k] * f for sign, f in zip(SIGNS, thrust, strict=True)] for k in range(3)]
    torque = [(a + b) + (c + d) for a, b, c, d in pull]
    gust = GUST_NM if s.air == "gust" and GUST_S[0] <= t < GUST_S[1] else 0.0
    lift = sum(thrust) / MASS_KG
    ahead = lift * math.sin(pitch) * math.cos(roll)
    aside = lift * math.sin(roll)
    return (
        *follow,
        pitch_rate,
        roll_rate,
        turn_rate,
        LEVER_M * torque[0] / INERTIA_PITCH,
        (LEVER_M * torque[1] + gust) / INERTIA_ROLL,
        TORQUE_M * torque[2] / INERTIA_TURN,
        *y[13:16],
        ahead * math.cos(turned) - aside * math.sin(turned),
        ahead * math.sin(turned) + aside * math.cos(turned),
        lift * math.cos(pitch) * math.cos(roll) - G,
    )


def _moment(t: float, y: tuple[float, ...]) -> Moment:
    pitch, roll, turned = (math.degrees(angle) for angle in y[4:7])
    return Moment(t, (y[0], y[1], y[2], y[3]), pitch, roll, turned, y[10], y[11], y[12], math.hypot(y[13], y[14]))


@lru_cache(maxsize=64)
def run(s: Setup) -> tuple[Moment, ...]:
    """The flight from hover, fifty moments a second, up to the end or to the moment it tips over."""
    c = craft()
    bounds = (c.least_n, c.most_n)
    y: tuple[float, ...] = (c.hover_n,) * 4 + (0.0,) * 12
    moments = [_moment(0.0, y)]
    for k in range(round(END_S / STEP_S)):
        # The order in the middle of the step holds for all of it.
        middle = (k + 0.5) * STEP_S
        y = rk4(lambda _, state, at=middle: _rates(s, at, state, bounds), 0.0, y, STEP_S)
        if (k + 1) % STEPS_A_SAMPLE == 0:
            moments.append(_moment((k + 1) * STEP_S, y))
            if _tilt(moments[-1]) > TIPPED_DEG:
                break
    return tuple(moments)


def _tilt(m: Moment) -> float:
    return max(abs(m.pitch_deg), abs(m.roll_deg))


@dataclass(frozen=True)
class Outcome:
    """How a flight ends, and its extremes: when it tipped over, if it did; the largest tilt of its last half second and of the time from the
    gust on, degrees; how far from the start it is, and how fast it still moves over the ground; the top speed over the ground; and
    the weakest and the strongest thrust of any propeller, N."""

    tipped_s: float | None
    sway_deg: float
    gust_deg: float
    away_m: float
    drift_m_s: float
    top_m_s: float
    least_n: float
    most_n: float


def outcome(s: Setup) -> Outcome:
    flight = run(s)
    last = flight[-1]
    over = _tilt(last) > TIPPED_DEG
    thrusts = [f for m in flight for f in m.thrust_n]
    return Outcome(
        tipped_s=last.t if over else None,
        sway_deg=max(_tilt(m) for m in flight if m.t > last.t - 0.5),
        gust_deg=max((_tilt(m) for m in flight if m.t > GUST_S[0]), default=0.0),
        away_m=math.hypot(last.ahead_m, last.aside_m, last.height_m),
        drift_m_s=last.speed_m_s,
        top_m_s=max(m.speed_m_s for m in flight),
        least_n=min(thrusts),
        most_n=max(thrusts),
    )
