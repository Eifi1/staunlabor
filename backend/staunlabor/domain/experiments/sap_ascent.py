"""How the water gets up the tree (the page ``tree``): threads of water that hang
in a trunk from the finest pores of its leaves, and what they have to bear.

The page is about one idea: **a pump sucks, a leaf pulls.** However good a pump
at the top is, the air outside pushes water up a pipe for ten metres and no
further. In a tree the water is a thread without a gap from the root to the
leaf, held at the top by menisci in the pores of the leaf's cell walls. As the
leaf's water evaporates the menisci draw in and pull, and the pull goes down the
whole thread: the cohesion-tension mechanism of Dixon and Joly (1894), described
here after Venturas, Sperry and Hacke, "Plant xylem hydraulics: What we
understand, current research, and future challenges" (*J. Integr. Plant Biol.*
59, 2017, 356), and Sperry, "Hydraulics of vascular water transport" (2011). It
is the most widely held account and not an undisputed one: Bentrup, "Water
ascent in trees and lianas" (*Protoplasma* 254, 2017, 627), argues with U.
Zimmermann and others that several forces share the work. The page says so.

Every pull is in bar (1 bar = 0.1 MPa) below the air outside, positive: more
than 1 bar is less than nothing, which no suction pump reaches.

**The pull at a height** (:func:`pull_bar`) is the sum of three: what the soil
holds its water with, the thread's weight ``ρ·g·h`` (0.0981 bar a metre) and the
friction of what flows.

**The friction** (:func:`friction_bar`). One tube's by Hagen and Poiseuille,
``Δp = 128·μ·Q·L/(π·D⁴)``, and two thirds more for the end walls between a
conifer's short tubes, as Williams and others reckon ("Axial variation of xylem
conduits in the Earth's tallest trees", *Trees* 33, 2019, 1299). The tubes widen
downwards: ``D = α·(L/1 cm)^β`` at ``L`` below the top, ``β = 0.26`` and ``α =
5.62 µm`` from their 78 measured places in four coast redwoods. So the whole way
resists as much as a few centimetres of its narrowest tube (:func:`narrow_m`):
8.8 cm for 110 m, 7.0 cm for 10 m. Friction hardly knows how tall the tree is;
weight does.

**How much flows is fitted, not predicted.** The evaporation is a share of a
redwood's at noon in the dry season, and that is the flow which makes the
friction 4.6 bar in a tree of 110 m with the redwoods' tubes: what G. W. Koch's
readings on ten redwoods differ by between predawn (13.8 bar at 109 and 110 m)
and midday (18.4). They are read off the diagram in his lecture of 3 February
2006 (Northern Arizona University), the same kind of reading as in Koch,
Sillett, Jennings and Davis, "The limits to tree height" (*Nature* 428, 2004,
851), whose abstract alone was read. So all of the noon's extra pull is put on
the tubes here; in a real tree roots and leaves take their share of it.

**What holds** (:func:`hold_bar`). A pore ``D`` across bears ``4·γ·cos θ/D``
(Young and Laplace), 145 bar at 10 nm with Venturas's 60°. The same formula over
``ρ·g`` is how far a tube lifts water by itself (:func:`rise_m`), a quarter of a
metre for the widest of a redwood's. **What tears**: from about 19 bar on, the
threads of a redwood begin to be broken by air drawn in ("Redwood cavitation
threshold ≈ −1.9 MPa", Koch's lecture; Domec and others, *PNAS* 105, 2008,
12069, give −1.9 to −2.0 MPa).

**The page's tree** (:class:`Tree`): 110 m, a redwood's noon, 3 bar in the soil
(what is left of the predawn readings at the top once the weight is taken off),
the redwoods' tubes, pores of 10 nm. The pull at its top is 18.4 bar.

**What it leaves out.** That trees shut their stomata before the threads tear,
which is why evaporation is a slider here and not an answer; the resistance of
roots and leaves; the water stored in the wood; fog drunk by the leaves; that
wood lost to air costs flow bit by bit and not at one stroke; the growth of
leaves and their photosynthesis, from which Koch and others reckon the greatest
height, 122 to 130 m; the wind. Water is taken at 20 °C.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Water at 20 °C: its density and gravity as Wikipedia's "Jurin's law" takes them,
#: its surface tension as Venturas and others give it, its viscosity as Williams and others.
WATER_KG_M3 = 1000.0
G = 9.81
SURFACE_N_M = 0.07275
WATER_PA_S = 1.002e-3
#: The contact angle of water on a cell wall, Venturas and others' cautious 60°.
CONTACT_DEG = 60.0

BAR_PA = 1e5
#: The air outside and the pressure at which water boils at 20 °C (Venturas and others).
AIR_PA = 101_300.0
BOILS_PA = 2_300.0

#: The redwoods' tubes: ``D = α·(L/L₀)^β``, ``α`` at 1 cm from the top; end walls add 67 %.
TIP_UM = 5.62
TIP_M = 0.01
WIDENS = 0.26
END_WALLS = 1.67

#: Where the noon's flow is fitted: 110 m up in the redwoods, 4.6 bar more at midday than predawn.
NOON_HEIGHT_M = 110.0
NOON_BAR = 4.6
#: Koch's readings, read off his diagram: the height, the pull predawn and at midday, each a mean
#: of the twigs near that height (42 to 48 m, 72 to 78 m, 108 to 111 m).
MEASURED = ((45.0, 6.3, 11.0), (75.0, 9.3, 14.3), (110.0, 13.8, 18.4))

#: Where a redwood's threads begin to tear.
TEARS_BAR = 19.0

#: What the engine takes: heights, evaporation (1 is a redwood's noon), the soil's
#: pull, the narrowest tube and the pore.
LOWEST_M = 1.0
HIGHEST_M = 200.0
MOST_EVAPORATION = 3.0
DRIEST_BAR = 20.0
TIP_LEAST_UM = 3.0
TIP_MOST_UM = 30.0
PORE_LEAST_NM = 1.0
PORE_MOST_NM = 500.0

DAY_S = 86_400.0


@dataclass(frozen=True)
class Tree:
    #: H: how tall the tree is.
    height_m: float = 110.0
    #: How much its leaves evaporate, as a share of a redwood's at noon in the dry season.
    evaporation: float = 1.0
    #: How hard the soil holds its water.
    soil_bar: float = 3.0
    #: α: the tubes' width 1 cm from the top.
    tip_um: float = TIP_UM
    #: The width of the pores in the leaf's walls.
    pore_nm: float = 10.0

    def __post_init__(self) -> None:
        _between(self.height_m, LOWEST_M, HIGHEST_M, "the tree is 1 to 200 m tall")
        _between(self.evaporation, 0.0, MOST_EVAPORATION, "the leaves evaporate naught to three times a noon's")
        _between(self.soil_bar, 0.0, DRIEST_BAR, "the soil holds its water with 0 to 20 bar")
        _between(self.tip_um, TIP_LEAST_UM, TIP_MOST_UM, "the narrowest tubes are 3 to 30 µm wide")
        _between(self.pore_nm, PORE_LEAST_NM, PORE_MOST_NM, "the pores are 1 to 500 nm wide")


def _between(x: float, lowest: float, highest: float, message: str) -> None:
    if not (math.isfinite(x) and lowest <= x <= highest):
        raise ValueError(message)


def weight_bar(height_m: float) -> float:
    """``ρ·g·h``: the weight of a thread of water ``height_m`` long, over its cross-section."""
    return WATER_KG_M3 * G * height_m / BAR_PA


def suction_m() -> float:
    """How far any suction pump lifts water: there the pressure is down to where water boils."""
    return (AIR_PA - BOILS_PA) / (WATER_KG_M3 * G)


def hold_bar(width_m: float) -> float:
    """``4·γ·cos θ/D``: the pull a meniscus in a round opening ``width_m`` across bears."""
    if not (math.isfinite(width_m) and width_m > 0):
        raise ValueError("an opening is wider than naught")
    return 4 * SURFACE_N_M * math.cos(math.radians(CONTACT_DEG)) / width_m / BAR_PA


def rise_m(width_m: float) -> float:
    """``4·γ·cos θ/(ρ·g·D)``: how far a tube ``width_m`` across lifts water by itself (Jurin)."""
    return hold_bar(width_m) * BAR_PA / (WATER_KG_M3 * G)


def width_um(tip_um: float, below_top_m: float) -> float:
    """``D = α·(L/L₀)^β``: a tube's width ``below_top_m`` from the top; in the last
    centimetre it stays as narrow as there."""
    return tip_um * (max(below_top_m, TIP_M) / TIP_M) ** WIDENS


def narrow_m(length_m: float) -> float:
    """``∫ (α/D)⁴ dL`` over the last ``length_m`` metres: how long a tube as narrow
    as the narrowest resists as much as they do."""
    if length_m <= TIP_M:
        return length_m
    beyond = 4 * WIDENS - 1
    return TIP_M + TIP_M * (1 - (length_m / TIP_M) ** -beyond) / beyond


def _per_metre(tip_um: float) -> float:
    """``1.67·128·μ/(π·α⁴)``: the narrowest tube's resistance a metre, Pa·s/m³ a metre."""
    return END_WALLS * 128 * WATER_PA_S / (math.pi * (tip_um * 1e-6) ** 4)


#: One thread's flow in a redwood at noon: what rubs off 4.6 bar over 110 m of its tubes.
NOON_M3_S = NOON_BAR * BAR_PA / (_per_metre(TIP_UM) * narrow_m(NOON_HEIGHT_M))


def flow_m3_s(tree: Tree) -> float:
    """What flows through one thread, whatever its width: the leaves' share decides."""
    return tree.evaporation * NOON_M3_S


def friction_bar(tree: Tree, height_m: float) -> float:
    """What the way from the root up to ``height_m`` costs by friction."""
    rest = narrow_m(tree.height_m) - narrow_m(tree.height_m - height_m)
    return flow_m3_s(tree) * _per_metre(tree.tip_um) * rest / BAR_PA


def pull_bar(tree: Tree, height_m: float) -> float:
    """The pull on the thread ``height_m`` up: the soil's, the weight below and the friction."""
    if not (math.isfinite(height_m) and 0 <= height_m <= tree.height_m):
        raise ValueError("the thread goes from the root to the top")
    return tree.soil_bar + weight_bar(height_m) + friction_bar(tree, height_m)


def top_bar(tree: Tree) -> float:
    """The pull at the leaf, all of the way behind it."""
    return pull_bar(tree, tree.height_m)


def bears_bar(tree: Tree) -> float:
    """The most the thread bears: the pore's hold, or where threads begin to tear if that is less."""
    return min(TEARS_BAR, hold_bar(tree.pore_nm * 1e-9))


def limit_m(tree: Tree) -> float | None:
    """How tall a tree with this soil, these leaves and tubes can be before its
    threads give; ``None`` where not even a metre is. Halved down to the last bit:
    the pull grows with every metre."""

    def pull(height_m: float) -> float:
        return top_bar(replace(tree, height_m=height_m))

    most = bears_bar(tree)
    if pull(LOWEST_M) > most:
        return None
    # The weight of 200 m alone is 19.6 bar, more than any thread bears here.
    low, high = LOWEST_M, HIGHEST_M
    for _ in range(60):
        middle = (low + high) / 2
        if pull(middle) > most:
            high = middle
        else:
            low = middle
    return low


def state_of(tree: Tree) -> str:
    """``holds``; ``slips`` where the pore lets its meniscus go first; ``tears`` where
    air breaks the threads first."""
    pull = top_bar(tree)
    if pull <= bears_bar(tree):
        return "holds"
    return "slips" if hold_bar(tree.pore_nm * 1e-9) < TEARS_BAR else "tears"


def base_ms(tree: Tree) -> float:
    """How fast the water goes in the tube at the trunk's foot, metres a second."""
    width = width_um(tree.tip_um, tree.height_m) * 1e-6
    return flow_m3_s(tree) / (math.pi * width**2 / 4)


def climb_days(tree: Tree) -> float | None:
    """How long a drop is on its way from the root to the top if the evaporation
    stayed as it is day and night: the thread's volume over its flow. ``None`` where
    nothing flows."""
    speed = base_ms(tree)
    if speed == 0:
        return None
    return tree.height_m / (speed * (1 + 2 * WIDENS)) / DAY_S


def climbed(share: float) -> float:
    """How far up a drop is, as a share of the height, after ``share`` of its time:
    slowly through the wide foot, ever faster as the tubes narrow."""
    if not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("a share is between naught and one")
    return 1 - (1 - share) ** (1 / (1 + 2 * WIDENS))


@dataclass(frozen=True)
class TreeFigures:
    #: The pull at the top now and with the leaves shut, and its three parts.
    top_bar: float
    night_bar: float
    weight_bar: float
    friction_bar: float
    #: The friction with the same flow in tubes as narrow all the way as at the top.
    straight_bar: float
    #: What a pore bears, what the thread bears, how tall the tree can get and how it goes.
    hold_bar: float
    bears_bar: float
    limit_m: float | None
    state: str
    #: The tube at the foot: its width, how far it lifts water by itself, how fast the water goes.
    base_um: float
    base_rise_m: float
    base_cm_h: float
    #: How far the narrowest tube lifts water by itself, and how far the pore would hold it.
    tip_rise_m: float
    pore_rise_m: float
    #: One thread's flow, microlitres a day, and a drop's days on the way.
    thread_ul_day: float
    climb_days: float | None
    #: How long a tube as narrow as at the top resists as much as the whole way.
    narrow_cm: float


def figures(tree: Tree) -> TreeFigures:
    """The page's numbers for ``tree``."""
    base_um = width_um(tree.tip_um, tree.height_m)
    pore_m = tree.pore_nm * 1e-9
    return TreeFigures(
        top_bar=top_bar(tree),
        night_bar=tree.soil_bar + weight_bar(tree.height_m),
        weight_bar=weight_bar(tree.height_m),
        friction_bar=friction_bar(tree, tree.height_m),
        straight_bar=flow_m3_s(tree) * _per_metre(tree.tip_um) * tree.height_m / BAR_PA,
        hold_bar=hold_bar(pore_m),
        bears_bar=bears_bar(tree),
        limit_m=limit_m(tree),
        state=state_of(tree),
        base_um=base_um,
        base_rise_m=rise_m(base_um * 1e-6),
        base_cm_h=base_ms(tree) * 100 * 3600,
        tip_rise_m=rise_m(tree.tip_um * 1e-6),
        pore_rise_m=rise_m(pore_m),
        thread_ul_day=flow_m3_s(tree) * DAY_S * 1e9,
        climb_days=climb_days(tree),
        narrow_cm=narrow_m(tree.height_m) * 100,
    )
