"""Caesar's last breath (the page ``breath``): a small portion of air or water is mixed
evenly into the whole of it, and one asks how many of its molecules come back in the next
portion taken out. For a breath and the atmosphere the answer is about one.

James Jeans set the sum down (*An Introduction to the Kinetic Theory of Gases*, 1940,
p. 32): "one molecule bears the same relation to a breath of air as the latter does to the
whole atmosphere of the earth", so "the chances are that each of us inhales one molecule"
of Julius Caesar's last breath "with every breath we take". Lord Kelvin's picture, as
Erwin Schrödinger retells it (*What is Life?*, 1944), does the same with a glass of water
and the seven seas, and finds "about a hundred of your marked molecules".

**Counting** (:func:`molecules`). A litre of air at 20 °C and one atmosphere holds
``N_A·p/(R·T)`` molecules, the ideal gas law; a litre of water ``N_A·ρ/M``. The
atmosphere's number is its mass over the mean mass of a mole of dry air: 5.1352·10¹⁸ kg
of dry air (Trenberth and Smith 2005). The sea has 1.335·10⁹ km³, Lake Constance 48 km³
(both English Wikipedia).

**What comes back** (:func:`expected`). Mixed evenly, every litre of the whole carries the
same share of the marked molecules, so a portion of ``V₂`` holds ``λ = N₁·V₂/V`` of them
on average. How many it really holds is chance: many molecules, each with a tiny
probability, which is Poisson's distribution (:func:`bars`), with ``1 − e^(−λ)`` for at
least one. Above ``FEW`` molecules on average its bell curve stands in for it.

**The takes** (:func:`tally`) are drawn from a seed (Mulberry32), one after another, the
same in the browser: below ``FEW`` by adding up Poisson's probabilities until they pass a
draw, above it by Box and Muller's rule.

**What it leaves out.** Everything that is not even mixing. The air mixes within a few
years; the sea needs around a thousand years and never stands still. Oxygen and carbon
dioxide are used up and made anew, so only the nitrogen can be counted on to be the same
molecules (:attr:`BreathFigures.nitrogen`, its share of the air; at today's pace all plants,
microbes and factories would have bound 0.02 % of it since Caesar, by the 413 million
tonnes a year of Fowler et al. 2013). Water molecules keep swapping hydrogen atoms with each other, so
there it is the oxygen atoms one marks. A breath leaves the mouth warm and moist, with
about a tenth fewer molecules of air in half a litre than are counted here. Air dissolved
in the sea, and air a person breathes in twice, are not considered.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: Avogadro's constant, exact since 2019, one a mole; the gas constant, J/(mol·K), exact too.
AVOGADRO = 6.02214076e23
GAS_J_MOL_K = 8.31446261815324
#: One atmosphere, Pa, and the page's room, K (20 °C).
PRESSURE_PA = 101_325.0
ROOM_K = 293.15
#: Dry air: its mass round the earth, kg (Trenberth and Smith 2005), a mole of it, kg, and
#: nitrogen's share of its molecules (Wikipedia, "Atmosphere of Earth").
AIR_KG = 5.1352e18
AIR_KG_MOL = 0.0289644
NITROGEN = 0.7808
#: Water: a litre at 20 °C, kg, and a mole of it, kg.
WATER_KG_L = 0.9982
WATER_KG_MOL = 0.0180153
#: What water is poured into, in litres: Lake Constance's 48 km³, the sea's 1.335·10⁹ km³.
WATERS_L = {"lake": 4.8e13, "sea": 1.335e21}
#: What the page pours and takes, in litres: a breath, Jeans' breath, a drop and a glass.
BREATH_L = 0.5
JEANS_L = 0.4
DROP_L = 0.00005
GLASS_L = 0.2
#: The smallest and the largest portion, in litres.
LEAST_L = 0.00001
MOST_L = 2.0
#: Up to so many molecules on average Poisson's bars, one for every number; above, his bell
#: curve in bars a quarter of its spread wide, sixteen to either side of the middle.
FEW = 25.0
STEP = 0.25
ARM = 16
#: The most portions taken in one row, and how sure "nearly every time" is.
MOST_TAKES = 3_000
SURE = 0.99
#: The page's first row of draws: one molecule, two, one, none.
EXHIBIT_SEED = 18
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Mix:
    """What the whole is (the ``atmosphere``, the ``lake`` or the ``sea``), how many litres
    were mixed into it and how many are taken out."""

    into: str = "atmosphere"
    poured_l: float = BREATH_L
    taken_l: float = BREATH_L

    def __post_init__(self) -> None:
        if self.into != "atmosphere" and self.into not in WATERS_L:
            raise ValueError("it is mixed into the atmosphere, the lake or the sea")
        for litres in (self.poured_l, self.taken_l):
            if not (math.isfinite(litres) and LEAST_L <= litres <= MOST_L):
                raise ValueError(f"a portion is {LEAST_L} to {MOST_L} litres")


@dataclass(frozen=True)
class BreathFigures:
    """What follows from one mix, before anything is drawn."""

    #: Molecules in the portion mixed in, in the portion taken out, in the whole.
    poured: float
    taken: float
    whole: float
    #: How many portions like the one taken out the whole holds.
    portions: float
    #: Marked molecules a portion holds on average; the spread round that; the chance of at least one.
    expected: float
    spread: float
    chance: float
    #: How many portions until one has met a marked molecule in 99 of 100 cases.
    sure: float
    #: Of the air's marked molecules on average, those of nitrogen; water has none.
    nitrogen: float | None


@dataclass(frozen=True)
class Tally:
    """A row of portions taken: how many of them fell on every bar of :func:`bars`, how many
    held at least one marked molecule, how many molecules all of them held, and the last one's."""

    counts: tuple[int, ...]
    some: int
    found: int
    last: int


def air_molecules(litres: float) -> float:
    """The molecules in ``litres`` of air at 20 °C and one atmosphere: ``N_A·p·V/(R·T)``."""
    return AVOGADRO * PRESSURE_PA * litres / 1000 / (GAS_J_MOL_K * ROOM_K)


def water_molecules(litres: float) -> float:
    """The molecules in ``litres`` of water at 20 °C: ``N_A·ρ·V/M``."""
    return AVOGADRO * WATER_KG_L * litres / WATER_KG_MOL


def atmosphere_molecules() -> float:
    """The molecules of dry air round the earth: its mass over a molecule's."""
    return AVOGADRO * AIR_KG / AIR_KG_MOL


def molecules(into: str, litres: float) -> float:
    """The molecules in ``litres`` of what the whole is made of."""
    return air_molecules(litres) if into == "atmosphere" else water_molecules(litres)


def whole_l(into: str) -> float:
    """The whole, in litres; the atmosphere's as if all of it had the room's pressure."""
    return atmosphere_molecules() / air_molecules(1) if into == "atmosphere" else WATERS_L[into]


def expected(mix: Mix) -> float:
    """The marked molecules a portion taken out holds on average, ``N₁·V₂/V``."""
    return molecules(mix.into, mix.poured_l) * (mix.taken_l / whole_l(mix.into))


def bars(mean: float) -> tuple[float, ...]:
    """The probabilities the page's chart draws. Up to ``FEW`` on average: of 0, 1, 2 … marked
    molecules by Poisson, the last bar for that number and more. Above: of the bell curve, bar
    ``j`` round ``mean + (j − ARM)·STEP·√mean``."""
    if mean > FEW:
        flat = STEP / math.sqrt(2 * math.pi)
        return tuple(flat * math.exp(-(((j - ARM) * STEP) ** 2) / 2) for j in range(2 * ARM + 1))
    top = max(4, math.ceil(mean + 4 * math.sqrt(mean)))
    chances = [math.exp(-mean)]
    for k in range(1, top):
        chances.append(chances[-1] * mean / k)
    return (*chances, max(0.0, 1 - sum(chances)))


def _bar_of(mean: float, count: int, size: int) -> int:
    """The bar of :func:`bars` a portion with ``count`` marked molecules falls on."""
    if mean > FEW:
        return min(size - 1, max(0, math.floor((count - mean) / (STEP * math.sqrt(mean)) + ARM + 0.5)))
    return min(size - 1, count)


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def _take(mean: float, draw: Callable[[], float]) -> int:
    """How many marked molecules one portion holds: Poisson's chances added up until they
    pass a draw, or for many a point of the bell curve by Box and Muller's rule."""
    if mean > FEW:
        far = math.sqrt(-2 * math.log(1 - draw()))
        return max(0, math.floor(mean + math.sqrt(mean) * far * math.cos(2 * math.pi * draw()) + 0.5))
    wanted = draw()
    k = 0
    chance = math.exp(-mean)
    total = chance
    while total <= wanted and chance > 0:
        k += 1
        chance *= mean / k
        total += chance
    return k


def tally(mix: Mix, seed: int, takes: int) -> Tally:
    """``takes`` portions taken one after another, drawn from ``seed``."""
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    if not 0 <= takes <= MOST_TAKES:
        raise ValueError(f"naught to {MOST_TAKES} portions are taken")
    mean = expected(mix)
    counts = [0] * len(bars(mean))
    draw = _mulberry(seed)
    some = found = last = 0
    for _ in range(takes):
        last = _take(mean, draw)
        found += last
        some += last > 0
        counts[_bar_of(mean, last, len(counts))] += 1
    return Tally(tuple(counts), some, found, last)


def figures(mix: Mix) -> BreathFigures:
    """What the page prints for one mix."""
    mean = expected(mix)
    air = mix.into == "atmosphere"
    whole = whole_l(mix.into)
    return BreathFigures(
        poured=molecules(mix.into, mix.poured_l),
        taken=molecules(mix.into, mix.taken_l),
        whole=molecules(mix.into, whole),
        portions=whole / mix.taken_l,
        expected=mean,
        spread=math.sqrt(mean),
        chance=-math.expm1(-mean),
        sure=float(math.ceil(-math.log(1 - SURE) / mean)),
        nitrogen=NITROGEN * mean if air else None,
    )
