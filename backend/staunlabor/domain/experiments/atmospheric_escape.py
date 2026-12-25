"""Where the air has gone (the page ``airless``): how many molecules of a gas are fast enough to leave a planet or moon for
good, and how long heat alone takes to carry the gas away.

**The speeds.** A gas's molecules have Maxwell and Boltzmann's distribution of speeds; the most frequent one is
``v_p = √(2kT/m)`` (Wikipedia, "Maxwell–Boltzmann distribution"). What flies up faster than the escape speed ``v_e = √(2GM/r)``
and hits nothing never comes back. Both meet in one number, the Jeans parameter ``λ = (v_e/v_p)² = GMm/(kTr)``. The share of
molecules above the escape speed is ``erfc(√λ) + 2√(λ/π)·e^(−λ)``: all but the exponential hardly matters.

**The loss** (G. Gronoff et al., "Atmospheric escape processes and planetary atmospheric evolution", JGR Space Physics 125, 2020,
arXiv:2003.03231, eq. (5)): through each square metre of the level where molecules hardly meet any more, ``n·w`` of them leave,
``w = v_p/(2√π)·(1 + λ)·e^(−λ)``. The gas above that level holds ``n·H``, ``H = kT/(mg) = r/λ``; so it would be gone after
``t = H/w`` at this pace. On today's Moon the level is the ground and this is all the gas there is; on the Earth, some 500 km up,
it is only the outermost wisp, and what lies below refills it.

**Straight up** a molecule of speed ``v`` rises ``h = r·x/(1 − x)``, ``x = (v/v_e)²``, by its energy alone.

**What it leaves out.** One temperature everywhere (the Moon's noon has 390 K, its night 95 K); the air below; the slowing by the
fast ones' going (some 25 %); and every loss that is not heat's: sunlight that splits or charges molecules, the solar wind,
impacts, a gas that flows off as a whole, which begins about where ``λ`` falls below 2.5 (:data:`FLOW`, their Table 1).

Powers go down to one in 10^3000, so shares and times are kept as logarithms to the base ten.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Boltzmann's constant, J/K, and the atomic mass unit, kg.
BOLTZMANN = 1.380649e-23
UNIT_KG = 1.66053906660e-27
YEAR_S = 3.15576e7

ESCAPE_KM_S = (1.0, 12.0)
RADIUS_KM = (1000.0, 10000.0)
KELVIN = (50.0, 2000.0)
MASS_U = (1.0, 44.01)

#: Below this Jeans parameter a dense gas flows off as a whole.
FLOW = 2.5
#: As long as the Solar System has been there, years, rounded.
AGE_YEARS = 4.5e9
#: The molecules drawn: this many, each for an equal share of them all.
DRAWN = 40
#: The curve of the speeds: this many steps up to so many times the most frequent speed.
CURVE_STEPS = 48
CURVE_END = 3.2
#: The masses whose times the chart joins, u.
CHART_MASSES = tuple(float(m) for m in range(1, 45))

_LN10 = math.log(10)
_ROOT_PI = math.sqrt(math.pi)


def _within(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


@dataclass(frozen=True)
class Gas:
    """A gas where it leaves its world; as the page starts, nitrogen on the Moon's ground at noon."""

    #: v_e: the escape speed there, km/s.
    escape_km_s: float = 2.38
    #: r: how far from the world's centre, km.
    radius_km: float = 1737.4
    #: T: the gas's temperature, K.
    kelvin: float = 390.0
    #: m: one molecule's mass, u.
    mass_u: float = 28.014

    def __post_init__(self) -> None:
        _within(self.escape_km_s, ESCAPE_KM_S, "the escape speed is 1 to 12 km/s")
        _within(self.radius_km, RADIUS_KM, "the gas leaves 1000 to 10000 km from the centre")
        _within(self.kelvin, KELVIN, "the gas has 50 to 2000 K")
        _within(self.mass_u, MASS_U, "a molecule has 1 to 44.01 u")


def _faster_ln(lam: float) -> float:
    """``ln(erfc(√λ) + 2√(λ/π)·e^(−λ))``: the series below 4, the continued fraction from there, which no underflow stops."""
    x = math.sqrt(lam)
    if lam < 4:
        term, total = x, 0.0
        for n in range(1, 60):
            term *= 2 * lam / (2 * n + 1)
            total += term
        return math.log1p(-2 / _ROOT_PI * math.exp(-lam) * total)
    tail = x
    for n in range(60, 0, -1):
        tail = x + n / 2 / tail
    return -lam + math.log((2 * x + 1 / tail) / _ROOT_PI)


def _drawn() -> tuple[float, ...]:
    """``(v/v_p)²`` of :data:`DRAWN` molecules, the fastest first: the middle one of each equal share."""
    found = []
    for k in range(DRAWN):
        wanted, low, high = math.log((k + 0.5) / DRAWN), 0.0, 12.0
        for _ in range(60):
            middle = (low + high) / 2
            if _faster_ln(middle) > wanted:
                low = middle
            else:
                high = middle
        found.append((low + high) / 2)
    return tuple(found)


_DRAWN = _drawn()


def _probable_m_s(kelvin: float, mass_u: float) -> float:
    """``v_p = √(2kT/m)``."""
    return math.sqrt(2 * BOLTZMANN * kelvin / (mass_u * UNIT_KG))


def _jeans(gas: Gas, mass_u: float) -> float:
    """``λ = (v_e/v_p)²``."""
    return (1000 * gas.escape_km_s / _probable_m_s(gas.kelvin, mass_u)) ** 2


def _years_log10(gas: Gas, mass_u: float) -> float:
    """``t = H/w`` in years, its logarithm: ``H = r/λ``, ``w = v_p/(2√π)·(1 + λ)·e^(−λ)``."""
    lam = _jeans(gas, mass_u)
    height_m = 1000 * gas.radius_km / lam
    pace = _probable_m_s(gas.kelvin, mass_u) / (2 * _ROOT_PI) * (1 + lam)
    return (math.log(height_m / pace / YEAR_S) + lam) / _LN10


def _rise(squares: float, lam: float) -> float | None:
    """How high a molecule flies straight up, in radii of its start; ``None`` if it never returns."""
    x = squares / lam
    return x / (1 - x) if x < 1 else None


@dataclass(frozen=True)
class GasFigures:
    #: λ, the Jeans parameter.
    jeans: float
    #: v_p, the most frequent speed, km/s.
    probable_km_s: float
    #: The share of molecules above the escape speed, its logarithm to the base ten.
    share_log10: float
    #: H: how thick the layer above the level is reckoned, km.
    scale_km: float
    #: t: after how many years that layer would be gone, its logarithm to the base ten.
    years_log10: float
    #: flow, leaves or stays: off as a whole, within the Solar System's age, or not even then.
    kind: str
    #: How high each drawn molecule flies, in radii, the fastest first; ``None`` never returns.
    rises: tuple[float | None, ...]
    #: The speeds' curve: speed, km/s, and how frequent it is, the most frequent as one.
    curve: tuple[tuple[float, float], ...]
    #: Every whole mass, u, and its time's logarithm, years.
    by_mass: tuple[tuple[float, float], ...]


def _kind(lam: float, years_log10: float) -> str:
    if lam < FLOW:
        return "flow"
    return "leaves" if years_log10 < math.log10(AGE_YEARS) else "stays"


def figures(gas: Gas) -> GasFigures:
    """The page's numbers."""
    lam = _jeans(gas, gas.mass_u)
    probable = _probable_m_s(gas.kelvin, gas.mass_u) / 1000
    years = _years_log10(gas, gas.mass_u)
    steps = [CURVE_END * i / CURVE_STEPS for i in range(CURVE_STEPS + 1)]
    return GasFigures(
        jeans=lam,
        probable_km_s=probable,
        share_log10=_faster_ln(lam) / _LN10,
        scale_km=gas.radius_km / lam,
        years_log10=years,
        kind=_kind(lam, years),
        rises=tuple(_rise(squares, lam) for squares in _DRAWN),
        curve=tuple((u * probable, u * u * math.exp(1 - u * u)) for u in steps),
        by_mass=tuple((m, _years_log10(gas, m)) for m in CHART_MASSES),
    )
