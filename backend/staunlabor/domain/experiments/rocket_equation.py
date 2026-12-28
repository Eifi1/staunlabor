"""The fuel that carries the fuel (the page ``rocketequation``): how much of a rocket must be fuel for a given speed.

**The model.** Tsiolkovsky's rocket equation: a rocket in empty space, in one piece, throws its fuel out backwards at a constant speed
``u``. From the mass ``m0`` down to ``m1`` it gains ``v = u·ln(m0/m1)`` (English Wikipedia, "Tsiolkovsky rocket equation"). The page's
rocket weighs 100 t at launch, so that a tonne is a per cent; what is left at the end, ``100·e^(−v/u)``, is payload, tanks and engines
together. :func:`slices` cuts the fuel into what each further km/s takes; :func:`moment` is the burn at an even flow of fuel, by the share
used up.

**From the sources.** The way into orbit costs 9.7 km/s with what gravity and air take, hydrogen and oxygen leave at 4.5 km/s (the same
article's example). The escape speeds 11.186, 5.03 and 2.38 km/s, and that they grow in proportion to the radius at one density
(Wikipedia, "Escape velocity"). At least 4 % must be tank and rocket: Don Pettit's assumption in "The Tyranny of the Rocket Equation"
(NASA, 2012), after the Space Shuttle's external tank.

**What it leaves out.** Gravity and air on the way, but for the orbit's 9.7 km/s; stages, which drop their empty tanks (the page
``staging``); an exhaust speed that changes with height; whether the engine is strong enough to lift the rocket at all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

LAUNCH_T = 100.0
#: From the Earth's surface for good, km/s.
ESCAPE_KM_S = 11.186
#: What the page's buttons ask for, km/s: off the Moon and off Mars for good, into orbit round the Earth, off the Earth for good.
GOALS: dict[str, float] = {"moon": 2.4, "mars": 5.0, "orbit": 9.7, "earth": 11.2}
#: Less than this cannot be built, per cent of the launch mass (Pettit).
LEAST_LEFT_PCT = 4.0
#: The bounds.
SPEED_KM_S = (0.5, 20.0)
EXHAUST_KM_S = (2.0, 9.0)


@dataclass(frozen=True)
class Setup:
    """The speed the rocket is to gain, and the speed at which its exhaust leaves it, both in km/s."""

    speed_km_s: float = GOALS["orbit"]
    exhaust_km_s: float = 4.5

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the speed", self.speed_km_s, SPEED_KM_S),
            ("the exhaust speed", self.exhaust_km_s, EXHAUST_KM_S),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g} km/s")


@dataclass(frozen=True)
class RocketequationFigures:
    #: Of the 100 t at launch: the fuel, and all that is not fuel.
    fuel_t: float
    left_t: float
    #: Launch mass for each tonne that arrives, and by how many per cent it grows for one km/s more.
    launch_t: float
    more_pct: float
    #: The speed once half of the fuel is used up.
    half_km_s: float
    #: The energy of motion each kilogram of exhaust carries off, seen from the rocket, MJ.
    jet_mj_kg: float
    #: The fastest one piece can get with ``LEAST_LEFT_PCT`` left, and the largest world of the Earth's density it could then leave
    #: for good, in Earth radii.
    fastest_km_s: float
    widest_radii: float


@dataclass(frozen=True)
class Slice:
    """The fuel that brings the rocket up to ``to_km_s`` from a km/s before (the last slice may be thinner), and the mass left then."""

    to_km_s: float
    fuel_t: float
    left_t: float


@dataclass(frozen=True)
class Moment:
    left_t: float
    speed_km_s: float


def launch_ratio(speed_km_s: float, exhaust_km_s: float) -> float:
    """The launch mass for each tonne that arrives."""
    return math.exp(speed_km_s / exhaust_km_s)


def figures(s: Setup) -> RocketequationFigures:
    ratio = launch_ratio(s.speed_km_s, s.exhaust_km_s)
    left = LAUNCH_T / ratio
    fastest = s.exhaust_km_s * math.log(100 / LEAST_LEFT_PCT)
    return RocketequationFigures(
        fuel_t=LAUNCH_T - left,
        left_t=left,
        launch_t=ratio,
        more_pct=100 * (launch_ratio(1.0, s.exhaust_km_s) - 1),
        half_km_s=moment(s, 0.5).speed_km_s,
        jet_mj_kg=s.exhaust_km_s**2 / 2,
        fastest_km_s=fastest,
        widest_radii=fastest / ESCAPE_KM_S,
    )


def slices(s: Setup) -> tuple[Slice, ...]:
    out: list[Slice] = []
    before = LAUNCH_T
    for k in range(1, math.ceil(s.speed_km_s) + 1):
        to = min(float(k), s.speed_km_s)
        left = LAUNCH_T / launch_ratio(to, s.exhaust_km_s)
        out.append(Slice(to_km_s=to, fuel_t=before - left, left_t=left))
        before = left
    return tuple(out)


def moment(s: Setup, used: float) -> Moment:
    """The rocket once the share ``used`` (0 to 1) of its fuel is gone."""
    if not 0 <= used <= 1:
        raise ValueError("the fuel used up is a share from 0 to 1")
    left = LAUNCH_T - used * (LAUNCH_T - LAUNCH_T / launch_ratio(s.speed_km_s, s.exhaust_km_s))
    return Moment(left_t=left, speed_km_s=s.exhaust_km_s * math.log(LAUNCH_T / left))
