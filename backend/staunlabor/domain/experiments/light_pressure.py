"""Light that pushes: a sail of foil starts from the Earth's way round the Sun, pushed
by sunlight alone, and the reader tilts it.

**The push** (:func:`pressure_pa`). Light of the irradiance ``I`` carries the momentum
``I/c`` through each square metre a second; a mirror sends it back and takes twice as
much (Wikipedia, "Radiation pressure", "Solar sail"): ``2I/c = 9.08`` µPa at the Earth's
distance, thinning out with the square of the distance as the light does. On a sail tilted
by ``α`` the push falls with ``cos²α``, once because less light meets it and once because
only the part across the sail counts, and it points straight off the sail's back. How much
of a perfect mirror's push a sail gets is a number of its own (:attr:`Sail.share`):
90 % for an actual sail (Wikipedia), 63 % from what JAXA measured on IKAROS, 1.12 mN, reckoned as if at
1 au. It was farther out (its companion Akatsuki stood at 1.065 au on 9 July 2010, JPL Horizons), so its
mirror was better than that: some 71 % there.

**The way** (:func:`fly`). Gravity and light both fall off with the square of the distance,
so their ratio ``β``, the lightness number, stays the same all the way. The sail starts at
the Earth's distance with the Earth's speed on a round way, far from the Earth itself, and
keeps its tilt to the light. Its push then has a part straight outwards, ``cos³α``, and a
part along its way, ``cos²α·sin α`` (:func:`along_share`), which drives it on or brakes it.
The motion is stepped with Runge-Kutta in thousandths of a year, for three years, or until
it is 0.2 or 4 times as far from the Sun as the Earth is.

**What it leaves out.** The planets' pull, the Earth's above all, which a real craft has to
leave first; the planets' own places: a sail as far out as Mars has not met Mars; the ways'
tilts and ovals; that light a sail swallows pushes along the light, not across the
sail, so that a dull tilted sail brakes or drives less than here; what it gives off as heat; wrinkles, turning, and a foil that gets too hot near the Sun. The
start's sail, a hundred metres a side and ten grams a square metre with everything on it, is
assumed, twice as heavy as JPL's design of the 1970s without its load; IKAROS had 1.6 kilograms
a square metre.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Sun's irradiance at the Earth's distance, W/m² (IAU 2015, nominal); the speed of light, m/s.
SUN_W_M2 = 1361.0
LIGHT_M_S = 299_792_458.0
#: The Sun's GM, m³/s² (Pitjeva 2015); the astronomical unit, m; a year, s.
SUN_GM = 1.32712440042e20
AU_M = 149_597_870_700.0
YEAR_S = 365.25 * 86_400
#: Weight on Earth, m/s².
G0 = 9.80665
#: The Sun's GM in astronomical units and years.
GM_AU3_Y2 = SUN_GM / AU_M**3 * YEAR_S**2

#: How far from the Sun Mars and Venus are, in the Earth's distances, as Wikipedia's table rounds them.
MARS_AU = 1.52
VENUS_AU = 0.72

#: IKAROS: its sail's side, m, its mass, kg, and the push JAXA measured, N.
IKAROS_EDGE_M = 14.0
IKAROS_KG = 310.0
IKAROS_N = 1.12e-3
#: A grain of quartz sand a millimetre across: its density, kg/m³.
QUARTZ_KG_M3 = 2650.0

#: The tilt that drives a sail most along its way: arctan(1/√2).
BEST_TILT_DEG = math.degrees(math.atan(1 / math.sqrt(2)))

#: The bounds: a square sail's side, m; the whole craft, kg; the share of a perfect mirror's push; the tilt.
EDGE_M = (10.0, 150.0)
MASS_KG = (50.0, 500.0)
SHARE = (0.4, 1.0)
TILT_DEG = (-90.0, 90.0)

#: The flight shown, years, its steps and how many of them lie between two places kept.
SHOWN_Y = 3.0
STEPS = 3000
KEPT_EVERY = 4
#: Where the flight ends early, in the Earth's distances: near the Sun and far out.
NEAR_AU = 0.2
FAR_AU = 4.0


@dataclass(frozen=True)
class Sail:
    #: The side of the square sail, m, and the mass of the whole craft, kg.
    edge_m: float = 100.0
    mass_kg: float = 100.0
    #: How much of a perfect mirror's push it gets.
    share: float = 0.9
    #: How far the sail is tilted from facing the Sun: above naught the light pushes it on, below it brakes.
    tilt_deg: float = 35.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.edge_m) and EDGE_M[0] <= self.edge_m <= EDGE_M[1]):
            raise ValueError("the sail is 10 to 150 m a side")
        if not (math.isfinite(self.mass_kg) and MASS_KG[0] <= self.mass_kg <= MASS_KG[1]):
            raise ValueError("the craft has 50 to 500 kg")
        if not (math.isfinite(self.share) and SHARE[0] <= self.share <= SHARE[1]):
            raise ValueError("the sail gets 40 to 100 % of a perfect mirror's push")
        if not (math.isfinite(self.tilt_deg) and TILT_DEG[0] <= self.tilt_deg <= TILT_DEG[1]):
            raise ValueError("the sail is tilted by at most 90 degrees")


def pressure_pa(share: float, distance_au: float) -> float:
    """``share·2I/(c·R²)``: the push on a square metre facing the Sun."""
    if not (math.isfinite(distance_au) and distance_au > 0):
        raise ValueError("the sail is some way from the Sun")
    return share * 2 * SUN_W_M2 / LIGHT_M_S / distance_au**2


def facing_n(sail: Sail) -> float:
    """The push on the whole sail at the Earth's distance, if it faced the Sun."""
    return pressure_pa(sail.share, 1.0) * sail.edge_m**2


def lightness(sail: Sail) -> float:
    """``β``: the push on the sail facing the Sun over the Sun's pull on the craft, the same everywhere."""
    return facing_n(sail) / (sail.mass_kg * SUN_GM / AU_M**2)


def along_share(tilt_deg: float) -> float:
    """``cos²α·sin α``: the push along the way over the full push; below naught it brakes."""
    a = math.radians(tilt_deg)
    return math.cos(a) ** 2 * math.sin(a)


def out_share(tilt_deg: float) -> float:
    """``cos³α``: the push straight away from the Sun over the full push; never below naught."""
    return math.cos(math.radians(tilt_deg)) ** 3


@dataclass(frozen=True)
class Place:
    #: Years since the start; the place, in the Earth's distances, the Sun at naught.
    t_y: float
    x_au: float
    y_au: float


@dataclass(frozen=True)
class Flight:
    places: tuple[Place, ...]
    #: When the sail is first as far from the Sun as Mars and as Venus, years; ``None`` if never.
    mars_y: float | None
    venus_y: float | None
    #: The nearest and the furthest of all its steps.
    nearest_au: float
    furthest_au: float
    #: What ended it: ``time``, ``near`` or ``far``.
    end: str


_State = tuple[float, float, float, float]


def _moved(s: _State, k: _State, h: float) -> _State:
    return (s[0] + h * k[0], s[1] + h * k[1], s[2] + h * k[2], s[3] + h * k[3])


def _rate(s: _State, out: float, along: float) -> _State:
    """Speed and acceleration: ``out`` and ``along`` are the two parts of the push and pull at 1, times ``R²``."""
    x, y, u, v = s
    cube = math.hypot(x, y) ** 3
    return (u, v, (out * x - along * y) / cube, (out * y + along * x) / cube)


def _step(s: _State, out: float, along: float, h: float) -> _State:
    k1 = _rate(s, out, along)
    k2 = _rate(_moved(s, k1, h / 2), out, along)
    k3 = _rate(_moved(s, k2, h / 2), out, along)
    k4 = _rate(_moved(s, k3, h), out, along)
    return (
        s[0] + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        s[1] + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        s[2] + h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
        s[3] + h / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]),
    )


def fly(sail: Sail) -> Flight:
    """The sail's way for three years from the Earth's distance and with the Earth's speed."""
    beta = lightness(sail)
    out = GM_AU3_Y2 * (beta * out_share(sail.tilt_deg) - 1)
    along = GM_AU3_Y2 * beta * along_share(sail.tilt_deg)
    h = SHOWN_Y / STEPS
    state: _State = (1.0, 0.0, 0.0, math.sqrt(GM_AU3_Y2))
    places = [Place(0.0, 1.0, 0.0)]
    mars = venus = None
    nearest = furthest = 1.0
    end = "time"
    for i in range(1, STEPS + 1):
        state = _step(state, out, along, h)
        distance = math.hypot(state[0], state[1])
        nearest = min(nearest, distance)
        furthest = max(furthest, distance)
        if mars is None and distance >= MARS_AU:
            mars = i * h
        if venus is None and distance <= VENUS_AU:
            venus = i * h
        if distance <= NEAR_AU:
            end = "near"
        elif distance >= FAR_AU:
            end = "far"
        if i % KEPT_EVERY == 0 or end != "time":
            places.append(Place(i * h, state[0], state[1]))
        if end != "time":
            break
    return Flight(tuple(places), mars, venus, nearest, furthest, end)


@dataclass(frozen=True)
class SailFigures:
    #: What a square metre of the sail carries, the whole craft shared out, g.
    loading_g_m2: float
    #: β, facing the Sun.
    lightness: float
    #: The push at the Earth's distance with this tilt, N, and what weighs as much on Earth, g.
    push_n: float
    weight_g: float
    #: How fast it speeds up by that, mm/s², and how much speed a day of it gives, m/s.
    gain_mm_s2: float
    day_m_s: float


def figures(sail: Sail) -> SailFigures:
    """The page's numbers for one sail, at the Earth's distance."""
    push = facing_n(sail) * math.cos(math.radians(sail.tilt_deg)) ** 2
    gain = push / sail.mass_kg
    return SailFigures(
        loading_g_m2=1000 * sail.mass_kg / sail.edge_m**2,
        lightness=lightness(sail),
        push_n=push,
        weight_g=1000 * push / G0,
        gain_mm_s2=1000 * gain,
        day_m_s=gain * 86_400,
    )
