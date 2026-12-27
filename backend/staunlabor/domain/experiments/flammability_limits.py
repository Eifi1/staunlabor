"""When a gas will light (the page ``gaslimits``): how much of a gas has to be in the air of a room before a flame can run
through it, and why too much of it does not burn either.

**The limits** (``GASES``). Between a lower and an upper share of the gas a flame, once lit, runs through the whole mixture;
outside it goes out. Both are measured, in air at 25 °C and one atmosphere, and taken from Zabetakis, *Flammability
Characteristics of Combustible Gases and Vapors* (Bureau of Mines Bulletin 627, 1965), table A-1: methane 5.0 to 15.0 percent
by volume, propane 2.1 to 9.5, n-butane 1.8 to 8.4, hydrogen 4.0 to 75. Other sources differ in the last digit: Wikipedia's
"Flammability limit" has 4.4 for methane.

**The exact mixture** (:func:`exact_pct`). Gas and oxygen both used up: ``C = 100/(1 + 4.773·ν)`` with ``ν`` molecules of
oxygen for one of the gas and 4.773 molecules of air for one of oxygen (the bulletin's equation 23). Below it gas is short,
above it oxygen (:func:`burnable_pct`).

**The rule for the limits.** For methane and its relatives (the paraffins) the bulletin finds ``L ≈ 0.55·C`` (equation 21)
and ``U ≈ 4.8·√C`` (equation 40). Hydrogen does not keep to it; the page says so. Nothing but the comparison uses the rule.

**The room** (:func:`figures`). Everything evenly mixed, the gas in it is the share times the room. Airing
(:func:`aired_pct`) thins it out by ``e^(−n)`` for ``n`` rooms full of fresh air: Wikipedia's "Basic room purge equation".

**The smell.** 49 CFR 192.625(a), the United States' rule for gas in distribution lines, wants it readily smelled at a fifth of the lower limit.

**What it leaves out**, and the page says: gas from a leak is *not* evenly mixed. The bulletin's own example is a litre of
methane in a vessel of a hundred, one percent on average, that can burn near the top. So no figure here is a safe amount. Left
out too: warmer air, other pressures, more oxygen, what lights the gas and how hard it burns.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class Gas:
    """A fuel gas: molecules of oxygen that one of its molecules burns with, and the measured limits, percent by volume."""

    oxygen: float
    lower_pct: float
    upper_pct: float


#: Zabetakis 1965, table A-1; the oxygen from the reaction's equation, for the paraffins 1.5·n + 0.5 (equation 22).
GASES: dict[str, Gas] = {
    "methane": Gas(2.0, 5.0, 15.0),
    "propane": Gas(5.0, 2.1, 9.5),
    "butane": Gas(6.5, 1.8, 8.4),
    "hydrogen": Gas(0.5, 4.0, 75.0),
}
#: Molecules of dry air for one of oxygen (the bulletin's equation 23).
AIR_PER_OXYGEN = 4.773
#: The bulletin's rule for the paraffins: the lower limit over the exact share, the upper over its root.
LOWER_OF_EXACT = 0.55
UPPER_OF_ROOT = 4.8
#: The gas has to be smelled at this part of the lower limit: a fifth (49 CFR 192.625).
SMELL_PART = 5
#: What the page offers: the gas in percent of the air by volume, and the room in cubic metres.
SHARE_PCT = (0.1, 90.0)
ROOM_M3 = (10.0, 200.0)


@dataclass(frozen=True)
class Setup:
    """The gas, its share of the room's air in percent by volume, and the room."""

    gas: str = "methane"
    share_pct: float = 20.0
    room_m3: float = 40.0

    def __post_init__(self) -> None:
        if self.gas not in GASES:
            raise ValueError("there is no such gas here")
        if not SHARE_PCT[0] <= self.share_pct <= SHARE_PCT[1]:
            raise ValueError("the gas is 0.1 to 90 percent of the air")
        if not ROOM_M3[0] <= self.room_m3 <= ROOM_M3[1]:
            raise ValueError("the room has 10 to 200 cubic metres")


@dataclass(frozen=True)
class LimitFigures:
    """What the page shows of a mixture: whether it burns, its parts in percent, and the room's litres of gas."""

    #: ``lean``, ``burns`` (the limits themselves too) or ``rich``.
    verdict: str
    #: Of a hundred parts: oxygen, and the gas that finds oxygen to burn with.
    oxygen_pct: float
    burnable_pct: float
    exact_pct: float
    #: Where the rule for the paraffins has the limits.
    rule_lower_pct: float
    rule_upper_pct: float
    smell_pct: float
    #: Gas in the room: now, at both limits, and where it has to be smelled.
    litres: float
    lower_l: float
    upper_l: float
    smell_l: float
    #: The litres of burnable mixture that one litre of the gas can make.
    spot_l: float
    #: Rooms full of fresh air until the share is down at the lower limit; naught if it is there already.
    airing: float


def exact_pct(gas: str) -> float:
    """The share at which gas and oxygen are both used up, percent by volume."""
    return 100 / (1 + AIR_PER_OXYGEN * GASES[gas].oxygen)


def burnable_pct(gas: str, share_pct: float) -> float:
    """Of a hundred parts of the mixture, the gas that finds its oxygen."""
    return min(share_pct, (100 - share_pct) / AIR_PER_OXYGEN / GASES[gas].oxygen)


def aired_pct(share_pct: float, rooms: float) -> float:
    """The share after so many rooms full of fresh air, everything always mixed."""
    if not rooms >= 0:
        raise ValueError("fresh air comes in, naught or more")
    return share_pct * math.exp(-rooms)


def figures(s: Setup) -> LimitFigures:
    """All the page shows of one mixture in one room."""
    gas = GASES[s.gas]
    exact = exact_pct(s.gas)
    #: A percent of a cubic metre is ten litres.
    per_pct = 10 * s.room_m3
    if s.share_pct < gas.lower_pct:
        verdict = "lean"
    elif s.share_pct <= gas.upper_pct:
        verdict = "burns"
    else:
        verdict = "rich"
    return LimitFigures(
        verdict=verdict,
        oxygen_pct=(100 - s.share_pct) / AIR_PER_OXYGEN,
        burnable_pct=burnable_pct(s.gas, s.share_pct),
        exact_pct=exact,
        rule_lower_pct=LOWER_OF_EXACT * exact,
        rule_upper_pct=UPPER_OF_ROOT * math.sqrt(exact),
        smell_pct=gas.lower_pct / SMELL_PART,
        litres=s.share_pct * per_pct,
        lower_l=gas.lower_pct * per_pct,
        upper_l=gas.upper_pct * per_pct,
        smell_l=gas.lower_pct / SMELL_PART * per_pct,
        spot_l=100 / gas.lower_pct,
        airing=max(0.0, math.log(s.share_pct / gas.lower_pct)),
    )
