"""The ship that sails with cylinders (the page ``flettner``): two upright drums, turned by a motor, push a ship ahead in a side
wind; how fast it goes, and what the motor takes beside what a propeller would need for the same speed.

**The ship** has the measures of Anton Flettner's *Buckau* of 1924: two rotors 2.8 m across and 15 m high, 120 turns a minute
(A. Betz, NACA Technical Memorandum 310; F. Rizzo, NACA Technical Note 228, has 18.5 m). Its hull is known by one trial trip, told by
W. Hoff in his reply to F. Ahlborn (NACA Technical Memorandum 567): 7.85 knots with 134 hp on the propeller. With Hoff's
propulsive efficiency of a half ("certainly very small") that is a resistance of 12.2 kN, and it grows here with the square of
the speed, as he too reckons (power with the cube). The horsepower is taken as the metric one, 735.5 W: his source was German.

**The wind felt** (:func:`apparent`): the wind and the ship's own headwind added, as on every sailing craft.

**The rotors** (:func:`coefficients`). F. Tillig and J. Ringsberg (*Ocean Engineering* 211, 107603, 2020, equations 7 to 9) fitted
lift, drag and the motor's power over the spin ratio, the drum's skin speed over the wind felt, for a rotor six times as high as
wide with a disc twice as wide, brought in line with measurements on a ferry. Their measurements reach a ratio of 5. Beyond it lift
and drag are **held** at their last value here and the power grows with the cube of the skin's speed, whatever the wind: an
assumption, and the page says so. Under a ratio of 0.04 the fitted lift dips below naught; it is cut there.

**The speed** (:func:`sailing_m_s`) is where the thrust equals the hull's resistance, found by halving. If the ship at rest is not
pushed ahead, it does not sail; how fast it would go astern is not reckoned.

**What it leaves out**: the leeway and the keel's price for the side force, heeling, waves, the wind on hull and rigging, the wind's
growth with height, and what the two rotors do to each other's air. So the ship is faster here than it was: Rizzo reckoned
5.9 knots in 5 m/s and quotes five or six for ordinary winds, this model gives 7.6. And the trial's rotors took 33.4 hp, eight times
what the modern fit gives for them.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Air, kg/m³ (the standard atmosphere at sea level).
AIR_KG_M3 = 1.225
#: The rotors: across, height, how many; and the turns a minute they were built for.
ACROSS_M = 2.8
HEIGHT_M = 15.0
ROTORS = 2
#: The trial with the propeller: knots, hp, the propulsive efficiency Hoff assumes. And a knot and a metric horsepower.
TRIAL_KN = 7.85
TRIAL_HP = 134.0
EFFICIENCY = 0.5
#: The trial under rotors alone: knots, and the hp that turned them.
ROTOR_TRIAL_KN = 8.2
ROTOR_TRIAL_HP = 33.4
KNOT_M_S = 1852 / 3600
HP_W = 735.49875
#: The fits' factors, from the fifth power of the spin ratio down to the first; the drag at rest; the largest ratio measured.
LIFT = (-0.0046, 0.1145, -0.9817, 3.1309, -0.1039)
DRAG = (-0.0017, 0.0464, -0.4424, 1.7243, -1.641)
DRAG_STILL = 0.6375
POWER = (0.0001, -0.0004, 0.0143, -0.0168, 0.0234)
LARGEST_RATIO = 5.0
#: No ship here is faster, m/s; how often the range is halved; the thrust under which it does not start, N.
FASTEST_M_S = 20.0
HALVINGS = 50
LEAST_N = 1e-6
#: The bounds: the wind, m/s; where it comes from, degrees off the bow; turns a minute, minus the wrong way round.
WIND_M_S = (2.0, 12.0)
WIND_DEG = (0.0, 180.0)
TURNS_MIN = (-150.0, 150.0)

#: Pushed by the rotors, by the wind's drag alone, or not at all.
State = Literal["rotors", "drag", "held"]


@dataclass(frozen=True)
class Trip:
    wind_m_s: float = 6.0
    #: Where the wind comes from: 0 from ahead, 90 from the side, 180 from astern.
    wind_deg: float = 90.0
    #: Turns a minute; plus is the way round that pushes ahead, minus the other.
    turns_min: float = 120.0

    def __post_init__(self) -> None:
        bounds = (
            (self.wind_m_s, WIND_M_S, "the wind blows at 2 to 12 m/s"),
            (self.wind_deg, WIND_DEG, "the wind comes from 0 to 180 degrees off the bow"),
            (self.turns_min, TURNS_MIN, "the rotors turn -150 to 150 times a minute"),
        )
        for value, (low, high), message in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


@dataclass(frozen=True)
class Push:
    """What the wind does to both rotors at one speed of the ship."""

    felt_m_s: float
    felt_deg: float
    #: The drum's skin speed over the wind felt; none in still air.
    ratio: float | None
    lift_n: float
    drag_n: float
    #: The two forces' share ahead, and athwart, away from where the wind comes from.
    thrust_n: float
    side_n: float


@dataclass(frozen=True)
class FlettnerFigures:
    state: State
    speed_kn: float
    push: Push
    surface_m_s: float
    #: What the rotors' motor takes, and what the propeller would need for the same speed in still air, W.
    motor_w: float
    propeller_w: float
    #: How far off the bow the wind must come at least to push the ship ahead from rest; none if the rotors do not turn that way.
    least_deg: float | None


def surface_m_s(turns_min: float) -> float:
    """The drum's skin speed, minus if it turns the wrong way round."""
    return math.pi * ACROSS_M * turns_min / 60


def _fit(factors: tuple[float, ...], ratio: float) -> float:
    total = 0.0
    for factor in factors:
        total = (total + factor) * ratio
    return total


def coefficients(ratio: float) -> tuple[float, float, float]:
    """Lift, drag and power for a spin ratio of naught or more."""
    held = min(ratio, LARGEST_RATIO)
    power = _fit(POWER, held) * (ratio / held) ** 3 if ratio > 0 else 0.0
    return max(0.0, _fit(LIFT, held)), DRAG_STILL + _fit(DRAG, held), power


def apparent(wind_m_s: float, wind_deg: float, speed_m_s: float) -> tuple[float, float]:
    """The wind felt on board: how fast, and from how many degrees off the bow."""
    angle = math.radians(wind_deg)
    ahead, athwart = wind_m_s * math.cos(angle) + speed_m_s, wind_m_s * math.sin(angle)
    return math.hypot(ahead, athwart), math.degrees(math.atan2(athwart, ahead))


def _area_push(felt_m_s: float) -> float:
    """``½·ρ·A·v²`` for both rotors: the force for a coefficient of one."""
    return 0.5 * AIR_KG_M3 * ROTORS * ACROSS_M * HEIGHT_M * felt_m_s**2


def push(trip: Trip, speed_m_s: float) -> Push:
    """The forces on the rotors while the ship goes at a speed."""
    felt, angle = apparent(trip.wind_m_s, trip.wind_deg, speed_m_s)
    if felt == 0:
        return Push(0.0, angle, None, 0.0, 0.0, 0.0, 0.0)
    surface = surface_m_s(trip.turns_min)
    ratio = abs(surface) / felt
    lift, drag, _ = coefficients(ratio)
    lift_n, drag_n = _area_push(felt) * math.copysign(lift, surface), _area_push(felt) * drag
    sine, cosine = math.sin(math.radians(angle)), math.cos(math.radians(angle))
    return Push(felt, angle, ratio, lift_n, drag_n, lift_n * sine - drag_n * cosine, lift_n * cosine + drag_n * sine)


def motor_w(ratio: float, felt_m_s: float) -> float:
    """What the motor takes to keep both rotors turning in the wind."""
    return _area_push(felt_m_s) * felt_m_s * coefficients(ratio)[2]


def propeller_w(speed_kn: float) -> float:
    """What the propeller needs for a speed in still air: the trial's power, by the cube."""
    return TRIAL_HP * HP_W * (speed_kn / TRIAL_KN) ** 3


def resistance_n(speed_m_s: float) -> float:
    """The hull's resistance: the trial's, by the square of the speed."""
    trial = TRIAL_KN * KNOT_M_S
    return EFFICIENCY * TRIAL_HP * HP_W / trial * (speed_m_s / trial) ** 2


def sailing_m_s(trip: Trip) -> float:
    """The speed at which the thrust equals the resistance; naught if the ship at rest is not pushed ahead."""
    if push(trip, 0.0).thrust_n <= LEAST_N:
        return 0.0
    low, high = 0.0, FASTEST_M_S
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if push(trip, middle).thrust_n > resistance_n(middle):
            low = middle
        else:
            high = middle
    return low


def figures(trip: Trip) -> FlettnerFigures:
    """The page's numbers for one wind and one way of turning."""
    speed = sailing_m_s(trip)
    at = push(trip, speed)
    surface = surface_m_s(trip.turns_min)
    lift, drag, _ = coefficients(abs(surface) / trip.wind_m_s)
    if speed == 0:
        state: State = "held"
    else:
        state = "rotors" if surface > 0 else "drag"
    return FlettnerFigures(
        state=state,
        speed_kn=speed / KNOT_M_S,
        push=at,
        surface_m_s=surface,
        motor_w=motor_w(at.ratio or 0.0, at.felt_m_s),
        propeller_w=propeller_w(speed / KNOT_M_S),
        least_deg=math.degrees(math.atan2(drag, lift)) if surface > 0 else None,
    )
