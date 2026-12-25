"""One stroke and it burns: what rubbing gives a match, and why the strip on the box is half of it (the page ``matchstick``).

**The hottest place** (:func:`figures`). A match head touches a rough surface only at a few small spots. Pressed with the
force ``F`` on ``n`` round spots that give way at the hardness ``H``, each has the radius ``r = √(F/(π·n·H))``; the rubbing
heats it with ``q = μ·H·v`` for each square metre. The rise at its hottest place is Greenwood's interpolation formula,

    ``ΔT = (q·r/κ) / √(1 + π·r·v/(8·D))``,

as Müser and Persson print it ("On the flash temperature in sliding contacts", arXiv:2603.29547, 2026, eqs. 18 and 19 with
``α = β = 1``): between the known maxima for slow and for fast sliding. Turned round, it says how fast a stroke has to be
for a given rise (:func:`_speed_for`).

**What has to be reached.** Warmed in an oven, safety matches light by themselves at 180 to 200 °C and strike-anywhere
matches at about 120 °C (Wikipedia de, "Streichholz"); a Swedish patent (US 4,832,766) says about 200 and about 170. The page
takes the lower ones, 180 and 120. With the phosphorus of the strip "a lower temperature is required"; no source read
says which. So :attr:`Stroke.strip_c` is a slider, **assumed** to be 100 °C at first, from the 34 °C of white phosphorus
(Wikipedia, "Autoignition temperature") to the 180 °C of the head alone, where the strip would be no help.

**The balance.** The stroke's whole work ``μ·F·s`` against a head of 15 mg (10 to 20, Wikipedia de) and the 58 J it gives off.

Assumed: friction 0.5, the head's hardness, conductivity, density and heat capacity, the length of the stroke; so the
temperatures here are of the right kind, not measured ones, and all heat is taken to go into the head, which makes them too
high. Left out: roughness on many scales, where the source's authors find the classical formula fails severely; how long
the heat has to last (an oven has plenty of time, a spot at the page's start 71 millionths of a second); pressure and mixing, which
probably help too; how the first speck sets the whole head alight.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Which match on which surface: a safety match on its strip, the same on sandpaper, a strike-anywhere one on sandpaper.
Pair = Literal["strip", "sandpaper", "anywhere"]
PAIRS: tuple[Pair, ...] = ("strip", "sandpaper", "anywhere")

#: Where a safety match's head lights by itself in an oven, and a strike-anywhere match's, °C.
HEAD_C = 180.0
ANYWHERE_C = 120.0
ROOM_C = 20.0
#: The head as a material, assumed: hardness, Pa; W/(m·K); kg/m³; J/(kg·K); and the friction on it.
HARDNESS_PA = 25e6
CONDUCTIVITY = 0.5
DENSITY = 1800.0
HEAT_CAPACITY = 1000.0
FRICTION = 0.5
#: The head's mass, kg, and what it gives off as it burns, J; the stroke's length, m, assumed.
HEAD_KG = 15e-6
HEAD_J = 58.0
STROKE_M = 0.03

#: The page's bounds: force, N; speed, m/s; touching spots; the strip's ignition temperature, °C.
FORCES_N = (0.2, 5.0)
SPEEDS_M_S = (0.05, 5.0)
SPOTS = (1, 30)
STRIPS_C = (34.0, 180.0)


@dataclass(frozen=True)
class Stroke:
    pair: Pair = "strip"
    force_n: float = 1.0
    speed_m_s: float = 1.0
    #: n: at how many spots the head touches.
    spots: int = 10
    #: Where the head lights together with the strip's phosphorus: assumed.
    strip_c: float = 100.0

    def __post_init__(self) -> None:
        if self.pair not in PAIRS:
            raise ValueError(f"the pair is one of {', '.join(PAIRS)}")
        for name, value, (low, high) in (
            ("the force, N,", self.force_n, FORCES_N),
            ("the speed, m/s,", self.speed_m_s, SPEEDS_M_S),
            ("the number of spots", self.spots, SPOTS),
            ("the strip's temperature, °C,", self.strip_c, STRIPS_C),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")
        if self.spots != int(self.spots):
            raise ValueError("the number of spots is whole")


@dataclass(frozen=True)
class StrokeFigures:
    #: r, µm; how long a place of the surface stays under a spot, µs; the heat on it, W/mm².
    radius_um: float
    contact_us: float
    heat_w_mm2: float
    #: The rise at the hottest place, K, and the temperature there, °C.
    rise_k: float
    hottest_c: float
    #: Where this pair lights, °C; how fast the stroke has to be for that, m/s; whether it is.
    needed_c: float
    needed_m_s: float
    lights: bool
    #: The stroke's work, mJ, how much it would warm the whole head, K, and how many times more the head gives off.
    work_mj: float
    warm_k: float
    more: float


def _radius(stroke: Stroke) -> float:
    return math.sqrt(stroke.force_n / (math.pi * stroke.spots * HARDNESS_PA))


def _slope(radius: float) -> float:
    """``μ·H·r/κ``: the rise for each m/s while the spot moves slowly, K·s/m."""
    return FRICTION * HARDNESS_PA * radius / CONDUCTIVITY


def _bend(radius: float) -> float:
    """``π·r/(8·D)``: times the speed, how much the moving spot leaves its own heat behind, s/m."""
    return math.pi * radius * DENSITY * HEAT_CAPACITY / (8 * CONDUCTIVITY)


def _speed_for(radius: float, target_c: float) -> float:
    """The speed at which the hottest place of a spot reaches ``target_c``, m/s."""
    rise, slope = target_c - ROOM_C, _slope(radius)
    half = rise**2 * _bend(radius) / 2
    return (half + math.sqrt(half**2 + (slope * rise) ** 2)) / slope**2


def figures(stroke: Stroke) -> StrokeFigures:
    """Everything the page shows of one stroke."""
    v = stroke.speed_m_s
    radius = _radius(stroke)
    rise = _slope(radius) * v / math.sqrt(1 + _bend(radius) * v)
    needed = {"strip": stroke.strip_c, "sandpaper": HEAD_C, "anywhere": ANYWHERE_C}[stroke.pair]
    work = FRICTION * stroke.force_n * STROKE_M
    return StrokeFigures(
        radius_um=1e6 * radius,
        contact_us=1e6 * 2 * radius / v,
        heat_w_mm2=1e-6 * FRICTION * HARDNESS_PA * v,
        rise_k=rise,
        hottest_c=ROOM_C + rise,
        needed_c=needed,
        needed_m_s=_speed_for(radius, needed),
        lights=ROOM_C + rise >= needed,
        work_mj=1000 * work,
        warm_k=work / (HEAD_KG * HEAT_CAPACITY),
        more=HEAD_J / work,
    )
