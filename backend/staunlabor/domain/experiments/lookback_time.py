"""The telescope looks into the past (the page ``lookback``): how old the light is that arrives from fifteen things in the
sky, how far away they are today, and why the farthest are farther than their light has flown.

**Near things** (:data:`TARGETS`, those with a distance). The light of a thing ``d`` light-years away has flown ``d`` years.
From the Moon to the galaxy NGC 4993 the page takes the measured distance (Wikipedia's articles on each) and leaves the
growth of space out: over those 140 million light-years it changes the light's time by half a percent, less than the
distance is known to; inside the Milky Way and its neighbours nothing grows at all.

**Far things** (those with a redshift). A flat universe of matter, radiation and a cosmological constant with the Planck
collaboration's Hubble constant and share of matter (:mod:`expanding_universe`; Planck 2018, arXiv:1807.06209). With ``a``
the size of all distances, today 1, and ``E = √(Ωr/a⁴ + Ωm/a³ + ΩΛ)`` (:func:`flown`):

* the time the light was under way: ``t = (1/H₀)·∫da/(a·E)`` from ``a = 1/(1 + z)`` to 1;
* the distance today: ``D = (c/H₀)·∫da/(a²·E)`` over the same stretch; when the light left it was ``a·D``.

Both integrals run in ``s = √(Ωr + Ωm·a)``, in which they are smooth back to ``a = 0``, by Simpson's rule.

**Under way** (:func:`moment`). The light that will reach us has, at size ``a``, the stretch from ``a`` to 1 before it,
which measures ``a·(c/H₀)·∫da/(a²·E)`` then. It grows as long as that is more than ``c/H``, the distance at which space
grows as fast as light flies: the oldest light first moved away from us (:func:`turning`).

**Earth then** (:data:`EVENTS`). Eleven dates of the Earth's past, round figures; ``younger`` counts those that had not
yet happened when the light left.

**Left out**: our own motion and the things' own; that the dates and most distances are uncertain by some percent, a few
by more; that the first light went free over thousands of years and not at one stroke; what gravitational waves or
neutrinos could show from before it. The model's age hangs on Planck's numbers.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments.expanding_universe import HUBBLE_GYR, OMEGA_M, PLANCK

#: A light-year in km (the IAU's: 365.25 days of light), and the light-seconds in it, which are the seconds of its year.
LIGHT_YEAR_KM = 9_460_730_472_580.8
YEAR_S = 31_557_600.0
#: An astronomical unit, km.
AU_KM = 149_597_870.7
#: ``c/H₀`` in light-years, which is ``1/H₀`` in years.
HUBBLE_YR = 1e9 * HUBBLE_GYR / PLANCK
#: Light at 2.7255 K and three kinds of neutrinos taken as weightless, as a share of the critical density.
OMEGA_R = 9.21e-5
OMEGA_L = 1 - OMEGA_M - OMEGA_R

#: What one can look at, near to far: its name, its distance in light-years (0: from its redshift), its redshift (0: from its distance).
TARGETS: tuple[tuple[str, float, float], ...] = (
    ("moon", 384_402 / LIGHT_YEAR_KM, 0.0),
    ("sun", AU_KM / LIGHT_YEAR_KM, 0.0),
    ("neptune", 30.1 * AU_KM / LIGHT_YEAR_KM, 0.0),
    ("alpha", 4.344, 0.0),
    ("pleiades", 444.0, 0.0),
    ("orion", 1267.0, 0.0),
    ("omega", 17_090.0, 0.0),
    ("magellan", 163_000.0, 0.0),
    ("andromeda", 2.5e6, 0.0),
    ("virgo", 53.5e6, 0.0),
    ("merger", 140e6, 0.0),
    ("quasar", 0.0, 0.158),
    ("twin", 0.0, 1.41),
    ("young", 0.0, 14.44),
    ("glow", 0.0, 1089.92),
)
#: What happened on Earth, years ago, the latest first.
EVENTS: tuple[tuple[str, float], ...] = (
    ("telescope", 418.0),
    ("writing", 5_200.0),
    ("ice", 11_700.0),
    ("sapiens", 300_000.0),
    ("homo", 2.8e6),
    ("dinosaurs_end", 66e6),
    ("dinosaurs", 233e6),
    ("cambrian", 538.8e6),
    ("oxygen", 2.43e9),
    ("life", 3.5e9),
    ("earth", 4.54e9),
)
#: Simpson's rule: an even number of steps; halvings of a search; points of a drawn way.
STEPS = 200
HALVINGS = 60
WAY_POINTS = 61


@dataclass(frozen=True)
class Look:
    """Which thing one looks at (its place in :data:`TARGETS`), and how much of its light's time has passed, percent."""

    target: int = 8
    way_pct: float = 100.0

    def __post_init__(self) -> None:
        if not (float(self.target).is_integer() and 0 <= self.target < len(TARGETS)):
            raise ValueError(f"the things to look at are numbered 0 to {len(TARGETS) - 1}")
        if not 0 <= self.way_pct <= 100:
            raise ValueError("the light has 0 to 100 percent of its time behind it")


@dataclass(frozen=True)
class Moment:
    """A moment of the light's way: years since it left, how far it then is from us and how far the thing is, light-years."""

    elapsed_yr: float
    light_ly: float
    thing_ly: float


@dataclass(frozen=True)
class Figures:
    """What the page shows: the light's time, the distance today and when it left, how many times all distances have grown
    since, the universe's age then, the moment looked at, when the light was farthest from us and how far, and how many
    of the Earth's dates had not yet come when it left."""

    travel_yr: float
    distance_ly: float
    then_ly: float
    stretch: float
    age_then_yr: float
    now: Moment
    turned_yr: float
    farthest_ly: float
    younger: int


def _root(a: float) -> float:
    """The variable the integrals run in."""
    return math.sqrt(OMEGA_R + OMEGA_M * a)


def _size(s: float) -> float:
    """The size of all distances at the variable ``s``."""
    return max(0.0, (s * s - OMEGA_R) / OMEGA_M)


def flown(start: float, end: float) -> tuple[float, float]:
    """Between two sizes ``a``: the light's time in years, and the distance it covers as that distance is today, light-years."""
    first, step = _root(start), (_root(end) - _root(start)) / STEPS
    time = way = 0.0
    for k in range(STEPS + 1):
        s = first + k * step
        a = _size(s)
        weight = 1 if k in (0, STEPS) else 4 if k % 2 else 2
        slice_ = weight * 2 * s / (OMEGA_M * math.sqrt(s * s + OMEGA_L * a**4))
        way += slice_
        time += slice_ * a
    return time * step / 3 * HUBBLE_YR, way * step / 3 * HUBBLE_YR


def light_edge(a: float) -> float:
    """``c/H`` when all distances were ``a`` of today's: where space grows as fast as light flies, light-years."""
    return HUBBLE_YR / math.sqrt(OMEGA_R / a**4 + OMEGA_M / a**3 + OMEGA_L)


def turning(start: float) -> float:
    """The size of all distances at which light on its way to us since ``start`` stops moving away; ``start`` if it never does."""

    def recedes(a: float) -> bool:
        return a * flown(a, 1.0)[1] > light_edge(a)

    if not recedes(start):
        return start
    low, high = math.log(start), 0.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        low, high = (middle, high) if recedes(math.exp(middle)) else (low, middle)
    return math.exp((low + high) / 2)


def _at(start: float, distance_ly: float, a: float) -> Moment:
    """The moment at size ``a`` of light that left at ``start``."""
    return Moment(flown(start, a)[0], a * flown(a, 1.0)[1], a * distance_ly)


def moment(target: int, share: float) -> Moment:
    """Where the light and the thing are once a ``share`` (0 to 1) of the light's time has passed."""
    _, near_ly, redshift = TARGETS[target]
    if not redshift:
        return Moment(share * near_ly, (1 - share) * near_ly, near_ly)
    start = 1 / (1 + redshift)
    whole, distance = flown(start, 1.0)
    if share in (0, 1):
        return _at(start, distance, 1.0 if share else start)
    low, high = _root(start), _root(1.0)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        low, high = (middle, high) if flown(start, _size(middle))[0] < share * whole else (low, middle)
    return _at(start, distance, _size((low + high) / 2))


def _sizes(start: float, end: float) -> tuple[float, ...]:
    """The sizes from one to the other, evenly from root to root; the ends as they are, not up to rounding."""
    first, span = _root(start), _root(end) - _root(start)
    return (start, *(_size(first + k / (WAY_POINTS - 1) * span) for k in range(1, WAY_POINTS - 1)), end)


def way(target: int) -> tuple[Moment, ...]:
    """The light's way from leaving to arriving, for drawing."""
    redshift = TARGETS[target][2]
    if not redshift:
        return moment(target, 0.0), moment(target, 1.0)
    start = 1 / (1 + redshift)
    distance = flown(start, 1.0)[1]
    return tuple(_at(start, distance, a) for a in _sizes(start, 1.0))


@lru_cache(maxsize=1)
def age_yr() -> float:
    """The universe's age in the model, years."""
    return flown(0.0, 1.0)[0]


def horizon() -> tuple[tuple[float, float], ...]:
    """Light of every age, from today's to the beginning's: its time in years, and how far away today what sent it is."""
    return tuple(flown(a, 1.0) for a in _sizes(1.0, 0.0))


def figures(look: Look) -> Figures:
    _, near_ly, redshift = TARGETS[look.target]
    start = 1 / (1 + redshift)
    travel, distance = flown(start, 1.0) if redshift else (near_ly, near_ly)
    farthest = _at(start, distance, turning(start)) if redshift else moment(look.target, 0.0)
    return Figures(
        travel_yr=travel,
        distance_ly=distance,
        then_ly=start * distance,
        stretch=1 + redshift,
        age_then_yr=age_yr() - travel,
        now=moment(look.target, look.way_pct / 100),
        turned_yr=farthest.elapsed_yr,
        farthest_ly=farthest.light_ly,
        younger=sum(ago < travel for _, ago in EVENTS),
    )
