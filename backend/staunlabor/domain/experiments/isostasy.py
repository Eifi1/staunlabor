"""Why mountains have roots (the page ``iceberg``): a block that floats on something
heavier, as an iceberg does on the sea and, over thousands of years, the earth's crust on
its mantle; and how the block rises again when something is taken off its top.

**Afloat** (:func:`root_m`, :func:`whole_m`). Under every column the same pressure, or it
would flow: a block of density ``ρ`` that stands ``h`` above what it floats on (``ρu``)
reaches ``b = h·ρ/(ρu − ρ)`` below it. For the crust this is Airy's isostasy (1855),
"b1 ≅ 5⋅h1" with the densities 2750 and 3300 kg/m³ (Wikipedia, "Isostasy"); ``h`` and
``b`` are then counted from the flat land and from the foot of its crust, 30 km down
(Michailos and others 2023: "around 30 km, which is typical for the continental crust in
western Europe"). For ice of 917 kg/m³ in sea water of 1025 it is Archimedes.

**A slice off the top** (:func:`top_lower_m`, :func:`lift_m`). The rest rises by ``ρ/ρu``
of the slice, so the top ends up only ``1 − ρ/ρu`` of it lower: a sixth for the crust, as
Molnar and England (1990) reckon ("a lowering of the mean elevation by only −0.17 km" for
each kilometre removed).

**An ice sheet on the land** (:func:`dent_m`) presses the crust into the mantle without
making it thicker: ``d = H·ρi/ρu``.

**How long it takes** (:func:`relax_years`). The mantle has to flow in under the load.
Haskell's half space of one viscosity gives ``w = w₀·e^(−t/τ)`` with ``τ = 4πη/(ρu·g·λ)``
(King 2019, eq. 2.2.16; Mey and others 2016, eq. 3): the wider the load, the sooner. The
Alps' ``λ`` = 320 km and ``η`` = 2.2·10²⁰ Pa·s are Mey's fit to the uplift measured today;
Scandinavia's 5·10²⁰ lies within the 3 to 10·10²⁰ that paper quotes, and its ``λ`` of
2000 km is an assumption of ours, not a measurement.

**What it leaves out.** The stiffness of the plate, which spreads a load over its
neighbourhood and lets a single peak stand without a root of its own; the plate that dives
below the Alps and drags on them (Schlunegger and Kissling 2015); Pratt's other way to
balance, lighter rock instead of thicker; mantle that flows more easily in one layer than
in another; ice that melts bit by bit and the sea that comes in. An iceberg's bobbing and
turning over (``ship`` has the stability of what floats). A slice is taken off at one go;
real erosion takes millions of years over a kilometre, and the crust keeps up with it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Densities, kg/m³: glacier ice, sea water, the crust and the mantle.
ICE = 917.0
SEA = 1025.0
CRUST = 2750.0
MANTLE = 3300.0
#: The crust under flat land, m.
NORMAL_CRUST_M = 30_000.0
G = 9.81
YEAR_S = 365.25 * 86_400
#: The mountain's width of load and the mantle's viscosity below it (Mey and others 2016).
ALPS_WIDTH_KM = 320.0
ALPS_VISCOSITY = 2.2e20
#: How long ago Scandinavia became free of ice, years.
TODAY_YEARS = 10_000.0
#: After so many relaxation times the page calls a block at rest: a quarter of a per
#: cent of the way is left.
RESTED = 6.0


@dataclass(frozen=True)
class Block:
    """A floating block, at rest. The page's mountain by default."""

    #: How far it stands above what it floats on (a mountain: above the flat land), m.
    height_m: float = 2500.0
    #: Its density and that of what it floats on, kg/m³.
    density: float = CRUST
    under: float = MANTLE

    def __post_init__(self) -> None:
        if not (math.isfinite(self.height_m) and 0 <= self.height_m <= 10_000):
            raise ValueError("the block stands 0 to 10000 m high")
        _pair(self.density, self.under)


@dataclass(frozen=True)
class Sheet:
    """An ice sheet on the land, long enough for the land to have sunk to its rest.
    The page's Scandinavia by default."""

    #: The ice's thickness, m.
    ice_m: float = 3000.0
    #: The density of the mantle, kg/m³.
    under: float = MANTLE
    #: ``λ``, from bulge to bulge, km.
    width_km: float = 2000.0
    #: ``η``, the mantle's viscosity, Pa·s.
    viscosity: float = 5e20

    def __post_init__(self) -> None:
        if not (math.isfinite(self.ice_m) and 0 <= self.ice_m <= 5000):
            raise ValueError("the ice is 0 to 5000 m thick")
        _pair(ICE, self.under)
        _mantle(self.viscosity, self.width_km)


def _pair(density: float, under: float) -> None:
    if not (math.isfinite(density) and math.isfinite(under) and 300 <= density <= under - 50 and under <= 5000):
        raise ValueError("the block has 300 kg/m³ or more, what it floats on 50 more and at most 5000")


def _mantle(viscosity: float, width_km: float) -> None:
    if not (math.isfinite(viscosity) and 1e19 <= viscosity <= 1e22):
        raise ValueError("the mantle's viscosity is 1e19 to 1e22 Pa·s")
    if not (math.isfinite(width_km) and 100 <= width_km <= 5000):
        raise ValueError("the load is 100 to 5000 km wide")


#: The page's iceberg: 50 m above the sea.
ICEBERG = Block(50.0, ICE, SEA)


def root_m(b: Block) -> float:
    """``b = h·ρ/(ρu − ρ)``: how far the block reaches down."""
    return b.height_m * b.density / (b.under - b.density)


def whole_m(b: Block) -> float:
    """``h + b``: the whole block. So much has to come off before nothing is left on top."""
    return b.height_m * b.under / (b.under - b.density)


def lift_m(b: Block, slice_m: float) -> float:
    """``e·ρ/ρu``: how far the rest rises after a slice ``e`` has come off the top;
    below zero where a slice was piled on."""
    _slice(slice_m)
    return slice_m * b.density / b.under


def top_lower_m(b: Block, slice_m: float) -> float:
    """``e·(1 − ρ/ρu)``: how much lower the top is once the rest has risen."""
    _slice(slice_m)
    return slice_m * (1 - b.density / b.under)


def _slice(slice_m: float) -> None:
    if not (math.isfinite(slice_m) and abs(slice_m) <= 100_000):
        raise ValueError("a slice is at most 100000 m")


def dent_m(s: Sheet) -> float:
    """``d = H·ρi/ρu``: how deep the ice presses the land."""
    return s.ice_m * ICE / s.under


def relax_years(viscosity: float, width_km: float, under: float) -> float:
    """``τ = 4πη/(ρu·g·λ)``: the time in which all but ``1/e`` of the way is done, years."""
    _mantle(viscosity, width_km)
    return 4 * math.pi * viscosity / (under * G * width_km * 1000) / YEAR_S


def on_the_way(start: float, end: float, times: float) -> float:
    """``w = w₁ + (w₀ − w₁)·e^(−t/τ)``: how far it is from ``start`` to ``end`` after
    ``times`` relaxation times."""
    if not (math.isfinite(times) and times >= 0):
        raise ValueError("the time is 0 or more")
    return end + (start - end) * math.exp(-times)


@dataclass(frozen=True)
class BlockFigures:
    root_m: float
    whole_m: float
    #: The share of the block below, per cent, and the root in heights.
    below_percent: float
    roots_per_height: float
    #: The crust where the mountain stands, km: how deep it reaches below the flat
    #: land, and how thick it is from there to the top.
    crust_foot_km: float
    crust_km: float


def block_figures(b: Block) -> BlockFigures:
    return BlockFigures(
        root_m=root_m(b),
        whole_m=whole_m(b),
        below_percent=100 * b.density / b.under,
        roots_per_height=b.density / (b.under - b.density),
        crust_foot_km=(NORMAL_CRUST_M + root_m(b)) / 1000,
        crust_km=(NORMAL_CRUST_M + whole_m(b)) / 1000,
    )


@dataclass(frozen=True)
class SheetFigures:
    dent_m: float
    relax_years: float
    #: So many years after the ice has gone: risen, still to rise, and how fast.
    risen_m: float
    left_m: float
    rate_mm_a: float


def sheet_figures(s: Sheet, years: float) -> SheetFigures:
    """The land ``years`` after all the ice has melted at one go."""
    if not (math.isfinite(years) and years >= 0):
        raise ValueError("the time is 0 or more")
    dent = dent_m(s)
    relax = relax_years(s.viscosity, s.width_km, s.under)
    left = on_the_way(dent, 0.0, years / relax)
    return SheetFigures(dent, relax, dent - left, left, 1000 * left / relax)
