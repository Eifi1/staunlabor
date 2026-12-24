"""The channel that carries the whale: sound in a deep sea, bent back from above and below.

**What it models.** Sound runs faster in warm water and faster under pressure. Near the
surface the warmth decides, far down the pressure; in between lies a depth where sound is
slowest, the axis of the deep sound channel (the SOFAR channel). A ray of sound always bends
towards the slower water, so a flat one swings to and fro across the axis and touches
neither the surface nor the bottom. The page is ``whalesong``.

* **The sound's speed** is Mackenzie's equation of 1981 for sea water (nine terms;
  Wikipedia, "Speed of sound"), at a salinity of 35 per thousand.
* **The water's warmth** is this model's own assumption: ``T(z) = 2 °C + (T₀ − 2 °C)·e^(−z/500 m)``
  over a flat bottom 5000 m down. The 500 m are chosen so that the axis of a mild sea lies
  about as deep as the sources have it at mid-latitudes (800 to 1000 m); a check holds it to that.
* **A ray** obeys Snell's law, ``cos θ / c`` unchanged along it. It turns where the speed has
  grown to ``c/cos θ`` of its start. :func:`trace` draws it, by Runge–Kutta over its own
  length; :func:`figures` finds its two turns by bisection and its swing by an integral.
* **How much stays in** is geometry: the rays flatter than the limit take the share
  ``sin θ`` of all the sound. Spread over a cylinder as high as the channel instead of over
  a sphere, it falls to a half per doubling of the way, not to a quarter (derived).

**What it leaves out.** Rays that touch the surface or the bottom end there; really they are
thrown back and lose some of their sound each time. The channel's loudness is the mean over
its height, all arrivals together: a single one is weaker. The absorption in the water (5 dB
over 18,000 km at 57 Hz, Munk and others 1994), the sea's change along the way, eddies,
currents and islands are left out. And rays are a coarse picture of a tone whose waves are 60 m long,
as a blue whale's at 25 Hz. How loud the sea itself is decides how far a whale is heard; the page
does not say so in kilometres.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.numerics import rk4

#: Mackenzie's nine coefficients (J. Acoust. Soc. Am. 70, 801, 1981), for °C, parts per thousand and metres.
MACKENZIE = (1448.96, 4.591, -5.304e-2, 2.374e-4, 1.340, 1.630e-2, 1.675e-7, -1.025e-2, -7.139e-13)
SALINITY = 35.0
#: The water deep down, °C, how fast the warmth fades with depth, m, and the bottom, m: assumed.
DEEP_C = 2.0
FADE_M = 500.0
BOTTOM_M = 5000.0
#: The page's bounds: the surface's warmth, °C, the source's depth, m, the ray's angle, degrees, the listener, km.
MOST_SURFACE_C = 30.0
LEAST_SOURCE_M = 10.0
MOST_SOURCE_M = 4000.0
MOST_LAUNCH_DEG = 15.0
LEAST_RANGE_KM = 100.0
MOST_RANGE_KM = 15000.0
#: How far the drawing reaches, km, and the step along a ray, m.
DRAWN_KM = 150.0
STEP_M = 100.0
#: Nodes of the integral over a swing; turns nearer together than this, m, are a straight ray.
NODES = 200
STRAIGHT_M = 2.0
#: Halvings of a bisection: far below a micrometre from 5000 m.
HALVINGS = 60

End = Literal["through", "surface", "bottom"]


@dataclass(frozen=True)
class Setup:
    """The sea and what sounds in it: the water's warmth at the surface, the source's depth, the angle of the
    ray followed (downwards positive) and how far away one listens."""

    surface_c: float = 15.0
    source_m: float = 1000.0
    launch_deg: float = 8.0
    range_km: float = 1000.0

    def __post_init__(self) -> None:
        bounds = (
            ("the surface's warmth", self.surface_c, DEEP_C, MOST_SURFACE_C, "°C"),
            ("the source's depth", self.source_m, LEAST_SOURCE_M, MOST_SOURCE_M, "m"),
            ("the ray's angle", self.launch_deg, -MOST_LAUNCH_DEG, MOST_LAUNCH_DEG, "degrees"),
            ("the listener's distance", self.range_km, LEAST_RANGE_KM, MOST_RANGE_KM, "km"),
        )
        for name, value, low, high, unit in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g} {unit}")


@dataclass(frozen=True)
class Ray:
    """A ray as it is drawn: how far, how deep and when, and how it ends."""

    angle_deg: float
    xs_km: tuple[float, ...]
    zs_m: tuple[float, ...]
    ts_s: tuple[float, ...]
    end: End


@dataclass(frozen=True)
class SofarFigures:
    #: Where sound is slowest, and how fast it is there.
    axis_m: float
    axis_m_s: float
    #: The steepest ray that touches neither surface nor bottom, and the share of the sound that is flatter;
    #: naught where none is.
    limit_deg: float
    share: float
    #: The top and the foot of what those rays reach.
    top_m: float | None
    foot_m: float | None
    #: The ray followed: whether it stays in, its turns, one whole swing, and its lead on the axis at the listener.
    kept: bool
    upper_m: float | None
    lower_m: float | None
    swing_km: float | None
    lead_s: float | None
    #: How far out the sound that stays in fills the channel's height as evenly as a sphere would; from there on it
    #: only spreads sideways. ``None`` where nothing stays in.
    full_km: float | None
    #: At the listener: the way along the axis, minutes, and how many times stronger than over a sphere the sound is;
    #: ``None`` while the channel is not yet filled.
    travel_min: float
    times: float | None


def sound_speed(temperature_c: float, depth_m: float) -> float:
    """Mackenzie's equation at the salinity 35, where two of its terms are naught, m/s."""
    a1, a2, a3, a4, _, a6, a7, _, a9 = MACKENZIE
    t, z = temperature_c, depth_m
    return a1 + a2 * t + a3 * t * t + a4 * t * t * t + a6 * z + a7 * z * z + a9 * t * z * z * z


def temperature(surface_c: float, depth_m: float) -> float:
    return DEEP_C + (surface_c - DEEP_C) * math.exp(-depth_m / FADE_M)


def speed(surface_c: float, depth_m: float) -> float:
    """How fast sound runs at a depth of this sea, m/s."""
    return sound_speed(temperature(surface_c, depth_m), depth_m)


def slope(surface_c: float, depth_m: float) -> float:
    """How the speed changes with depth, 1/s: Mackenzie's equation differentiated by hand."""
    _, a2, a3, a4, _, a6, a7, _, a9 = MACKENZIE
    z, t = depth_m, temperature(surface_c, depth_m)
    fall = -(t - DEEP_C) / FADE_M
    by_warmth = a2 + 2 * a3 * t + 3 * a4 * t * t + a9 * z * z * z
    return by_warmth * fall + a6 + 2 * a7 * z + 3 * a9 * t * z * z


def _root(rising: Callable[[float], float], low: float, high: float) -> float:
    """Where a rising function passes naught, by halving."""
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if rising(middle) < 0:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def axis(surface_c: float) -> float:
    """The depth where sound is slowest: naught, the surface, in a cold sea."""
    if slope(surface_c, 0.0) >= 0:
        return 0.0
    return _root(lambda z: slope(surface_c, z), 0.0, BOTTOM_M)


def _turns(surface_c: float, axis_m: float, turning: float) -> tuple[float, float]:
    """The depths above and below the axis at which sound runs as fast as ``turning``."""
    upper = 0.0
    if speed(surface_c, 0.0) > turning:
        upper = _root(lambda z: turning - speed(surface_c, z), 0.0, axis_m)
    lower = BOTTOM_M
    if speed(surface_c, BOTTOM_M) > turning:
        lower = _root(lambda z: speed(surface_c, z) - turning, axis_m, BOTTOM_M)
    return upper, lower


def _swing(surface_c: float, turning: float, upper: float, lower: float) -> tuple[float, float]:
    """One whole swing between the turns, m and s: ``dx = dz·cos θ/sin θ`` with ``cos θ = c/turning``, summed at
    Chebyshev's nodes, which take the edges' infinite slope away."""
    middle, half = (upper + lower) / 2, (lower - upper) / 2
    way = time = 0.0
    for k in range(NODES):
        phase = math.pi * (k + 0.5) / NODES
        c = speed(surface_c, middle - half * math.cos(phase))
        cos = c / turning
        sin = math.sqrt((turning - c) * (turning + c)) / turning
        dz = half * math.sin(phase) * math.pi / NODES
        way += dz * cos / sin
        time += dz / (c * sin)
    return 2 * way, 2 * time


def trace(setup: Setup, angle_deg: float) -> Ray:
    """A ray from the source over the drawing's width, or to where it touches the surface or the bottom."""
    if not (math.isfinite(angle_deg) and abs(angle_deg) <= MOST_LAUNCH_DEG):
        raise ValueError(f"the ray's angle is {-MOST_LAUNCH_DEG:g} to {MOST_LAUNCH_DEG:g} degrees")
    warm = setup.surface_c

    def along(_: float, y: tuple[float, ...]) -> tuple[float, ...]:
        """Per metre of the ray: the way, the depth, the angle (Snell's law) and the time."""
        _, z, a, _ = y
        c = speed(warm, z)
        return math.cos(a), math.sin(a), -math.cos(a) * slope(warm, z) / c, 1 / c

    y: tuple[float, ...] = (0.0, setup.source_m, math.radians(angle_deg), 0.0)
    points = [y]
    end: End = "through"
    while y[0] < DRAWN_KM * 1000 and end == "through":
        new = rk4(along, 0.0, y, STEP_M)
        part = 1.0
        if new[1] < 0:
            part, end = y[1] / (y[1] - new[1]), "surface"
        elif new[1] > BOTTOM_M:
            part, end = (BOTTOM_M - y[1]) / (new[1] - y[1]), "bottom"
        y = tuple(was + part * (now - was) for was, now in zip(y, new, strict=True))
        points.append(y)
    xs = tuple(p[0] / 1000 for p in points)
    return Ray(angle_deg, xs, tuple(p[1] for p in points), tuple(p[3] for p in points), end)


def figures(setup: Setup) -> SofarFigures:
    """Everything the page states of a sea, a source, a ray and a listener."""
    warm = setup.surface_c
    axis_m = axis(warm)
    slowest, here = speed(warm, axis_m), speed(warm, setup.source_m)
    fastest = min(speed(warm, 0.0), speed(warm, BOTTOM_M))

    share, top, foot = 0.0, None, None
    if here < fastest:
        share = math.sqrt((fastest - here) * (fastest + here)) / fastest
        top, foot = _turns(warm, axis_m, fastest)

    turning = here / math.cos(math.radians(setup.launch_deg))
    upper = lower = swing = lead = None
    way = setup.range_km * 1000
    if turning < fastest:
        above, below = _turns(warm, axis_m, turning)
        if below - above >= STRAIGHT_M:
            length, time = _swing(warm, turning, above, below)
            upper, lower, swing = above, below, length / 1000
            lead = way / slowest - way * time / length

    full = (foot - top) / (2 * share) / 1000 if top is not None and foot is not None else None
    return SofarFigures(
        axis_m=axis_m,
        axis_m_s=slowest,
        limit_deg=math.degrees(math.asin(share)),
        share=share,
        top_m=top,
        foot_m=foot,
        kept=turning < fastest,
        upper_m=upper,
        lower_m=lower,
        swing_km=swing,
        lead_s=lead,
        full_km=full,
        travel_min=way / slowest / 60,
        times=setup.range_km / full if full is not None and setup.range_km >= full else None,
    )
