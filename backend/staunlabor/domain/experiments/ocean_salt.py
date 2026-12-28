"""Where the sea's salt comes from: rivers bring it, the sea's bed and the wind take it, and what is in between grows until both are equal
(the page ``seasalt``).

**The numbers.** Seven kinds of ion make up nearly all of the salt. For each, the "Typical concentrations of common ions in river and seawater" of
Vancouver Island University (CHEM 301) give the concentration in rivers and in the sea and what all rivers bring in a year (:data:`IONS`). The
sea's volume, 1400 million km³, is Berner and Berner's (1996), as the University of Hawaii's course OCN 401 quotes it.

**The model.** Each ion for itself: rivers bring the same amount every year, and of what is in the sea the same share leaves every year, into
sediment, rock salt, sea-floor rock and spray: ``dM/dt = F − M/τ``, so ``M(t) = F·τ + (M₀ − F·τ)·exp(−t/τ)`` (:func:`stock_g_l`). The time an ion
stays, ``τ = c·V/F`` (:func:`residence_years`), is what the sea holds today over what the rivers bring; the table's own rounded times agree
with it. With the loss switched off everything stays: ``M(t) = M₀ + F·t``.

**Joly's rule** (:attr:`SeaFigures.clock_years`). In 1899 John Joly took the sea's sodium over the rivers' yearly sodium for the age of the oceans,
after Edmond Halley had proposed in 1715 to read the age of the world from the growing saltness. Where nothing leaves, the rule gives the age;
where salt leaves, it comes to a halt at ``τ``.

**Ours, and said so on the page:** that the loss goes with the stock (what truly takes sodium out comes in bursts, as when a sea dries up), that
the rivers' water and load stay the same, that the sea's volume does, and that a sea begins fresh; the real one was probably salty early on.

Not modelled: what hot springs on the sea floor add and take, the salt that wind carries from the sea to the land and rivers bring back, silica,
and that water full of salt lets it fall out (:data:`SOLUBLE_G_L` is only compared with).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sea's water, litres: 1400 million km³.
SEA_L = 1.4e21


@dataclass(frozen=True)
class Ion:
    #: In the sea and in rivers, mol/L.
    sea_mol_l: float
    river_mol_l: float
    #: What all rivers bring, mol a year.
    river_mol_a: float
    #: g/mol, from the standard atomic weights.
    g_mol: float


#: The most plentiful in the sea first.
IONS: dict[str, Ion] = {
    "chloride": Ion(0.55, 2.2e-4, 7.2e12, 35.45),
    "sodium": Ion(0.46, 2.7e-4, 9.0e12, 22.99),
    "magnesium": Ion(0.054, 1.7e-4, 5.5e12, 24.305),
    "sulfate": Ion(0.028, 1.2e-4, 3.8e12, 96.06),
    "potassium": Ion(0.010, 0.59e-4, 1.9e12, 39.098),
    "calcium": Ion(0.010, 3.8e-4, 12.2e12, 40.078),
    "bicarbonate": Ion(0.0023, 9.5e-4, 32.0e12, 61.016),
}

#: Table salt that a litre of water dissolves at 25 °C, g.
SOLUBLE_G_L = 360.0

STARTS = ("fresh", "today")
LOSSES = ("share", "none")
AGE_MYR = (0.0, 500.0)
RIVERS = (0.0, 2.0)


@dataclass(frozen=True)
class Setup:
    """The page's start: a sea of fresh water, and salt that leaves again."""

    #: What the sea begins with: no salt, or today's.
    start: str = "fresh"
    #: Whether a share of the stock leaves every year, or nothing.
    loss: str = "share"
    #: How long the rivers have run, millions of years.
    age_myr: float = 0.0
    #: The rivers' salt, as a multiple of today's.
    rivers: float = 1.0

    def __post_init__(self) -> None:
        if self.start not in STARTS:
            raise ValueError(f"the sea starts as one of {', '.join(STARTS)}")
        if self.loss not in LOSSES:
            raise ValueError(f"the loss is one of {', '.join(LOSSES)}")
        for name, value, (least, most) in (
            ("the time, millions of years,", self.age_myr, AGE_MYR),
            ("the rivers' salt", self.rivers, RIVERS),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")


def residence_years(ion: str) -> float:
    """``τ = c·V/F``: how long an ion stays in the sea on average."""
    if ion not in IONS:
        raise ValueError(f"the ion is one of {', '.join(IONS)}")
    return IONS[ion].sea_mol_l * SEA_L / IONS[ion].river_mol_a


def river_g_l() -> float:
    """The salt in a litre of river water, g."""
    return sum(ion.river_mol_l * ion.g_mol for ion in IONS.values())


def river_g_a() -> float:
    """The salt all rivers bring in a year, g."""
    return sum(ion.river_mol_a * ion.g_mol for ion in IONS.values())


def water_years() -> float:
    """How long the rivers take to bring the sea's own volume of water: that water leaves again as vapour, without the salt."""
    return SEA_L * river_g_l() / river_g_a()


def stock_g_l(s: Setup, ion: str, age_myr: float) -> float:
    """What of ``ion`` is in a litre of the sea after ``age_myr`` million years, g."""
    if not (math.isfinite(age_myr) and age_myr >= 0):
        raise ValueError("the time is naught or more")
    tau = residence_years(ion)
    today = IONS[ion].sea_mol_l * IONS[ion].g_mol
    first = today if s.start == "today" else 0.0
    turns = 1e6 * age_myr / tau
    if s.loss == "none":
        return first + s.rivers * today * turns
    return first * math.exp(-turns) - s.rivers * today * math.expm1(-turns)


@dataclass(frozen=True)
class SeaFigures:
    #: Each ion in a litre of the sea, in :data:`IONS`' order, and all together, g.
    ions_g_l: tuple[float, ...]
    salt_g_l: float
    sodium_g_l: float
    #: What comes and what leaves in a year, billions of tonnes.
    in_gt: float
    out_gt: float
    #: The salt in a litre of the rivers, g.
    river_g_l: float
    #: The age by Joly's rule, years; ``None`` where the rivers bring nothing.
    clock_years: float | None
    #: How long the rivers take to bring the sea's own volume of water, years.
    water_years: float


def figures(s: Setup) -> SeaFigures:
    """The page's numbers for ``s``."""
    stocks = {name: stock_g_l(s, name, s.age_myr) for name in IONS}
    leaves = sum(g_l * SEA_L / residence_years(name) for name, g_l in stocks.items()) if s.loss == "share" else 0.0
    sodium = IONS["sodium"]
    brings = s.rivers * sodium.river_mol_a * sodium.g_mol
    return SeaFigures(
        ions_g_l=tuple(stocks.values()),
        salt_g_l=sum(stocks.values()),
        sodium_g_l=stocks["sodium"],
        in_gt=s.rivers * river_g_a() / 1e15,
        out_gt=leaves / 1e15,
        river_g_l=s.rivers * river_g_l(),
        clock_years=stocks["sodium"] * SEA_L / brings if brings > 0 else None,
        water_years=water_years(),
    )
