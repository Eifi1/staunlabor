"""Water below zero that stays liquid (the page ``supercooling``): ten tubes of it in a cold bath, the chance that one
freezes by itself within the hour, and what a tap does.

**Why it waits.** Ice has to begin with a seed, and a seed has a surface that costs energy: classical nucleation theory
(Wikipedia, "Classical nucleation theory"), ``ΔG = 4πr²γ − (4/3)πr³·Δg`` with ``Δg = L·ρ·ΔT/T_m`` for a melt ``ΔT`` below its
freezing point. Below ``r* = 2γ/Δg`` (:func:`_seed_nm`) a seed gains by melting; the hill ``ΔG* = (4/3)πγr*²``
(:func:`_hill_kt`) has to be climbed by chance. ``γ`` is 30 mJ/m², "a standard value" (Heneghan and others, below); measured
values run from 25 to 35 (Sanz and others 2013, arXiv 1312.0822).

**How long it waits** (:func:`_rate_s`). A. F. Heneghan, P. W. Wilson and A. D. J. Haymet (*PNAS* 99, 9631, 2002) froze one
sample of 0.2 ml of pure water in one glass tube some 300 times, and again with a crystal of silver iodide in it. Ice begins on
the glass or on the crystal, not in the water's midst. They write the rate as ``k = P·exp(−W·b³/(T·ΔT²))``, whose exponent is
the hill above times a share the surface leaves of it. The constants they print do not give their own curves back, so ``P`` and
the share are taken from the curves: with the crystal the mean wait is 4100 s at 4.8 K below zero and 770 s at 5.6 K, read off
their Figure 4; without it the same curve stands 7.65 K colder, as they state.

**Chance.** At one temperature the sample freezes with the same rate at every moment, so ``e^{−kt}`` of many are still liquid
after ``t``. Ten tubes draw their patience from the site's seeded generator (:func:`random_walk.uniforms`).

**Once ice is there** it grows until the heat it sets free has warmed the rest to 0 °C: ``x = c·ΔT/L`` of the water is ice
(:func:`figures`). The rest freezes only as the bath draws the heat off, which the page does not show.

**Chosen, not sourced:** that a tap works from 3.15 K below zero on, every time. C. Marcolli (*Sci. Rep.* 7, 16634, 2017)
collects old experiments in which shocks and shaking made water freeze at up to 270 K; how a tap does it is still disputed.

**Left out.** The curves are measured from about 4 to 7 K below zero with the crystal and 12 to 15 K without; everything
beyond is the formula carried on. The curves are the authors' prediction from their main experiment, cooling by 1.08 K a
minute; reckoned back to it, the waits read off freeze half the runs 1.1 K (glass) and 1.6 K (crystal) later than it did
(``checks/supercooling.py``), and why is not known. ``P`` and the share are fitted numbers, no counted attempts. Dust, other vessels, larger amounts of water; that water's heat
capacity and the ice's surface change below zero; how fast ice grows.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.random_walk import uniforms

Water = Literal["glass", "iodide"]

#: Ice's freezing point, K, its heat of fusion, J/kg, and density, kg/m³ (Wikipedia, "Properties of water").
MELTING_K = 273.15
FUSION_J_KG = 333_550.0
ICE_KG_M3 = 916.7
#: Water's heat capacity at 0 °C, J/(kg·K) (Wikipedia, "Water (data page)"), and the mass of a molecule, kg.
WATER_J_KG_K = 4217.6
MOLECULE_KG = 18.015e-3 / 6.02214076e23
#: The ice's surface against water, J/m², and Boltzmann's constant, J/K.
SURFACE_J_M2 = 0.030
BOLTZMANN = 1.380649e-23
#: The mean waits with silver iodide, K below zero and s, and how much colder pure water in the glass does the same.
WAITS = ((4.8, 4100.0), (5.6, 770.0))
COLDER_K = 7.65
#: The page's tubes and its hour.
TUBES = 10
HOUR_S = 3600.0
#: A tap works from here on, K below zero: at 270 K and colder.
TAP_K = 3.15

#: The bounds: K below zero, seconds in the bath, the draw.
BELOW_K = (1.0, 16.0)
MOST_SEED = 9999


@dataclass(frozen=True)
class Setup:
    """The page's start: pure water in glass at −8 °C, just come to that temperature."""

    water: Water = "glass"
    below_k: float = 8.0
    elapsed_s: float = 0.0
    seed: int = 1

    def __post_init__(self) -> None:
        if self.water not in ("glass", "iodide"):
            raise ValueError("the water is in glass, or with silver iodide in it")
        if not BELOW_K[0] <= self.below_k <= BELOW_K[1]:
            raise ValueError("the bath is 1 to 16 K below zero")
        if not 0 <= self.elapsed_s <= HOUR_S:
            raise ValueError("the tubes are watched for an hour")
        if self.seed != int(self.seed) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the draw is a whole number from 0 to 9999")


@dataclass(frozen=True)
class Figures:
    #: The least radius of a seed that grows, nm, and its molecules.
    seed_nm: float
    seed_molecules: float
    #: The hill to such a seed over kT, in the midst of the water and on the surface it begins on.
    bare_kt: float
    helped_kt: float
    #: Freezings a second, the chance of one within the hour, and the mean wait as a power of ten of seconds.
    rate_s: float
    chance_hour: float
    wait_log10_s: float
    #: What each tube holds out, in mean waits; how many are frozen now by themselves.
    patience: tuple[float, ...]
    frozen: int
    #: How much of a tube is ice once it has warmed itself to 0 °C.
    ice_share: float
    #: Whether a tap makes ice here.
    tap_works: bool


def _seed_nm(below_k: float) -> float:
    """``r* = 2γ·T_m/(L·ρ·ΔT)``."""
    return 2 * SURFACE_J_M2 * MELTING_K / (FUSION_J_KG * ICE_KG_M3 * below_k) * 1e9


def _hill_kt(below_k: float) -> float:
    """``ΔG* = (4/3)πγr*²`` over ``kT``."""
    thermal = BOLTZMANN * (MELTING_K - below_k)
    return 4 / 3 * math.pi * SURFACE_J_M2 * (_seed_nm(below_k) * 1e-9) ** 2 / thermal


def _surface(water: Water) -> tuple[float, float]:
    """The share of the hill that is left on this water's surface, and ``ln P``: from the two mean waits."""
    colder = COLDER_K if water == "glass" else 0.0
    (warm_k, long_s), (cold_k, short_s) = WAITS
    warm, cold = _hill_kt(warm_k + colder), _hill_kt(cold_k + colder)
    share = math.log(long_s / short_s) / (warm - cold)
    return share, share * warm - math.log(long_s)


def figures(setup: Setup) -> Figures:
    """The page's numbers for ``setup``."""
    share, log_most = _surface(setup.water)
    seed, bare = _seed_nm(setup.below_k), _hill_kt(setup.below_k)
    log_rate = log_most - share * bare
    rate = math.exp(log_rate)
    patience = tuple(-math.log(1 - luck) for luck in uniforms(setup.seed, TUBES))
    return Figures(
        seed_nm=seed,
        seed_molecules=4 / 3 * math.pi * (seed * 1e-9) ** 3 * ICE_KG_M3 / MOLECULE_KG,
        bare_kt=bare,
        helped_kt=share * bare,
        rate_s=rate,
        chance_hour=-math.expm1(-rate * HOUR_S),
        wait_log10_s=-log_rate / math.log(10),
        patience=patience,
        frozen=sum(rate * setup.elapsed_s >= each for each in patience),
        ice_share=WATER_J_KG_K * setup.below_k / FUSION_J_KG,
        tap_works=setup.below_k >= TAP_K,
    )
