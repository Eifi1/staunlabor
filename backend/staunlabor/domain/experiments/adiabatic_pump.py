"""The bicycle pump gets warm (the page ``bicyclepump``): why the air in a pump gets hot, and what a stroke costs, quick or slow.

**A quick stroke** (K. T. McDonald, "Thermodynamics of a Tire Pump", Princeton 2007). The piston squeezes the barrel's air, which
starts at the room's pressure ``p₀`` and temperature ``T₀``, with no time to lose heat: ``p·V^γ`` stays, ``γ = 7/5``. Once the air is as
tight as the tyre's, at the absolute pressure ``p``, the valve opens and the piston pushes the air over at that pressure. The air has
then ``T₀·(p/p₀)^(2/7)`` (his eq. 10): it hangs on the two pressures alone, not on the pump's size nor on the tyre's.

**The hand's work.** McDonald counts the whole work on the air, ``p₀V₀·(7/2·(p/p₀)^(2/7) − 5/2)`` (eq. 14). The outside air presses on the
piston from behind and gives ``p₀V₀`` of it, so the hand gives ``7/2·p₀V₀·((p/p₀)^(2/7) − 1)`` (derived).

**A slow stroke**, so slow that the metal keeps the air at ``T₀``, follows Boyle's law; squeezing and pushing over cost the hand together
``p₀V₀·ln(p/p₀)`` (derived the same way), and all of it goes into the metal as heat. A real stroke lies between the two.

**The whole tyre** (:func:`total_j`). It begins flat but round, full of air at ``p₀``, keeps its volume ``V`` and has cooled to the room
before the next stroke, so ``N = (p − p₀)·V/(p₀·V₀)`` strokes fill it (McDonald's eq. 8). The strokes' work is added up as an integral over
the pressure. All of it in 100 g of aluminium (chosen) would warm them by ``W/(m·c)``: more than that the squeezing cannot do to the
pump as a whole, since the air never leaves it colder than it came; its valve end may still be warmer than the rest.

**A tyre that kept its heat** would stand at ``p₀·(p/p₀)^(7/5)`` right after the pumping (his eq. 21 for a tyre that starts at ``p₀``) and
fall to ``p`` as it cools: a limit no real tyre reaches.

**What it leaves out**: the piston's friction, which warms a pump too, the air left over in the barrel's end and the hose, valves that
need a push of their own, the tyre growing, damp air, and how much of its heat the air really leaves in the metal.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Air's ratio of heat capacities, as a gas of two-atom molecules.
GAMMA = 7 / 5
#: The room: the standard atmosphere, Pa, and 20 °C, K.
OUTSIDE_PA = 101_325.0
ROOM_K = 293.15
ZERO_C_K = 273.15
#: The pump's metal, kg (chosen), and aluminium's specific heat, J/(kg·K).
METAL_KG = 0.1
ALUMINIUM_J_KG_K = 897.0
#: How a stroke goes: too quick to lose heat, or slow enough to lose all of it.
MANNERS = ("quick", "slow")
#: What the engine takes: the tyre's overpressure, bar, its volume, L, the pump's bore, mm, and its stroke, cm.
BAR = (0.5, 12.0)
TYRE_L = (0.5, 6.0)
BORE_MM = (15.0, 40.0)
STROKE_CM = (10.0, 60.0)


@dataclass(frozen=True)
class Rig:
    #: What the tyre's gauge shows as the stroke ends: the pressure above the air outside, bar.
    bar: float = 6.0
    #: V, the air space of the tyre, L.
    tyre_l: float = 1.3
    #: The pump: OpenStax's, 2.50 cm across with a stroke of 30.0 cm.
    bore_mm: float = 25.0
    stroke_cm: float = 30.0
    #: "quick" or "slow".
    manner: str = "quick"

    def __post_init__(self) -> None:
        if not BAR[0] <= self.bar <= BAR[1]:
            raise ValueError("the tyre holds 0.5 to 12 bar")
        if not TYRE_L[0] <= self.tyre_l <= TYRE_L[1]:
            raise ValueError("the tyre holds 0.5 to 6 litres")
        if not BORE_MM[0] <= self.bore_mm <= BORE_MM[1]:
            raise ValueError("the pump is 15 to 40 mm across")
        if not STROKE_CM[0] <= self.stroke_cm <= STROKE_CM[1]:
            raise ValueError("the stroke is 10 to 60 cm")
        if self.manner not in MANNERS:
            raise ValueError("a stroke is quick or slow")


@dataclass(frozen=True)
class BicyclepumpFigures:
    #: V₀, the air of one stroke, cm³, and how many strokes fill the tyre.
    stroke_cm3: float
    strokes: float
    #: The air as it goes into the tyre, °C, and how far the piston is by then, as a share of its way.
    hot_c: float
    opens: float
    #: What the hand presses with at the end, N.
    force_n: float
    #: The hand's work in this stroke, J: quick, and slow.
    quick_j: float
    slow_j: float
    #: The hand's work from the flat tyre to this pressure, J, and how much warmer it could make the pump's metal, K.
    total_j: float
    metal_k: float
    #: What the gauge would show had the tyre kept all the heat of quick strokes, bar.
    kept_bar: float


@dataclass(frozen=True)
class PumpMoment:
    #: The air in the barrel: its pressure above the air outside, bar, and its temperature, °C.
    bar: float
    air_c: float
    #: What the hand presses with, N, and whether the valve to the tyre is open.
    force_n: float
    open: bool


def _ratio(rig: Rig) -> float:
    """``p/p₀``: the tyre's absolute pressure over the room's."""
    return 1 + 1e5 * rig.bar / OUTSIDE_PA


def _area_m2(rig: Rig) -> float:
    return math.pi * (rig.bore_mm / 1000) ** 2 / 4


def _power(rig: Rig) -> float:
    """``p·V^n`` stays: ``n`` is γ in a quick stroke and one in a slow one."""
    return GAMMA if rig.manner == "quick" else 1.0


def moment(rig: Rig, way: float) -> PumpMoment:
    """The air in the barrel once the piston has gone the share ``way`` of its stroke."""
    if not 0 <= way <= 1:
        raise ValueError("the piston's way is a share from naught to one")
    n = _power(rig)
    top = _ratio(rig)
    opens = 1 - top ** (-1 / n)
    ratio = top if way >= opens else (1 - way) ** -n
    bar = (ratio - 1) * OUTSIDE_PA / 1e5
    return PumpMoment(
        bar=bar,
        air_c=ROOM_K * ratio ** (1 - 1 / n) - ZERO_C_K,
        force_n=1e5 * bar * _area_m2(rig),
        open=way >= opens,
    )


def total_j(rig: Rig) -> float:
    """The strokes' work from the flat tyre to ``p``, as an integral over the pressure: ``p₀V·∫w dx`` from 1 to ``x = p/p₀``, ``w`` the
    work of a stroke over ``p₀V₀``."""
    x = _ratio(rig)
    if rig.manner == "quick":
        k = 1 - 1 / GAMMA
        share = ((x ** (1 + k) - 1) / (1 + k) - (x - 1)) / k
    else:
        share = x * math.log(x) - x + 1
    return OUTSIDE_PA * rig.tyre_l / 1000 * share


def figures(rig: Rig) -> BicyclepumpFigures:
    """The page's numbers for the stroke that brings the tyre to ``rig.bar``."""
    x = _ratio(rig)
    volume = _area_m2(rig) * rig.stroke_cm / 100
    end = moment(rig, 1.0)
    k = 1 - 1 / GAMMA
    total = total_j(rig)
    return BicyclepumpFigures(
        stroke_cm3=1e6 * volume,
        strokes=(x - 1) * rig.tyre_l / 1000 / volume,
        hot_c=end.air_c,
        opens=1 - x ** (-1 / _power(rig)),
        force_n=end.force_n,
        quick_j=OUTSIDE_PA * volume * (x**k - 1) / k,
        slow_j=OUTSIDE_PA * volume * math.log(x),
        total_j=total,
        metal_k=total / (METAL_KG * ALUMINIUM_J_KG_K),
        kept_bar=(x**GAMMA - 1) * OUTSIDE_PA / 1e5,
    )
