"""Clear until the first grain falls (the page ``crystalgrow``): table salt's brine that holds
more salt than it can, and a grain thrown into it, which vanishes or grows.

**The salt and how much too much.** ``S`` is the salt dissolved over the salt that stays
dissolved, 6.15 mol in a kilogram of water, as J. Desarnaud, H. Derluyn, J. Carmeliet, D. Bonn
and N. Shahidzadeh define it (*J. Phys. Chem. Lett.* 5, 890, 2014, arXiv 1401.7761), whose
brines dried in glass capillaries stay clear up to S = 1.6 ± 0.2.

**What a grain gains and pays** (:func:`energy_kt`): classical nucleation theory (Wikipedia,
"Classical nucleation theory"), ``ΔG = 4πr²·γ − (4/3)πr³·ρ·Δμ``. The surface costs 0.08 J/m²
(Desarnaud et al.), a pair of ions joining the crystal gains ``Δμ = 2kT·ln(a/a₀)``, two for the
two ions. **How much livelier the salt is** (:data:`ACTIVITY_POWER`): dissolved salt acts more
strongly than its amount says. R. Cedeno and others (arXiv 2301.11088, supplement S3) fit the
measured activity coefficients of Na et al. by a logistic curve, which does not pass through one at
S = 1; ``a/a₀ = S^1.86`` does, and meets it within 1 % at S = 1.6 to 2 and 5 % at 1.4 (derived).

**The critical size** (:func:`critical_nm`), the top of that hill: ``r* = 2γ/(ρ·Δμ)``. Smaller
grains gain by dissolving, larger ones by growing. **How a grain goes on** (:func:`radius_nm`):
``dr/dτ = 1 − r*/r``, growth in proportion to what a pair of ions gains at a grain of that size
(derived: the slope of ΔG over the surface); ``τ`` is counted in nanometres a large crystal
would have grown, since no rate is claimed. Its solution is ``r + r*·ln|r/r* − 1| = τ + const``.

**Waiting without a grain** (:func:`wait_log10_s`): ``J = A·e^(−ΔG*/kT)`` grains a second in a
cubic metre, ``1/(J·V)`` on average for the first. ``A`` is set so that J is 0.004 at S = 1.6, the
value Desarnaud et al. calculate. (Their sentence that this makes one grain in their volumes,
5 µl at most, in 5000 s does not hold: that takes a rate ten million times as high, which the
steep curve reaches at S = 1.70.) :func:`clear_until` turns it round.

**What it leaves out.** Dust, scratches and the vessel's walls, on which grains start far more
easily (cooled brines are reported to crystallise at S = 1.01); that a grain is a cube and a
critical one a few dozen to a few hundred pairs of ions, too few for a surface tension to mean much, and that
values of it run from 0.045 to 0.087 J/m² (at 0.045 the litre at S = 1.4 waits a few thousand years, not 10³⁰); chance, which decides near the critical size;
the salt a growing grain takes from the brine around it; how fast crystals really grow.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Salt that stays dissolved, mol in a kilogram of water, and a mole's mass, g (Wikipedia).
SATURATED_MOL_KG = 6.15
MOLAR_G = 58.44
#: Rock salt, g in a cubic centimetre (Wikipedia).
DENSITY_G_CM3 = 2.17
#: The crystal's surface against the brine, J/m²; pairs of ions in a cubic metre of it.
SURFACE_J_M2 = 0.08
PAIRS_M3 = 2.27e28
#: a/a₀ = S^1.86.
ACTIVITY_POWER = 1.86
#: kT at 25 °C, J.
THERMAL_J = 1.380649e-23 * 298.15
#: The rate Desarnaud et al. calculate, grains in a cubic metre and second, and where.
ANCHOR_TIMES = 1.6
ANCHOR_RATE = 0.004
#: The page asks how salty a brine may be to stay clear for an hour.
HOUR_S = 3600.0

#: The bounds: how many times saturated, the grain's radius, nm, the water, ml, the growth, nm.
TIMES = (1.05, 1.9)
SEED_NM = (0.3, 20.0)
WATER_ML = (0.001, 1000.0)
GROWN_NM = (0.0, 1000.0)
#: The magnifier shows three critical sizes, or the grain and half as much again.
VIEW_CRITICAL = 3.0
VIEW_SEED = 1.5
#: Within this share the grain is of the critical size, or its time is up: rounding must not decide.
SAME = 1e-9
#: Halvings to find a radius: 20 nm down to rounding.
HALVINGS = 60


@dataclass(frozen=True)
class Setup:
    """The page's start: 1.4 times as much salt as stays dissolved in a litre, a grain of 2 nm."""

    times: float = 1.4
    seed_nm: float = 2.0
    water_ml: float = 1000.0
    #: τ since the grain fell in: how far a large crystal would have grown, nm.
    grown_nm: float = 0.0

    def __post_init__(self) -> None:
        _within(self.times, TIMES, "the brine holds 1.05 to 1.9 times what it can")
        _within(self.seed_nm, SEED_NM, "the grain is 0.3 to 20 nm in radius")
        _within(self.water_ml, WATER_ML, "the water is 0.001 ml to 1 litre")
        _within(self.grown_nm, GROWN_NM, "the growth is naught to 1000 nm")


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class CrystalFigures:
    #: The critical radius, how many pairs of ions such a grain has, and the hill's height over kT.
    critical_nm: float
    critical_pairs: float
    barrier_kt: float
    #: The grain now and what it has cost over kT, how wide the magnifier sees, and when the grain is gone
    #: or fills it.
    radius_nm: float
    energy_kt: float
    view_nm: float
    end_nm: float
    #: Whether the grain grows.
    grows: bool
    #: The mean waiting time without a grain, as a power of ten of seconds.
    wait_log10_s: float
    #: How many times saturated this much water may be and still be clear after an hour.
    clear_hour: float
    #: The salt that comes out once a crystal grows, g and ml.
    crystals_g: float
    crystals_ml: float


def critical_nm(times: float) -> float:
    """``r* = 2γ/(ρ·Δμ)``, ``Δμ = 2kT·1.86·ln S``."""
    if not (math.isfinite(times) and times > 1):
        raise ValueError("only a brine with too much salt has a critical size")
    gain = 2 * THERMAL_J * ACTIVITY_POWER * math.log(times)
    return 2 * SURFACE_J_M2 / (PAIRS_M3 * gain) * 1e9


def barrier_kt(times: float) -> float:
    """``ΔG* = (4/3)π·γ·r*²``, over ``kT``: the same as ``16πγ³/(3(ρΔμ)²)``."""
    return 4 / 3 * math.pi * SURFACE_J_M2 * (critical_nm(times) * 1e-9) ** 2 / THERMAL_J


def energy_kt(times: float, radius_nm: float) -> float:
    """``ΔG(r)/kT``, written with the critical size: ``ΔG*·(3x² − 2x³)``, ``x = r/r*``."""
    x = radius_nm / critical_nm(times)
    return barrier_kt(times) * x * x * (3 - 2 * x)


def wait_log10_s(times: float, water_ml: float) -> float:
    """``1/(J·V)`` as a power of ten: at 1.05 times the number itself has 3000 digits."""
    rate = math.log10(ANCHOR_RATE) + (barrier_kt(ANCHOR_TIMES) - barrier_kt(times)) / math.log(10)
    return -rate - math.log10(water_ml * 1e-6)


def clear_until(water_ml: float, seconds: float) -> float:
    """The S at which the first grain is to be expected after ``seconds``: the barrier goes as
    ``1/ln²S``, so ``ln S = ln 1.6·√(ΔG*(1.6)/ΔG*)``."""
    allowed = barrier_kt(ANCHOR_TIMES) + math.log(water_ml * 1e-6 * seconds * ANCHOR_RATE)
    return math.exp(math.log(ANCHOR_TIMES) * math.sqrt(barrier_kt(ANCHOR_TIMES) / allowed))


def _is_critical(seed: float, critical: float) -> bool:
    return abs(seed / critical - 1) <= SAME


def _clock(radius: float, critical: float) -> float:
    """``r + r*·ln|r/r* − 1|``: what grows evenly with τ."""
    return radius + critical * math.log(abs(radius / critical - 1))


def _end(seed: float, critical: float, view: float) -> float:
    """The τ at which the grain is gone or fills the view. One of exactly the critical size stays as it
    is, and is watched for as long as the view is wide."""
    if _is_critical(seed, critical):
        return view
    return (_clock(view, critical) if seed > critical else 0.0) - _clock(seed, critical)


def _radius(setup: Setup, critical: float, view: float, end: float) -> float:
    """The grain's radius at τ, by halving between where it began and where it ends."""
    if _is_critical(setup.seed_nm, critical):
        return critical
    grows = setup.seed_nm > critical
    if setup.grown_nm >= end * (1 - SAME):
        return view if grows else 0.0
    if setup.grown_nm == 0:
        return setup.seed_nm
    target = _clock(setup.seed_nm, critical) + setup.grown_nm
    # Near the critical size the clock stands almost still, so the start is the end that is early.
    early, late = setup.seed_nm, (view if grows else 0.0)
    for _ in range(HALVINGS):
        middle = (early + late) / 2
        if _clock(middle, critical) < target:
            early = middle
        else:
            late = middle
    return (early + late) / 2


def figures(setup: Setup) -> CrystalFigures:
    """The page's numbers for ``setup``."""
    critical = critical_nm(setup.times)
    view = max(VIEW_CRITICAL * critical, VIEW_SEED * setup.seed_nm)
    end = _end(setup.seed_nm, critical, view)
    radius = _radius(setup, critical, view, end)
    grams = (setup.times - 1) * SATURATED_MOL_KG * MOLAR_G * setup.water_ml / 1000
    return CrystalFigures(
        critical_nm=critical,
        critical_pairs=4 / 3 * math.pi * (critical * 1e-9) ** 3 * PAIRS_M3,
        barrier_kt=barrier_kt(setup.times),
        radius_nm=radius,
        energy_kt=energy_kt(setup.times, radius),
        view_nm=view,
        end_nm=end,
        grows=setup.seed_nm > critical and not _is_critical(setup.seed_nm, critical),
        wait_log10_s=wait_log10_s(setup.times, setup.water_ml),
        clear_hour=clear_until(setup.water_ml, HOUR_S),
        crystals_g=grams,
        crystals_ml=grams / DENSITY_G_CM3,
    )
