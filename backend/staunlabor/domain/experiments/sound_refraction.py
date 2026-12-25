"""Voices across the lake (the page ``nightsound``): sound bends towards the colder air, up and away over warm water,
back down to a cool lake.

Someone calls on one shore, someone listens on the other, and between them the air is a little warmer or colder ten
metres up than at the water. Sound runs faster in warm air, so the upper and the lower edge of its waves do not keep
step, and the way it takes is bent.

**The speed.** ``c = 331.3·√(1 + θ/273.15)`` (Wikipedia, "Speed of sound"), the water's air at 15 °C. From the water to
the top of the layer, ``H = 10 m``, the speed changes evenly with height, ``c(z) = c₀ + g·z``; above it the air is even,
and nothing comes back from there. A wind blowing from the caller to the listener adds its speed, naught at the water
and growing evenly with height: near the horizontal it bends sound as a warmth does (McBride, Bass, Raspet and Gilbert,
NASA N91-16703).

**The rays.** Snell's law keeps ``cos θ/c`` along a ray (Pridmore-Brown and Ingard, NACA TN 3494, 1955), which makes it
an arc of a circle of the radius ``R = c₀/|g|`` where the speed changes evenly. So a ray is a chain of arcs in closed
form: along one the sine of its slope changes evenly with the distance, and the chord's slope is the tangent of the mean
angle, which also holds in even air. The water throws the sound back like a mirror.

**The shadow** (the same report's equation 3). With colder air above, the last ray grazes the water at
``r(h) = √(2Rh − h²)`` from the mouth's height and as far again to the ear's; behind that no ray comes, and
:func:`edge_height` says how high one would have to climb to meet the first.

**The ways** (:func:`ways`). The rays that meet the ear are found by trying slopes in fine steps and halving between
two that pass it on either side; the grazing ray is tried too, so the two ways before the shadow are found up to its
edge. Over a cool lake two ways that merge within a step are missed: there the count is the search's.

**The gain** (:func:`gain_db`, derived). With warmer air above, rays flatter than ``cos θm = c(mouth)/c(H)`` never leave
the layer: the share ``sin θm`` of a voice that sounds alike in all directions. Spread over the cylinder ``2π·D·H``
rather than, as in even air over water, over the half sphere ``2π·D²``, it is ``D·sin θm/H`` times stronger, taken over
the layer's height and with the ways' energies added.

**What it leaves out.** That the change is strongest right above the ground and fades upwards (Klug, NASA N91-16696:
close to the ground the profile is logarithmic). What gets into the shadow all the same: sound that creeps round
(diffraction) and sound the eddies scatter. Waves that meet and cancel, the air's damping, waves on the water, the lie of
the shore, the loudness of the night around. The two temperatures are assumed, a kelvin over ten metres either way.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Dry air at 0 °C, m/s, and the absolute zero's offset.
SOUND_0C_M_S = 331.3
ZERO_K = 273.15
#: The air at the water, °C, the layer's height and that of the caller's mouth, m.
WATER_C = 15.0
LAYER_M = 10.0
MOUTH_M = 1.6
#: What the page lets the visitor set: how much warmer the layer's top is, K; the wind there towards the listener, m/s;
#: the listener's distance and ear height, m.
WARMER_K = (-3.0, 3.0)
WIND_M_S = (-5.0, 5.0)
DISTANCE_M = (100.0, 1500.0)
EAR_M = (0.5, 9.0)
#: Slopes tried in the search for the ways to the ear, and the halvings after it.
SLOPES = 1200
HALVINGS = 50


@dataclass(frozen=True)
class Setup:
    """The air over the lake and the listener on the far shore."""

    warmer_k: float = 1.0
    wind_m_s: float = 0.0
    distance_m: float = 800.0
    ear_m: float = 1.6

    def __post_init__(self) -> None:
        bounds = (
            ("the layer's top is", self.warmer_k, WARMER_K, "K warmer"),
            ("the wind is", self.wind_m_s, WIND_M_S, "m/s"),
            ("the listener is", self.distance_m, DISTANCE_M, "m away"),
            ("the ear is", self.ear_m, EAR_M, "m up"),
        )
        for name, value, (low, high), unit in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} {low:g} to {high:g} {unit}")


@dataclass(frozen=True)
class Arc:
    """A piece of a ray between two of its edges: where it begins, how high, the sine of its slope there, and how much
    that sine falls a metre; naught in even air."""

    x: float
    z: float
    sine: float
    fall: float


@dataclass(frozen=True)
class NightsoundFigures:
    #: How much the speed of sound grows a metre up, 1/s, and the radius the rays bend with, m; ``None`` in even air.
    gradient: float
    radius_m: float | None
    #: Where the shadow begins at the ear's height, m, and how high at the listener's one must climb out of it, m;
    #: ``None`` where there is none.
    shadow_m: float | None
    climb_m: float | None
    #: How many rays meet the ear.
    ways: int
    #: The steepest ray that stays in the layer, degrees, and what staying gains at the listener's distance, dB;
    #: ``None`` where nothing stays or the layer is not yet filled.
    limit_deg: float | None
    gain_db: float | None
    #: How far the wave's edge at the layer's top is ahead of its edge at the water once it is there, m.
    lead_m: float
    #: How high the ray that sets out level is at the listener's distance, m.
    flat_m: float


def speed(celsius: float) -> float:
    """How fast sound runs in still, dry air, m/s."""
    return SOUND_0C_M_S * math.sqrt(1 + celsius / ZERO_K)


def gradient(s: Setup) -> float:
    """How much faster sound runs towards the listener for every metre up, 1/s: by warmth and by wind."""
    return (speed(WATER_C + s.warmer_k) - speed(WATER_C) + s.wind_m_s) / LAYER_M


def _sine(cosine: float) -> float | None:
    """The sine to a cosine; ``None`` where the ray never lies so flat."""
    return math.sqrt((1 - cosine) * (1 + cosine)) if cosine <= 1 else None


def _way(arc: Arc, z: float, sine: float) -> float:
    """How far along the lake the arc reaches the height ``z`` with the slope's sine ``sine``."""
    if arc.fall != 0:
        return (arc.sine - sine) / arc.fall
    return (z - arc.z) / math.tan(math.asin(arc.sine))


def arcs(g: float, height: float, angle: float, reach: float) -> list[Arc]:
    """The ray that sets out from ``height`` at ``angle`` (radians, upwards positive), as far as ``reach`` metres."""
    c0 = speed(WATER_C)
    kept = math.cos(angle) / (c0 + g * height)
    at_water = _sine(kept * c0)
    at_top = _sine(kept * (c0 + g * LAYER_M))
    # Over warm water the flattest ray downwards turns above it, and any that touched it is on its way out.
    out = [Arc(0.0, height, math.sin(angle), kept * g)]
    while True:
        last = out[-1]
        rises = last.sine > 0
        leaves = rises or (g < 0 and (at_water is None or last.z == 0))
        if at_top is not None and leaves:
            out.append(Arc(last.x + _way(last, LAYER_M, at_top), LAYER_M, at_top, 0.0))
            return out
        if at_water is None or (g == 0 and last.sine >= 0):
            return out
        x = last.x + _way(last, 0.0, -at_water)
        if x >= reach:
            return out
        out.append(Arc(x, 0.0, at_water, last.fall))


def height_on(arc: Arc, x: float) -> float:
    """How high the arc is at ``x``: the chord has the slope of the mean angle."""
    way = x - arc.x
    return arc.z + way * math.tan((math.asin(arc.sine) + math.asin(arc.sine - arc.fall * way)) / 2)


def height_at(chain: list[Arc], x: float) -> float:
    """How high a ray is at ``x``."""
    here = chain[0]
    for arc in chain:
        if arc.x <= x:
            here = arc
    return height_on(here, x)


def graze_m(radius_m: float, height: float) -> float:
    """From a height to where the circle of that radius touches the water: ``√(2Rh − h²)``."""
    return math.sqrt(height * (2 * radius_m - height))


def edge_height(g: float, x: float) -> float:
    """How high the shadow reaches at ``x``: the ray that grazes the water, followed on from there."""
    touch = graze_m(speed(WATER_C) / -g, MOUTH_M)
    return height_at(arcs(g, 0.0, 0.0, x - touch), x - touch)


def ways(s: Setup) -> list[float]:
    """The slopes at the mouth, radians, of the rays that meet the ear, the steepest downwards first."""
    g = gradient(s)

    def over(angle: float) -> float:
        return height_at(arcs(g, MOUTH_M, angle, s.distance_m), s.distance_m) - s.ear_m

    # Steeper than twice this, a ray has left the layer or bounced out of it before the far shore.
    most = 2 * (LAYER_M + MOUTH_M) / s.distance_m + 2 * math.sqrt(2 * abs(g) * LAYER_M / speed(WATER_C))
    # Half a step aside, so that no slope tried is the flat one, whose mirror image it would be.
    tried = [most * (2 * (k + 0.5) / SLOPES - 1) for k in range(SLOPES)]
    if g < 0:
        # The ray that grazes the water comes lowest: tried too, it parts the two ways that merge at the shadow's edge.
        tried = sorted([*tried, -math.acos(1 + g * MOUTH_M / speed(WATER_C))])
    heights = [over(angle) for angle in tried]
    found = []
    for k in range(len(tried) - 1):
        if (heights[k] > 0) == (heights[k + 1] > 0):
            continue
        low, high = tried[k], tried[k + 1]
        for _ in range(HALVINGS):
            middle = (low + high) / 2
            if (over(middle) > 0) == (heights[k] > 0):
                low = middle
            else:
                high = middle
        found.append((low + high) / 2)
    return found


def limit(g: float) -> float:
    """The steepest slope at the mouth that stays in the layer, radians; naught where nothing stays."""
    if g <= 0:
        return 0.0
    c0 = speed(WATER_C)
    return math.acos((c0 + g * MOUTH_M) / (c0 + g * LAYER_M))


def gain_db(g: float, distance_m: float) -> float | None:
    """How much louder than in even air, taken over the layer's height; ``None`` while the layer is not filled."""
    times = distance_m * math.sin(limit(g)) / LAYER_M
    return 10 * math.log10(times) if times > 1 else None


def figures(s: Setup) -> NightsoundFigures:
    """The page's numbers."""
    g = gradient(s)
    c0 = speed(WATER_C)
    radius = c0 / abs(g) if g != 0 else None
    shadow = graze_m(radius, MOUTH_M) + graze_m(radius, s.ear_m) if radius is not None and g < 0 else None
    return NightsoundFigures(
        gradient=g,
        radius_m=radius,
        shadow_m=shadow,
        climb_m=edge_height(g, s.distance_m) if shadow is not None and s.distance_m > shadow else None,
        ways=len(ways(s)),
        limit_deg=math.degrees(limit(g)) if g > 0 else None,
        gain_db=gain_db(g, s.distance_m),
        lead_m=s.distance_m * g * LAYER_M / c0,
        flat_m=flat_ray(s, s.distance_m),
    )


def flat_ray(s: Setup, x: float) -> float:
    """How high the ray that sets out level at the mouth is at ``x``, m."""
    return height_at(arcs(gradient(s), MOUTH_M, 0.0, x), x)
