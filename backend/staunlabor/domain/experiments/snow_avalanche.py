"""When a slope lets go (the page ``avalanche``): a slab of snow on a thin weak
layer, glued to it and rubbing on it. A crack through the layer takes away the
glue and leaves the friction, and from then on the slope's angle alone decides
whether the slab stays or slides; what slides breaks up and runs down as an
avalanche.

**Before the crack** the layer is J. Gaume et al.'s ("Influence of weak-layer
heterogeneity on snow slab avalanche release", J. Geophys. Res. Earth Surf. 119,
2014, §2.1): its strength ``c + µ·σ``, ``c`` its cohesion, ``σ = ρ·g·h·cos ψ``
the slab's weight across the slope and ``ρ·g·h·sin ψ`` its pull along it, ``h``
measured square to the slope. ``c`` is the 1 kPa of their example, ``ρ`` the
200 kg/m³ of J. Schweizer et al., "Snow avalanches" (2021), §12.2.

**After it** the slab lies on the crushed layer with friction alone. A. van
Herwijnen and J. Heierli (ISSW Davos 2009; Geophys. Res. Lett. 36, L23502)
filmed slabs in 34 field experiments and read ``µ`` off ``a = g·(sin ψ −
µ·cos ψ)``: 0.52 to 0.68, 0.57 on average, "a friction angle close to 30
degrees". The slab slides where ``tan ψ > µ`` (:func:`rest_deg`); its depth,
density and glue no longer count.

**The run** (:func:`run`): the slab as one mass on a slope :data:`SLOPE_M` long
that bends into the flat over :data:`BEND_M`, its angle falling evenly along
the way. For its first :data:`BLOCK_M` it slides as that block, with constant
acceleration. Then it is broken up and flows as a Voellmy fluid (P. Bartelt,
B. Salm and U. Gruber, J. Glaciol. 45, 1999, eqs. (2), (4) and (9), without
their pressure along the flow): ``dv/dt = g·(sin ψ − µ_f·cos ψ − v²/(ξ·h))``,
``µ_f`` the Swiss guidelines' 0.300 for small and 0.155 for large avalanches,
``h`` still the slab's thickness. ``ξ`` is the 1000 m/s² the authors gave the
guidelines' own model; their finer one, whose flow thins out, took 2000.
Classical Runge–Kutta in steps of :data:`STEP_S`.

**The page's own choices**, from no source: the hill's lengths and the 20 m
after which the block is broken up.

**Left out**: how the crack starts and runs; the slab's own strength, that
holds it to its sides; snow taken up or left on the way; the spreading of the
flow, its powder cloud and the air; the push of the bend. Nothing here says
whether a real slope holds.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass

G = 9.81
SNOW_KG_M3 = 200.0
#: The weak layer's cohesion, Gaume et al.'s example.
GLUE_PA = 1000.0
#: Van Herwijnen and Heierli's 34 slabs on a crushed weak layer: the mean, the least, the most.
CRACK = 0.57
CRACK_LEAST = 0.52
CRACK_MOST = 0.68
#: The Swiss guidelines' dry friction of the flowing snow, and the ξ, m/s², of their model as Bartelt et al. ran it.
FLOW = {"small": 0.300, "large": 0.155}
TURBULENT = 1000.0
#: The page's hill and the way the slab slides whole, m along the ground.
SLOPE_M = 200.0
BEND_M = 50.0
BLOCK_M = 20.0
STEP_S = 0.05
BLOCK_STEPS = 24
#: What the page can ask.
FLATTEST_DEG = 15.0
STEEPEST_DEG = 60.0
THINNEST_M = 0.1
THICKEST_M = 3.0
#: Schweizer and Lütschg (ISSW 2000): the slope angle of 617 avalanches people set off, 1987 to 1997,
#: the quartiles and the mean.
OBSERVED = 617
OBSERVED_DEG = (36.0, 38.0, 40.0)
OBSERVED_MEAN_DEG = 38.7
#: The same slabs' mean thickness where they broke, m.
OBSERVED_SLAB_M = 0.49
#: R. Perla, "Short note on slab-avalanche measurements", J. Glaciol. 20 (1978) 221-222: 205 slab
#: avalanches, none of them on a gentler slope than this.
EARLIER = 205
EARLIER_DEG = 25.0
#: Schweizer et al., "Snow avalanches" (2021), §12.2: how fast large dry avalanches run, km/h.
DRY_KMH = (50.0, 200.0)
#: SLF, "Avalanche types": a slab needs this angle at least, a loose one of dry powder generally this.
SLAB_DEG = 30.0
LOOSE_DEG = 40.0
#: SLF, "Long-term statistics", read in December 2026: deaths a year in Switzerland since 1936/37, and
#: over the last 20 years.
DEATHS_A_YEAR = 24
DEATHS_A_YEAR_LATELY = 21


@dataclass(frozen=True)
class Snowpack:
    """What the visitor sets: the slope, the slab's thickness square to it, the
    friction on the cracked layer, and which avalanche's friction the flow has."""

    slope_deg: float = 38.0
    slab_m: float = 0.5
    friction: float = CRACK
    size: str = "small"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.slope_deg) and FLATTEST_DEG <= self.slope_deg <= STEEPEST_DEG):
            raise ValueError(f"the slope is {FLATTEST_DEG:g} to {STEEPEST_DEG:g} degrees steep")
        if not (math.isfinite(self.slab_m) and THINNEST_M <= self.slab_m <= THICKEST_M):
            raise ValueError(f"the slab is {THINNEST_M:g} to {THICKEST_M:g} m thick")
        if not (math.isfinite(self.friction) and CRACK_LEAST <= self.friction <= CRACK_MOST):
            raise ValueError(f"the cracked layer's friction is {CRACK_LEAST:g} to {CRACK_MOST:g}")
        if self.size not in FLOW:
            raise ValueError("an avalanche is small or large")


@dataclass(frozen=True)
class Run:
    """The avalanche's way: when, how far along the ground and how fast, from
    rest to rest; one entry at naught for a slab that stays."""

    times: tuple[float, ...]
    ways: tuple[float, ...]
    speeds: tuple[float, ...]


@dataclass(frozen=True)
class AvalancheFigures:
    """What the page shows: the slab's pull along the slope, the friction and
    the glue that hold it, all in Pa; how many times the whole layer bears the
    pull; the angle up to which friction alone holds; whether the slab slides,
    how it gathers speed; the speed the slope ends at if it is long enough, the
    greatest on this one and when, how long the run is and how far it goes
    beyond the slope's foot."""

    pull_pa: float
    grip_pa: float
    glue_pa: float
    holds: float
    rest_deg: float
    slides: bool
    start_ms2: float
    end_ms: float
    top_ms: float
    top_s: float
    run_s: float
    beyond_m: float


def rest_deg(friction: float) -> float:
    """The steepest slope on which friction alone still holds a slab."""
    return math.degrees(math.atan(friction))


def start_ms2(slope_deg: float, friction: float) -> float:
    """Van Herwijnen and Heierli's (1): how a cracked slab gathers speed; below naught it stays."""
    angle = math.radians(slope_deg)
    return G * (math.sin(angle) - friction * math.cos(angle))


def angle_at(slope_deg: float, way: float) -> float:
    """The ground's angle, in radians, ``way`` metres from where the slab began."""
    share = min(1.0, max(0.0, (way - SLOPE_M) / BEND_M))
    return math.radians(slope_deg) * (1 - share)


def end_ms(slope_deg: float, slab_m: float, size: str) -> float:
    """The speed at which the flow gathers no more of it: pull and resistance equal."""
    angle = math.radians(slope_deg)
    left = math.sin(angle) - FLOW[size] * math.cos(angle)
    return math.sqrt(TURBULENT * slab_m * max(0.0, left))


def _gain(snow: Snowpack, way: float, v: float) -> float:
    """The flowing snow's dv/dt."""
    angle = angle_at(snow.slope_deg, way)
    return G * (math.sin(angle) - FLOW[snow.size] * math.cos(angle) - v * v / (TURBULENT * snow.slab_m))


def run(snow: Snowpack) -> Run:
    """The slab let go by a crack: a block at first, then the flow until it stops."""
    a = start_ms2(snow.slope_deg, snow.friction)
    if a <= 0:
        return Run(times=(0.0,), ways=(0.0,), speeds=(0.0,))
    whole_s = math.sqrt(2 * BLOCK_M / a)
    times = [whole_s * k / BLOCK_STEPS for k in range(BLOCK_STEPS + 1)]
    ways = [a * t * t / 2 for t in times]
    speeds = [a * t for t in times]
    t, s, v = times[-1], BLOCK_M, speeds[-1]
    ways[-1] = s
    h = STEP_S
    while v > 0:
        k1 = _gain(snow, s, v)
        k2 = _gain(snow, s + h / 2 * v, v + h / 2 * k1)
        k3 = _gain(snow, s + h / 2 * v + h * h / 4 * k1, v + h / 2 * k2)
        k4 = _gain(snow, s + h * v + h * h / 2 * k2, v + h * k3)
        faster = v + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if faster <= 0:
            # It stops within this step: the last bit at an even slowing-down.
            rest = h * v / (v - faster)
            t, s, v = t + rest, s + v * rest / 2, 0.0
        else:
            t, s, v = t + h, s + h * v + h * h / 6 * (k1 + k2 + k3), faster
        times.append(t)
        ways.append(s)
        speeds.append(v)
    return Run(times=tuple(times), ways=tuple(ways), speeds=tuple(speeds))


def state_at(way: Run, t: float) -> tuple[float, float]:
    """How far and how fast ``t`` seconds after the crack, straight between two
    entries and at rest after the last."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the clock starts at naught")
    if t >= way.times[-1]:
        return way.ways[-1], way.speeds[-1]
    i = bisect_right(way.times, t) - 1
    f = (t - way.times[i]) / (way.times[i + 1] - way.times[i])
    return (
        way.ways[i] + f * (way.ways[i + 1] - way.ways[i]),
        way.speeds[i] + f * (way.speeds[i + 1] - way.speeds[i]),
    )


def figures(snow: Snowpack) -> AvalancheFigures:
    angle = math.radians(snow.slope_deg)
    weight = SNOW_KG_M3 * G * snow.slab_m
    pull, grip = weight * math.sin(angle), snow.friction * weight * math.cos(angle)
    way = run(snow)
    top = max(way.speeds)
    slides = len(way.times) > 1
    return AvalancheFigures(
        pull_pa=pull,
        grip_pa=grip,
        glue_pa=GLUE_PA,
        holds=(GLUE_PA + grip) / pull,
        rest_deg=rest_deg(snow.friction),
        slides=slides,
        start_ms2=max(0.0, start_ms2(snow.slope_deg, snow.friction)),
        end_ms=end_ms(snow.slope_deg, snow.slab_m, snow.size),
        top_ms=top,
        top_s=way.times[way.speeds.index(top)],
        run_s=way.times[-1],
        beyond_m=way.ways[-1] - SLOPE_M if slides else 0.0,
    )
