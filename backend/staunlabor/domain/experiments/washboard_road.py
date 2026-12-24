"""The washboard in the gravel road: a blade pushes over a ring of sand, lap after
lap; above a critical speed any unevenness grows into regular ripples, below it the
same blade smooths the road.

The model is that of Percier, Manneville and Taberlet, "Modeling Washboard Road: from
experimental measurements to linear stability analysis" (arXiv:1209.5560, Phys.
Rev. E 87, 012203, 2013): a blade held down by its weight alone, without a wheel, a
spring or a motor of its own, whose forces they measured on dry sand. That a blade
does what a rolling wheel does they take from Bitbol, Taberlet, Morris and
McElwaine (arXiv:0903.4586, Phys. Rev. E 79, 061308, 2009); that a wheel needs no
suspension for it from Taberlet, Morris and McElwaine (arXiv:0711.3872, Phys. Rev.
Lett. 99, 068003, 2007).

**One pass** (:func:`gain`). The blade at the height ``y`` pushes a heap ``M`` of
sand and is carried by it, ``m·ÿ = −m·g + μ·g·M + b·(h₋ − y) + c·(ḣ₋ − ẏ)``, with
``h₋`` the road it finds; the heap takes what the blade cuts, ``Ṁ = ρ·v·(h₋ − h)``;
and the road it leaves is its own path, a little flatter: ``h = χ·y``. For a ripple
of the wavenumber ``k`` that gives a complex number, its size after a pass by its
size before: ``G = χ·(α − γk² + iβk)/(αχ − γk² + i(βk − k³))``, whose logarithm is
the paper's growth rate, equation (10). The turn of ``G`` says how far the ripple
has moved along the road (:func:`creep_m`); the paper does not use it: derived.

**The road** (:class:`Wave`, :func:`graded`). A ring of 2.5 m (the paper's track is
80 cm across), so only ripples of which a whole number fits the lap: 4 to 50, the
wavenumbers 10 to 126 per metre the paper measured over. The grader leaves a small
unevenness of all of them, the long ones higher, drawn from a seed (Mulberry32);
its size is the exhibit's own.

**Where the model ends** (:func:`drive`). The sand can push the blade up, never pull
it down: the lift ``m·(g + ÿ)`` cannot fall below naught. Where the pass would need
that, the blade takes off, the straight-line model no longer holds, and no pass is
made. The paper's analysis stops there too ("fails to include the saturation").

**The sand's density** is not in the paper. ``ρ`` counts the density times the
blade's width; 145 kg/m² is chosen so that a blade of 300 g has the critical speed
read off the paper's Figure 10, 0.9 m/s. The density Bitbol and others name for
their sand, 1201 kg/m³, would give 174 kg/m² and 1.02 m/s.

**Against the papers.** The critical speeds agree with those of the paper's Figure 10
to 3 %; whether its circles were measured or come from its model, the paper does not
clearly say. The critical speed grows as ``m^0.38`` here, ``0.35``
in the paper, ``0.25`` in the earlier experiment. The fastest ripple fits less well:
measured with 0.3 kg of sand before the blade, by ``m = μ·M`` a blade of 168 g, it is
19.5 cm long at 1.1 m/s, here 14.7. The ripples here always creep forwards; under a wheel
they do, but under a blade just above the critical speed Bitbol and others saw them
creep backwards, and a wheel's ripples took 200 to 300 passes for one wavelength
(Taberlet and others, in their simulation), not the 18 of the exhibit's start: the
creep is the model's weak side. A heavier blade makes longer ripples here; under a wheel
Taberlet and others found the opposite, higher and shorter ones.

**What it leaves out.** Ripples once the blade flies: they stop growing, merge and
grow longer. The heap's own length. A wheel: how it sinks in, that it packs the
sand. A car's springs and tyres, the road's stones, its moisture, sand thrown
aside. Car speeds: the numbers hold for a blade of some hundred grams.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The paper's measured constants: the blade's friction μ at 45°, the share χ of its
#: path that stays in the road, the sand's spring b = B₀·v (kg/(m·s)), its brake
#: c = C₀·m·g·ρ·χ·v/(v + v₀)² (C₀ in m/kg, v₀ in m/s).
FRICTION = 0.56
IMPRINT = 0.9
SPRING_B0 = 560.0
BRAKE_C0 = 8.7e-2
BRAKE_V0 = 0.1
#: ρ: the sand's density times the blade's width, kg/m² (chosen, see above).
SAND_KG_M2 = 145.0

#: The ring of sand, and the numbers of ripples that fit it.
LAP_M = 2.5
FEWEST = 4
MOST = 50
#: The grader's unevenness: a wave of n ripples to the lap is this over n high, m.
ROUGH_M = 1.2e-3
#: Places along the lap where the blade's lift is looked at.
PLACES = 250

LEAST_KG = 0.1
MOST_KG = 1.0
LEAST_MS = 0.2
MOST_MS = 2.0
MOST_SEED = 0xFFFFFFFF
#: The exhibit's first road.
EXHIBIT_SEED = 1

_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Blade:
    #: v: how fast it goes, m/s.
    speed_ms: float = 1.2
    #: m: the mass that holds it down, kg.
    mass_kg: float = 0.3

    def __post_init__(self) -> None:
        if not (math.isfinite(self.speed_ms) and LEAST_MS <= self.speed_ms <= MOST_MS):
            raise ValueError(f"the blade goes {LEAST_MS:g} to {MOST_MS:g} m/s")
        _mass(self.mass_kg)


@dataclass(frozen=True)
class Wave:
    """One ripple of the road, ``re·cos(k·x) − im·sin(k·x)``, metres."""

    re: float
    im: float


#: The road's waves, of FEWEST to MOST ripples to the lap.
Road = tuple[Wave, ...]


def _mass(mass_kg: float) -> None:
    if not (math.isfinite(mass_kg) and LEAST_KG <= mass_kg <= MOST_KG):
        raise ValueError(f"the blade weighs {LEAST_KG:g} to {MOST_KG:g} kg")


def _road(road: Road) -> None:
    if len(road) != MOST - FEWEST + 1:
        raise ValueError(f"a road has the waves of {FEWEST} to {MOST} ripples to the lap")


def wavenumber(ripples: float) -> float:
    """``k = 2π·n/L``, per metre."""
    return 2 * math.pi * ripples / LAP_M


def _gain(k: float, v: float, m: float) -> complex:
    alpha = FRICTION * G * SAND_KG_M2 / (m * v * v)
    beta = SPRING_B0 / (m * v)
    gamma = BRAKE_C0 * G * SAND_KG_M2 * IMPRINT / (v + BRAKE_V0) ** 2
    found = complex(alpha - gamma * k * k, beta * k)
    left = complex(alpha * IMPRINT - gamma * k * k, beta * k - k**3)
    return IMPRINT * found / left


def gain(blade: Blade, ripples: float) -> complex:
    """``G``: what a pass makes of a wave of ``ripples`` to the lap: its size by the
    absolute value, its place by the turn."""
    if not (math.isfinite(ripples) and FEWEST <= ripples <= MOST):
        raise ValueError(f"the model holds for {FEWEST} to {MOST} ripples to the lap")
    return _gain(wavenumber(ripples), blade.speed_ms, blade.mass_kg)


def growth(blade: Blade, ripples: float) -> float:
    """``σ = ln|G|``: the paper's growth rate a pass, equation (10)."""
    return math.log(abs(gain(blade, ripples)))


def creep_m(blade: Blade, ripples: float) -> float:
    """How far a pass moves the wave along the road, forwards positive: ``−arg G/k``."""
    return -cmath.phase(gain(blade, ripples)) / wavenumber(ripples)


def _fastest(v: float, m: float) -> int:
    return max(range(FEWEST, MOST + 1), key=lambda n: abs(_gain(wavenumber(n), v, m)))


def critical_ms(mass_kg: float) -> float:
    """``v_c``: the lowest speed at which one of the lap's waves grows, by halving."""
    _mass(mass_kg)
    low, high = LEAST_MS, MOST_MS
    for _ in range(50):
        middle = (low + high) / 2
        if abs(_gain(wavenumber(_fastest(middle, mass_kg)), middle, mass_kg)) > 1:
            high = middle
        else:
            low = middle
    return high


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & MOST_SEED
    t = ((state ^ (state >> 15)) * (state | 1)) & MOST_SEED
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & MOST_SEED)) & MOST_SEED
    return ((t ^ (t >> 14)) & MOST_SEED) / 4294967296


def graded(seed: int) -> Road:
    """The road fresh from the grader: every wave ``ROUGH_M/n`` high, begun anywhere."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= MOST_SEED:
        raise ValueError("a seed is a whole number of 32 bits")
    turns = [2 * math.pi * _draw(seed, i) for i in range(MOST - FEWEST + 1)]
    return tuple(
        Wave(ROUGH_M / n * math.cos(a), ROUGH_M / n * math.sin(a))
        for n, a in zip(range(FEWEST, MOST + 1), turns, strict=True)
    )


def heights(road: Road, places: int) -> list[float]:
    """The road's height at ``places`` places evenly round the lap, metres."""
    _road(road)
    if isinstance(places, bool) or not isinstance(places, int) or not 1 <= places <= 1000:
        raise ValueError("a road is drawn at 1 to 1000 places")
    out = []
    for i in range(places):
        turn = 2 * math.pi * i / places
        out.append(
            sum(
                w.re * math.cos(n * turn) - w.im * math.sin(n * turn)
                for n, w in zip(range(FEWEST, MOST + 1), road, strict=True)
            )
        )
    return out


@dataclass(frozen=True)
class Pass:
    #: The road the blade leaves.
    road: Road
    #: The smallest lift on the way, as a share of the blade's weight.
    lift: float
    #: Whether the sand would have to pull the blade down: the model ends here.
    leaves: bool


def drive(road: Road, blade: Blade) -> Pass:
    """One pass of the blade over ``road``: every wave times its ``G``, and the least
    lift ``1 + ÿ/g`` along the blade's path ``y = h/χ``."""
    _road(road)
    after: list[Wave] = []
    pull: list[Wave] = []
    for n, w in zip(range(FEWEST, MOST + 1), road, strict=True):
        z = gain(blade, n) * complex(w.re, w.im)
        after.append(Wave(z.real, z.imag))
        share = -((wavenumber(n) * blade.speed_ms) ** 2) / (IMPRINT * G)
        pull.append(Wave(share * z.real, share * z.imag))
    lift = 1 + min(heights(tuple(pull), PLACES))
    return Pass(tuple(after), lift, lift <= 0)


@dataclass(frozen=True)
class RoadFigures:
    #: From the lowest trough to the highest crest, m.
    height_m: float
    #: How many ripples to the lap the highest wave has.
    ripples: int


def look(road: Road) -> RoadFigures:
    """The road as it lies: its height difference and its strongest wave."""
    at = heights(road, PLACES)
    strongest = max(range(len(road)), key=lambda i: math.hypot(road[i].re, road[i].im))
    return RoadFigures(max(at) - min(at), FEWEST + strongest)


@dataclass(frozen=True)
class WashboardFigures:
    #: v_c for the blade's mass, and whether the blade is faster.
    critical_ms: float
    grows: bool
    #: The fastest wave: ripples to the lap, wavelength, σ and the factor a pass.
    ripples: int
    wavelength_m: float
    growth: float
    factor: float
    #: How far that wave creeps a pass, forwards positive.
    creep_m: float
    #: From trough to crest, the height at which the blade takes off over that wave alone.
    limit_m: float


def figures(blade: Blade) -> WashboardFigures:
    """The page's numbers for ``blade``."""
    critical = critical_ms(blade.mass_kg)
    n = _fastest(blade.speed_ms, blade.mass_kg)
    factor = abs(gain(blade, n))
    return WashboardFigures(
        critical_ms=critical,
        grows=factor > 1,
        ripples=n,
        wavelength_m=LAP_M / n,
        growth=math.log(factor),
        factor=factor,
        creep_m=creep_m(blade, n),
        limit_m=2 * IMPRINT * G / (wavenumber(n) * blade.speed_ms) ** 2,
    )
