"""Is the crown gold? (the page ``crown``): a crown and a lump of pure gold of the same weight hang from an even-armed
balance. In air it stands level; let down into water, the one that takes more room is lifted more, and its end rises.

**The story.** Vitruvius (*De architectura*, book IX, introduction, 9 to 12) has a king suspect silver in a golden crown and
Archimedes compare how much water runs out of a brimful vessel for the crown and for as much gold. He names no weight. C.
Rorres ("The Golden Crown", New York University) reckons an example: 1000 g, of which 300 g silver, a vessel with a 20 cm
opening. The water would stand 0.41 mm higher for the crown than for the gold, and he holds that too small to tell; on a
balance under water the same two differ by 13.0 g. Galileo, too, thought the story's way "altogether false and lacking that
precision which is needed" and the balance the likelier one (*La Bilancetta*, 1586, the translation Rorres prints). What
Archimedes really did is not known.

**Room** (:func:`volume_cm3`). ``V = m·((1 − s)/ρ_g + s/ρ_m) + V_L``: gold and the second metal keep their volumes when they
are mixed, ``s`` is the second metal's share of the mass, ``V_L`` the air that clings to the crown or sits in a hollow. That
volumes simply add is an assumption; for jewellers' 18 carat gold (a quarter silver and copper in equal parts) it gives
15.44 g/cm³ where the London Bullion Market Association states 15.4.

**Buoyancy** (:func:`figures`). Archimedes' principle: each side becomes lighter by the weight of the water it pushes aside,
in grams ``ρ_w·V`` with ``ρ_w = 1`` g/cm³. Both weigh the same in air, so under water they differ by ``Δ = ρ_w·(V − m/ρ_g)``.
Half let down (``dipped``), each has the same part of its volume in the water: assumed, the shapes are not reckoned.

**The beam** (:func:`tilt_rad`). Arms ``L`` on both sides, the beam's own centre of gravity ``h`` under its pivot, the three
pivots in one line, so that the load does not count: the torques balance where ``Δ·L·cos φ = M·h·sin φ``, ``tan φ = Δ·L/(M·h)``.
Derived; the condition that the centre of gravity lies a little under the pivot is the University of Malta's Science Museum's.
The balance itself is assumed: arms of 25 cm, a beam of 500 g, ``h`` = 25 mm.

**What one can see.** One yardstick for both ways, assumed: a millimetre, at the beam's end or at the water's edge.

**What it does not tell.** The balance under water measures room, not kind: tungsten (19.25 g/cm³) hides beside gold
(19.3 g/cm³), and air on pure gold looks like silver.

**What it leaves out.** The lift of the air, about a thousandth of the water's; the water's own density, which changes with
its warmth by thousandths; how alloys shrink or swell; the strings; how the beam swings before it comes to rest; drag.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: g/cm³. Gold and silver as Rorres reckons, tungsten as Wikipedia's "Gold" sets it beside gold, copper as its "Copper".
GOLD = 19.3
SILVER = 10.5
COPPER = 8.935
TUNGSTEN = 19.25
#: What may be mixed in: silver, copper, both in equal parts by weight as in jewellers' gold, tungsten.
METALS = {"silver": SILVER, "copper": COPPER, "both": 2 / (1 / SILVER + 1 / COPPER), "tungsten": TUNGSTEN}
WATER = 1.0

#: The assumed balance: an arm, m, the beam's mass, g, and how far its centre of gravity lies under the pivot, m.
ARM_M = 0.25
BEAM_G = 500.0
HANG_M = 0.025
#: What the eye still sees, mm, assumed.
SEEN_MM = 1.0

#: The bounds: the crown's mass, g, the air on it, cm³, the vessel's opening, cm.
MASS_G = (100.0, 2000.0)
AIR_CM3 = (0.0, 20.0)
OPENING_CM = (10.0, 40.0)


@dataclass(frozen=True)
class Crown:
    #: m: what the crown weighs in air, and the lump of gold with it.
    mass_g: float = 1000.0
    #: What is mixed into the gold, a key of :data:`METALS`, and its share of the mass.
    metal: str = "silver"
    share: float = 0.3
    #: Air that clings to the crown or sits in a hollow.
    air_cm3: float = 0.0
    #: Across the opening of the vessel in the story's way.
    opening_cm: float = 20.0

    def __post_init__(self) -> None:
        if self.metal not in METALS:
            raise ValueError("the second metal is silver, copper, both or tungsten")
        if not MASS_G[0] <= self.mass_g <= MASS_G[1]:
            raise ValueError("the crown weighs 100 to 2000 g")
        if not 0 <= self.share <= 1:
            raise ValueError("the second metal's share is 0 to 1")
        if not AIR_CM3[0] <= self.air_cm3 <= AIR_CM3[1]:
            raise ValueError("the crown carries 0 to 20 cm³ of air")
        if not OPENING_CM[0] <= self.opening_cm <= OPENING_CM[1]:
            raise ValueError("the vessel is 10 to 40 cm across")


@dataclass(frozen=True)
class CrownFigures:
    #: How much room the crown and the lump of gold take, and by how much more the crown.
    crown_cm3: float
    gold_cm3: float
    extra_cm3: float
    #: The crown's mass over its room.
    density: float
    #: What both sides weigh as far as they are let down, and by how much the crown is lighter, g.
    crown_g: float
    gold_g: float
    lighter_g: float
    #: The beam's tilt, rad, and how far its end has risen, mm.
    tilt_rad: float
    end_mm: float
    #: The story's way: how far the water rises in the vessel for each, and the difference.
    crown_rise_mm: float
    gold_rise_mm: float
    level_mm: float
    #: The share of silver that would take the same room; more than 1 where not even pure silver takes so much.
    as_silver: float
    #: The least share of this metal, without air, that shows on the balance and at the water's edge; None if none does.
    least_balance: float | None
    least_level: float | None


def volume_cm3(crown: Crown) -> float:
    """``V = m·((1 − s)/ρ_g + s/ρ_m) + V_L``."""
    return crown.mass_g * ((1 - crown.share) / GOLD + crown.share / METALS[crown.metal]) + crown.air_cm3


def tilt_rad(lighter_g: float) -> float:
    """``tan φ = Δ·L/(M·h)``: where the beam comes to rest with one side lighter by ``lighter_g``."""
    return math.atan(lighter_g * ARM_M / (BEAM_G * HANG_M))


def least_share(crown: Crown, extra_cm3: float) -> float | None:
    """The share of this crown's second metal that takes ``extra_cm3`` more room than gold; None if not even all of it does."""
    share = extra_cm3 / (crown.mass_g * (1 / METALS[crown.metal] - 1 / GOLD))
    return share if share <= 1 else None


def figures(crown: Crown, dipped: float) -> CrownFigures:
    """The page's numbers with both sides let down as far as ``dipped``, 0 in air to 1 all under water."""
    if not 0 <= dipped <= 1:
        raise ValueError("the crown is let down from 0 to 1")
    # Written as in :func:`volume_cm3`, so that a crown of pure gold differs from the lump by naught, not by a last bit.
    room, gold = volume_cm3(crown), crown.mass_g * (1 / GOLD)
    extra = room - gold
    lighter = WATER * extra * dipped
    tilt = tilt_rad(lighter)
    # cm³ over cm² is cm: ten times as many millimetres.
    opening_cm2 = math.pi * crown.opening_cm**2 / 4
    seen_g = BEAM_G * HANG_M / ARM_M * math.tan(math.asin(SEEN_MM / 1000 / ARM_M))
    return CrownFigures(
        crown_cm3=room,
        gold_cm3=gold,
        extra_cm3=extra,
        density=crown.mass_g / room,
        crown_g=crown.mass_g - WATER * room * dipped,
        gold_g=crown.mass_g - WATER * gold * dipped,
        lighter_g=lighter,
        tilt_rad=tilt,
        end_mm=1000 * ARM_M * math.sin(tilt),
        crown_rise_mm=10 * room / opening_cm2,
        gold_rise_mm=10 * gold / opening_cm2,
        level_mm=10 * extra / opening_cm2,
        as_silver=extra / (crown.mass_g * (1 / SILVER - 1 / GOLD)),
        least_balance=least_share(crown, seen_g / WATER),
        least_level=least_share(crown, SEEN_MM / 10 * opening_cm2),
    )
