"""The rocket that throws itself away: why a rocket for orbit drops its empty tanks on the way.

The exhibit (the page ``staging``) is a rocket of 100 t, nearly all of it fuel,
and the speed it can give its payload:

* **The speed.** A burn from the mass ``m0`` down to ``m1`` with the exhaust
  speed ``ve`` gives ``ve ln(m0/m1)`` (Tsiolkovsky's rocket equation; NASA Glenn,
  "Ideal Rocket Equation"; English Wikipedia, "Tsiolkovsky rocket equation").
* **The stages.** Each burn starts with the mass of what is left once the empty
  stage before it has gone, and the speeds add up (the same article, "Stages").
  The page's rocket has like stages: one exhaust speed, one share of tank and
  engines, and the same speed from each, which for like stages is the best
  ("Multistage rocket": "Similar stages should provide similar ΔV").
* **The goal.** 9.4 km/s for an orbit some 300 km up: the 7.8 km/s it takes to
  stay there and what gravity and air take on the way ("Delta-v budget"). From
  there 3.2 km/s more towards the Moon.
* **The Saturn V** of Apollo 11 by NASA's table of weights and the fuel its
  stages burnt (Orloff, *Apollo by the Numbers*, SP-4029), with the specific
  impulses English Wikipedia gives: 263 s at sea level for the first stage, 424 s
  for the two above.

The start is **assumed**: three stages, a tenth of each stage tank and engines,
2 t of payload, exhaust at 3.4 km/s, about what good kerosene engines reach in
empty space (348 s for the Falcon 9's upper stage; the best do a little better, the
RD-0124 with 359 s, 3.52 km/s: English Wikipedia, "RD-0124").

Left out: the flight itself. Losses are one number for every rocket, though a
weak engine pays gravity longer; the first stage's exhaust is slower low down in
the air; no fuel is kept back for a landing; and like stages are a
simplification, a real rocket has heavier tanks below and faster exhaust above.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = [
    "EXHAUST_LEAST",
    "EXHAUST_MOST",
    "G0",
    "LAUNCH_T",
    "MOON_KM_S",
    "ORBIT_KM_S",
    "PAYLOAD_LEAST",
    "PAYLOAD_MOST",
    "POUND_T",
    "ROCKETS",
    "SATURN_PAYLOAD_LB",
    "SATURN_STAGES",
    "STAGES_MOST",
    "STRUCTURE_LEAST",
    "STRUCTURE_MOST",
    "TANKS",
    "Moment",
    "Rocket",
    "Stage",
    "StagingFigures",
    "burn",
    "figures",
    "moment",
    "most_payload",
    "payload_t",
    "stages_of",
]

#: From the ground into a low orbit, gravity's and the air's share included, and on to the Moon, in km/s.
ORBIT_KM_S = 9.4
MOON_KM_S = 12.6
#: Standard gravity: a specific impulse in seconds times it is an exhaust speed.
G0 = 9.80665
POUND_T = 0.00045359237
#: The page's own rocket at the start, in t, so that a tonne is a per cent.
LAUNCH_T = 100.0
#: The page's own rocket, or the Saturn V of Apollo 11.
ROCKETS = ("model", "saturn")
#: What happens to a tank once it is empty.
TANKS = ("drop", "keep")
STAGES_MOST = 4
STRUCTURE_LEAST = 0.03
STRUCTURE_MOST = 0.25
PAYLOAD_LEAST = 0.001
PAYLOAD_MOST = 0.2
EXHAUST_LEAST = 2.0
EXHAUST_MOST = 5.0
#: Apollo 11 (SP-4029, "Ground Ignition Weights", "Launch Vehicle Propellant Usage"): of each stage the
#: fuel burnt and what was dropped after it (the empty stage, the fuel left in it, the ring to the next
#: one; with the second stage the escape tower, with the third the instrument unit), in lb, and its
#: specific impulse in s.
SATURN_STAGES = (
    (4660140.0, 374985.0, 263.0),
    (962812.0, 112314.0, 424.0),
    (225904.0, 40984.0, 424.0),
)
#: The adapter, the lunar module, the command and service module.
SATURN_PAYLOAD_LB = 100736.0


def _within(value: float, least: float, most: float) -> bool:
    return math.isfinite(value) and least <= value <= most


@dataclass(frozen=True)
class Rocket:
    """Which rocket, and what becomes of its empty tanks; for the page's own
    the number of stages, tank and engines as a share of a stage, the payload
    as a share of the whole rocket, and the exhaust speed."""

    rocket: str = "model"
    tanks: str = "drop"
    stages: int = 3
    structure: float = 0.1
    payload: float = 0.02
    exhaust_km_s: float = 3.4

    def __post_init__(self) -> None:
        if self.rocket not in ROCKETS:
            raise ValueError("the rocket is the page's own or the Saturn V")
        if self.tanks not in TANKS:
            raise ValueError("empty tanks are dropped or kept")
        if self.stages not in range(1, STAGES_MOST + 1):
            raise ValueError(f"a rocket has 1 to {STAGES_MOST} stages")
        if not _within(self.structure, STRUCTURE_LEAST, STRUCTURE_MOST):
            raise ValueError(f"tank and engines are {STRUCTURE_LEAST} to {STRUCTURE_MOST} of a stage")
        if not _within(self.payload, PAYLOAD_LEAST, PAYLOAD_MOST):
            raise ValueError(f"the payload is {PAYLOAD_LEAST} to {PAYLOAD_MOST} of the rocket")
        if not _within(self.exhaust_km_s, EXHAUST_LEAST, EXHAUST_MOST):
            raise ValueError(f"the exhaust leaves at {EXHAUST_LEAST} to {EXHAUST_MOST} km/s")


@dataclass(frozen=True)
class Stage:
    """The fuel a stage burns and what is left of it empty, in t, and its exhaust speed in km/s."""

    fuel_t: float
    empty_t: float
    exhaust_km_s: float


@dataclass(frozen=True)
class StagingFigures:
    """What the rocket weighs, and how fast it gets."""

    launch_t: float
    fuel_t: float
    empty_t: float
    payload_t: float
    #: What it throws away before the last burn ends.
    dropped_t: float
    #: The speed once each stage is empty, losses not taken off, in km/s.
    speeds_km_s: tuple[float, ...]
    total_km_s: float
    #: The same with every empty tank kept.
    kept_km_s: float
    #: Over what a low orbit takes; below naught it falls short.
    over_km_s: float


@dataclass(frozen=True)
class Moment:
    """Part of the way through: the burning stage (from 0), the share of its fuel left, the speed, the mass."""

    stage: int
    left: float
    speed_km_s: float
    mass_t: float


def burn(mass_t: float, fuel_t: float, exhaust_km_s: float) -> float:
    """The speed a burn gives: ``ve ln(m0/(m0 - fuel))``."""
    if not (math.isfinite(mass_t) and 0 <= fuel_t < mass_t):
        raise ValueError("a rocket burns less than it weighs")
    return exhaust_km_s * math.log(mass_t / (mass_t - fuel_t))


def stages_of(r: Rocket) -> tuple[Stage, ...]:
    """The stages from the bottom up. Like stages: each carries the same share of what it lifts."""
    if r.rocket == "saturn":
        return tuple(
            Stage(fuel * POUND_T, empty * POUND_T, impulse * G0 / 1000) for fuel, empty, impulse in SATURN_STAGES
        )
    carried = r.payload ** (1 / r.stages)
    out = []
    for k in range(r.stages):
        own = LAUNCH_T * carried**k * (1 - carried)
        out.append(Stage(own * (1 - r.structure), own * r.structure, r.exhaust_km_s))
    return tuple(out)


def payload_t(r: Rocket) -> float:
    return SATURN_PAYLOAD_LB * POUND_T if r.rocket == "saturn" else LAUNCH_T * r.payload


def moment(r: Rocket, burnt: float) -> Moment:
    """After ``burnt`` stages' worth of fuel: 1.5 is the second stage half empty."""
    stages = stages_of(r)
    if not _within(burnt, 0, len(stages)):
        raise ValueError("burnt runs from 0 to the number of stages")
    now = min(len(stages) - 1, math.floor(burnt))
    mass = sum(s.fuel_t + s.empty_t for s in stages) + payload_t(r)
    speed = 0.0
    for s in stages[:now]:
        speed += burn(mass, s.fuel_t, s.exhaust_km_s)
        mass -= s.fuel_t + (s.empty_t if r.tanks == "drop" else 0)
    part = burnt - now
    fuel = stages[now].fuel_t * part
    speed += burn(mass, fuel, stages[now].exhaust_km_s)
    return Moment(stage=now, left=1 - part, speed_km_s=speed, mass_t=mass - fuel)


def most_payload(stages: float, structure: float, exhaust_km_s: float, goal_km_s: float = ORBIT_KM_S) -> float:
    """The largest share of the launch mass that like stages bring to ``goal_km_s``; naught where none
    does. ``math.inf`` stages is the limit: a tank that is thrown away bit by bit as it empties."""
    if stages == math.inf:
        return math.exp(-goal_km_s / (exhaust_km_s * (1 - structure)))
    carried = (math.exp(-goal_km_s / (stages * exhaust_km_s)) - structure) / (1 - structure)
    return max(0.0, carried) ** stages


def figures(r: Rocket) -> StagingFigures:
    """All the page shows of one rocket."""
    stages = stages_of(r)
    fuel = sum(s.fuel_t for s in stages)
    empty = sum(s.empty_t for s in stages)
    payload = payload_t(r)
    launch = fuel + empty + payload
    kept = 0.0
    mass = launch
    for s in stages:
        kept += burn(mass, s.fuel_t, s.exhaust_km_s)
        mass -= s.fuel_t
    speeds = tuple(moment(r, k + 1).speed_km_s for k in range(len(stages) - 1))
    total = moment(r, len(stages)).speed_km_s
    return StagingFigures(
        launch_t=launch,
        fuel_t=fuel,
        empty_t=empty,
        payload_t=payload,
        dropped_t=sum(s.empty_t for s in stages[:-1]) if r.tanks == "drop" else 0.0,
        speeds_km_s=(*speeds, total),
        total_km_s=total,
        kept_km_s=kept,
        over_km_s=total - ORBIT_KM_S,
    )
