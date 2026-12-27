"""One in a hundred billion (the page ``faintsmell``): how far a substance can be thinned out before trained noses lose it,
and how many of its molecules are still there when they do.

**The thresholds in air** (``SUBSTANCES``). Nagata's list ("Measurement of Odor Threshold by Triangular Odor Bag Method",
Japan Environmental Sanitation Center, measured 1976 to 1988): the share of a gas in air, in ppm by volume, at which a panel
of six trained people just told it from clean air: ethyl mercaptan, the warning smell in bottled gas, 0.0000087 ppm; geosmin,
the smell of wet earth, 0.0000065; hydrogen sulphide 0.00041; limonene 0.038; ethanol 0.52; propane 1500.

**The threshold in wine.** 2,4,6-Trichloroanisole, the cork taint: 2.1 ng in a litre of white wine, the detection threshold of
wine drinkers (Prescott, Norris, Kunst and Kim 2005, whose "ppt" is ng/L here). It is put into one bottle, 0.75 litres.

**Counting** (:func:`figures`). The amount, ``10^(−tenths)`` grams, is spread evenly through the room or the bottle.
``share = (m/M)/(V·c)`` is its part of all molecules, with ``c`` the moles in a litre: of air ``p/(R·T)`` at 25 °C and one
atmosphere, of wine counted as water. One sniff takes 200 cm³ (Laing 1983), one sip 10 mL (assumed). ``cube_um`` is a cube, of
a side 1, 2 or 5 times a power of ten, that holds at least ``FEWEST`` of the molecules on average: the page draws it.

**The ladder** (:func:`rungs`). In steps of a tenth: how many until the nose loses each substance, and how many until a sniff
or a sip holds a single molecule on average.

**What it leaves out.** People: a threshold is a panel's middle, single noses differ widely, and other laboratories find other
numbers (Wikipedia gives 0.36 ppb for ethyl mercaptan, 41 times Nagata's). Walls and clothes that take a substance up, draughts,
the slow spreading from the source, how a smell gets out of the wine, how strong it seems above the threshold, a nose that tires.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.caesars_breath import AVOGADRO, GAS_J_MOL_K, PRESSURE_PA

#: 25 °C, the temperature of the tables in ppm, K.
TABLE_K = 298.15
#: Water at 25 °C: a litre, g, and a mole, g. Wine is counted as water.
WATER_G_L = 997.05
WATER_G_MOL = 18.015
#: A sniff (Laing 1983) and a sip (assumed), litres; a bottle, litres.
SNIFF_L = 0.2
SIP_L = 0.01
BOTTLE_L = 0.75
#: The fewest molecules the drawn cube holds on average.
FEWEST = 20.0
#: The most steps of a tenth, from one gram on; the smallest and the largest room, m³.
MOST_TENTHS = 12.0
ROOM_M3 = (10.0, 1000.0)


@dataclass(frozen=True)
class Substance:
    """A mole of it, g; the threshold: its part by volume in air, or grams in a litre of wine; and which of the two."""

    molar_g: float
    threshold: float
    wine: bool = False


SUBSTANCES: dict[str, Substance] = {
    "propane": Substance(44.10, 1500e-6),
    "ethanol": Substance(46.07, 0.52e-6),
    "limonene": Substance(136.24, 0.038e-6),
    "sulphide": Substance(34.08, 0.00041e-6),
    "mercaptan": Substance(62.13, 0.0000087e-6),
    "geosmin": Substance(182.31, 0.0000065e-6),
    "cork": Substance(211.47, 2.1e-9, wine=True),
}


@dataclass(frozen=True)
class Setup:
    """The substance, how many times a tenth was taken of one gram, and the room, m³ (the cork taint is in its bottle)."""

    substance: str = "mercaptan"
    tenths: float = 4.0
    room_m3: float = 50.0

    def __post_init__(self) -> None:
        if self.substance not in SUBSTANCES:
            raise ValueError("there is no such substance here")
        if not (math.isfinite(self.tenths) and 0 <= self.tenths <= MOST_TENTHS):
            raise ValueError("a gram is thinned by 0 to 12 steps of a tenth")
        if not (math.isfinite(self.room_m3) and ROOM_M3[0] <= self.room_m3 <= ROOM_M3[1]):
            raise ValueError("the room has 10 to 1000 cubic metres")


@dataclass(frozen=True)
class SmellFigures:
    #: The amount, g, and its part of all molecules.
    mass_g: float
    share: float
    #: The amount over the smallest that is smelled, that smallest amount, g, and the steps of a tenth to it.
    times: float
    least_g: float
    least_tenths: float
    #: Its molecules in one sniff or sip, now and at the threshold.
    sample: float
    least_sample: float
    #: The drawn cube's side, µm, and the molecules in it on average.
    cube_um: float
    cube_count: float


@dataclass(frozen=True)
class Rung:
    """One substance: the steps of a tenth, from pure, to its threshold and to one molecule in a sniff or a sip."""

    substance: str
    nose: float
    last: float


def moles_per_litre(wine: bool) -> float:
    """All molecules in a litre, in moles: of air by the ideal gas law, of wine as if it were water."""
    return WATER_G_L / WATER_G_MOL if wine else PRESSURE_PA / (GAS_J_MOL_K * TABLE_K) / 1000


def threshold_share(what: Substance) -> float:
    """The threshold as a part of all molecules; for a gas that is its part by volume."""
    return what.threshold / what.molar_g / moles_per_litre(True) if what.wine else what.threshold


def cube_side_um(per_litre: float) -> float:
    """The smallest side of 1, 2 or 5 times a power of ten, µm, whose cube holds ``FEWEST`` molecules or more on average."""
    side = (FEWEST / per_litre * 1e15) ** (1 / 3)
    decade = 10.0 ** math.floor(math.log10(side))
    return next(step * decade for step in (1, 2, 5, 10, 20) if step * decade >= side)


def figures(setup: Setup) -> SmellFigures:
    """The page's numbers for one amount in one room or bottle."""
    what = SUBSTANCES[setup.substance]
    litres = BOTTLE_L if what.wine else 1000 * setup.room_m3
    all_moles = litres * moles_per_litre(what.wine)
    least = threshold_share(what)
    mass = 10.0**-setup.tenths
    share = mass / what.molar_g / all_moles
    least_g = least * all_moles * what.molar_g
    part = (SIP_L if what.wine else SNIFF_L) / litres
    per_litre = AVOGADRO * mass / what.molar_g / litres
    side = cube_side_um(per_litre)
    return SmellFigures(
        mass_g=mass,
        share=share,
        times=mass / least_g,
        least_g=least_g,
        least_tenths=-math.log10(least_g),
        sample=AVOGADRO * mass / what.molar_g * part,
        least_sample=AVOGADRO * least_g / what.molar_g * part,
        cube_um=side,
        cube_count=per_litre * side**3 / 1e15,
    )


def rungs() -> tuple[Rung, ...]:
    """The seven substances, the easiest to lose first."""
    return tuple(
        Rung(
            substance=name,
            nose=-math.log10(threshold_share(what)),
            last=math.log10(AVOGADRO * moles_per_litre(what.wine) * (SIP_L if what.wine else SNIFF_L)),
        )
        for name, what in SUBSTANCES.items()
    )
