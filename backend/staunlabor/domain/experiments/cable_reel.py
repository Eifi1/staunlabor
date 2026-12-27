"""A cable wrapped in itself (the page ``cablereel``): 50 m of extension cable, on its reel or off it, and how warm the current makes it.

**The cable** is H05VV-F 3G1,5 as Klaus Faber AG's data sheet lists it: 13.3 Ω a kilometre and conductor at 20 °C, 16 A in air at
30 °C with the conductor at 60 °C, 8.2 mm thick, 43 g of copper in 115 g a metre. The current flows there and back, so a metre of
cable brings ``I²·2R·(1 + α·(T − 20))``. In free air it loses ``G`` for every kelvin above the air, set so that 16 A hold it at 60 °C.

**On the reel** lie one to six full layers. This is the page's own model, not a source's: a metre of cable has the skin ``π·d``; wound
flat, a layer has only the width ``d`` a metre on each side. So the pack's outermost layer loses ``G/π``, and so does the innermost, to the
air in the open core; the layers between touch no air at all. From layer to layer the heat is conducted, through a square of PVC of
0.2 W/(K·m) (5.0 K·m/W, IEC 60287's table as American Wire Group prints it). What is left warms the metre: copper's heat and PVC's,
0.9 kJ/(kg·K) (Wikipedia, "Polyvinyl chloride"). The layers are stepped together by Runge–Kutta (:func:`course`); where they come to
rest is a set of linear equations (:func:`rest_c`), which has no answer once the hot copper's growing resistance outruns the loss.

**The reel** is assumed: a core 155 mm across and 13 turns side by side, which hold the 50 m in six layers.

**Left out:** the flanges and the plugs' heat; the heat drop between the copper and its own sheath on the reel; that turns sag into each
other's gaps; the sun and any cover; a device that draws less at the lower voltage; the thermal switch real reels have. A cable is
stepped no further than 160 °C, PVC's highest in a short circuit: what happens to it there is not in the model.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.blowing_fuse import HEAT, RISE, SHORT_C

#: The cable: a conductor's Ω a metre at 20 °C, the current it bears in air at 30 °C, A, its thickness, m, copper and the rest, kg/m.
OHM_M = 0.0133
RATED_A = 16.0
RATED_AIR_C = 30.0
#: What its conductor may have for good, °C.
LASTING_C = 60.0
THICK_M = 0.0082
COPPER_KG_M = 0.043
PLASTIC_KG_M = 0.072
#: PVC: J/(kg·K) and W/(K·m).
PLASTIC_HEAT = 900.0
CONDUCTS = 0.2
MAINS_V = 230.0
#: The reel: all its cable, m, its core across, m, and the turns side by side.
LENGTH_M = 50.0
CORE_M = 0.155
TURNS = 13
MOST_LAYERS = 6
#: The sliders' ends.
WATTS = (100.0, 3600.0)
ROOM_C = (0.0, 40.0)
#: The run: a step, s, the steps to a kept row, and the longest run, minutes.
STEP_S = 10.0
KEPT = 6
MOST_MIN = 480
#: A minute that changes no temperature by more ends the run, K.
STILL_K = 0.002

#: Two conductors' Ω a metre of cable at 20 °C; what a metre takes for a kelvin, J/K, and loses in free air, W/K.
PAIR_OHM = 2 * OHM_M
CAPACITY = COPPER_KG_M * HEAT + PLASTIC_KG_M * PLASTIC_HEAT
LOSS = RATED_A**2 * PAIR_OHM * (1 + RISE * (LASTING_C - 20)) / (LASTING_C - RATED_AIR_C)


@dataclass(frozen=True)
class Setup:
    """What the device draws, W; how many layers are still on the reel; the air, °C."""

    watts: float = 2000.0
    layers: int = 6
    room_c: float = 30.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.watts) and WATTS[0] <= self.watts <= WATTS[1]):
            raise ValueError(f"the device draws {WATTS[0]:g} to {WATTS[1]:g} W")
        if self.layers not in range(MOST_LAYERS + 1):
            raise ValueError(f"the reel holds 0 to {MOST_LAYERS} layers")
        if not (math.isfinite(self.room_c) and ROOM_C[0] <= self.room_c <= ROOM_C[1]):
            raise ValueError(f"the air is {ROOM_C[0]:g} to {ROOM_C[1]:g} °C")


def lengths_m(layers: int) -> list[float]:
    """The cable off the reel, then each layer from the core outwards, m."""
    wound: list[float] = []
    for k in range(layers):
        turn = math.pi * (CORE_M + (2 * k + 1) * THICK_M)
        wound.append(min(TURNS * turn, LENGTH_M - sum(wound)))
    return [LENGTH_M - sum(wound), *wound]


def _losses(layers: int) -> list[float]:
    """What a metre of each layer loses to the air, W/K: a flat side is ``1/π`` of the round skin."""
    side = LOSS / math.pi
    return [side * ((k == 0) + (k == layers - 1)) for k in range(layers)]


def _heat(watts: float) -> float:
    """What the current brings a metre of cable at 20 °C, W."""
    return (watts / MAINS_V) ** 2 * PAIR_OHM


def _at_rest(watts: float, losses: list[float], room_c: float) -> list[float] | None:
    """Where the layers beside one another come to rest, °C; None where they never do. Thomas's sweep: each layer's
    ``(loss + links − P·α)·θ`` less its neighbours' ``link·θ`` is the heat it gets at the air's temperature."""
    power = _heat(watts)
    gets = power * (1 + RISE * (room_c - 20))
    pivots: list[float] = []
    sides: list[float] = []
    last = len(losses) - 1
    for k, loss in enumerate(losses):
        links = CONDUCTS * ((k > 0) + (k < last))
        pivot = loss + links - power * RISE - (CONDUCTS**2 / pivots[-1] if k else 0.0)
        # A pivot of naught or less: the resistance's growth outruns the loss, the heat runs away.
        if pivot <= 0:
            return None
        sides.append(gets + (CONDUCTS * sides[-1] / pivots[-1] if k else 0.0))
        pivots.append(pivot)
    above = [sides[last] / pivots[last]]
    for k in range(last - 1, -1, -1):
        above.append((sides[k] + CONDUCTS * above[-1]) / pivots[k])
    return [room_c + theta for theta in reversed(above)]


def rest_c(watts: float, layers: int, room_c: float) -> float | None:
    """The hottest metre once nothing changes any more, °C; None where the heat runs away."""
    rows = _at_rest(watts, _losses(layers) if layers else [LOSS], room_c)
    return None if rows is None else max(rows)


def bears_w(layers: int, room_c: float) -> float:
    """What the device may draw for good so that no metre passes 60 °C, W."""
    low, high = 0.0, 10_000.0
    for _ in range(60):
        middle = (low + high) / 2
        rest = rest_c(middle, layers, room_c)
        low, high = (middle, high) if rest is not None and rest <= LASTING_C else (low, middle)
    return low


@dataclass(frozen=True)
class Course:
    #: Every minute's temperatures, °C: the cable off the reel, then the layers from the core outwards.
    rows: list[list[float]]
    #: When the hottest metre passes 60 °C and 160 °C, s; None where it does not within the run.
    lasting_s: float | None
    short_s: float | None
    #: The voltage the whole cable keeps for itself at each row, V.
    lost_v: list[float]


def course(setup: Setup) -> Course:
    """The warming from the moment of switching on, all at the air's temperature: until 160 °C, until nothing
    changes any more, or for eight hours."""
    power, room = _heat(setup.watts), setup.room_c
    # The cable off the reel is stepped beside the layers and linked to none.
    losses = [LOSS, *_losses(setup.layers)]
    last = len(losses) - 1

    def slope(at: list[float]) -> list[float]:
        gains = []
        for k, (theta, loss) in enumerate(zip(at, losses, strict=True)):
            gain = power * (1 + RISE * (room + theta - 20)) - loss * theta
            if k > 1:
                gain += CONDUCTS * (at[k - 1] - theta)
            if 0 < k < last:
                gain += CONDUCTS * (at[k + 1] - theta)
            gains.append(gain / CAPACITY)
        return gains

    def moved(at: list[float], by: list[float], seconds: float) -> list[float]:
        return [theta + seconds * b for theta, b in zip(at, by, strict=True)]

    above = [0.0] * len(losses)
    rows = [[room] * len(losses)]
    passed: dict[float, float] = {}
    for step in range(MOST_MIN * KEPT):
        before = max(above)
        a = slope(above)
        b = slope(moved(above, a, STEP_S / 2))
        c = slope(moved(above, b, STEP_S / 2))
        d = slope(moved(above, c, STEP_S))
        above = [t + STEP_S / 6 * (p + 2 * q + 2 * r + s) for t, p, q, r, s in zip(above, a, b, c, d, strict=True)]
        after = max(above)
        for mark in (LASTING_C, SHORT_C):
            if mark not in passed and room + after >= mark:
                passed[mark] = STEP_S * (step + (mark - room - before) / (after - before))
        if (step + 1) % KEPT == 0:
            rows.append([room + theta for theta in above])
            if SHORT_C in passed or max(abs(p - q) for p, q in zip(rows[-1], rows[-2], strict=True)) < STILL_K:
                break
    return Course(
        rows=rows,
        lasting_s=passed.get(LASTING_C),
        short_s=passed.get(SHORT_C),
        lost_v=[lost_v(setup, row) for row in rows],
    )


def lost_v(setup: Setup, row: list[float]) -> float:
    """The voltage the whole cable keeps for itself at a row of temperatures, V."""
    ohms = sum(m * PAIR_OHM * (1 + RISE * (c - 20)) for m, c in zip(lengths_m(setup.layers), row, strict=True))
    return setup.watts / MAINS_V * ohms


@dataclass(frozen=True)
class CablereelFigures:
    amps: float
    #: The cable off the reel, m.
    off_m: float
    #: Where the hottest metre comes to rest, °C; none where the heat runs away.
    rest_c: float | None
    #: What the reel bears for good as it is wound, and all unrolled, W.
    bears_w: float
    bears_unrolled_w: float


def figures(setup: Setup) -> CablereelFigures:
    return CablereelFigures(
        amps=setup.watts / MAINS_V,
        off_m=lengths_m(setup.layers)[0],
        rest_c=rest_c(setup.watts, setup.layers, setup.room_c),
        bears_w=bears_w(setup.layers, setup.room_c),
        bears_unrolled_w=bears_w(0, setup.room_c),
    )
