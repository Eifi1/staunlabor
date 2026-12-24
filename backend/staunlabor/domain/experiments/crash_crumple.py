"""A car stops against a wall, and the person in it over a way of his own: the page ``airbag``.

The exhibit is a crash test, thirty times slowed down: a car with a dummy in it
touches a rigid wall. The front crumples, the cabin behind it does not. The visitor
sets the speed, how much of the front crumples, how loosely the belt lies, and what
holds the dummy: a belt, a belt with an airbag, or nothing.

**The car** (:func:`figures`). It stops over the crumple way ``s``, evenly:
``a = v²/(2s)``, in the time ``2s/v`` (the work-energy principle, as HyperPhysics,
"Car Crash Example", has it, which also averages over the way).

**The person** (derived; no source states the formula so). He flies on at full speed
until the slack ``d`` is used up: the car has lagged behind by ``d`` after
``2·√(ds)/v``, and if it still moves by then the two differ by ``v·√(d/s)``. Then
the belt holds him back evenly over a way ``p`` inside the car. Over the ground he
has ``s + d + p`` to stop in, of which he flies ``2·√(ds)`` unbraked, so
``a_p = v²/(2·(s + d + p − 2√(ds)))``. If he is as slow as the car before it stands,
``p ≤ √(ds) − d``, he rides the rest with it and ``a_p = a·(1 + d/p)``; if the car
stands before he is caught, ``d ≥ s``, only ``p`` is left. The three meet where they
change over.

**The ways inside the car.** A belt gives by 15 cm, half a foot (HyperPhysics,
"Seatbelt Physics": 30 g become 20). With an airbag the belt may let out more: load
limiters are matched to it so that the room in the cabin is used (German Wikipedia,
"Gurtkraftbegrenzer"). Of the 30.5 cm from the dummy's chest to the steering hub (US
government test of a 2025 Nissan Murano, NHTSA M20255204) the page uses 25, an
assumption; the rest is left for the squeezed bag. Without a belt the dummy flies the
30.5 cm and is stopped in 6.1, a fifth of a foot, after HyperPhysics' "about one
fifth" of the way with a belt.

**What it leaves out.** Every deceleration is level, and the belt is always just so
strong that its way is used up: about the gentlest stop those ways allow. The real
test's dummy reached 46.5 g at the chest where this model has 18. No rebound, no
pretensioner, no turning head, no second person, no other car; the airbag only
lengthens the way, and that it spreads the load is told and not computed. Nothing here
says what a person withstands.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
KMH = 3.6
HOLDS = ("belt", "bag", "none")
#: The way a belt gives, and belt and airbag together with the slack, m.
BELT_GIVE_M = 0.15
BAG_REACH_M = 0.25
#: From the dummy's chest to the steering hub, and how far what he strikes gives way, m.
ROOM_M = 0.305
PAD_M = 0.061
KMH_LEAST = 10.0
KMH_MOST = 130.0
CRUMPLE_LEAST = 0.02
CRUMPLE_MOST = 1.5
SLACK_MOST = 0.1
#: An airbag is lit and full so long after the car touches the wall, s (German Wikipedia, "Airbag").
BAG_LIT_S = 0.015
BAG_FULL_S = 0.05

#: The real test: speed, crumple (what stayed), the driver dummy's highest chest deceleration and when.
TEST_KMH = 56.66
TEST_CRUMPLE_M = 0.447
TEST_CHEST_G = 46.48
TEST_CHEST_S = 0.0715
#: By how many per cent the risk of dying in a frontal crash falls (NHTSA's estimate, as IIHS gives it).
RISK_LESS = {"both": 61, "belt": 50, "bag": 34}


@dataclass(frozen=True)
class Crash:
    kmh: float = 50.0
    #: s: how much shorter the front becomes, m.
    crumple_m: float = 0.45
    #: d: how far the person moves before the belt holds, m. Without a belt it does not count.
    slack_m: float = 0.0
    hold: str = "belt"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.kmh) and KMH_LEAST <= self.kmh <= KMH_MOST):
            raise ValueError("the car does 10 to 130 km/h")
        if not (math.isfinite(self.crumple_m) and CRUMPLE_LEAST <= self.crumple_m <= CRUMPLE_MOST):
            raise ValueError("the front crumples by 0.02 to 1.5 metres")
        if not (math.isfinite(self.slack_m) and 0 <= self.slack_m <= SLACK_MOST):
            raise ValueError("the belt is loose by naught to 0.1 metres")
        if self.hold not in HOLDS:
            raise ValueError("the hold is belt, bag or none")


@dataclass(frozen=True)
class CrashFigures:
    #: d and p: the way in the car until something holds, and the way held.
    free_m: float
    give_m: float
    #: The decelerations, in g.
    car_g: float
    person_g: float
    #: From touching the wall: the car stands, the person is caught, the person stands.
    car_s: float
    caught_s: float
    person_s: float
    #: How fast the person moves against the car when he is caught.
    caught_kmh: float
    #: The even stop from full speed that is as hard: ``v²/(2·a_p)``.
    way_m: float
    #: The height from which a fall ends as fast.
    fall_m: float


def figures(c: Crash) -> CrashFigures:
    """The page's numbers."""
    v = c.kmh / KMH
    s = c.crumple_m
    if c.hold == "none":
        free, give = ROOM_M, PAD_M
    else:
        free = c.slack_m
        give = BELT_GIVE_M if c.hold == "belt" else BAG_REACH_M - free
    lost = math.sqrt(free * s)
    car_s = 2 * s / v
    if free >= s:
        way = give
        caught_s = (s + free) / v
        caught = v
        person_s = caught_s + 2 * way / v
    else:
        caught_s = 2 * lost / v
        caught = v * math.sqrt(free / s)
        early = give <= lost - free
        way = s * give / (give + free) if early else s + free + give - 2 * lost
        person_s = car_s if early else caught_s + 2 * way / v
    height = v**2 / (2 * G0)
    return CrashFigures(
        free_m=free,
        give_m=give,
        car_g=height / s,
        person_g=height / way,
        car_s=car_s,
        caught_s=caught_s,
        person_s=person_s,
        caught_kmh=caught * KMH,
        way_m=way,
        fall_m=height,
    )


@dataclass(frozen=True)
class Moment:
    """One instant: how far each has come since the car touched the wall, how fast, how hard braked."""

    car_m: float
    person_m: float
    car_kmh: float
    person_kmh: float
    car_g: float
    person_g: float


def moment(c: Crash, time_s: float) -> Moment:
    """Both, ``time_s`` after the car touched the wall."""
    if not (math.isfinite(time_s) and time_s >= 0):
        raise ValueError("time runs on from the touch")
    v = c.kmh / KMH
    f = figures(c)
    a = f.car_g * G0
    t = min(time_s, f.car_s)
    car_m = v * t - a * t**2 / 2
    car_v = v - a * t
    car_g = f.car_g if time_s < f.car_s else 0.0
    if time_s < f.caught_s:
        return Moment(car_m, v * time_s, car_v * KMH, c.kmh, car_g, 0.0)
    a_p = f.person_g * G0
    held = min(time_s - f.caught_s, v / a_p)
    person_v = v - a_p * held
    if person_v <= car_v and f.caught_s < f.car_s and time_s > f.caught_s:
        # As slow as the car, with the way inside used up: he rides on with it.
        return Moment(car_m, car_m + f.free_m + f.give_m, car_v * KMH, car_v * KMH, car_g, car_g)
    person_m = v * f.caught_s + v * held - a_p * held**2 / 2
    return Moment(
        car_m, person_m, car_v * KMH, person_v * KMH, car_g, f.person_g if time_s < f.caught_s + v / a_p else 0.0
    )
