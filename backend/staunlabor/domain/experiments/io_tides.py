"""The moon that is kneaded (the page ``io``): Jupiter's moon Io on an orbit that is not quite a circle, the bulge Jupiter
draws on it growing and shrinking lap after lap, and the heat this friction makes.

**The bulge changes** (:func:`tide`). Jupiter pulls the near side of Io harder than the far one, so Io is drawn out towards
it, by ``h₂·(M/m)·(R/r)³·R`` in the direction of Jupiter. Io turns once a lap. On a circle ``r`` stays the same and the bulge
stands still. On an ellipse it grows as ``r`` shrinks, and it sways, since Io turns evenly but does not run evenly: Jupiter
swings by about ``2e`` to either side.

**The heat** (:func:`heat_w`). A body that gives way with a delay turns part of this kneading into heat, ``P =
(21/2)·(k₂/Q)·G·M²·R⁵·n·e²/a⁶`` (Wikipedia, "Tidal heating"), with ``k₂/Q`` the measure of how far the body gives way and how
much of the work it keeps: 0.0109 ± 0.0054 for Io, from the Juno probe's flybys and Io's orbit (Park et al. 2025). Of the 21
parts 9 come from the growing and shrinking and 12 from the swaying (the test adds them up over the sphere).

**Without the neighbours** (:func:`figures`). The heat is taken from the orbit. Turning about its own axis Io can store next
to nothing, so the orbit's angular momentum stays, ``a·(1 − e²)`` with it, and the orbit loses ``G·M·m·e²/(2a)`` until it is a
circle. So ``e`` falls as ``exp(−t/τ)``, ``τ = G·M·m·e²/(a·P)``, and the heat twice as fast. Europa and Ganymede, which go
round once to Io's two and four laps, keep the ellipse up; the energy then comes from Jupiter's turning.

**Left out.** How the neighbours do it: the page takes ``e`` as held or let go. The tide Io raises on Jupiter, which pushes
Io outwards. Higher powers of ``e`` (at most some hundredths here). That rock's softness hangs on its warmth, that heat needs
time to come up, and where the volcanoes stand. ``h₂ = (5/3)·k₂`` holds for a uniform ball and is a rough value for Io.
Closed forms, but for Kepler's equation (``kepler_areas``); no time loop.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.kepler_areas import helper_angle

#: The gravitational constant (CODATA), m³/(kg s²); Jupiter's and Io's mass, kg (Wikipedia, "Jupiter", "Io (moon)").
G = 6.6743e-11
JUPITER_KG = 1.898125e27
IO_KG = 8.9296e22
#: Io's radius, km: half the mean diameter of Park et al. 2025.
IO_KM = 1821.5
#: k₂, how far Io gives way (Park et al. 2025: 0.125 ± 0.047).
K2 = 0.125
#: What the Earth gives off from its inside per square metre (Wikipedia, "Earth's internal heat budget"), W/m².
EARTH_W_M2 = 0.0916

#: The bounds: half the ellipse's length, km; how far it is from a circle; k₂/Q; how many times the fading time has gone by.
DISTANCE_KM = (300_000.0, 1_100_000.0)
ECCENTRICITY = (0.0, 0.02)
LOSS = (0.002, 0.03)
LIVES = (0.0, 5.0)

#: Io's distance and its two neighbours', km (Wikipedia, "Galilean moons").
PLACES_KM: dict[str, float] = {"io": 421_800.0, "europa": 671_100.0, "ganymede": 1_070_400.0}

_YEAR_S = 365.25 * 86_400


@dataclass(frozen=True)
class Moon:
    #: a: half the length of the ellipse, km.
    distance_km: float = 421_800.0
    #: e: how far the ellipse is from a circle, 0 for a circle.
    eccentricity: float = 0.0041
    #: k₂/Q: how much of the kneading becomes heat.
    loss: float = 0.0109

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("distance", self.distance_km, DISTANCE_KM),
            ("eccentricity", self.eccentricity, ECCENTRICITY),
            ("loss", self.loss, LOSS),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low:g} to {high:g}")


def _motion(moon: Moon) -> float:
    """``n``: the moon's mean angular speed, rad/s."""
    return math.sqrt(G * (JUPITER_KG + IO_KG) / (moon.distance_km * 1000) ** 3)


def _still_bulge_m(moon: Moon) -> float:
    """How high the bulge towards Jupiter stands at the mean distance, m."""
    share = JUPITER_KG / IO_KG * (IO_KM / moon.distance_km) ** 3
    return 5 / 3 * K2 * share * IO_KM * 1000


def heat_w(moon: Moon, eccentricity: float) -> float:
    """The heat the kneading makes, W, on an orbit of this eccentricity."""
    radius, distance = IO_KM * 1000, moon.distance_km * 1000
    kneaded = G * JUPITER_KG**2 * radius**5 * _motion(moon) * eccentricity**2 / distance**6
    return 21 / 2 * moon.loss * kneaded


@dataclass(frozen=True)
class IoFigures:
    #: How far from a circle the orbit still is.
    eccentricity: float
    #: One lap, hours.
    lap_h: float
    #: The greatest distance to Jupiter less the smallest, km.
    swing_km: float
    #: By how much the bulge towards Jupiter rises and falls in a lap, m.
    rise_m: float
    #: The heat, TW, and per square metre of the surface, W/m²; how many times the Earth's that is.
    heat_tw: float
    flux_w_m2: float
    earths: float
    #: τ: in how many years the eccentricity would fall to 1/e of itself without the neighbours, and how many have gone by.
    fade_years: float
    years: float


def figures(moon: Moon, lives: float = 0.0) -> IoFigures:
    """The page's numbers for ``moon``, ``lives`` fading times after its neighbours let it go."""
    if not (math.isfinite(lives) and LIVES[0] <= lives <= LIVES[1]):
        raise ValueError(f"the fading times gone by are {LIVES[0]:g} to {LIVES[1]:g}")
    e = moon.eccentricity * math.exp(-lives)
    heat = heat_w(moon, e)
    flux = heat / (4 * math.pi * (IO_KM * 1000) ** 2)
    # Both the orbit's store and the heat go with e², so the time is the same for every ellipse.
    store = G * JUPITER_KG * IO_KG / (moon.distance_km * 1000)
    fade = store / heat_w(moon, 1.0) / _YEAR_S
    return IoFigures(
        eccentricity=e,
        lap_h=2 * math.pi / _motion(moon) / 3600,
        swing_km=2 * e * moon.distance_km,
        rise_m=_still_bulge_m(moon) * ((1 - e) ** -3 - (1 + e) ** -3),
        heat_tw=heat / 1e12,
        flux_w_m2=flux,
        earths=flux / EARTH_W_M2,
        fade_years=fade,
        years=lives * fade,
    )


def place(eccentricity: float, lap: float) -> tuple[float, float]:
    """Where on its ellipse a body is, ``lap`` (0 to 1) of a lap after the nearest point: the distance over half the
    ellipse's length, and the angle at the focus from the nearest point, rad, from −π to π."""
    helper = helper_angle(eccentricity, lap)
    along = math.sqrt(1 - eccentricity**2) * math.sin(helper)
    return 1 - eccentricity * math.cos(helper), math.atan2(along, math.cos(helper) - eccentricity)


@dataclass(frozen=True)
class Tide:
    #: The distance to Jupiter now, km.
    distance_km: float
    #: How far Jupiter stands to the side of its mean place in Io's sky, degrees.
    sway_deg: float
    #: How much higher the bulge stands than at the mean distance, m.
    lift_m: float


def tide(moon: Moon, eccentricity: float, lap: float) -> Tide:
    """Distance, sway and bulge ``lap`` (0 to 1) of a lap after the point nearest to Jupiter."""
    share, angle = place(eccentricity, lap)
    ahead = angle - 2 * math.pi * lap
    return Tide(
        distance_km=moon.distance_km * share,
        sway_deg=math.degrees(math.atan2(math.sin(ahead), math.cos(ahead))),
        lift_m=_still_bulge_m(moon) * (share**-3 - 1),
    )
