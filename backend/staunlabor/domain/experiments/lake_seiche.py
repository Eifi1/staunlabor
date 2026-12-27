"""The lake that rocks: a gale pushes a lake's water towards one shore and drops,
and the whole lake slops to and fro.

**The exhibit.** On Lake Geneva the water rises at one end and sinks at the
other, and changes over every 73 minutes or so (Fischer, Archives des sciences
2012, after Sarasin's recordings of 1879). Such a standing wave of a whole lake
is called a seiche, the word François-Alphonse Forel spread.

**The wave** (:func:`speed_ms`). A wave as long as the lake finds every lake
shallow and runs with ``c = √(g·h)``, 39 m/s in Lake Geneva's mean depth.

**The beat** (:func:`figures`). There and back takes ``T = 2L/c``, Merian's
formula (Wikipedia, "Seiche"); a swing with ``n`` nodes takes ``T/n``.

**The start.** A steady wind of speed ``u`` holds the surface at the slope
``κ·u²/(g·h)`` (Wikipedia, "Wind setup"), with Ippen's ``κ`` = 3.3·10⁻⁶; from end
to end that is ``S = κ·u²·L/(g·h)``.

**After the wind** (:func:`level_m`). The linear equations of long waves between
two walls, ``∂u/∂t = −g·∂η/∂x − λu``, ``∂η/∂t = −h·∂u/∂x`` with ``λ = 2/τ``. A swing
of ``n`` nodes goes as ``cos(nπx/L)`` and fades as ``e^(−t/τ)``. The tilted
surface is a sum of all the odd ones, ``−4S/(nπ)²`` each; the page adds up
:data:`MODES` of them. ``τ`` is assumed: no source read gives it.

**Two basins** (:func:`there_and_back_min`). Lake Geneva is a shallow Petit-Lac
and a deep Grand-Lac. Added up over both, the wave's way there and back takes
78.5 minutes, where an even lake of the mean depth would take 62. No source read
writes the sum out; it is derived from the wave's speed (the check ``matched``
solves the two joined basins and gets nearly the same).

**What it leaves out.** The lake's bends, its breadth and its true bed; the
funnel that raises the water at Geneva; the air's pressure, which starts seiches
too; the waves within the lake, between warm and cold water; the wind's slow
rise and fall, since here it blows evenly and stops at once; the earth's turning.

**Where it ends.** Heights are taken as small beside the depth. At the sliders' ends they are not: 400 km, 10 m and
30 m/s tilt the water by 12 m. The page says so from a tilt of a fifth of the depth on.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G = 9.80665
#: The wind's hold on water, Ippen's value; others are 2.2 to 3.8 millionths (Wikipedia, "Wind setup").
KAPPA = 3.3e-6
#: How many of the tilted surface's swings are added up.
MODES = 40
#: How the water starts: tilted by the wind, or in one pure swing with one node or two.
SWINGS = ("wind", "one", "two")
#: Lake Geneva's two basins, length in km and mean depth in m (CIPEL 2006, in Le Thi and others 2012).
BASINS = {"petit": (23.3, 41.0), "grand": (49.0, 172.0)}
#: The sliders' ends, which are the engine's.
SHORTEST_KM = 5.0
LONGEST_KM = 400.0
SHALLOWEST_M = 10.0
DEEPEST_M = 300.0
CALMEST_M_S = 5.0
WILDEST_M_S = 30.0
SOONEST_H = 12.0
LATEST_H = 72.0


@dataclass(frozen=True)
class Lake:
    #: L: from shore to shore. Lake Geneva's by the same table as its depth.
    length_km: float = 72.3
    #: h: the water's depth, the same everywhere.
    depth_m: float = 152.7
    #: u: the wind that blew until the start.
    wind_m_s: float = 20.0
    #: τ: how long the swing takes to fade to 1/e.
    fade_h: float = 24.0
    #: How the water starts.
    swing: str = "wind"

    def __post_init__(self) -> None:
        if not SHORTEST_KM <= self.length_km <= LONGEST_KM:
            raise ValueError("the lake is 5 to 400 km long")
        if not SHALLOWEST_M <= self.depth_m <= DEEPEST_M:
            raise ValueError("the water is 10 to 300 m deep")
        if not CALMEST_M_S <= self.wind_m_s <= WILDEST_M_S:
            raise ValueError("the wind blows at 5 to 30 m/s")
        if not SOONEST_H <= self.fade_h <= LATEST_H:
            raise ValueError("the swing fades in 12 to 72 h")
        if self.swing not in SWINGS:
            raise ValueError("the water starts as one of wind, one, two")


def speed_ms(depth_m: float) -> float:
    """``c = √(g·h)``: how fast a wave far longer than the water is deep runs."""
    return math.sqrt(G * depth_m)


def there_and_back_min(basins: tuple[tuple[float, float], ...]) -> float:
    """``2·ΣLᵢ/cᵢ``: the wave's way over basins of (km, m) and back, minutes; for one basin it is Merian's ``2L/c``."""
    return sum(2 * km * 1000 / speed_ms(m) for km, m in basins) / 60


def tilt_m(lake: Lake) -> float:
    """``S = κ·u²·L/(g·h)``: how much higher the wind holds the lee shore than the other, metres."""
    return KAPPA * lake.wind_m_s**2 * lake.length_km * 1000 / (G * lake.depth_m)


def _parts(lake: Lake) -> list[tuple[int, float]]:
    """The swings the water starts in: how many nodes, and the height at the left shore, m."""
    tilt = tilt_m(lake)
    if lake.swing == "one":
        return [(1, -tilt / 2)]
    if lake.swing == "two":
        return [(2, tilt / 2)]
    return [(n, -4 * tilt / (math.pi * n) ** 2) for n in range(1, 2 * MODES, 2)]


def level_m(lake: Lake, share: float, hours: float) -> float:
    """The water over its mean level at ``share`` of the way from the left shore (0) to the right (1), ``hours`` after
    it was let go; before that it stands as the wind holds it."""
    if not 0 <= share <= 1:
        raise ValueError("a place lies between the two shores")
    after = max(0.0, hours)
    beat = math.pi * speed_ms(lake.depth_m) * 3.6 / lake.length_km
    level = 0.0
    for n, height in _parts(lake):
        # With the friction the swing is a little slower; the sliders' ends keep the root real.
        slowed = math.sqrt((n * beat) ** 2 - 1 / lake.fade_h**2)
        turn = slowed * after
        level += height * math.cos(n * math.pi * share) * (math.cos(turn) + math.sin(turn) / (slowed * lake.fade_h))
    return level * math.exp(-after / lake.fade_h)


@dataclass(frozen=True)
class LakeFigures:
    speed_ms: float
    #: T and T/2: there and back with one node and with two, minutes.
    period_min: float
    second_min: float
    #: S: from shore to shore while the wind blows, m.
    tilt_m: float
    #: How many times it swings to and fro until it has faded to 1/e.
    swings: float


def figures(lake: Lake) -> LakeFigures:
    """The page's numbers."""
    period = there_and_back_min(((lake.length_km, lake.depth_m),))
    return LakeFigures(
        speed_ms=speed_ms(lake.depth_m),
        period_min=period,
        second_min=period / 2,
        tilt_m=tilt_m(lake),
        swings=lake.fade_h * 60 / period,
    )
