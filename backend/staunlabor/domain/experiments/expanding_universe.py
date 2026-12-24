"""Everything flies away from us (the page ``hubble``): a field of galaxies whose
distances all grow by the same factor. From whichever of them one looks, all the
others recede, and the farther the faster: ``v = H₀·d``. There is no middle.

**The field** (:func:`field`). A flat slice of space with 529 galaxies, one to a
square of 6.5 Mpc, its place in it drawn by chance (Mulberry32 from a fixed
seed). A made field, not a map of the sky. The picture shows 40 Mpc of it; it is
larger than that, so that galaxies come in from outside as the page goes back in
time, and none of them stands at an edge of the picture's world.

**The growth** (:func:`scale`). A flat universe of matter and a cosmological
constant, with the Planck collaboration's share of matter, 0.315 (arXiv
1807.06209): ``ȧ/a = H₀·√(Ωm/a³ + 1 − Ωm)``, whose solution is
``a = (Ωm/(1 − Ωm))^(1/3)·sinh^(2/3)(1.5·√(1 − Ωm)·H₀·t)``; ``a = 1`` is today,
and the time from ``a = 0`` to it is the age (:func:`age_gyr`). The light and
heat of the early universe are left out: they take off some millions of years.

**What a galaxy sees** (:func:`seen`): every other within 30 Mpc (today), its
distance and the speed along the line of sight, ``H·d`` and, if asked, the
galaxies' own motions on top (the difference of two, drawn from normal
distributions, as strong at every time). At such distances, under a hundredth of
the way light has come since the beginning, "now" and "as we see it" are the same.

**Hubble's measurement** (:data:`NEBULAE`): the 24 distances and speeds of his
table 1 of 1929 (PNAS 15, 168), and the straight line through the origin that
fits them best (:func:`fit`), 424 km/s per Mpc. He took the sun's own motion out
as well, found 465 and 513 in two ways, and rounded to 500. The speeds were good;
his distances were several times too short.

**Left out**: the pull of the galaxies on each other, which holds groups like
ours together and makes clusters; that their own motions move them in the picture
and change with time; the third dimension; the travel time of light.
"""

from __future__ import annotations

import math
from collections.abc import Iterable
from dataclasses import dataclass
from functools import lru_cache

#: One over 1 km/s per Mpc, in thousand million years: 3.0857·10¹⁹ km over 3.1558·10¹⁶ s.
HUBBLE_GYR = 3.085677581491367e19 / 3.15576e16
LIGHT_KM_S = 299_792.458
#: Planck 2018 (arXiv 1807.06209): the constant from the light of the early
#: universe, and the share of matter; SH0ES 2022 (arXiv 2112.04510): the constant from Cepheids and supernovae.
PLANCK = 67.4
CEPHEIDS = 73.04
OMEGA_M = 0.315
#: Hubble's rounded value of 1929, km/s per Mpc, and the earth's age, thousand million years.
HUBBLE_1929 = 500.0
EARTH_GYR = 4.54

#: The field: squares a side, their side and how much of it a galaxy may take, Mpc; half the picture.
CELLS = 23
CELL_MPC = 6.5
STRAY = 0.8
HALF_MPC = 20.0
#: A galaxy at most this far from the picture's middle, across or up, can be home.
HOME_MPC = 16.0
#: Home sees the galaxies that are within this distance today.
REACH_MPC = 30.0
#: What the page can ask.
LEAST_H0 = 50.0
MOST_H0 = 80.0
MOST_OWN = 300.0
MOST_AGO = 8.0
LEAST_LINE = 50.0
MOST_LINE = 700.0
FIELD_SEED = 1929

_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF

#: Hubble 1929, table 1: the nebula, its distance in Mpc, its speed away from the sun in km/s.
NEBULAE: tuple[tuple[str, float, float], ...] = (
    ("S. Mag.", 0.032, 170.0),
    ("L. Mag.", 0.034, 290.0),
    ("6822", 0.214, -130.0),
    ("598", 0.263, -70.0),
    ("221", 0.275, -185.0),
    ("224", 0.275, -220.0),
    ("5457", 0.45, 200.0),
    ("4736", 0.5, 290.0),
    ("5194", 0.5, 270.0),
    ("4449", 0.63, 200.0),
    ("4214", 0.8, 300.0),
    ("3031", 0.9, -30.0),
    ("3627", 0.9, 650.0),
    ("4826", 0.9, 150.0),
    ("5236", 0.9, 500.0),
    ("1068", 1.0, 920.0),
    ("5055", 1.1, 450.0),
    ("7331", 1.1, 500.0),
    ("4258", 1.4, 500.0),
    ("4151", 1.7, 960.0),
    ("4382", 2.0, 500.0),
    ("4472", 2.0, 850.0),
    ("4486", 2.0, 800.0),
    ("4649", 2.0, 1090.0),
)


@dataclass(frozen=True)
class Galaxy:
    """One galaxy: where it is today, Mpc from the picture's middle, and its own
    motion across and up, in units of the typical one."""

    x: float
    y: float
    ux: float
    uy: float


@dataclass(frozen=True)
class Look:
    """What the visitor sets: which galaxy is home, the Hubble constant, how fast
    the galaxies typically move on their own (one direction), how long ago, and
    the line through Hubble's nebulae."""

    home: int = 264
    h0: float = PLANCK
    own_km_s: float = 0.0
    ago_gyr: float = 0.0
    line: float = 200.0

    def __post_init__(self) -> None:
        if self.home not in homes():
            raise ValueError("home is a galaxy near the middle of the picture")
        if not (math.isfinite(self.h0) and LEAST_H0 <= self.h0 <= MOST_H0):
            raise ValueError(f"the Hubble constant lies between {LEAST_H0:g} and {MOST_H0:g} km/s per Mpc")
        if not (math.isfinite(self.own_km_s) and 0 <= self.own_km_s <= MOST_OWN):
            raise ValueError(f"galaxies' own motions lie between 0 and {MOST_OWN:g} km/s")
        if not (math.isfinite(self.ago_gyr) and 0 <= self.ago_gyr <= MOST_AGO):
            raise ValueError(f"the page goes back 0 to {MOST_AGO:g} thousand million years")
        if not (math.isfinite(self.line) and LEAST_LINE <= self.line <= MOST_LINE):
            raise ValueError(f"the line's slope lies between {LEAST_LINE:g} and {MOST_LINE:g} km/s per Mpc")


@dataclass(frozen=True)
class Seen:
    """A galaxy as home sees it: which one, how far, and how fast it recedes (below naught: comes nearer)."""

    index: int
    d_mpc: float
    v_km_s: float


@dataclass(frozen=True)
class SkyFigures:
    """What the page shows of a look: the size of all distances against today's,
    the age then and today, the time ``1/H₀``, the slope of the best line through
    what home sees, how many it sees, how many of them come nearer, and the farthest."""

    scale: float
    age_gyr: float
    today_gyr: float
    hubble_gyr: float
    slope: float
    count: int
    nearing: int
    far_mpc: float
    far_km_s: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


@lru_cache(maxsize=1)
def field() -> tuple[Galaxy, ...]:
    """The page's galaxies, square by square, row by row; their own motions by Box and Muller's rule."""
    galaxies: list[Galaxy] = []
    middle = (CELLS - 1) / 2
    for index in range(CELLS * CELLS):
        row, column = divmod(index, CELLS)
        a, b, c, d = (_draw(FIELD_SEED, 4 * index + k) for k in range(4))
        size, turn = math.sqrt(-2 * math.log(1 - c)), 2 * math.pi * d
        galaxies.append(
            Galaxy(
                x=(column - middle + STRAY * (a - 0.5)) * CELL_MPC,
                y=(row - middle + STRAY * (b - 0.5)) * CELL_MPC,
                ux=size * math.cos(turn),
                uy=size * math.sin(turn),
            )
        )
    return tuple(galaxies)


@lru_cache(maxsize=1)
def homes() -> tuple[int, ...]:
    """The galaxies that can be home, by number."""
    return tuple(i for i, g in enumerate(field()) if max(abs(g.x), abs(g.y)) <= HOME_MPC)


def speed_km_s(d_mpc: float, h: float) -> float:
    """Hubble's law: how fast a galaxy ``d_mpc`` away recedes."""
    return h * d_mpc


def hubble_gyr(h: float) -> float:
    """``1/H``: the time in which the distances would have grown from naught at today's speeds, thousand million years."""
    return HUBBLE_GYR / h


def age_gyr(h0: float) -> float:
    """The age of the flat universe with Planck's share of matter, thousand million years."""
    dark = math.sqrt(1 - OMEGA_M)
    return hubble_gyr(h0) * 2 / (3 * dark) * math.asinh(dark / math.sqrt(OMEGA_M))


def scale(h0: float, ago_gyr: float) -> float:
    """The size of all distances ``ago_gyr`` thousand million years ago, against today's."""
    dark = math.sqrt(1 - OMEGA_M)
    t = age_gyr(h0) - ago_gyr
    return (OMEGA_M / (1 - OMEGA_M)) ** (1 / 3) * math.sinh(1.5 * dark * t / hubble_gyr(h0)) ** (2 / 3)


def rate(h0: float, a: float) -> float:
    """The Hubble constant of the time when all distances were ``a`` of today's, km/s per Mpc."""
    return h0 * math.sqrt(OMEGA_M / a**3 + 1 - OMEGA_M)


def fit(points: Iterable[tuple[float, float]]) -> float:
    """The slope of the straight line through the origin nearest to the points
    (distance, speed), by least squares of the speeds: ``Σvd/Σd²``."""
    pairs = list(points)
    return sum(v * d for d, v in pairs) / sum(d * d for d, _ in pairs)


def misfit(points: Iterable[tuple[float, float]], slope: float) -> float:
    """How far the points stand off the line through the origin, km/s: the root of the mean square."""
    pairs = list(points)
    return math.sqrt(sum((v - slope * d) ** 2 for d, v in pairs) / len(pairs))


def hubbles() -> list[tuple[float, float]]:
    """Hubble's 24 nebulae as points."""
    return [(d, v) for _, d, v in NEBULAE]


def seen(look: Look) -> tuple[Seen, ...]:
    """What home sees at the look's time: every other galaxy that is within reach today."""
    galaxies = field()
    home = galaxies[look.home]
    a = scale(look.h0, look.ago_gyr)
    h = rate(look.h0, a)
    out: list[Seen] = []
    for i, g in enumerate(galaxies):
        dx, dy = g.x - home.x, g.y - home.y
        today = math.hypot(dx, dy)
        if i == look.home or today > REACH_MPC:
            continue
        own = look.own_km_s * ((g.ux - home.ux) * dx + (g.uy - home.uy) * dy) / today
        out.append(Seen(index=i, d_mpc=a * today, v_km_s=speed_km_s(a * today, h) + own))
    return tuple(out)


def figures(look: Look) -> SkyFigures:
    sky = seen(look)
    far = max(sky, key=lambda s: s.d_mpc)
    today = age_gyr(look.h0)
    return SkyFigures(
        scale=scale(look.h0, look.ago_gyr),
        age_gyr=today - look.ago_gyr,
        today_gyr=today,
        hubble_gyr=hubble_gyr(look.h0),
        slope=fit((s.d_mpc, s.v_km_s) for s in sky),
        count=len(sky),
        nearing=sum(s.v_km_s < 0 for s in sky),
        far_mpc=far.d_mpc,
        far_km_s=far.v_km_s,
    )


def redshift(v_km_s: float) -> float:
    """``z = Δλ/λ ≈ v/c``, for speeds far below light's."""
    return v_km_s / LIGHT_KM_S
