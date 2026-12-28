"""The standing wave in the river: a wave runs upstream over water that carries it down just as fast, and a ramp in the bed keeps it in place.

**The river** (:func:`_thin`). Over a level sill the water of ``q`` cubic metres a second and metre of width passes the sill's end at the
critical depth ``h_c = (q²/g)^(1/3)`` (Froude number 1) and shoots down a ramp. Without friction its energy height, ``E = h + q²/(2gh²)``,
grows by what the bed has fallen, so it gets thinner and faster on the way down. The depth is the cubic ``h³ − E·h² + q²/(2g) = 0``, solved
in closed form (Viète): one root is shooting water, the other streaming water of the same energy.

**The river behind the wave** (:func:`_deep`). Below the ramp the river stands ``level_m`` deep and streams. Its energy height, followed back
up the ramp, gives the depth right behind the wave: the higher on the ramp, the shallower.

**The wave** (:func:`_wave_m_s`) is a step from the thin to the deep water, a hydraulic jump. Mass and momentum give the speed at which it
runs over the water before it, ``c = √(g·h₂(h₁ + h₂)/(2h₁))`` (B. S. Murty, *Hydraulics*, IIT Madras, unit 38.1, eq. 38.12: a surge in a
level, frictionless channel); for a step of no height it is ``√(g·h)``, the shallow-water wave's. Against the river it gains ``c − u`` on
the ground. Where the two are equal it stands, and the same equation, turned round, is Bélanger's (Wikipedia, "Hydraulic jump").

**Why it keeps its place** (:func:`drift`). Further down the ramp the water behind is deeper and the wave runs faster than the water: it
climbs. Further up it is slower, and is carried down. Both ways lead to the one place where it stands. If the river below is too deep it
climbs over the end of the sill and is gone; too shallow, and it is carried off the ramp, beyond which nothing holds it. Between lie the
levels :func:`figures` gives. The way is stepped by the midpoint rule, 0.02 s a step at most.

**The page's river** (:class:`Setup`). Two cubic metres a second and metre: water of 5 m/s ("about 5 meters per second", Wikipedia, "River
surfing") that is 40 cm deep ("sometimes only 40 cm deep", Wikipedia, "Eisbach (Isar)"). The ramp's fall, 0.8 m over 4 m, and the depth
below, 1.5 m, are assumed: no survey of the Eisbach's bed was found.

**What it leaves out.** The wave's own shape: the step has no length here, so whether it is a smooth green face or a foaming roller, how
steep it is and what stands behind it, the model does not say; P. Rutschmann (in D. Dietsche, "Surfbare Wechselsprünge", TEC21, 2014) puts
the best surfing at Froude numbers of 1.7 to 4.5. Friction, air in the water, the river's breadth and banks, kickers at the ramp's end. The
bed's slope within the step and the curve at the ramp's ends (pressure is taken as at rest). While the wave moves, the river behind it is
taken as carrying the same ``q`` as when it stands. The surfer.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s², and the density of water, kg/m³.
G = 9.80665
WATER_KG_M3 = 1000.0

#: How long the ramp is, measured level, m; the highest and the lowest place the wave is followed to, from the ramp's upper end, m.
RAMP_LONG_M = 4.0
FIRST_M = 0.05
LAST_M = 8.0
#: The longest step of time, s, and the longest run.
STEP_S = 0.02
MOST_S = 600.0

#: What can be set: the river's flow for each metre of its width, m²/s, its depth below the ramp, m, and how far the ramp falls, m.
FLOW_M2_S = (1.5, 3.0)
LEVEL_M = (1.0, 3.0)
RAMP_M = (0.6, 1.2)


@dataclass(frozen=True)
class Setup:
    #: q: the river's flow for each metre of its width.
    flow_m2_s: float = 2.0
    #: The river's depth below the ramp.
    level_m: float = 1.5
    #: How far the ramp falls.
    ramp_m: float = 0.8

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the flow, m²/s,", self.flow_m2_s, FLOW_M2_S),
            ("the level, m,", self.level_m, LEVEL_M),
            ("the ramp, m,", self.ramp_m, RAMP_M),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


def _place(x_m: float) -> None:
    if not FIRST_M <= x_m <= LAST_M:
        raise ValueError(f"the wave is {FIRST_M:g} to {LAST_M:g} m from the ramp's upper end")


def _critical_m(flow_m2_s: float) -> float:
    return (flow_m2_s**2 / G) ** (1 / 3)


def _fallen_m(s: Setup, x_m: float) -> float:
    """How far the bed has fallen ``x_m`` below the ramp's upper end."""
    return s.ramp_m * min(1.0, max(0.0, x_m / RAMP_LONG_M))


def _depths(flow_m2_s: float, energy_m: float) -> tuple[float, float]:
    """The shooting and the streaming depth of ``h + q²/(2gh²) = E``; an energy too small for the flow is taken as the least it needs."""
    least = 1.5 * _critical_m(flow_m2_s)
    energy = max(least, energy_m)
    third = math.acos(max(-1.0, 1 - 2 * (least / energy) ** 3)) / 3
    return (
        energy / 3 * (1 + 2 * math.cos(third - 2 * math.pi / 3)),
        energy / 3 * (1 + 2 * math.cos(third)),
    )


def _thin(s: Setup, x_m: float) -> float:
    """The shooting water's depth ``x_m`` down."""
    return _depths(s.flow_m2_s, 1.5 * _critical_m(s.flow_m2_s) + _fallen_m(s, x_m))[0]


def _deep(s: Setup, x_m: float) -> float:
    """The depth right behind a wave ``x_m`` down: the river's below the ramp, followed back up."""
    below = s.level_m + s.flow_m2_s**2 / (2 * G * s.level_m**2)
    return _depths(s.flow_m2_s, below - s.ramp_m + _fallen_m(s, x_m))[1]


def _wave_m_s(thin_m: float, deep_m: float) -> float:
    """``c = √(g·h₂(h₁ + h₂)/(2h₁))``: how fast the step runs over the water before it."""
    return math.sqrt(G * deep_m * (thin_m + deep_m) / (2 * thin_m))


@dataclass(frozen=True)
class Moment:
    #: h₁ and h₂: the depth right before the wave and right behind it.
    thin_m: float
    deep_m: float
    #: u: how fast the water comes down, and c: how fast the wave runs over it.
    water_m_s: float
    wave_m_s: float


def moment(s: Setup, x_m: float) -> Moment:
    """The wave ``x_m`` from the ramp's upper end."""
    _place(x_m)
    thin, deep = _thin(s, x_m), _deep(s, x_m)
    return Moment(thin, deep, s.flow_m2_s / thin, _wave_m_s(thin, deep))


def _gain(s: Setup, x_m: float) -> float:
    """``c − u``: how fast the wave gains ground upstream; below naught it is carried down."""
    at = moment(s, x_m)
    return at.wave_m_s - at.water_m_s


def drift(s: Setup, x_m: float, seconds: float) -> float:
    """Where a wave at ``x_m`` is ``seconds`` later."""
    _place(x_m)
    if not 0 <= seconds <= MOST_S:
        raise ValueError(f"the time is naught to {MOST_S:g} s")
    steps = math.ceil(seconds / STEP_S)
    for _ in range(steps):
        dt = seconds / steps
        half = min(LAST_M, max(FIRST_M, x_m - _gain(s, x_m) * dt / 2))
        x_m = min(LAST_M, max(FIRST_M, x_m - _gain(s, half) * dt))
    return x_m


def _stands_m(s: Setup) -> float | None:
    """Where the wave stands, by bisection; ``None`` if it is over the sill or off the ramp."""
    above, below = FIRST_M, RAMP_LONG_M
    if _gain(s, above) >= 0 or _gain(s, below) < 0:
        return None
    for _ in range(60):
        middle = (above + below) / 2
        if _gain(s, middle) < 0:
            above = middle
        else:
            below = middle
    return (above + below) / 2


def _level_for(s: Setup, x_m: float) -> float:
    """The river's depth below the ramp that makes a wave stand ``x_m`` down: Bélanger's depth behind it, followed down the ramp."""
    thin = _thin(s, x_m)
    behind = thin / 2 * (math.sqrt(1 + 8 * s.flow_m2_s**2 / (G * thin**3)) - 1)
    energy = behind + s.flow_m2_s**2 / (2 * G * behind**2) + s.ramp_m - _fallen_m(s, x_m)
    return _depths(s.flow_m2_s, energy)[1]


@dataclass(frozen=True)
class WaveFigures:
    #: The river's depths below the ramp between which the wave stands.
    lowest_m: float
    highest_m: float
    #: Where it stands, from the ramp's upper end; this and what follows ``None`` where it does not.
    stands_m: float | None
    #: The Froude number of the water that meets it, the step's height, and what the step turns into eddies, kW for each metre of width.
    froude: float | None
    step_m: float | None
    power_kw_m: float | None


def figures(s: Setup) -> WaveFigures:
    lowest, highest = _level_for(s, RAMP_LONG_M), _level_for(s, FIRST_M)
    x = _stands_m(s)
    if x is None:
        return WaveFigures(lowest, highest, None, None, None, None)
    at = moment(s, x)
    step = at.deep_m - at.thin_m
    lost = step**3 / (4 * at.thin_m * at.deep_m)
    return WaveFigures(
        lowest_m=lowest,
        highest_m=highest,
        stands_m=x,
        froude=at.water_m_s / math.sqrt(G * at.thin_m),
        step_m=step,
        power_kw_m=WATER_KG_M3 * G * s.flow_m2_s * lost / 1000,
    )


@dataclass(frozen=True)
class Water:
    #: How far the bed has fallen, the water's depth on it and how fast it runs.
    fallen_m: float
    depth_m: float
    speed_m_s: float


def water(s: Setup, wave_m: float, x_m: float) -> Water:
    """The river ``x_m`` from the ramp's upper end (upstream of it below naught) with the wave at ``wave_m``: shooting before the wave,
    streaming behind it. Once the wave is over the sill, the sill streams too."""
    _place(wave_m)
    drowned = wave_m <= FIRST_M and _gain(s, FIRST_M) >= 0
    depth = _deep(s, x_m) if drowned or x_m >= wave_m else _thin(s, x_m)
    return Water(_fallen_m(s, x_m), depth, s.flow_m2_s / depth)
