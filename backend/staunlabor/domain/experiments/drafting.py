"""In the slipstream (the page ``slipstream``): riders one behind the other, the air each of them still has to push aside, the power that
takes, and how fast a group rides that takes turns at the front.

**The drag** of every rider in a line of two to nine is not worked out here: it was, by Blocken, Toparlar, van Druenen and Andrianne,
"Aerodynamic drag in cycling team time trials" (J. Wind Eng. Ind. Aerodyn. 182, 2018, 128-145, open access), with a flow computation
held to wind-tunnel models. :data:`DRAG_PCT` is their Figures 9 to 13, each rider's drag as a share of a lone rider's, for five gaps
between the wheels. **The page's own choice** is what lies between two of the gaps: a straight line over the gap's logarithm.

**The lone rider** has the drag they measured in the tunnel, 33.43 N at 15 m/s in air of 15 °C, which makes a drag area of 0.2426 m²; the
rider of 72 kg is theirs too. The bicycle's 8 kg are assumed.

**The power** at the wheels (:func:`power_w`): ``P = (½·ρ·c_wA·s·v² + C_r·m·g)·v``, with ``s`` the rider's share. The tyres' ``C_r`` = 0.005
lies in the 0.003 to 0.006 of Wikipedia's "Bicycle performance"; the slipstream does nothing for them.

**Taking turns.** Whoever rides equally long at every place has the mean of all the shares, and at a steady speed the mean of all the
powers. :func:`speed_kmh` is the speed at which that mean asks for a given power.

**Left out:** side wind (riders then stagger), hills, the chain's losses, legs that turn (the models' were still), riders of different
sizes, the seconds in which the leader drops back beside the line, unsteady riding; that the shares, found at 54 km/h, might be a little
different at other speeds.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: The gaps between the wheels for which the drag was computed, m.
GAPS_M = (0.05, 0.15, 0.5, 1.0, 5.0)
#: For each gap, for two to nine riders: each rider's drag from the front, % of a lone rider's.
DRAG_PCT = (
    (
        (97.6, 64.1),
        (97.2, 61.7, 51.7),
        (97.1, 61.2, 49.5, 45.9),
        (97.1, 61.1, 49.1, 43.9, 43.6),
        (97.1, 61.0, 48.9, 43.4, 41.7, 42.5),
        (97.0, 61.0, 48.8, 43.2, 41.2, 40.7, 41.9),
        (97.0, 61.0, 48.8, 43.2, 41.0, 40.2, 40.1, 41.5),
        (97.0, 61.0, 48.8, 43.2, 41.0, 40.1, 39.7, 39.8, 41.2),
    ),
    (
        (98.0, 64.4),
        (97.7, 62.2, 52.2),
        (97.6, 61.8, 50.2, 46.6),
        (97.5, 61.7, 49.8, 44.7, 44.3),
        (97.5, 61.6, 49.7, 44.3, 42.6, 43.3),
        (97.5, 61.6, 49.6, 44.2, 42.2, 41.7, 42.7),
        (97.5, 61.6, 49.6, 44.1, 42.0, 41.3, 41.1, 42.3),
        (97.5, 61.6, 49.6, 44.1, 42.0, 41.1, 40.7, 40.8, 42.0),
    ),
    (
        (98.7, 65.2),
        (98.4, 63.4, 53.6),
        (98.4, 63.4, 52.3, 48.6),
        (98.4, 63.4, 52.0, 47.1, 46.6),
        (98.4, 63.3, 51.9, 46.8, 45.2, 45.7),
        (98.4, 63.3, 51.9, 46.7, 44.9, 44.4, 45.2),
        (98.4, 63.3, 51.9, 46.7, 44.9, 44.1, 43.9, 44.8),
        (98.4, 63.3, 51.8, 46.7, 44.8, 44.0, 43.6, 43.6, 44.6),
    ),
    (
        (99.2, 66.5),
        (99.1, 65.5, 55.6),
        (99.0, 65.3, 54.6, 51.1),
        (99.0, 65.2, 54.4, 50.0, 49.3),
        (99.0, 65.2, 54.4, 49.9, 48.4, 48.5),
        (99.0, 65.2, 54.3, 49.7, 48.1, 47.5, 48.1),
        (99.0, 65.2, 54.3, 49.7, 48.0, 47.4, 47.2, 47.8),
        (99.0, 65.2, 54.3, 49.7, 48.0, 47.3, 47.0, 46.9, 47.5),
    ),
    (
        (99.9, 70.9),
        (99.9, 70.8, 63.1),
        (99.9, 70.8, 63.0, 61.1),
        (99.9, 70.8, 63.0, 61.0, 60.5),
        (99.9, 70.8, 63.0, 61.0, 60.4, 60.2),
        (99.9, 70.8, 63.0, 61.0, 60.4, 60.1, 60.1),
        (99.9, 70.8, 63.0, 61.0, 60.4, 60.1, 60.0, 60.1),
        (99.9, 70.8, 63.0, 61.0, 60.4, 60.1, 59.9, 60.0, 60.4),
    ),
)
#: Air at 15 °C, kg/m³; the lone rider's drag area, m².
AIR_KG_M3 = 1.225
DRAG_AREA_M2 = 0.2426
#: Rider and bicycle, kg; the tyres' rolling coefficient; standard gravity, m/s².
MASS_KG = 80.0
ROLLING = 0.005
G = 9.80665
#: The steps in which the speed for a power is closed in on.
HALVINGS = 60


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: From the back of one wheel to the front of the next, m.
    gap_m: float = 0.15
    riders: int = 4
    speed_km_h: float = 40.0

    def __post_init__(self) -> None:
        _within("gap_m", self.gap_m, 0.05, 5)
        _within("riders", self.riders, 2, 9)
        if self.riders != int(self.riders):
            raise ValueError("riders must be a whole number")
        _within("speed_km_h", self.speed_km_h, 20, 60)


def shares(gap_m: float, riders: int) -> tuple[float, ...]:
    """Each rider's drag from the front, as a share of a lone rider's."""
    line = riders - 2
    for (near, close), (far, wide) in pairwise(zip(GAPS_M, DRAG_PCT, strict=True)):
        if gap_m <= far:
            part = math.log(gap_m / near) / math.log(far / near)
            return tuple((a + (b - a) * part) / 100 for a, b in zip(close[line], wide[line], strict=True))
    raise ValueError(f"gap_m must be at most {GAPS_M[-1]:g}")


def power_w(share: float, speed_km_h: float) -> float:
    """What a rider with ``share`` of the lone rider's drag has to give the wheels, W."""
    v = speed_km_h / 3.6
    return (0.5 * AIR_KG_M3 * DRAG_AREA_M2 * share * v**2 + ROLLING * MASS_KG * G) * v


def speed_kmh(share: float, power: float) -> float:
    """The speed at which ``share`` of the lone rider's drag asks for ``power``, km/h."""
    low, high = 0.0, 200.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if power_w(share, middle) < power:
            low = middle
        else:
            high = middle
    return (low + high) / 2


@dataclass(frozen=True)
class Figures:
    #: From the front: each rider's drag, % of a lone rider's, and power, W.
    drag_pct: tuple[float, ...]
    power_w: tuple[float, ...]
    #: The place with the least drag, counted from the front.
    easiest: int
    #: A lone rider's power at this speed, W.
    alone_w: float
    #: How much of it the second and the last rider save, %.
    second_saves_pct: float
    last_saves_pct: float
    #: How fast the air would have to come at a lone rider to give the second one's drag, % of the riding speed.
    air_pct: float
    #: Taking turns: the mean drag, %, the mean power, W, and the speed at the lone rider's power, km/h.
    mean_pct: float
    mean_w: float
    group_km_h: float


def figures(s: Setup) -> Figures:
    """The page's numbers of the line ``s``."""
    each = shares(s.gap_m, s.riders)
    powers = tuple(power_w(share, s.speed_km_h) for share in each)
    alone = power_w(1, s.speed_km_h)
    mean = sum(each) / s.riders
    return Figures(
        drag_pct=tuple(100 * share for share in each),
        power_w=powers,
        easiest=each.index(min(each)) + 1,
        alone_w=alone,
        second_saves_pct=100 * (1 - powers[1] / alone),
        last_saves_pct=100 * (1 - powers[-1] / alone),
        air_pct=100 * math.sqrt(each[1]),
        mean_pct=100 * mean,
        mean_w=sum(powers) / s.riders,
        group_km_h=speed_kmh(mean, alone),
    )
