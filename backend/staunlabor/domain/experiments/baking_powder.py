"""What makes a cake rise (the page ``bakingpowder``): a spoonful of baking powder gives off gas, and in the oven steam joins it
in the bubbles; if the crumb has set by the time the cake comes out, it stays up, otherwise it falls.

**The gas** (:func:`_gas_mol`). Soda and acid make one molecule of carbon dioxide of every one of sodium bicarbonate:
``n = w·m/M``. The powder is counted as 30 % soda, as English Wikipedia ("Baking powder", "Sodium bicarbonate") has it, whichever
acid is in it; the rest is acid, just enough of it, and starch. The makers of two powders give "typically … more than 14.5%" of
carbon dioxide; this comes to 15.7 %.

**When.** ``KINDS`` is the share that comes off cold, by the acid: all of it with tartaric acid, "about two-thirds" with
monocalcium phosphate (Wikipedia, "Baking powder"), 40 and 10 % with two grades of sodium acid pyrophosphate (Asamoah et al.,
Foods 12, 946, 2023). The rest needs heat, from 60 °C on (Wikipedia; Seranthian and Datta, Chem. Eng. Sci. 277, 118802, 2023,
take the same onset). **That it comes off evenly up to 80 °C is an assumption** made here; a cake sets at 80 °C at the earliest, so it
bears on the way up, not on the finished cake. Of the cold gas a share may get away before the oven.

**The bubbles** (:func:`figures`). Every bubble stands in wet batter, so beside the gas it holds as much steam as the saturation curve
allows. The gases share the air's pressure (Dalton), and what the powder and the whisk brought in has only ``p − p_w(T)`` left to
itself: ``V = n·R·T/(p − p_w(T))``. The curve is Wagner and Pruss's formula, taken from :mod:`popping_corn`.

**The crumb** sets at one temperature, 80 to 90 °C as starch gelatinises there (Seranthian and Datta, after Godefroidt et al. 2019).
From then on the cake keeps its volume: the bubbles open to one another, and air comes in as steam goes. A cake taken out before is
still a batter, and its bubbles shrink as the steam in them turns back to water.

**The batter** is the pound cake of Asamoah et al. with 200 g of flour, 678 g, taken as 1.2 g/mL without bubbles (an assumption).

**What it leaves out.** Gas that leaves through the surface in the oven, which is much: the model's cake is the largest there can be.
In the measured cakes the most powder did not give the largest cake; here more is always more. (Their powder was 41.9 % soda, so a
gram of it gives 1.4 times the gas of a gram here.) Also: the time, and that the rim is hot
before the middle; carbon dioxide dissolved in the batter; that sugar lowers the steam's pressure and lets the crumb set later; the
batter's stiffness and the bubbles' skin; the water a cake loses; the last shrinking of a finished cake.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.popping_corn import water_pa

#: The gas constant, J/(mol·K), the air's pressure, Pa, and 0 °C in kelvins.
GAS_J_MOL_K = 8.31446261815324
AIR_PA = 101_325.0
ZERO_C = 273.15
#: A mole of sodium bicarbonate and of carbon dioxide, g, and the soda in a gram of powder.
SODA_G_MOL = 84.006
CO2_G_MOL = 44.009
SODA_SHARE = 0.30
#: The share of the gas that comes off cold, by the acid.
KINDS: dict[str, float] = {"tartar": 1.0, "mcp": 2 / 3, "sapp40": 0.4, "sapp10": 0.1}
#: The rest comes off between these two, °C.
SLOW_C = (60.0, 80.0)
#: The kitchen, and the hottest the middle of the cake gets here, °C.
ROOM_C = 20.0
HOTTEST_C = 96.0
#: 200 g of flour, and to 100 g of it 84.75 g of egg, as much sugar, 67.8 g of oil and 1.69 g of salt; g/mL, mL.
BATTER_G = 677.98
BATTER_G_ML = 1.2
BATTER_ML = BATTER_G / BATTER_G_ML


@dataclass(frozen=True)
class Cake:
    #: The baking powder, g: a teaspoon.
    powder_g: float = 4.6
    #: Which acid is in it.
    kind: str = "sapp40"
    #: The air beaten in, mL of bubbles in the cold batter.
    air_ml: float = 50.0
    #: Of the gas made cold, the share that got away before the oven.
    escaped: float = 0.0
    #: Where the crumb sets, °C.
    set_c: float = 85.0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("the acid is tartar, mcp, sapp40 or sapp10")
        if not (math.isfinite(self.powder_g) and 0 <= self.powder_g <= 9):
            raise ValueError("the powder is 0 to 9 g")
        if not (math.isfinite(self.air_ml) and 0 <= self.air_ml <= 150):
            raise ValueError("the air beaten in is 0 to 150 mL")
        if not (math.isfinite(self.escaped) and 0 <= self.escaped <= 1):
            raise ValueError("the share that got away is 0 to 1")
        if not (math.isfinite(self.set_c) and 80 <= self.set_c <= 90):
            raise ValueError("the crumb sets at 80 to 90 °C")


@dataclass(frozen=True)
class BakingpowderFigures:
    #: The carbon dioxide made so far, mg, and what is left of it in the cake, mmol.
    co2_mg: float
    co2_mmol: float
    #: The steam's pressure in the bubbles, kPa, and its share of what fills them; once the crumb has set, as it was then.
    steam_kpa: float
    steam_share: float
    #: The carbon dioxide's share of what fills the bubbles; the rest is the air beaten in.
    co2_share: float
    #: All bubbles together, and what they would be of the same gas without steam, mL.
    gas_ml: float
    dry_ml: float
    #: The cake, bubbles and all, mL, over the batter without a bubble, and the cake once it has cooled, mL.
    cake_ml: float
    rise: float
    cooled_ml: float
    #: Whether the crumb has set, and what is going on: flat, warming, releasing, rising, set, stands, sinking, fallen.
    is_set: bool
    phase: str


def _gas_mol(cake: Cake, hottest_c: float) -> tuple[float, float]:
    """The carbon dioxide made by the time the batter has been ``hottest_c`` hot, and what of it is in the cake, mol."""
    from_c, to_c = SLOW_C
    cold = KINDS[cake.kind]
    warm = (1 - cold) * min(1.0, max(0.0, (hottest_c - from_c) / (to_c - from_c)))
    total = SODA_SHARE * cake.powder_g / SODA_G_MOL
    return total * (cold + warm), total * (cold * (1 - cake.escaped) + warm)


def _bubbles_ml(mol: float, t_c: float, steam_pa: float) -> float:
    """The room that ``mol`` of gas take at ``t_c`` beside steam of ``steam_pa``, mL."""
    return mol * GAS_J_MOL_K * (t_c + ZERO_C) / (AIR_PA - steam_pa) * 1e6


def _phase(cake: Cake, peak_c: float, t_c: float) -> str:
    if cake.powder_g == 0 and cake.air_ml == 0:
        return "flat"
    if peak_c >= cake.set_c:
        return "set" if t_c == peak_c else "stands"
    if t_c < peak_c:
        return "sinking" if t_c > ROOM_C else "fallen"
    from_c, to_c = SLOW_C
    if from_c < t_c < to_c and cake.powder_g > 0 and KINDS[cake.kind] < 1:
        return "releasing"
    return "warming" if t_c <= from_c else "rising"


def figures(cake: Cake, peak_c: float, t_c: float) -> BakingpowderFigures:
    """The page's figures for a cake that is ``t_c`` hot and has been ``peak_c`` hot: in the oven the two are the same."""
    if not (math.isfinite(peak_c) and math.isfinite(t_c) and ROOM_C <= t_c <= peak_c <= HOTTEST_C):
        raise ValueError("the cake is 20 to 96 °C hot, and no hotter than it has been")
    is_set = peak_c >= cake.set_c
    made, kept = _gas_mol(cake, min(peak_c, cake.set_c))
    air = cake.air_ml * 1e-6 * (AIR_PA - water_pa(ROOM_C)) / (GAS_J_MOL_K * (ROOM_C + ZERO_C))
    # A set crumb keeps the bubbles it had as it set.
    bubble_c = cake.set_c if is_set else t_c
    steam = water_pa(bubble_c)
    gas = _bubbles_ml(kept + air, bubble_c, steam)
    cooled = gas if is_set else _bubbles_ml(kept + air, ROOM_C, water_pa(ROOM_C))
    return BakingpowderFigures(
        co2_mg=made * CO2_G_MOL * 1000,
        co2_mmol=kept * 1000,
        steam_kpa=steam / 1000,
        steam_share=steam / AIR_PA,
        co2_share=(1 - steam / AIR_PA) * kept / (kept + air) if kept > 0 else 0.0,
        gas_ml=gas,
        dry_ml=_bubbles_ml(kept + air, bubble_c, 0.0),
        cake_ml=BATTER_ML + gas,
        rise=(BATTER_ML + gas) / BATTER_ML,
        cooled_ml=BATTER_ML + cooled,
        is_set=is_set,
        phase=_phase(cake, peak_c, t_c),
    )
