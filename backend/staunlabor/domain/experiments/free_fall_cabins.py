"""To float is to fall (the page ``weightless``): one person on a scale in three
cabins, a lift, an aeroplane on its arc and a station round the Earth, and what
the scale shows.

**The one idea.** A scale shows how hard the floor pushes, not how hard the
Earth pulls: ``N = m·(g − a)``, ``a`` being how fast the cabin's own motion
gathers speed downwards (OpenStax, *University Physics* 1, example 6.3: "F_s =
ma + mg" for a lift that gathers speed upwards). Where the cabin falls as fast
as gravity makes everything fall, ``a = g``, the floor pushes nothing.

**Gravity** (:func:`gravity`). The Earth a sphere of 6371 km that does not turn,
``g = GM/(R + h)²``, ``GM`` = 3.986004418·10¹⁴ m³/s² as in ``newton_cannon.py``:
9.82 m/s² at the ground, 88.5 % of it 400 km up. The scale is set right at the
ground, so 70 kg there read 70.0.

**The station.** The page's thought experiment: a rail round the whole Earth on
pillars ``h`` high (NASA has a ladder for it), and the cabin on it going ``v``
sideways. To stay on its circle it must fall towards the middle with ``a =
v²/(R + h)``; what gravity has over is what the rail and the scale bear. At ``v =
√(GM/(R + h))`` nothing is left, the rail may go, and that is an orbit. Faster,
the rail must hold the cabin down and the ceiling pushes the person.

**The aeroplane.** Up and down only: it gathers speed upwards at 0.8 g for as
long as it takes to climb with ``w`` (the floor pushes 1.8-fold), falls freely
from there for ``2w/g``, first still rising, and is caught at 1.8-fold again (the
three phases: French Wikipedia, "Vol parabolique"). Gravity as at the ground.

**The small rest** (:func:`tide_per_metre`, :func:`drift_mm`). Only the station's
middle falls just right. A metre further out gravity is weaker and the circle
wider, and ``3·GM/(R + h)³`` a metre is left, 0.39 millionths of g; a ball let go
at rest there drifts ``z₀·3·(1 − cos nt)`` further out, 7 mm in the first minute
(the Clohessy-Wiltshire equations; the station keeps one side to the Earth).

**What it leaves out.** The Earth's turning and flattening (the lift's 9.82 m/s²
is the smooth sphere's; at the equator one weighs half a per cent less than at
the poles), the lift's braking, the aeroplane's gradual changes and its forward
speed, the thin air that brakes a real station, its crew's jolts.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Earth: the geocentric gravitational constant and the mean radius.
GM = 3.986004418e14
EARTH_RADIUS_M = 6.371e6
#: Standard gravity, the "g" in which the small rest is told.
G0 = 9.80665
#: The person on the scale.
PERSON_KG = 70.0
#: How many times its usual push the floor gives while the aeroplane is pulled up.
PULL_UP = 1.8
#: Under this the scale, read to a tenth of a kilogram, shows 0.0.
FLOATS_KG = 0.05
#: How long the ball let go a metre above the station's middle drifts.
DRIFT_S = 60.0
#: How little gravity a tower's top is asked to have: a tenth of the ground's.
TENTH = 0.1

CABINS = ("lift", "plane", "station")
#: The bounds: the lift's acceleration upwards, the aeroplane's climb (m/s), the rail's height (km) and speed (km/s).
MOST_UP = 3.0
CLIMBS_M_S = (20.0, 150.0)
MOST_HEIGHT_KM = 2000.0
MOST_SPEED_KM_S = 9.0


def gravity(height_m: float) -> float:
    """``g = GM/(R + h)²``: how fast things fall ``height_m`` up."""
    if not (math.isfinite(height_m) and height_m >= 0):
        raise ValueError("a height is naught or more")
    return GM / (EARTH_RADIUS_M + height_m) ** 2


@dataclass(frozen=True)
class Setup:
    cabin: str = "station"
    #: The lift: how fast it gathers speed downwards (negative: upwards), m/s².
    accel_m_s2: float = 0.0
    #: The aeroplane: its upward speed as the arc begins, m/s, and the second of the flight shown.
    climb_m_s: float = 104.0
    second: float = 0.0
    #: The station: the rail's height, km, and the cabin's speed along it, km/s.
    height_km: float = 400.0
    speed_km_s: float = 0.0

    def __post_init__(self) -> None:
        if self.cabin not in CABINS:
            raise ValueError(f"the cabin is one of {', '.join(CABINS)}")
        if not (math.isfinite(self.accel_m_s2) and -MOST_UP <= self.accel_m_s2 <= gravity(0.0)):
            raise ValueError(f"the lift gathers speed from {MOST_UP:g} m/s² upwards to free fall")
        if not (math.isfinite(self.climb_m_s) and CLIMBS_M_S[0] <= self.climb_m_s <= CLIMBS_M_S[1]):
            raise ValueError("the aeroplane climbs with 20 to 150 m/s as its arc begins")
        if not (math.isfinite(self.second) and 0 <= self.second <= flight_s(self.climb_m_s)):
            raise ValueError("the second shown lies within the flight")
        if not (math.isfinite(self.height_km) and 0 <= self.height_km <= MOST_HEIGHT_KM):
            raise ValueError("the rail runs 0 to 2000 km up")
        if not (math.isfinite(self.speed_km_s) and 0 <= self.speed_km_s <= MOST_SPEED_KM_S):
            raise ValueError("the cabin goes 0 to 9 km/s along the rail")


def pull_s(climb_m_s: float) -> float:
    """``w/(0.8·g)``: how long the aeroplane is pulled up, and caught again."""
    return climb_m_s / ((PULL_UP - 1) * gravity(0.0))


def arc_s(climb_m_s: float) -> float:
    """``T = 2w/g``: how long the arc lasts, up and down again to the same height."""
    return 2 * climb_m_s / gravity(0.0)


def flight_s(climb_m_s: float) -> float:
    """The whole flight: pulled up, falling, caught."""
    return 2 * pull_s(climb_m_s) + arc_s(climb_m_s)


def flight(climb_m_s: float, second: float) -> tuple[str, float, float]:
    """The aeroplane ``second`` into its flight: the phase, how fast it gathers speed
    downwards (m/s²), and how high it is above where it began (m)."""
    g = gravity(0.0)
    up = (PULL_UP - 1) * g
    pull, arc = pull_s(climb_m_s), arc_s(climb_m_s)
    begins = up * pull**2 / 2
    if second < pull:
        return "pull_up", -up, up * second**2 / 2
    if second < pull + arc:
        t = second - pull
        return "arc", g, begins + climb_m_s * t - g * t**2 / 2
    t = second - pull - arc
    return "pull_out", -up, begins - climb_m_s * t + up * t**2 / 2


def circle_m_s(height_m: float) -> float:
    """``√(GM/(R + h))``: the speed at which the circle takes all of gravity."""
    return math.sqrt(GM / (EARTH_RADIUS_M + height_m))


def tide_per_metre(height_m: float) -> float:
    """``3·GM/(R + h)³``: what is left a metre further out than the station's middle, m/s² a metre."""
    return 3 * GM / (EARTH_RADIUS_M + height_m) ** 3


def drift_mm(height_m: float) -> float:
    """``3·(1 − cos nt)``, ``n = √(GM/(R + h)³)``: how far a ball let go at rest a metre
    above the station's middle has drifted outwards in a minute, mm."""
    turn = DRIFT_S * math.sqrt(GM / (EARTH_RADIUS_M + height_m) ** 3)
    return 1000 * 3 * (1 - math.cos(turn))


@dataclass(frozen=True)
class CabinFigures:
    #: g where the cabin is, m/s², and as a share of the ground's.
    gravity: float
    gravity_share: float
    #: a: how fast the cabin's motion gathers speed downwards, m/s².
    falling: float
    #: How high a tower on whose top gravity is a tenth: ``R·(1/√0.1 − 1)``, km.
    tenth_km: float
    #: The floor's push as a share of the usual, and what the scale shows (negative: the ceiling pushes).
    push: float
    scale_kg: float
    floats: bool
    #: How far the cabin falls below a straight line in a second, m.
    fall_m: float
    #: The orbit at the rail's height: its speed, one lap.
    circle_km_s: float
    lap_min: float
    #: The small rest a metre above the station's middle, millionths of g, and a ball's drift in a minute.
    tide_ug: float
    drift_mm: float
    #: The aeroplane: its phase, the arc, the whole flight, its height now and at the top.
    phase: str
    arc_s: float
    flight_s: float
    height_m: float
    top_m: float


def figures(s: Setup) -> CabinFigures:
    """The page's numbers for one cabin."""
    height = 1000 * s.height_km if s.cabin == "station" else 0.0
    g = gravity(height)
    rail = EARTH_RADIUS_M + 1000 * s.height_km
    phase, plane_a, plane_h = flight(s.climb_m_s, s.second)
    falling = {"lift": s.accel_m_s2, "plane": plane_a, "station": (1000 * s.speed_km_s) ** 2 / rail}[s.cabin]
    push = (g - falling) / gravity(0.0)
    circle = circle_m_s(1000 * s.height_km)
    return CabinFigures(
        gravity=g,
        gravity_share=g / gravity(0.0),
        falling=falling,
        tenth_km=EARTH_RADIUS_M * (1 / math.sqrt(TENTH) - 1) / 1000,
        push=push,
        scale_kg=PERSON_KG * push,
        floats=abs(PERSON_KG * push) < FLOATS_KG,
        fall_m=falling / 2,
        circle_km_s=circle / 1000,
        lap_min=2 * math.pi * rail / circle / 60,
        tide_ug=1e6 * tide_per_metre(1000 * s.height_km) / G0,
        drift_mm=drift_mm(1000 * s.height_km),
        phase=phase,
        arc_s=arc_s(s.climb_m_s),
        flight_s=flight_s(s.climb_m_s),
        height_m=plane_h,
        top_m=flight(s.climb_m_s, flight_s(s.climb_m_s) / 2)[2],
    )
