"""The sea under more and more carbon dioxide (the page ``oceanacid``): how sour its surface gets, and how much
carbonate is left for shells.

A litre-sized thought: sea water of the mean surface's make-up (Jiang and others 2019: 18.35 °C, salinity 34.87,
total alkalinity 2306 µmol/kg) stands under air with a chosen share of carbon dioxide until neither gives any more
to the other. All constants are per kilogram of sea water, the pH on the total hydrogen ion scale.

**What dissolves** (Weiss 1974, in Dickson, Sabine and Christian's *Guide to Best Practices for Ocean CO₂
Measurements*, 2007, chapter 5, equation 30): ``[CO₂*] = K₀·p``.

**What becomes of it** (Lueker and others 2000, equations 40 and 43 there): ``CO₂* + H₂O ⇌ H⁺ + HCO₃⁻`` with ``K₁``
and ``HCO₃⁻ ⇌ H⁺ + CO₃²⁻`` with ``K₂``.

**What does not change** is the total alkalinity, the surplus of charges the salts leave to these ions:
``A = [HCO₃⁻] + 2[CO₃²⁻] + [B(OH)₄⁻] + [OH⁻] − [H⁺]``. Carbon dioxide has no charge, so it leaves ``A`` as it was.
That is the one unknown's equation (:func:`_solve`). Boron and water are the Guide's equations 37 and 62 and its table 2.

**Whether a shell stands** is the saturation ``Ω = [Ca²⁺][CO₃²⁻]/K_sp`` with Mucci's (1983) solubility product of
aragonite: below 1, bare aragonite dissolves. Calcium goes with the salinity (the Guide's table 2).

**What it leaves out.** Depth and pressure, currents, seasons (they bring the cold sea's winter months to ``Ω = 1``
earlier than the yearly mean), the slow answer of the lime on the sea floor, water vapour in the air and the gas's
non-ideality (the pressure is the share times one atmosphere; together some three per cent of the CO₂), phosphate and
silicate, and every living thing: many animals build their shells in a fluid of their own. One make-up of the water is
used at every temperature. Lueker's constants were fitted from 2 °C up; the last two degrees are extrapolated.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The mean surface water of Jiang and others 2019: salinity and total alkalinity, µmol/kg.
SALINITY = 34.87
ALKALINITY_UMOL = 2306.0
#: Calcium and boron at salinity 35, mol/kg (the Guide's table 2); both go with the salinity.
CALCIUM = 0.01028
BORON = 0.000416
#: Carbon dioxide in the air of 1750, ppm (the Global Carbon Budget 2025): what the page compares with.
BEFORE_PPM = 278.0

#: The air's carbon dioxide, ppm, and the water's temperature, °C, that the model takes.
LEAST_PPM = 100.0
MOST_PPM = 1500.0
LEAST_C = 0.0
MOST_C = 30.0

#: Between these pH values the balance is sought, halving the interval this often (to 1e-15).
LOW_PH = 5.0
HIGH_PH = 10.0
HALVINGS = 52


@dataclass(frozen=True)
class Sea:
    #: Carbon dioxide in the air above, parts per million (2025's yearly mean).
    co2_ppm: float = 425.6
    #: The water's temperature; the mean of the sea's surface.
    temp_c: float = 18.35

    def __post_init__(self) -> None:
        if not (math.isfinite(self.co2_ppm) and LEAST_PPM <= self.co2_ppm <= MOST_PPM):
            raise ValueError("the air holds 100 to 1500 ppm of carbon dioxide")
        if not (math.isfinite(self.temp_c) and LEAST_C <= self.temp_c <= MOST_C):
            raise ValueError("the water has 0 to 30 °C")


@dataclass(frozen=True)
class Constants:
    #: Solubility of CO₂, mol/(kg·atm); the two dissociations, borate's and water's; aragonite's solubility product.
    k0: float
    k1: float
    k2: float
    kb: float
    kw: float
    ksp: float


def constants(temp_c: float, salinity: float) -> Constants:
    """The six equilibrium constants of sea water at one atmosphere."""
    t, s, root = temp_c + 273.15, salinity, math.sqrt(salinity)
    log = math.log(t)
    ln_k0 = 93.4517 * 100 / t - 60.2409 + 23.3585 * math.log(t / 100)
    ln_k0 += s * (0.023517 - 0.023656 * t / 100 + 0.0047036 * (t / 100) ** 2)
    lg_k1 = -3633.86 / t + 61.2172 - 9.6777 * log + 0.011555 * s - 0.0001152 * s * s
    lg_k2 = -471.78 / t - 25.929 + 3.16967 * log + 0.01781 * s - 0.0001122 * s * s
    ln_kb = (-8966.90 - 2890.53 * root - 77.942 * s + 1.728 * s * root - 0.0996 * s * s) / t
    ln_kb += 148.0248 + 137.1942 * root + 1.62142 * s
    ln_kb += (-24.4344 - 25.085 * root - 0.2474 * s) * log + 0.053105 * root * t
    ln_kw = -13847.26 / t + 148.9652 - 23.6521 * log
    ln_kw += (118.67 / t - 5.977 + 1.0495 * log) * root - 0.01615 * s
    lg_ksp = -171.945 - 0.077993 * t + 2903.293 / t + 71.595 * math.log10(t)
    lg_ksp += (-0.068393 + 0.0017276 * t + 88.135 / t) * root - 0.10018 * s + 0.0059415 * s * root
    return Constants(math.exp(ln_k0), 10**lg_k1, 10**lg_k2, math.exp(ln_kb), math.exp(ln_kw), 10**lg_ksp)


@dataclass(frozen=True)
class Water:
    """One balance of the water, mol/kg."""

    h: float
    co2: float
    hco3: float
    co3: float


def water_at(k: Constants, ph: float) -> Water:
    """The carbon in the water if its pH is ``ph``: what the alkalinity leaves to bicarbonate and carbonate, shared out
    by ``K₂``, and the dissolved gas that goes with it by ``K₁``."""
    h = 10**-ph
    borate = BORON * SALINITY / 35 * k.kb / (k.kb + h)
    charge = ALKALINITY_UMOL * 1e-6 - borate - k.kw / h + h
    hco3 = charge * h / (h + 2 * k.k2)
    return Water(h, hco3 * h / k.k1, hco3, hco3 * k.k2 / h)


def _solve(k: Constants, too_sour: Callable[[Water], bool]) -> tuple[float, Water]:
    """The pH below which ``too_sour`` holds and above which it does not, and the water there."""
    low, high = LOW_PH, HIGH_PH
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if too_sour(water_at(k, middle)):
            low = middle
        else:
            high = middle
    return low, water_at(k, low)


def needed_umol(k: Constants) -> float:
    """The carbonate at which aragonite neither grows nor dissolves, ``K_sp/[Ca²⁺]``, µmol/kg."""
    return 1e6 * k.ksp / (CALCIUM * SALINITY / 35)


def under_air(k: Constants, co2_ppm: float) -> tuple[float, Water]:
    """The pH and the water in balance with air of ``co2_ppm``."""
    gas = k.k0 * co2_ppm * 1e-6
    return _solve(k, lambda water: water.co2 > gas)


def tipping_ppm(k: Constants) -> float:
    """The carbon dioxide in the air at which ``Ω = 1``, ppm."""
    enough = needed_umol(k) * 1e-6
    return 1e6 * _solve(k, lambda water: water.co3 < enough)[1].co2 / k.k0


@dataclass(frozen=True)
class SeaFigures:
    ph: float
    #: Hydrogen ions, nmol/kg, and how many times those of 1750 at the same temperature.
    h_nmol: float
    h_ratio: float
    #: The carbon's three forms and their sum, µmol/kg.
    co2_umol: float
    hco3_umol: float
    co3_umol: float
    carbon_umol: float
    #: Carbonate and all carbon, as shares of those of 1750 at the same temperature.
    co3_ratio: float
    carbon_ratio: float
    #: Aragonite's saturation, the carbonate at which it is 1, µmol/kg, and the air at which it is, ppm.
    omega: float
    needed_umol: float
    tip_ppm: float


def _carbon(water: Water) -> float:
    return water.co2 + water.hco3 + water.co3


def figures(sea: Sea) -> SeaFigures:
    """The page's numbers for the sea's surface under this air."""
    k = constants(sea.temp_c, SALINITY)
    ph, now = under_air(k, sea.co2_ppm)
    before = under_air(k, BEFORE_PPM)[1]
    needed = needed_umol(k)
    return SeaFigures(
        ph=ph,
        h_nmol=1e9 * now.h,
        h_ratio=now.h / before.h,
        co2_umol=1e6 * now.co2,
        hco3_umol=1e6 * now.hco3,
        co3_umol=1e6 * now.co3,
        carbon_umol=1e6 * _carbon(now),
        co3_ratio=now.co3 / before.co3,
        carbon_ratio=_carbon(now) / _carbon(before),
        omega=1e6 * now.co3 / needed,
        needed_umol=needed,
        tip_ppm=tipping_ppm(k),
    )
