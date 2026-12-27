"""The V behind the ship (the page ``shipwake``): the waves behind a duck, a tanker's bow and a
speedboat, added up direction by direction until the V stands on the water.

**One wave that keeps up** (:func:`wavelength_m`, :func:`ray_deg`). In deep water a wave of the
wavenumber ``k`` runs at ``c = √(g/k)`` and its energy at half of that (M. Rabaud, F. Moisy, "Ship
wakes: Kelvin or Mach angle?", 2013, arXiv 1304.2653). Only the waves that keep up with the ship
stand still beside it: ``v·cos θ = c`` for one that runs at the angle ``θ`` to the ship's way. So
each direction has one wavelength, ``λ = λ_g·cos²θ`` with ``λ_g = 2πv²/g``. The ship has gone
``v·t`` while the wave's energy went ``v·t·cos θ/2``, and seen from the ship the wave lies at
``tan α = tan θ/(1 + 2·tan²θ)`` beside its way (their equation 2, written with ``θ``). That angle
has a greatest value, ``arcsin(1/3)`` at ``tan θ = 1/√2``, whatever ``v`` and ``g``: the V's edge.

**All of them** (:func:`level`). The water behind a round push of the size ``b`` that moves at
``v`` is the sum over all directions of A. Darmon, M. Benzaquen and E. Raphaël, "Kelvin wake
pattern at large Froude numbers" (2014, arXiv 1309.6751), equation 2.8, with their push
(equation 3.1). With ``τ = tan θ`` and lengths in units of ``v²/g`` it reads
``∫ (1 + τ²)·P·sin(√(1 + τ²)·x)·cos(τ·√(1 + τ²)·y) dτ``, a plain sum of waves. It holds some way
behind the ship; the hump of water under the ship itself is left out. The reader may stop the
sum at a direction.

**Where the waves are strongest** (:func:`strength`, :func:`strongest_deg`). The root mean square
of the water along a ray from the ship, over the outer part of the picture, and the ray on which it
is greatest: at the edge for a slow push, further in for a fast one ("the angle corresponding to
the maximum amplitude of the waves scales as Fr⁻¹", ibid., while the edge stays). P damps only
waves much shorter than the push. The faster it moves, the longer all its waves are, so those that
run further aside than the edge's come through too, and they lie nearer the middle. That a ship raises
no waves longer than itself is Rabaud and Moisy's assumption; this sum does without it.

**The page's three** (``CRAFTS``). How large the push is and how fast it moves is chosen by the
page; no source gives it. For the tanker it stands for the blunt bow, not the whole ship.

**What it leaves out.** Hulls: a real ship's bow and stern each make a V, and a smooth round push
slower than the page allows makes almost none, where a sharp bow still does. The surface tension
(it shapes the smallest ripples), the depth (deep is more than half a wavelength), friction,
the propeller's white water, currents, wind waves, breaking, and how high the waves are.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

#: Gravity, m/s².
G = 9.81
KMH = 3.6


@dataclass(frozen=True)
class Craft:
    """A push on the water: how large it is, m, the speed it starts with and those the page lets it have, km/h."""

    size_m: float
    usual_kmh: float
    slowest_kmh: float
    fastest_kmh: float


CRAFTS = {
    "duck": Craft(0.15, 2.2, 1.6, 3.0),
    "tanker": Craft(23.0, 27.0, 20.0, 34.0),
    "speedboat": Craft(5.0, 54.0, 10.0, 60.0),
}

#: How far back the picture reaches: so many longest waves, or so many sizes of the push if that is less.
WAVES_BACK = 6.0
SIZES_BACK = 36.0
#: Half the picture's height as a share of its length.
HALF = 0.4
#: The sum stops where the push raises waves e⁻¹² times weaker than the longest, and its steps
#: turn no wave in the picture by more than this many radians; at least so many steps.
DEEPEST = 12.0
TURN = 0.8
LEAST_STEPS = 200
#: The first direction the reader can stop at, degrees.
FIRST_DEG = 1.0
#: The rays the strength is taken on, degrees, and the outer part of the picture it is taken over.
RAYS_DEG = 25.0
RAY_STEP_DEG = 0.5
STRETCH = (0.4, 1.0)
SAMPLES = 24


@dataclass(frozen=True)
class Setup:
    """What crosses the water, how fast, and up to which direction its waves are added up."""

    craft: str = "duck"
    speed_kmh: float = 2.2
    upto_deg: float = 90.0

    def __post_init__(self) -> None:
        if self.craft not in CRAFTS:
            raise ValueError(f"what crosses the water is one of {', '.join(CRAFTS)}")
        c = CRAFTS[self.craft]
        if not (math.isfinite(self.speed_kmh) and c.slowest_kmh <= self.speed_kmh <= c.fastest_kmh):
            raise ValueError(f"the {self.craft} goes {c.slowest_kmh:g} to {c.fastest_kmh:g} km/h")
        if not (math.isfinite(self.upto_deg) and FIRST_DEG <= self.upto_deg <= 90):
            raise ValueError(f"the waves are added up to a direction of {FIRST_DEG:g} to 90 degrees")


def wavelength_m(speed_kmh: float) -> float:
    """``λ_g = 2πv²/g``: the longest wave that keeps up, straight behind the ship, m."""
    v = speed_kmh / KMH
    return 2 * math.pi * v * v / G


def froude(s: Setup) -> float:
    """``Fr = v/√(g·b)``: the speed against the size of the push."""
    return s.speed_kmh / KMH / math.sqrt(G * CRAFTS[s.craft].size_m)


def ray_deg(theta_deg: float) -> float:
    """``tan α = tan θ/(1 + 2·tan²θ)``: where, seen from the ship, a wave that runs at ``θ`` lies."""
    if not (math.isfinite(theta_deg) and 0 <= theta_deg < 90):
        raise ValueError("a wave runs at 0 to less than 90 degrees to the ship's way")
    t = math.tan(math.radians(theta_deg))
    return math.degrees(math.atan(t / (1 + 2 * t * t)))


def edge_wave_deg() -> float:
    """``tan θ = 1/√2``: the direction whose waves lie furthest out."""
    return math.degrees(math.atan(1 / math.sqrt(2)))


def back_m(s: Setup) -> float:
    """How far behind the ship the picture reaches, m."""
    return min(WAVES_BACK * wavelength_m(s.speed_kmh), SIZES_BACK * CRAFTS[s.craft].size_m)


def steepest(s: Setup) -> float:
    """``τ = tan θ`` where the sum ends: ``P = exp(−((1 + τ²)/(2π·Fr²))²)``, down to ``e^−DEEPEST`` of what it is at 0."""
    slow = 1 / (2 * math.pi * froude(s) ** 2)
    return math.sqrt(math.sqrt(slow * slow + DEEPEST) / slow - 1)


@lru_cache(maxsize=64)
def waves(s: Setup) -> tuple[tuple[float, float, float], ...]:
    """The sum's waves: along and across, in turns of ``g/v²`` a metre, and how much of each; the whole
    sum's shares add up to 1, a sum stopped at a direction has fewer of the same waves."""
    slow, last = 1 / (2 * math.pi * froude(s) ** 2), steepest(s)
    reach = 2 * math.pi * back_m(s) / wavelength_m(s.speed_kmh)
    steps = max(LEAST_STEPS, math.ceil((2 * last * last * HALF + last) * reach / TURN))
    step = last / steps
    stop = math.inf if s.upto_deg == 90 else math.tan(math.radians(s.upto_deg))
    out: list[tuple[float, float, float]] = []
    total = 0.0
    for i in range(steps):
        t = (i + 0.5) * step
        q = 1 + t * t
        share = q * math.exp(slow * slow * (1 - q * q))
        total += share
        if t <= stop:
            out.append((math.sqrt(q), t * math.sqrt(q), share))
    return tuple((along, across, share / total) for along, across, share in out)


def level(s: Setup, x_m: float, y_m: float) -> float:
    """The water ``x_m`` behind the ship and ``y_m`` beside its way: 1 would be every wave's crest in one place."""
    if x_m <= 0:
        return 0.0
    k = 2 * math.pi / wavelength_m(s.speed_kmh)
    x, y = k * x_m, k * y_m
    return sum(share * math.sin(along * x) * math.cos(across * y) for along, across, share in waves(s))


def strength(s: Setup, angle_deg: float) -> float:
    """The root mean square of the water along a ray, over the outer part of the picture; the whole sum's."""
    whole = Setup(s.craft, s.speed_kmh)
    a, back = math.radians(angle_deg), back_m(s)
    first, end = STRETCH
    total = 0.0
    for i in range(SAMPLES):
        r = back * (first + (end - first) * (i + 0.5) / SAMPLES)
        total += level(whole, r * math.cos(a), r * math.sin(a)) ** 2
    return math.sqrt(total / SAMPLES)


@lru_cache(maxsize=64)
def fan(craft: str, speed_kmh: float) -> tuple[float, ...]:
    """The strength on every ray from straight behind to ``RAYS_DEG``, the strongest 1."""
    s = Setup(craft, speed_kmh)
    found = [strength(s, i * RAY_STEP_DEG) for i in range(round(RAYS_DEG / RAY_STEP_DEG) + 1)]
    most = max(found)
    return tuple(f / most for f in found)


def strongest_deg(s: Setup) -> float:
    """The ray with the strongest waves: the top of the parabola through the greatest strength and its neighbours."""
    f = fan(s.craft, s.speed_kmh)
    i = f.index(max(f))
    if i in (0, len(f) - 1):
        return i * RAY_STEP_DEG
    below, top, above = f[i - 1 : i + 2]
    return RAY_STEP_DEG * (i + 0.5 * (below - above) / (below - 2 * top + above))


@dataclass(frozen=True)
class ShipwakeFigures:
    """What the page's tiles and sentences show."""

    #: Half the V's opening, degrees: the same for all.
    edge_deg: float
    #: Where the strongest waves run, degrees beside the way.
    strongest_deg: float
    #: From crest to crest straight behind the ship and at the V's edge, m.
    behind_m: float
    edge_wave_m: float
    #: How strong the water straight behind the ship is, against the strongest.
    middle: float
    froude: float
    #: The direction beyond which the push raises no waves worth adding, degrees.
    last_deg: float
    #: How wide the V is at the end of the picture, m, and how far back that is.
    width_m: float
    back_m: float
    #: Deep is more than this, m.
    deep_m: float


def figures(s: Setup) -> ShipwakeFigures:
    longest, back, edge = wavelength_m(s.speed_kmh), back_m(s), ray_deg(edge_wave_deg())
    return ShipwakeFigures(
        edge_deg=edge,
        strongest_deg=strongest_deg(s),
        behind_m=longest,
        edge_wave_m=longest * math.cos(math.radians(edge_wave_deg())) ** 2,
        middle=fan(s.craft, s.speed_kmh)[0],
        froude=froude(s),
        last_deg=math.degrees(math.atan(steepest(s))),
        width_m=2 * back * math.tan(math.radians(edge)),
        back_m=back,
        deep_m=longest / 2,
    )
