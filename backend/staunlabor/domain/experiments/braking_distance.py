"""Two cars brake for the same obstacle, one a little faster: the page ``brakes``.

The exhibit is a straight, level road with two cars side by side. Both drivers
see an obstacle at the same moment and place, both react equally fast, both
brake as hard as the road allows. Where the slower car stands, the faster one
is still driving, and how fast is what the page is about. The visitor sets the
speed, how much more the second car does, the reaction time, the road, and
whether the wheels are kept from locking.

**The ways** (:func:`stop_of`). In the reaction time ``t`` a car runs on by
``v·t``; then the brakes take its energy, ``½·m·v² = µ·m·g·s``, so the braking
way is ``v²/(2·µ·g)`` and the mass is gone. The Swiss Council for Accident
Prevention (BFU) reckons just so ("Bremswegberechnungen", R. Allenbach, 2022):
2 seconds, "der normalen Reaktionszeit von ca. 2 Sekunden", and a grip of 1.0 on
a dry road, which give 27.8 and 9.8 m from 50 km/h. The page starts there.

**The speed that is left** (:func:`speed_at_kmh`, derived). At the place where the
slower car stands the faster has braked over ``v₁²/(2µg) − t·(v₂ − v₁)``, so
``v² = v₂² − v₁² + 2µg·t·(v₂ − v₁)``. Without a reaction time the road drops out:
33 km/h are left of 60 where the car from 50 stands, on asphalt as on ice. If the
slower car stands before the faster one's driver has reacted, all of it is left.

**The grip** (:func:`grip`). A braked wheel turns more slowly than the car runs:
the slip is ``1 − ω·R/v``. Pacejka's "Magic Formula", ``µ = D·sin(C·arctan(φ))``
with ``φ = Bκ − E·(Bκ − arctan(Bκ))``, fits measured tyres; "there is no particular
physical basis for the structure of the equations chosen" (English Wikipedia,
"Hans B. Pacejka"). Its four constants for dry and wet asphalt, snow and ice are the
typical set x-engineer.org gives ("Tire model for longitudinal forces"). The
grip is highest, ``D``, where ``C·arctan(φ) = π/2`` (:func:`best_slip`), and lower
with the wheel locked, slip 1.

**The brakes.** ``abs`` holds the best slip from the first moment to the last;
``locked`` stands still from the first moment. Both are ideals.

**What it leaves out.** The brakes' build-up; the antilock's hunting about the
best slip; the grip's change with speed, load, temperature and wear, and
aquaplaning; air and rolling resistance; slopes; the load's shift to the front
wheels. A real antilock may need *more* way than locked wheels on dry road, on
gravel or in snow (German Wikipedia, "Antiblockiersystem"): in this model it never
does. That a locked wheel cannot steer is told on the page and not computed. What a
collision does is not modelled at all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
KMH = 3.6
#: Pacejka's B, C, D, E for each road, a typical set (x-engineer.org).
ROADS: dict[str, tuple[float, float, float, float]] = {
    "dry": (10.0, 1.9, 1.0, 0.97),
    "wet": (12.0, 2.3, 0.82, 1.0),
    "snow": (5.0, 2.0, 0.3, 1.0),
    "ice": (4.0, 2.0, 0.1, 1.0),
}
BRAKES = ("abs", "locked")
SLOW_LEAST = 10.0
SLOW_MOST = 200.0
MORE_MOST = 100.0
REACTION_MOST = 5.0
#: Halvings in the search for the best slip.
HALVINGS = 60


@dataclass(frozen=True)
class Cars:
    #: v₁: the slower car's speed, and how much more the faster one does, km/h.
    slow_kmh: float = 50.0
    more_kmh: float = 10.0
    #: t: from seeing to braking, for both.
    reaction_s: float = 2.0
    road: str = "dry"
    brakes: str = "abs"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.slow_kmh) and SLOW_LEAST <= self.slow_kmh <= SLOW_MOST):
            raise ValueError("the slower car does 10 to 200 km/h")
        if not (math.isfinite(self.more_kmh) and 0 <= self.more_kmh <= MORE_MOST):
            raise ValueError("the faster car does naught to 100 km/h more")
        if not (math.isfinite(self.reaction_s) and 0 <= self.reaction_s <= REACTION_MOST):
            raise ValueError("the reaction takes naught to 5 seconds")
        if self.road not in ROADS:
            raise ValueError("the road is dry, wet, snow or ice")
        if self.brakes not in BRAKES:
            raise ValueError("the brakes are abs or locked")


def grip(road: str, slip: float) -> float:
    """``µ`` at a slip from 0, rolling freely, to 1, locked."""
    if road not in ROADS:
        raise ValueError("the road is dry, wet, snow or ice")
    if not (math.isfinite(slip) and 0 <= slip <= 1):
        raise ValueError("the slip is between naught and one")
    b, c, d, e = ROADS[road]
    x = b * slip
    return d * math.sin(c * math.atan(x - e * (x - math.atan(x))))


def best_slip(road: str) -> float:
    """The slip of the highest grip: ``φ = tan(π/(2C))``, halved down to; ``φ`` only
    grows with the slip, as ``E`` is at most 1."""
    if road not in ROADS:
        raise ValueError("the road is dry, wet, snow or ice")
    b, c, _, e = ROADS[road]
    wanted = math.tan(math.pi / (2 * c))
    low, high = 0.0, 1.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        x = b * middle
        if x - e * (x - math.atan(x)) < wanted:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def slip_of(c: Cars) -> float:
    """The slip the brakes hold."""
    return best_slip(c.road) if c.brakes == "abs" else 1.0


def deceleration(c: Cars) -> float:
    """``µ·g``: what the brakes take off the speed in a second, m/s²."""
    return grip(c.road, slip_of(c)) * G0


@dataclass(frozen=True)
class Stop:
    #: The way until the driver brakes, the way braking, and both.
    reaction_m: float
    braking_m: float
    stop_m: float
    #: From seeing to standing.
    stop_s: float


def stop_of(c: Cars, kmh: float) -> Stop:
    """How a car at ``kmh`` comes to a stand under ``c``'s reaction, road and brakes."""
    v = kmh / KMH
    a = deceleration(c)
    reaction = v * c.reaction_s
    braking = v**2 / (2 * a)
    return Stop(reaction_m=reaction, braking_m=braking, stop_m=reaction + braking, stop_s=c.reaction_s + v / a)


def speed_at_kmh(c: Cars, kmh: float, place_m: float) -> float:
    """The speed left ``place_m`` after the driver saw the obstacle; naught beyond the stand."""
    if not (math.isfinite(place_m) and place_m >= 0):
        raise ValueError("a place lies ahead")
    v = kmh / KMH
    braked = place_m - v * c.reaction_s
    if braked <= 0:
        return kmh
    return math.sqrt(max(0.0, v**2 - 2 * deceleration(c) * braked)) * KMH


def way_m(c: Cars, kmh: float, time_s: float) -> float:
    """How far a car at ``kmh`` has come ``time_s`` after its driver saw the obstacle."""
    if not (math.isfinite(time_s) and time_s >= 0):
        raise ValueError("time runs on from the moment both see it")
    v = kmh / KMH
    a = deceleration(c)
    if time_s <= c.reaction_s:
        return v * time_s
    braking = min(time_s - c.reaction_s, v / a)
    return v * c.reaction_s + v * braking - a * braking**2 / 2


@dataclass(frozen=True)
class BrakesFigures:
    fast_kmh: float
    slip: float
    grip: float
    deceleration: float
    slow: Stop
    fast: Stop
    #: How much further the faster car needs, and how many times its braking way is the other's.
    further_m: float
    braking_ratio: float
    #: The faster car's speed where the slower stands, and whether its driver has not braked yet.
    rest_kmh: float
    unbraked: bool
    #: The same without any reaction time: ``√(v₂² − v₁²)``, the same on every road.
    floor_kmh: float


def figures(c: Cars) -> BrakesFigures:
    """The page's numbers."""
    fast_kmh = c.slow_kmh + c.more_kmh
    slow, fast = stop_of(c, c.slow_kmh), stop_of(c, fast_kmh)
    return BrakesFigures(
        fast_kmh=fast_kmh,
        slip=slip_of(c),
        grip=grip(c.road, slip_of(c)),
        deceleration=deceleration(c),
        slow=slow,
        fast=fast,
        further_m=fast.stop_m - slow.stop_m,
        braking_ratio=(fast_kmh / c.slow_kmh) ** 2,
        rest_kmh=speed_at_kmh(c, fast_kmh, slow.stop_m),
        unbraked=slow.stop_m <= fast.reaction_m,
        floor_kmh=math.sqrt(fast_kmh**2 - c.slow_kmh**2),
    )
