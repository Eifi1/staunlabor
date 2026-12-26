"""The bridge on slanting cables (the page ``cablestay``): each cable carries its piece of road and presses the deck against the pylon.

**The model.** One pylon, a road of ``arm_m`` on either side, cut into ``cables`` equal pieces of :data:`ROAD_KN_M` a metre. Each
piece hangs by its middle from one straight cable up to the pylon, at ``height_m`` for all of them (the fan) or lower the nearer
its piece is (``spread`` 1: the harp, all parallel). The three forces at a piece close: the cable pulls with ``P/sin α`` and so
presses the road towards the pylon with ``P/tan α`` (as in STRUCTURE magazine, "Cable-Stayed Bridges"). The pushes add up from
the tip to the pylon, where the other side's meet them; the pylon carries the whole weight down.

**The material** a member needs is its force times its length over the stress it may bear. :data:`STRESS_KPA` and :data:`STEEL_KN_M3`
are those of Fairclough and others (Proc. R. Soc. A 474, 20170726, 2018), who compare whole bridges so; their table's harp and its
best height come out of the three amounts here.

**What it leaves out**: the cables' own weight and sag, the road's stiffness, which in a real bridge shares a lorry's load among the
cables and carries some of it itself; lorries on one side only, for which the outermost cables are held by piers; wind, buckling of
the pressed deck, the pylon's own weight and any bearing of the road on it. Everything stands still.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The road's weight, kN for each metre: ten tonnes, chosen here.
ROAD_KN_M = 100.0
#: What the cables' steel bears, kN/m², and weighs, kN/m³ (Fairclough and others, 2018, table 2), and a tonne's weight, kN.
STRESS_KPA = 500_000.0
STEEL_KN_M3 = 80.0
TONNE_KN = 9.81
#: Main spans of cable-stayed bridges over the pylons' height above the road, as they are built (the same paper, after W. J. Lewis, 2012).
SPAN_TO_HEIGHT = (3.4, 4.9)
#: What the engine takes: the road to either side and the pylon above it, m; cables to a side.
ARM_M = (10.0, 1_000.0)
HEIGHT_M = (5.0, 1_000.0)
CABLES = (1, 40)


@dataclass(frozen=True)
class Setup:
    #: The road on either side of the pylon, m: half a main span.
    arm_m: float = 100.0
    #: The pylon above the road, m.
    height_m: float = 45.0
    #: Cables to a side, and how many of them hang already, from the pylon outwards.
    cables: int = 8
    built: int = 8
    #: Over how much of the pylon the cables are spread: 0 the fan, 1 the harp.
    spread: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the road to a side, m,", self.arm_m, ARM_M),
            ("the pylon above the road, m,", self.height_m, HEIGHT_M),
            ("the cables to a side", self.cables, CABLES),
            ("the cables that hang", self.built, (1, self.cables)),
            ("the part of the pylon", self.spread, (0.0, 1.0)),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")
        if self.cables != int(self.cables) or self.built != int(self.built):
            raise ValueError("cables are counted whole")


@dataclass(frozen=True)
class Stay:
    #: Where it holds the road, from the pylon, and where the pylon, above the road, m.
    along_m: float
    up_m: float
    #: Its angle with the road, degrees, its pull and how it presses the road inwards, kN.
    angle_deg: float
    pull_kn: float
    push_kn: float


@dataclass(frozen=True)
class CablestayFigures:
    #: What each cable carries, kN.
    piece_kn: float
    #: How hard the road is pressed against the pylon, kN, from the tip's cable inwards, and what the pylon carries down.
    deck_kn: float
    pylon_kn: float
    #: Force times length of all cables, of the road between them and of the pylon above the road, kN·m.
    cables_kn_m: float
    deck_kn_m: float
    pylon_kn_m: float
    #: The cables' steel on both sides, t.
    steel_t: float


def stays(s: Setup) -> list[Stay]:
    """The cables of one side that hang already, from the pylon outwards."""
    step = s.arm_m / s.cables
    piece = ROAD_KN_M * step
    out = []
    for k in range(int(s.built)):
        along = (k + 0.5) * step
        up = s.height_m * (1 - s.spread * (1 - along / s.arm_m))
        push = piece * along / up
        out.append(Stay(along, up, math.degrees(math.atan2(up, along)), math.hypot(piece, push), push))
    return out


def figures(s: Setup) -> CablestayFigures:
    """The page's numbers for as much of the bridge as stands."""
    side = stays(s)
    piece = ROAD_KN_M * s.arm_m / s.cables
    cables = 2 * sum(one.pull_kn * math.hypot(one.along_m, one.up_m) for one in side)
    return CablestayFigures(
        piece_kn=piece,
        deck_kn=sum(one.push_kn for one in side),
        pylon_kn=2 * piece * len(side),
        cables_kn_m=cables,
        deck_kn_m=2 * sum(one.push_kn * one.along_m for one in side),
        pylon_kn_m=2 * sum(piece * one.up_m for one in side),
        steel_t=cables * STEEL_KN_M3 / STRESS_KPA / TONNE_KN,
    )
