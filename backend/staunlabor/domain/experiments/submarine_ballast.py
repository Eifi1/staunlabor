"""Hovering between up and down: a submarine under water with its engines stopped, and why it does not stay at its depth.

**The one idea.** The boat has to weigh exactly what the water it pushes aside weighs. Deeper, the water presses the hull
together: the boat pushes less water aside while it still weighs the same, so it is too heavy and sinks on. Higher up it is the
other way round. The balance is one on a hilltop, and the crew has to pump or flood without end.

**The numbers** are of an American fleet submarine of the 1940s, from A. C. Redfield's *Methods of Submarine Buoyancy Control*
(Summary Technical Report of Division 6, NDRC, volume 6B, 1946): 5.4 million pounds submerged; a loss of 2,090 pounds of buoyancy
for every 100 feet with a light hull, on average of twelve boats, the water's own compression already taken off; that water
compression alone gives 512 pounds back; a density larger by 0.0001 carries 540 pounds more; and it takes up to a minute to pump
1,000 pounds.

**The model.** One coordinate, the depth ``z`` of the boat, in balance at 50 m with the tank as it stood there. What it is too heavy
by, in kg: ``w + (s − c)·(z − 50) − K·(the layer's density gained since 50 m)``, with ``w`` the water flooded in, ``s`` what the
hull loses a metre and ``c`` what the denser water gives back. The layer grows evenly denser from 40 to 60 m. The motion:
``I·z″ = excess·g − b·v·|v|``, by Runge and Kutta's rule in steps of half a second, until the boat is 10 or 90 m deep.

**Assumed.** ``I`` is the boat's mass and as much again for the water it drags along; ``b`` is fitted to one line of the report's
table (3,100 pounds too heavy, 30 feet a minute); the tank fills as fast as it is pumped out; both effects of depth are linear.

**Left out.** The planes and the propeller, which hold a moving boat; the hull's own height, over which a layer is averaged; the
ballast water that slowly takes on the layer's temperature; trapped air; tilting; currents and waves.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

_POUND_KG = 0.45359237
_FOOT_M = 0.3048

#: The boat submerged, 5.4 million pounds, and with the water it drags along.
MASS_KG = 5.4e6 * _POUND_KG
INERTIA_KG = 2.0 * MASS_KG
#: What the denser water gives back a metre: 14.2·10⁻⁷ a foot on the pressure hull's 3.6 million pounds.
WATER_KG_M = 14.2e-7 * 3.6e6 * _POUND_KG / _FOOT_M
#: What 1 kg/m³ of denser water carries more: a thousandth of the boat.
GAIN_KG = MASS_KG / 1000.0
#: The drag over the speed's square, N·s²/m²: 3,100 pounds sink at 30 feet a minute.
DRAG = 3100.0 * _POUND_KG * G / (30.0 * _FOOT_M / 60.0) ** 2
#: The pump: 1,000 pounds a minute, in kg/s.
PUMP_KG_S = 1000.0 * _POUND_KG / 60.0

#: Where the boat is in balance, where a run ends and where the layer lies, m.
TRIM_M = 50.0
TOP_M = 10.0
BOTTOM_M = 90.0
LAYER_M = (40.0, 60.0)
#: The step and the longest run, s.
STEP_S = 0.5
END_S = 7200.0

#: The sliders' ends.
SQUEEZE_KG_M = (0.0, 110.0)
LAYER_KG_M3 = (0.0, 3.0)
OFFSET_M = (-5.0, 5.0)
BALLAST_KG = (-6000.0, 6000.0)


def _within(value: float, ends: tuple[float, float]) -> bool:
    return math.isfinite(value) and ends[0] <= value <= ends[1]


@dataclass(frozen=True)
class Setup:
    """What the hull loses a metre, how much denser the water is below the layer, how much too deep the boat starts, and the
    water flooded into the tank by then (below zero: pumped out)."""

    squeeze_kg_m: float = 38.7
    layer_kg_m3: float = 0.0
    offset_m: float = 1.0
    ballast_kg: float = 0.0

    def __post_init__(self) -> None:
        if not _within(self.squeeze_kg_m, SQUEEZE_KG_M):
            raise ValueError("the hull loses 0 to 110 kg of lift a metre")
        if not _within(self.layer_kg_m3, LAYER_KG_M3):
            raise ValueError("the water below is denser by 0 to 3 kg/m³")
        if not _within(self.offset_m, OFFSET_M):
            raise ValueError("the boat starts at most 5 m off its depth")
        if not _within(self.ballast_kg, BALLAST_KG):
            raise ValueError("the tank takes or gives at most 6000 kg")


@dataclass(frozen=True)
class State:
    """Depth in m, speed downward in m/s, and the water in the tank over what was there in balance, in kg."""

    depth_m: float
    speed_m_s: float
    ballast_kg: float


def excess_kg(setup: Setup, depth_m: float, ballast_kg: float) -> float:
    """How much too heavy the boat is at a depth; below zero it is too light."""
    top, base = LAYER_M
    into = min(base, max(top, depth_m)) - TRIM_M
    gained = GAIN_KG * setup.layer_kg_m3 * into / (base - top)
    return ballast_kg + (setup.squeeze_kg_m - WATER_KG_M) * (depth_m - TRIM_M) - gained


def start(setup: Setup) -> State:
    return State(TRIM_M + setup.offset_m, 0.0, setup.ballast_kg)


def step(setup: Setup, state: State, target_kg: float) -> State:
    """Half a second on: the pump brings the tank towards ``target_kg``, and the boat moves."""
    if not _within(target_kg, BALLAST_KG):
        raise ValueError("the tank takes or gives at most 6000 kg")
    most = PUMP_KG_S * STEP_S
    ballast = state.ballast_kg + min(most, max(-most, target_kg - state.ballast_kg))

    def gain(depth: float, speed: float) -> float:
        return (excess_kg(setup, depth, ballast) * G - DRAG * speed * abs(speed)) / INERTIA_KG

    h = STEP_S
    z, v = state.depth_m, state.speed_m_s
    a1 = gain(z, v)
    v2 = v + h / 2 * a1
    a2 = gain(z + h / 2 * v, v2)
    v3 = v + h / 2 * a2
    a3 = gain(z + h / 2 * v2, v3)
    v4 = v + h * a3
    a4 = gain(z + h * v3, v4)
    return State(z + h / 6 * (v + 2 * v2 + 2 * v3 + v4), v + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4), ballast)


@dataclass(frozen=True)
class SubmarineFigures:
    #: What a metre deeper than 50 m makes the boat heavier by (below zero: lighter), kg/m.
    slope_kg_m: float
    #: A small distance from the balance doubles in this time, or the boat swings about it with this period, s.
    doubling_s: float | None
    swing_s: float | None
    #: How much denser the water below a layer has to be for the boat to be held at 50 m, kg/m³.
    needed_kg_m3: float
    #: What the boat is too heavy by at 90 m with the tank as in balance, kg, and how long the pump runs for that, min.
    deep_kg: float
    pump_min: float
    #: The speed at which the drag takes up what the boat is too heavy or too light by at the start, cm/s.
    settled_cm_s: float
    #: When and how fast the boat, left alone, comes to 10 or 90 m; none if it does not within two hours.
    reach_s: float | None
    reach_m: float | None
    reach_cm_s: float | None


def _left_alone(setup: Setup) -> tuple[float, float, float] | None:
    """The time, the depth and the speed (cm/s) at which the boat reaches 10 or 90 m with nobody at the pump."""
    here = start(setup)
    for k in range(round(END_S / STEP_S)):
        there = step(setup, here, setup.ballast_kg)
        if not TOP_M < there.depth_m < BOTTOM_M:
            limit = TOP_M if there.depth_m <= TOP_M else BOTTOM_M
            part = (limit - here.depth_m) / (there.depth_m - here.depth_m)
            speed = here.speed_m_s + part * (there.speed_m_s - here.speed_m_s)
            return (k + part) * STEP_S, limit, 100 * abs(speed)
        here = there
    return None


def figures(setup: Setup) -> SubmarineFigures:
    top, base = LAYER_M
    net = setup.squeeze_kg_m - WATER_KG_M
    slope = net - GAIN_KG * setup.layer_kg_m3 / (base - top)
    rate = math.sqrt(abs(slope) * G / INERTIA_KG)
    deep = excess_kg(setup, BOTTOM_M, 0.0)
    off = excess_kg(setup, TRIM_M + setup.offset_m, setup.ballast_kg)
    reach = _left_alone(setup)
    return SubmarineFigures(
        slope_kg_m=slope,
        doubling_s=math.log(2) / rate if slope > 0 else None,
        swing_s=2 * math.pi / rate if slope < 0 else None,
        needed_kg_m3=max(0.0, net) * (base - top) / GAIN_KG,
        deep_kg=deep,
        pump_min=abs(deep) / PUMP_KG_S / 60,
        settled_cm_s=100 * math.sqrt(abs(off) * G / DRAG),
        reach_s=reach[0] if reach else None,
        reach_m=reach[1] if reach else None,
        reach_cm_s=reach[2] if reach else None,
    )
