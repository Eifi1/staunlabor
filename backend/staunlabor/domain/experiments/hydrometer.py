"""The float that reads the sugar (the page ``hydrometer``): one glass float in water and in grape juice, and what its stem says.

A must hydrometer is a closed glass float, thick below and thin above, with a scale in its stem. It sinks until the liquid it displaces
weighs as much as it does (Archimedes' principle; German Wikipedia, "Aräometer"). Sugar makes juice denser than water, so less of it has
to give way and the float stands higher.

**The float** (:func:`mark_mm`). Mass ``m``, stem of cross-section ``A``: it displaces ``m/ρ``. Between water and a liquid of density
``ρ`` the stem rises by ``(m/A)·(1/ρ_W − 1/ρ)``. The marks follow from that; they crowd together downwards, as ``1/ρ`` flattens. The 40 g,
the 170 mm of scale and the body's width are chosen for the page, not measured on an instrument. Where the juice lifts the whole scale out, the body itself comes up.

**The degrees.** ``n = 1000·(ρ/ρ_W − 1)``, both at 20 °C (German Wikipedia, "Grad Oechsle"), with water at 0.998203 g/cm³ (OIV-MA-AS2-01B).
English Wikipedia's "Oechsle scale" counts grams a litre above 1000 instead, which gives almost two degrees less.

**The sugar** (``MUST``). The table II of the OIV's method OIV-MA-AS2-02 (R2012) has, for grape must at 20 °C, its density, the sugar in
grams a litre (as invert sugar) and the alcohol it can become. Every tenth row is taken, with straight lines between.

**The temperature** (:func:`apparent`). Tables V (no alcohol, that is water) and VI (musts) of OIV-MA-AS2-01B give what to add to a reading
at ``t`` for the density at 20 °C, with the widening of ordinary glass in it. The rows at 10, 15, 20, 25 and 30 °C are taken, with
straight lines between. The page goes the other way: from the density at 20 °C to what the float shows at ``t``.

**What it leaves out.** The liquid drawn up around the stem, which pulls the float some millimetres deeper; the air's buoyancy on the stem
that stands out; carbon dioxide and what else lifts a float in fermenting juice; how grapes ripen.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from collections.abc import Sequence
from dataclasses import dataclass

#: The float: its mass, g, its scale's longest length, mm, and its body's width, mm.
MASS_G = 40.0
SCALE_MM = 170.0
BODY_MM = 24.0
#: The last mark a scale carries, °Oe, however long it is.
LAST_OE = 140.0

#: Water at 20 °C, g/cm³.
WATER = 0.998203
#: Grape must at 20 °C: its density, g/cm³, the sugar in it, g/L, and the alcohol that can come of it, % by volume.
MUST: tuple[tuple[float, float, float], ...] = (
    (1.0391, 82.2, 4.89),
    (1.0431, 92.8, 5.52),
    (1.0472, 103.5, 6.15),
    (1.0514, 114.3, 6.79),
    (1.0556, 125.2, 7.44),
    (1.0598, 136.1, 8.09),
    (1.0641, 147.1, 8.74),
    (1.0685, 158.2, 9.40),
    (1.0729, 169.4, 10.07),
    (1.0773, 180.6, 10.73),
    (1.0818, 191.9, 11.40),
    (1.0863, 203.3, 12.08),
    (1.0908, 214.7, 12.76),
    (1.0954, 226.2, 13.44),
    (1.1001, 237.8, 14.13),
    (1.1047, 249.5, 14.83),
    (1.1095, 261.2, 15.52),
    (1.1142, 273.0, 16.22),
    (1.1190, 284.9, 16.93),
    (1.1239, 296.9, 17.64),
    (1.1287, 308.9, 18.36),
    (1.1337, 321.1, 19.08),
)
#: The corrections, thousandths of g/cm³, at the temperatures, °C: for water, and for musts that read 1.05, 1.06 … 1.15.
TEMPERATURES = (10.0, 15.0, 20.0, 25.0, 30.0)
WATER_CORRECTIONS = (-1.45, -0.86, 0.0, 1.16, 2.56)
MUST_READS = (1.05, 1.06, 1.07, 1.08, 1.09, 1.10, 1.11, 1.12, 1.13, 1.14, 1.15)
MUST_CORRECTIONS: tuple[tuple[float, ...], ...] = (
    (-2.17, -2.34, -2.52, -2.68, -2.85, -2.99, -3.16, -3.29, -3.44, -3.58, -3.73),
    (-1.21, -1.29, -1.37, -1.45, -1.53, -1.60, -1.68, -1.75, -1.82, -1.89, -1.97),
    (0.0,) * 11,
    (1.44, 1.52, 1.59, 1.67, 1.74, 1.81, 1.88, 1.95, 2.02, 2.09, 2.16),
    (3.06, 3.21, 3.35, 3.50, 3.63, 3.77, 3.91, 4.02, 4.15, 4.28, 4.40),
)
#: Steps from the density to the reading: the correction hardly depends on it, so each step is some 60 times closer.
STEPS = 8

#: The bounds, as the page's sliders have them.
SUGAR_G_L = (120.0, 300.0)
STEM_MM = (4.0, 10.0)
CELSIUS = (TEMPERATURES[0], TEMPERATURES[-1])


@dataclass(frozen=True)
class Dip:
    #: The sugar in the juice, g/L; the stem's width, mm; the temperature of both liquids, °C.
    sugar_g_l: float = 180.0
    stem_mm: float = 6.0
    celsius: float = 20.0

    def __post_init__(self) -> None:
        for name, (low, high) in (("sugar_g_l", SUGAR_G_L), ("stem_mm", STEM_MM), ("celsius", CELSIUS)):
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


def _between(x: float, xs: Sequence[float], ys: Sequence[float]) -> float:
    """The straight line between the two table rows about ``x``; beyond the table, its last line goes on."""
    i = min(max(bisect_right(xs, x), 1), len(xs) - 1)
    return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1])


def oechsle(density: float) -> float:
    """``n = 1000·(ρ/ρ_W − 1)``."""
    return 1000 * (density / WATER - 1)


def apparent(density: float, celsius: float) -> float:
    """What a float graduated for 20 °C shows at ``celsius`` in the must that has ``density`` at 20 °C."""
    column = [_between(celsius, TEMPERATURES, [row[k] for row in MUST_CORRECTIONS]) for k in range(len(MUST_READS))]
    shown = density
    for _ in range(STEPS):
        shown = density - _between(shown, MUST_READS, column) / 1000
    return shown


def stem_cm2(stem_mm: float) -> float:
    """``A = π·d²/4``."""
    return math.pi * (stem_mm / 10) ** 2 / 4


def mark_mm(stem_mm: float, degrees: float) -> float:
    """How far below the naught the mark for ``degrees`` °Oe stands on the stem, mm."""
    return 10 * MASS_G / stem_cm2(stem_mm) * (1 - 1 / (1 + degrees / 1000)) / WATER


@dataclass(frozen=True)
class HydrometerFigures:
    #: The juice at 20 °C, g/cm³, and its degrees Oechsle; the alcohol that can come of its sugar, % by volume.
    density: float
    oechsle: float
    alcohol: float
    #: What the float shows at the temperature, °Oe, in the juice and in water, and the sugar one would read from the first, g/L.
    reads: float
    water_reads: float
    sugar_read: float
    #: How far the naught mark stands above the surface, mm, in the juice and in water, and how much of the body is out.
    risen_mm: float
    water_mm: float
    body_out_mm: float
    #: How long the body below the stem is, mm: the float's volume in water less the stem's.
    body_mm: float
    #: What the float displaces in the juice, cm³.
    displaced_cm3: float
    #: The width of one degree on the stem at the reading, mm; the last mark on the stem, °Oe; whether the reading is on it.
    degree_mm: float
    last_oe: float
    on_scale: bool


def figures(d: Dip) -> HydrometerFigures:
    """The page's numbers for one juice, one stem and one temperature."""
    densities, sugars, alcohols = zip(*MUST, strict=True)
    density = _between(d.sugar_g_l, sugars, densities)
    shown = apparent(density, d.celsius)
    reads = oechsle(shown)
    water_reads = oechsle(WATER - _between(d.celsius, TEMPERATURES, WATER_CORRECTIONS) / 1000)
    area = stem_cm2(d.stem_mm)
    last = min(LAST_OE, 1000 * (1 / (1 - SCALE_MM / 10 * area * WATER / MASS_G) - 1))
    risen = mark_mm(d.stem_mm, reads)
    # Once the whole stem is out, the wide body has to come up instead: by the same volume, so by less.
    body_out = max(0.0, risen - SCALE_MM) * area / stem_cm2(BODY_MM)
    return HydrometerFigures(
        density=density,
        oechsle=oechsle(density),
        alcohol=_between(d.sugar_g_l, sugars, alcohols),
        reads=reads,
        water_reads=water_reads,
        sugar_read=_between(shown, densities, sugars),
        risen_mm=min(risen, SCALE_MM) + body_out,
        water_mm=mark_mm(d.stem_mm, water_reads),
        body_out_mm=body_out,
        body_mm=10 * (MASS_G / WATER - area * SCALE_MM / 10) / stem_cm2(BODY_MM),
        displaced_cm3=MASS_G / shown,
        degree_mm=MASS_G * WATER / (100 * area * shown**2),
        last_oe=last,
        on_scale=reads <= last,
    )
