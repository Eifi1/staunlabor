"""The flush that stops itself (the page ``flush``): a toilet's bowl that a siphon empties, and a tap that a float shuts.

The exhibit is a siphonic toilet cut open: a tank, a valve in its floor, a bowl, and behind the bowl a tube that climbs over an
edge and falls to the drain. Tipped in quickly, the tank's water fills the tube to the top over its edge, the full tube is a siphon,
it draws the bowl down until air gets in at its mouth, and stops. Run in slowly, the same water only spills over the edge.

**The tank** (:func:`advance`). Its water leaves by Torricelli's law through the open valve, ``q = π·D²/4 · √(2·g·h)``, as the maker's
patent US 5,918,325 reckons it too, until the valve falls shut on :data:`CLOSES_M` of water. The tap runs as long as the float hangs
below its place, in proportion to the way it still has to rise over the last :data:`BAND_M` (Wikipedia's "Ballcock": proportional
control), and a share :data:`BOWL_SHARE` of its water goes into the bowl, whose level the siphon has drawn down.

**The bowl** holds ``V = SHAPE · x²`` with ``x`` the height over its lowest point: 2.5 litres up to the tube's edge, within the 2.1 to
3 litres of the seventeen toilets in the patent US 8,316,475 (table 2).

**The tube.** Below the edge nothing leaves. Over it the water runs as over a broad-crested weir as wide as the tube's bore,
``q = (2/3)^(3/2)·√g·d·y^(3/2)``. Where the level reaches the tube's top, ``y = d``, the tube counts as full and the siphon runs:
``q = π·d²/4 · √(2·g·(y + LEG_M)/LOSS)``. It ends when the level falls to the upper rim of the tube's mouth.

**Assumed**: every size of tank, bowl and tube but the three on the sliders, and what the tap gives. :data:`LOSS` is chosen so that the
siphon carries what seven toilets of that table were measured to carry at most (3.1 to 4.0 l/s). **This module's own**: that the siphon
starts the moment the edge is covered up to the tube's top, and the round tube reckoned as a weir as wide as its bore.

**What it leaves out.** The air that has to be swept out of the falling leg, for which the patent US 5,918,325 asks for 0.24 l/s for every
cm² of the tube (:data:`RULE_L_S_CM2`), 4.7 l/s for the page's, where this model starts with 3.9; the jet many bowls have at the tube's
mouth; the rim's holes and the pipe between tank and bowl; the water's inertia; the water that falls back out of the tube when the siphon breaks; all that is
flushed besides water. A real flush takes longer (Wikipedia: 4 to 7 s) than this one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

G0 = 9.80665
#: The tank's floor, the water on which its valve falls shut, m² and m.
TANK_M2 = 0.04
CLOSES_M = 0.005
#: The tap wide open, m³/s, the float's last way over which it closes, how near its place counts as shut, m.
TAP_M3_S = 0.12e-3
BAND_M = 0.02
SHUT_M = 0.0005
#: The part of the tap's water that runs into the bowl.
BOWL_SHARE = 0.35
#: The bowl: ``V = SHAPE·x²``, m³ and m, its lowest point and the upper rim of the tube's mouth below the edge, m.
SHAPE = 0.25
DEEP_M = 0.1
MOUTH_M = 0.06
#: The tube's outlet below its edge, m, and what its bends and its mouth cost: one velocity head for the speed, one for them.
LEG_M = 0.25
LOSS = 2.0
#: The maker's rule for a siphon that starts surely, l/s for each cm² of the tube (US 5,918,325).
RULE_L_S_CM2 = 0.24
#: The run's step, s.
STEP_S = 0.005

#: The sliders' and the engine's ends, mm: the valve's opening, the tube's bore, the height the float lets the tank fill to.
VALVE_MM = (20.0, 80.0)
BORE_MM = (40.0, 60.0)
LEVEL_MM = (60.0, 150.0)
#: How often the search for the narrowest valve halves its bounds.
HALVINGS = 14


@dataclass(frozen=True)
class Flush:
    valve_mm: float = 75.0
    bore_mm: float = 50.0
    level_mm: float = 105.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.valve_mm) and VALVE_MM[0] <= self.valve_mm <= VALVE_MM[1]):
            raise ValueError("the valve opens 20 to 80 mm")
        if not (math.isfinite(self.bore_mm) and BORE_MM[0] <= self.bore_mm <= BORE_MM[1]):
            raise ValueError("the tube is 40 to 60 mm wide")
        if not (math.isfinite(self.level_mm) and LEVEL_MM[0] <= self.level_mm <= LEVEL_MM[1]):
            raise ValueError("the tank fills 60 to 150 mm high")


@dataclass(frozen=True)
class Moment:
    """A moment of the flush: the tank's level, m, the bowl's water, m³, what is open and running, and what has been."""

    seconds: float
    tank_m: float
    bowl_m3: float
    valve_open: bool
    siphon: bool
    #: When the siphon last started and stopped, s; none if it has not.
    started_s: float | None
    stopped_s: float | None
    #: What leaves for the drain now, and what the tap gives now, m³/s, and has given, m³.
    drain_m3_s: float
    tap_m3_s: float
    tap_m3: float


def begin(flush: Flush) -> Moment:
    """The valve just opened: the tank full, the bowl up to the tube's edge."""
    return Moment(0.0, flush.level_mm / 1000, SHAPE * DEEP_M**2, True, False, None, None, 0.0, 0.0, 0.0)


def above_edge_m(bowl_m3: float) -> float:
    """The bowl's level over the tube's edge, below it negative."""
    return math.sqrt(bowl_m3 / SHAPE) - DEEP_M


def area_m2(across_mm: float) -> float:
    return math.pi * (across_mm / 1000) ** 2 / 4


def poured_m3_s(valve_mm: float, tank_m: float) -> float:
    """Torricelli's law through the open valve."""
    return area_m2(valve_mm) * math.sqrt(2 * G0 * tank_m)


def spilled_m3_s(bore_mm: float, above_m: float) -> float:
    """What runs over the tube's edge while there is air above it: a broad-crested weir as wide as the bore."""
    return (2 / 3) ** 1.5 * math.sqrt(G0) * bore_mm / 1000 * max(0.0, above_m) ** 1.5


def drawn_m3_s(bore_mm: float, above_m: float) -> float:
    """What the full tube draws."""
    return area_m2(bore_mm) * math.sqrt(2 * G0 * (above_m + LEG_M) / LOSS)


def _step(flush: Flush, now: Moment) -> Moment:
    above = above_edge_m(now.bowl_m3)
    siphon, started, stopped = now.siphon, now.started_s, now.stopped_s
    if not siphon and above >= flush.bore_mm / 1000:
        siphon, started = True, now.seconds
    elif siphon and above <= -MOUTH_M:
        siphon, stopped = False, now.seconds
    open_ = now.valve_open and now.tank_m > CLOSES_M
    missing = flush.level_mm / 1000 - now.tank_m
    tap = TAP_M3_S * min(1.0, missing / BAND_M) if open_ or missing > SHUT_M else 0.0
    poured = poured_m3_s(flush.valve_mm, now.tank_m) if open_ else 0.0
    drain = drawn_m3_s(flush.bore_mm, above) if siphon else spilled_m3_s(flush.bore_mm, above)
    return Moment(
        now.seconds + STEP_S,
        now.tank_m + ((1 - BOWL_SHARE) * tap - poured) / TANK_M2 * STEP_S,
        now.bowl_m3 + (poured + BOWL_SHARE * tap - drain) * STEP_S,
        open_,
        siphon,
        started,
        stopped,
        drain,
        tap,
        now.tap_m3 + tap * STEP_S,
    )


def is_over(now: Moment) -> bool:
    """The valve shut, the siphon broken, the tap shut."""
    return not now.valve_open and not now.siphon and now.tap_m3_s == 0 and now.seconds > 0


def advance(flush: Flush, now: Moment, steps: int) -> Moment:
    """The moment ``steps`` steps on; a flush that is over stays as it is."""
    if isinstance(steps, bool) or not isinstance(steps, int) or steps < 0:
        raise ValueError("a run is naught or more whole steps")
    for _ in range(steps):
        if is_over(now):
            break
        now = _step(flush, now)
    return now


def starts(flush: Flush) -> bool:
    """Whether the siphon starts before the valve falls shut."""
    now = begin(flush)
    while now.valve_open and not now.siphon:
        now = _step(flush, now)
    return now.siphon


def narrowest_mm(flush: Flush) -> float | None:
    """The narrowest valve that starts the siphon with this tube and this much water; none if the widest does not."""
    low, high = VALVE_MM
    if not starts(replace(flush, valve_mm=high)):
        return None
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if starts(replace(flush, valve_mm=middle)):
            high = middle
        else:
            low = middle
    return high


@dataclass(frozen=True)
class FlushFigures:
    #: What the valve pours at first, and what the maker's rule asks for with this tube, l/s.
    poured_l_s: float
    rule_l_s: float
    #: The bowl's highest level over the tube's edge, mm.
    top_mm: float
    #: The siphon's start and end, s, and the most it carries, l/s; none and naught without one.
    started_s: float | None
    stopped_s: float | None
    peak_l_s: float
    #: The least water in the bowl, l.
    least_l: float
    #: The tap's water, l, and when it is shut, s.
    tap_l: float
    shut_s: float
    #: The narrowest valve that would do, mm.
    narrowest_mm: float | None


def figures(flush: Flush) -> FlushFigures:
    """The whole flush, from the valve's opening to the tap's shutting."""
    now = begin(flush)
    most, least, peak = now.bowl_m3, now.bowl_m3, 0.0
    while not is_over(now):
        now = _step(flush, now)
        most, least = max(most, now.bowl_m3), min(least, now.bowl_m3)
        if now.siphon:
            peak = max(peak, now.drain_m3_s)
    return FlushFigures(
        poured_l_s=1000 * poured_m3_s(flush.valve_mm, flush.level_mm / 1000),
        rule_l_s=RULE_L_S_CM2 * 1e4 * area_m2(flush.bore_mm),
        top_mm=1000 * above_edge_m(most),
        started_s=now.started_s,
        stopped_s=now.stopped_s,
        peak_l_s=1000 * peak,
        least_l=1000 * least,
        tap_l=1000 * now.tap_m3,
        shut_s=now.seconds,
        narrowest_mm=narrowest_mm(flush),
    )
