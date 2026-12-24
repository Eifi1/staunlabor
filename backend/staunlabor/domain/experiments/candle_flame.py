"""Where does the wax go (the page ``candle``): a candle on a balance, burnt in
the open, with all its fumes caught, and under a closed glass.

**The wax** (:data:`WAXES`). Paraffin is a mixture of straight chains
``CnH2n+2``, "the value of n ranges from 19 to 36 and the average value is 25"
(Hamins, Bundy and Dillon, *Characterization of Candle Flames*, J. Fire Prot.
Eng. 15, 265, 2005): one molecule, C₂₅H₅₂, stands for all of them. Stearic acid,
C₁₈H₃₆O₂, stands for a stearin candle, triacontanyl palmitate, C₄₆H₉₂O₂, the
ester English Wikipedia gives as beeswax's approximate formula, for beeswax.

**The burning** (:func:`per_gram`). All of it to carbon dioxide and water,
``CxHyOz + (x + y/4 − z/2) O₂ → x CO₂ + y/2 H₂O``. A gram of paraffin takes
3.45 g of oxygen out of the air and leaves 3.12 g of carbon dioxide and 1.33 g
of water: 4.45 g go in and 4.45 g come out. Hamins et al. found 96 to 97 % of
the heat of a complete burning; their soot (some 0.04 g a gram) and carbon
monoxide (some 0.01 g) are left out here.

**The balance** (:func:`figures`). In the open it shows the wax gone. With a
catcher that keeps the carbon dioxide and the water it shows the oxygen taken in
(a school experiment: G. Lange, *Feuer und Flamme*, Universität Rostock 2008,
experiment 18). Under a closed glass it shows nothing at all.

**The rate**. Steady: 0.105 g a minute for Hamins' taper, 6.3 g an hour. German
Wikipedia ("Kerze") has 3 to 8 g an hour. **The heat** is reckoned from the
oxygen, 12.7 kJ a gram of it (Hamins et al.), for the paraffin 43.8 kJ a gram.

**The closed glass** (:func:`air_out_s`). Dry air, 20.946 % oxygen by volume, at
20 °C and one atmosphere, mixed throughout; the flame burns at the same rate
until the oxygen's share has fallen to ``limit_pct`` and is out at once. The
share is that of the gas without its water, which is taken as dew on the glass.
Where a candle goes out is not one number: "about 14 per cent" (Kempa 1967, as
the Royal Society of Chemistry reports him), "etwa 10-14%" (W. Wagner,
Universität Bayreuth); the page lets one set it.

**What it leaves out.** Soot and carbon monoxide; the wick; the five to fifteen
minutes a real candle takes to its steady rate; the flame's dying down as its
air goes stale; that the air round the flame is staler than the rest of the
glass (Birk and Lawson, J. Chem. Educ. 76, 914, 1999: "extinguished by local
depletion of oxygen and buildup of carbon dioxide"); the warmth in the glass and
its pressure; the lift of the warm air on the balance. A real catcher lets part
of the fumes past.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The atoms' weights, g/mol (CIAAW, abridged standard atomic weights 2024).
CARBON = 12.011
HYDROGEN = 1.008
OXYGEN = 15.999
CO2 = CARBON + 2 * OXYGEN
WATER = 2 * HYDROGEN + OXYGEN

#: The waxes: atoms of carbon, hydrogen and oxygen in the molecule that stands for each.
WAXES: dict[str, tuple[int, int, int]] = {
    "paraffin": (25, 52, 0),
    "stearin": (18, 36, 2),
    "beeswax": (46, 92, 2),
}
#: How the candle stands on the balance.
WAYS = ("open", "caught", "closed")

#: Oxygen's share of dry air, by volume.
AIR_OXYGEN = 0.20946
#: A mole of any gas at 20 °C and one atmosphere, L: ``RT/p``.
MOLE_L = 8.314462618 * 293.15 / 101.325
#: Heat a gram of oxygen sets free, kJ (Hamins et al. 2005).
OXYGEN_KJ = 12.7

#: The engine's bounds: wax an hour, g; the candle, g; the glass, L; the oxygen
#: at which the flame goes out, % by volume; the time asked for, s.
RATE = (2.0, 8.0)
CANDLE = (10.0, 100.0)
GLASS = (0.1, 20.0)
LIMIT = (10.0, 17.0)
LONGEST_S = 200000.0


@dataclass(frozen=True)
class Candle:
    """What stands on the balance: the wax, open, caught or closed in, how fast
    it burns, how heavy it was, the glass, where the flame goes out, and since
    when it burns."""

    wax: str = "paraffin"
    way: str = "open"
    rate_g_h: float = 6.3
    candle_g: float = 50.0
    glass_l: float = 3.0
    limit_pct: float = 14.0
    time_s: float = 0.0

    def __post_init__(self) -> None:
        if self.wax not in WAXES:
            raise ValueError("the wax is paraffin, stearin or beeswax")
        if self.way not in WAYS:
            raise ValueError("the candle burns open, caught or closed")
        for value, (low, high), words in (
            (self.rate_g_h, RATE, "a candle burns 2 to 8 g of wax an hour"),
            (self.candle_g, CANDLE, "the candle weighs 10 to 100 g"),
            (self.glass_l, GLASS, "the glass holds 0.1 to 20 L"),
            (self.limit_pct, LIMIT, "the flame goes out between 10 and 17 % of oxygen"),
            (self.time_s, (0.0, LONGEST_S), "the time is 0 to 200000 s"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(words)


@dataclass(frozen=True)
class PerGram:
    """One gram of wax and what it turns into, g, but for the moles of oxygen."""

    #: The wax's own atoms.
    carbon: float
    hydrogen: float
    own_oxygen: float
    #: What it takes and what it gives.
    oxygen: float
    co2: float
    water: float
    #: The oxygen in moles, and the moles of carbon dioxide for one of oxygen.
    oxygen_mol: float
    co2_for_oxygen: float


def per_gram(wax: str) -> PerGram:
    """``CxHyOz + (x + y/4 − z/2) O₂ → x CO₂ + y/2 H₂O``, a gram of it."""
    if wax not in WAXES:
        raise ValueError("the wax is paraffin, stearin or beeswax")
    x, y, z = WAXES[wax]
    mole = x * CARBON + y * HYDROGEN + z * OXYGEN
    taken = x + y / 4 - z / 2
    return PerGram(
        carbon=x * CARBON / mole,
        hydrogen=y * HYDROGEN / mole,
        own_oxygen=z * OXYGEN / mole,
        oxygen=2 * taken * OXYGEN / mole,
        co2=x * CO2 / mole,
        water=y / 2 * WATER / mole,
        oxygen_mol=taken / mole,
        co2_for_oxygen=x / taken,
    )


def air_out_s(candle: Candle) -> float:
    """When the closed glass has no air left to burn in: ``u`` moles of oxygen
    gone from ``n`` of air leave ``(n·x₀ − u)/(n − k·u)``, where ``k`` is the
    share of them that no carbon dioxide replaces."""
    one = per_gram(candle.wax)
    air = candle.glass_l / MOLE_L
    left = candle.limit_pct / 100
    gone = air * (AIR_OXYGEN - left) / (1 - (1 - one.co2_for_oxygen) * left)
    return gone / one.oxygen_mol / candle.rate_g_h * 3600


def end_s(candle: Candle) -> float:
    """When the flame goes out: for want of wax, or of air under the glass."""
    burnt_down = candle.candle_g / candle.rate_g_h * 3600
    return min(burnt_down, air_out_s(candle)) if candle.way == "closed" else burnt_down


@dataclass(frozen=True)
class CandleFigures:
    """The page's numbers for a candle that has burnt so long."""

    #: The wax burnt and the wax left, g.
    burnt_g: float
    left_g: float
    #: What it has taken from the air and what it has given, g.
    oxygen_g: float
    co2_g: float
    water_g: float
    #: What the balance shows since the candle was lit, g.
    shown_g: float
    #: The carbon dioxide as a gas, and the air that held the oxygen, L.
    co2_l: float
    air_l: float
    #: The flame's heat, W: none once it is out.
    power_w: float
    #: When the flame goes out, s, and whether it has.
    end_s: float
    out: bool
    #: Oxygen in the air about the flame, % by volume.
    oxygen_pct: float


def figures(candle: Candle) -> CandleFigures:
    """The candle after its time, or as it was when the flame went out."""
    one = per_gram(candle.wax)
    end = end_s(candle)
    burnt = candle.rate_g_h * min(candle.time_s, end) / 3600
    taken = burnt * one.oxygen_mol
    out = candle.time_s >= end
    share = AIR_OXYGEN
    if candle.way == "closed":
        air = candle.glass_l / MOLE_L
        share = (air * AIR_OXYGEN - taken) / (air - (1 - one.co2_for_oxygen) * taken)
    return CandleFigures(
        burnt_g=burnt,
        left_g=candle.candle_g - burnt,
        oxygen_g=burnt * one.oxygen,
        co2_g=burnt * one.co2,
        water_g=burnt * one.water,
        shown_g={"open": -burnt, "caught": burnt * one.oxygen, "closed": 0.0}[candle.way],
        co2_l=burnt * one.co2 / CO2 * MOLE_L,
        air_l=taken / AIR_OXYGEN * MOLE_L,
        power_w=0.0 if out else candle.rate_g_h / 3600 * one.oxygen * OXYGEN_KJ * 1000,
        end_s=end,
        out=out,
        oxygen_pct=100 * share,
    )
