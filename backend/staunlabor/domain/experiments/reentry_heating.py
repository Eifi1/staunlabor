"""Coming home from space: a body falls into the air at some eight kilometres a second, and the shape of its nose
decides how hot its front gets.

The page is ``heatshield``. What is modelled is a *ballistic entry*: one body of a fixed mass and shape that flies
nose first, is braked by the air alone and has no lift.

**The shape** is a cone rounded by a ball: the width ``D``, the cone's half-angle ``θ`` and the ball's radius ``R``,
given as a share of the width. Where the ball is too wide for the cone to touch it, the front is a cap of the ball
alone. The drag coefficient is Newton's impact theory, a pressure of ``2·sin²δ`` times the oncoming air's ``ρv²/2``
where the surface stands at the angle ``δ`` to it (NASA TN D-1606's "The impact theory, based on pure momentum
consideration, assumes that the local pressure coefficient is given by the expression Cp = 2 sin²δ"), summed over the
front (:func:`drag`): 1 for half a ball, as Allen and Eggers take it, ``2·sin²θ`` for a pointed cone.

**The path** (H. J. Allen, A. J. Eggers, NACA Report 1381, 1958, eq. 1 with their exponential air, eq. 2), with the
earth's pull and its curvature kept, which they leave out for steep paths:

    dv/dt = −ρv²/(2B) + g·sin γ,   dγ/dt = (g/v − v/r)·cos γ,   dh/dt = −v·sin γ,

``B = m/(c_d·A)`` being the mass on each square metre of drag and ``γ`` the angle below the horizontal. Classical
Runge-Kutta steps of a tenth of a second from the entry interface NASA counts Stardust's angle from (a radius of
6503.14 km) until the body is slower than sound at the ground, hits the ground, or is out of the air again.

**The heat** is the flow into the foremost point, the stagnation point: ``q = k·√(ρ/R)·v³`` with
``k = 1.7415·10⁻⁴ kg^½/m`` (Sutton and Graves, NASA TR R-376, 1971, as arXiv:2611.16291, eq. I.2, writes it). ``wall_k`` is how hot a
black surface would have to be to radiate that flow away again: a measure, not a prediction.

**What it leaves out.** The glow of the hot air itself, which counts from some 9 km/s on and grows with a wide nose;
that a hot wall takes up less than a cold one; what a shield does that chars and carries heat off; that a pointed nose
would melt and grow blunt on its way; lift; the turning of the air with the earth; the heat anywhere but at the
foremost point, so nothing here is the heat of the whole body.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The air's density at the ground, kg/m³, and the height over which it thins to 1/e, m: the shooting star's
#: (``meteor_entry.py``, from arXiv:2504.10715).
AIR_KG_M3 = 1.29
SCALE_M = 7_160.0
#: The earth's radius, m, and its pull times that squared, m³/s²; a weight's standard pull, m/s².
EARTH_M = 6_371_000.0
EARTH_M3_S2 = 3.986004418e14
G0 = 9.80665
#: Where the path starts: a radius of 6503.14 km.
TOP_M = 6_503_140.0 - EARTH_M
#: Sutton's and Graves's number for air, kg^½/m, and Stefan's and Boltzmann's, W/(m²·K⁴).
SUTTON_GRAVES = 1.7415e-4
STEFAN_BOLTZMANN = 5.670374419e-8
#: The shock wave stands this share of the nose's radius ahead of it ("an approximate rule of thumb").
STAND_OFF = 0.14
#: No metal is solid above tungsten's melting point, K.
TUNGSTEN_K = 3_695.0
#: The most a crewed return may brake, in weights ("the upper limit for crewed return … is 10g").
CREW_G = 10.0
#: The heat is over at this speed, m/s, some way under the speed of sound at the ground; the step of time, s.
SLOW_M_S = 300.0
STEP_S = 0.1
#: Each setting's least and greatest.
BOUNDS: dict[str, tuple[float, float]] = {
    "nose_share": (0.005, 1.2),
    "cone_deg": (10, 70),
    "diameter_m": (0.4, 5),
    "mass_kg": (10, 10_000),
    "speed_km_s": (7, 13),
    "path_deg": (1, 90),
}


@dataclass(frozen=True)
class Body:
    #: R/D: the nose's radius as a share of the width; from a half on the front is a ball's cap.
    nose_share: float = 1.2
    #: θ: the cone's half-angle, degrees; it plays no part where the nose is too wide for a cone.
    cone_deg: float = 10.0
    #: D: how wide, m, and how heavy, kg (Vostok's ball).
    diameter_m: float = 2.3
    mass_kg: float = 2_460.0
    #: v and γ where the path starts: how fast, km/s, and how steeply down, degrees below the horizontal.
    speed_km_s: float = 7.8
    path_deg: float = 1.5

    def __post_init__(self) -> None:
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low} to {high}")


def has_cone(b: Body) -> bool:
    """Whether the ball touches the cone inside the width; if not, the front is the ball's cap alone."""
    return 2 * b.nose_share * math.cos(math.radians(b.cone_deg)) < 1


def drag(b: Body) -> float:
    """``c_d``: Newton's ``2·sin²δ`` summed over the front. A cap reaching out to ``x = D/(2R)`` of its ball has
    ``2 − x²``; a cone adds ``2·sin²θ`` on the ring its ball leaves."""
    if not has_cone(b):
        return 2 - 1 / (2 * b.nose_share) ** 2
    sine = math.sin(math.radians(b.cone_deg))
    ball = (2 * b.nose_share) ** 2
    return ball * (1 - sine**4) + 2 * sine * sine * (1 - ball * (1 - sine * sine))


def load_kg_m2(b: Body) -> float:
    """``B = m/(c_d·A)``: the mass on each square metre of drag."""
    return b.mass_kg / (drag(b) * math.pi * b.diameter_m**2 / 4)


def air_kg_m3(height: float) -> float:
    """``ρ = ρ₀·e^(−h/H)``."""
    return AIR_KG_M3 * math.exp(-height / SCALE_M)


def heat_w_m2(b: Body, height: float, speed: float) -> float:
    """``q = k·√(ρ/R)·v³``: the heat into the foremost point."""
    return SUTTON_GRAVES * math.sqrt(air_kg_m3(height) / (b.nose_share * b.diameter_m)) * speed**3


@dataclass(frozen=True)
class Flight:
    """The way down, a point a step; how it ended: ``slow``, ``ground`` or ``out`` of the air again."""

    height_m: list[float]
    speed_m_s: list[float]
    heat_w_m2: list[float]
    #: The air's braking, in weights.
    braking_g: list[float]
    ending: str
    #: When it ended, s.
    lasts_s: float


def fly(b: Body) -> Flight:
    """The path by the classical Runge-Kutta step of :data:`STEP_S`."""
    load = load_kg_m2(b)

    def slope(h: float, v: float, down: float) -> tuple[float, float, float]:
        r = EARTH_M + h
        pull = EARTH_M3_S2 / (r * r)
        braking = air_kg_m3(h) * v * v / (2 * load)
        return -v * math.sin(down), pull * math.sin(down) - braking, (pull / v - v / r) * math.cos(down)

    h, v, down = TOP_M, b.speed_km_s * 1000, math.radians(b.path_deg)
    heights, speeds, heats, brakings = [], [], [], []
    ending, half = "", STEP_S / 2
    while True:
        heights.append(h)
        speeds.append(v)
        heats.append(heat_w_m2(b, h, v))
        brakings.append(air_kg_m3(h) * v * v / (2 * load * G0))
        if ending:
            return Flight(heights, speeds, heats, brakings, ending, (len(heights) - 1) * STEP_S)
        a1, b1, c1 = slope(h, v, down)
        a2, b2, c2 = slope(h + half * a1, v + half * b1, down + half * c1)
        a3, b3, c3 = slope(h + half * a2, v + half * b2, down + half * c2)
        a4, b4, c4 = slope(h + STEP_S * a3, v + STEP_S * b3, down + STEP_S * c3)
        h += STEP_S / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
        v += STEP_S / 6 * (b1 + 2 * b2 + 2 * b3 + b4)
        down += STEP_S / 6 * (c1 + 2 * c2 + 2 * c3 + c4)
        if h <= 0:
            h, ending = 0.0, "ground"
        elif v < SLOW_M_S:
            ending = "slow"
        elif h > TOP_M:
            ending = "out"


@dataclass(frozen=True)
class HeatshieldFigures:
    #: The nose's radius, m, how far ahead of it the shock wave stands, m, and the drag coefficient.
    nose_m: float
    shock_m: float
    drag: float
    #: B, kg/m².
    load_kg_m2: float
    #: v²/2: what every kilogram brings along, J/kg.
    energy_j_kg: float
    #: The greatest heat flow into the foremost point: how much, W/m², when, s, how high, m, how fast still, m/s.
    peak_w_m2: float
    peak_s: float
    peak_m: float
    peak_m_s: float
    #: How hot a black wall would have to be to radiate that away, K.
    wall_k: float
    #: All the heat into the foremost point on the way, J/m².
    heat_j_m2: float
    #: The hardest braking, in weights, and how high.
    most_g: float
    most_g_m: float
    ending: str
    lasts_s: float
    end_m: float
    end_m_s: float


def figures(b: Body, flight: Flight) -> HeatshieldFigures:
    """The page's numbers for ``b`` and its flight."""
    heats = flight.heat_w_m2
    hottest = heats.index(max(heats))
    hardest = flight.braking_g.index(max(flight.braking_g))
    nose = b.nose_share * b.diameter_m
    return HeatshieldFigures(
        nose_m=nose,
        shock_m=STAND_OFF * nose,
        drag=drag(b),
        load_kg_m2=load_kg_m2(b),
        energy_j_kg=(b.speed_km_s * 1000) ** 2 / 2,
        peak_w_m2=heats[hottest],
        peak_s=hottest * STEP_S,
        peak_m=flight.height_m[hottest],
        peak_m_s=flight.speed_m_s[hottest],
        wall_k=(heats[hottest] / STEFAN_BOLTZMANN) ** 0.25,
        heat_j_m2=STEP_S * (sum(heats) - (heats[0] + heats[-1]) / 2),
        most_g=flight.braking_g[hardest],
        most_g_m=flight.height_m[hardest],
        ending=flight.ending,
        lasts_s=flight.lasts_s,
        end_m=flight.height_m[-1],
        end_m_s=flight.speed_m_s[-1],
    )


@dataclass(frozen=True)
class Angle:
    """One path of :func:`by_angle`: how steep, its hardest braking in weights, how it ended."""

    path_deg: float
    most_g: float
    ending: str


def by_angle(b: Body, angles: list[float]) -> list[Angle]:
    """The same body at the same speed on paths of these ``angles``: too flat and it leaves the air again, too steep
    and it brakes too hard."""
    out = []
    for path_deg in angles:
        flight = fly(Body(b.nose_share, b.cone_deg, b.diameter_m, b.mass_kg, b.speed_km_s, path_deg))
        out.append(Angle(path_deg, max(flight.braking_g), flight.ending))
    return out
