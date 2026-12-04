"""The window to the sky: seen from under water, the whole sky lies in a round window overhead, a mirror round it.

A diver in calm water looks up. Straight above, the sky; but not as wide as it
is: the whole of it, from the horizon on one side to the horizon on the other,
lies in a bright round window, and round the window the surface is a mirror
that shows the bottom of the pool. Go deeper and the window grows; its angle
stays the same. This is Snell's window.

**Why a window.** Light from the sky meets the water at any angle from the
vertical up to 90° (from the horizon) and is bent towards the vertical as it
goes in (Snell's law, ``sin α = n·sin θ``, ``α`` in the air and ``θ`` in the
water, both from the vertical). Even the light from the horizon, ``α = 90°``,
comes in no steeper than ``θ_c = arcsin(1/n)``, 48.6° for water: the critical
angle. So everything above the water reaches the eye from within a cone of
half-angle ``θ_c``, 97° across, which meets the surface in a circle of radius
``r = d·tan θ_c`` at a depth ``d``. Looking up further out than ``θ_c``, the
eye's line meets the surface beyond the critical angle and is reflected
wholly (total internal reflection): the surface is a mirror, and shows the
bottom ``(d + H)·tan θ`` out, ``H`` the pool's depth.

**What the window looks like.** A sky squeezed into 97° is a fish-eye: near the
middle little changes, but the lowest 10° of the sky lie within about one
degree of the rim. The rim is dark: light from near the horizon meets the
surface grazing, and Fresnel's formulas reflect most of it (all of it at the
horizon); straight down, only ``((n − 1)/(n + 1))²``, 2 % for water. And it is
coloured: water bends blue a little more than red, so blue's window is a
little narrower, and the rim's outermost edge is red's alone.

**The model.** Closed forms, no time: Snell's law for where a point of the sky
is seen, Fresnel's formulas for the unpolarised light it lets through, the
mirror's reflection for what lies beyond the rim, and Cauchy's two terms for
the index by colour, ``n(λ) = n_D + B·(1/λ² − 1/λ_D²)`` through the index at the
sodium line, ``λ_D``. Water 1.333 with ``B`` = 3140 nm² (Daimon and Masumura's
measured water within a third of a per cent at the window's rim), glass 1.52
with crown glass BK7's 4200 nm², diamond 2.417 with 13 465 nm² (its 0.044
between Fraunhofer's B and G lines).

**What it leaves out.** Waves: a ruffled surface breaks the window up; here it
is perfectly flat. The sky's own brightness and colour (here every part of it
is as bright, and white); the water's own blue and the light it scatters,
which veils the window in murky water; the eye's own size and the mask's glass
(a diver's mask puts air in front of the eye); the bottom's light, partly
reflected inside the window too; the sun's glitter.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sodium line, where a material's index is stated, nm.
SODIUM_NM = 589.3
#: Red and blue for the rim's colours: Fraunhofer's C and F lines, nm.
RED_NM = 656.3
BLUE_NM = 486.1
#: The lowest band of the sky the page says is squeezed to the rim, degrees above the horizon.
LOW_SKY_DEG = 10.0
#: The materials the page offers: the index at the sodium line, and Cauchy's
#: ``B``, nm². Water: Daimon and Masumura's dispersion through 1.333; glass:
#: window glass's 1.52 with crown glass BK7's ``B``; diamond: 2.417, its
#: ``B`` from its spread of 0.044 between Fraunhofer's B and G lines.
MATERIALS: dict[str, dict[str, float]] = {
    "water": {"index": 1.333, "dispersion_nm2": 3140.0},
    "glass": {"index": 1.52, "dispersion_nm2": 4200.0},
    "diamond": {"index": 2.417, "dispersion_nm2": 13465.0},
}
#: The eye keeps at least this far from the surface and from the bottom, m.
EYE_GAP_M = 0.1


@dataclass(frozen=True)
class Pool:
    #: ``d``: the eye's depth below the surface.
    eye_m: float = 2.0
    #: ``H``: the pool's depth, the bottom's below the surface.
    bottom_m: float = 4.0
    #: The liquid's index at the sodium line.
    index: float = 1.333
    #: Cauchy's ``B``: how much the index rises towards blue.
    dispersion_nm2: float = 3140.0

    def __post_init__(self) -> None:
        if not 0.5 <= self.bottom_m <= 10.0:
            raise ValueError("the pool is 0.5 to 10 m deep")
        if not EYE_GAP_M <= self.eye_m <= self.bottom_m - EYE_GAP_M:
            raise ValueError("the eye is under water, at least 10 cm above the bottom")
        if not 1.1 <= self.index <= 2.5:
            raise ValueError("the index is 1.1 to 2.5")
        if not 0.0 <= self.dispersion_nm2 <= 20000.0:
            raise ValueError("the dispersion is 0 to 20 000 nm²")


def critical_deg(n: float) -> float:
    """``θ_c = arcsin(1/n)``: where the horizon is seen, from the vertical."""
    return math.degrees(math.asin(1 / n))


def index_at(pool: Pool, nm: float) -> float:
    """The index for light of ``nm``: Cauchy's two terms through the sodium line."""
    return pool.index + pool.dispersion_nm2 * (1 / (nm * nm) - 1 / (SODIUM_NM * SODIUM_NM))


def seen_deg(n: float, elevation_deg: float) -> float:
    """Where a point of the sky ``elevation_deg`` above the horizon is seen,
    from the vertical: ``sin θ = sin α / n``, ``α = 90° − elevation``."""
    if not 0 <= elevation_deg <= 90:
        raise ValueError("the sky is 0° to 90° above the horizon")
    return math.degrees(math.asin(math.cos(math.radians(elevation_deg)) / n))


def elevation_deg(n: float, seen: float) -> float | None:
    """The sky's elevation seen ``seen`` degrees from the vertical; None beyond
    the critical angle, where the surface is a mirror."""
    if not 0 <= seen <= 90:
        raise ValueError("the eye looks 0° to 90° from the vertical")
    s = n * math.sin(math.radians(seen))
    if s >= 1:
        return None
    return 90.0 - math.degrees(math.asin(s))


def transmitted(n: float, elevation: float) -> float:
    """The share of the unpolarised light from ``elevation`` above the horizon
    that goes into the water: ``1 − (R_s + R_p)/2`` by Fresnel's formulas, the
    light meeting the surface ``90° − elevation`` from the vertical. Nothing at
    the horizon, where it only grazes."""
    if not 0 <= elevation <= 90:
        raise ValueError("the sky is 0° to 90° above the horizon")
    cos_i = math.sin(math.radians(elevation))
    sin_i = math.cos(math.radians(elevation))
    cos_t = math.sqrt(1 - (sin_i / n) ** 2)
    rs = (cos_i - n * cos_t) / (cos_i + n * cos_t)
    rp = (cos_t - n * cos_i) / (cos_t + n * cos_i)
    return 1 - 0.5 * (rs * rs + rp * rp)


def through(pool: Pool, nm: float, seen: float) -> float:
    """The share of the sky's light of ``nm`` that reaches the eye looking
    ``seen`` degrees from the vertical: 0 beyond this colour's own rim, where
    the surface reflects all of it."""
    n = index_at(pool, nm)
    up = elevation_deg(n, seen)
    return 0.0 if up is None else transmitted(n, up)


def radius_m(pool: Pool) -> float:
    """The window on the surface: ``r = d·tan θ_c``."""
    return pool.eye_m * math.tan(math.asin(1 / pool.index))


def surface_x_m(pool: Pool, seen: float) -> float:
    """Where the eye's line ``seen`` degrees from the vertical meets the surface, out from above the eye."""
    return pool.eye_m * math.tan(math.radians(seen))


@dataclass(frozen=True)
class Sight:
    """What the eye sees looking ``seen_deg`` from the vertical."""

    seen_deg: float
    #: "sky" inside the window, "mirror" beyond its rim.
    kind: str
    #: The sky's elevation above the horizon, inside the window.
    elevation_deg: float | None
    #: Where the line meets the surface, out from above the eye.
    surface_m: float
    #: Beyond the rim: where the reflected line meets the bottom, ``(d + H)·tan θ``.
    bottom_m: float | None
    #: The share of the light let through (the sky) or reflected (the mirror, all of it).
    light: float


def looking(pool: Pool, seen: float) -> Sight:
    """The eye's line ``seen`` degrees from the vertical, at the sodium line's index."""
    if not 0 <= seen < 90:
        raise ValueError("the eye looks 0° to under 90° from the vertical")
    up = elevation_deg(pool.index, seen)
    surface = surface_x_m(pool, seen)
    if up is None:
        bottom = (pool.eye_m + pool.bottom_m) * math.tan(math.radians(seen))
        return Sight(seen_deg=seen, kind="mirror", elevation_deg=None, surface_m=surface, bottom_m=bottom, light=1.0)
    return Sight(
        seen_deg=seen,
        kind="sky",
        elevation_deg=up,
        surface_m=surface,
        bottom_m=None,
        light=transmitted(pool.index, up),
    )


@dataclass(frozen=True)
class WindowFigures:
    critical_deg: float
    #: The window's angle across, ``2θ_c``.
    across_deg: float
    radius_m: float
    diameter_m: float
    #: ``r/d``: how much wider than deep.
    per_depth: float
    #: The share reflected straight up, at the window's middle.
    straight_up: float
    #: How far from the rim the sky ``LOW_SKY_DEG`` above the horizon is seen.
    low_sky_deg: float
    #: The nearest bottom the mirror shows, out from below the eye: ``(d + H)·tan θ_c``.
    mirror_from_m: float
    #: The rim for red and for blue, and the fringe between them.
    red_rim_deg: float
    blue_rim_deg: float
    fringe_deg: float


def figures(pool: Pool) -> WindowFigures:
    rim = critical_deg(pool.index)
    radius = radius_m(pool)
    red = critical_deg(index_at(pool, RED_NM))
    blue = critical_deg(index_at(pool, BLUE_NM))
    return WindowFigures(
        critical_deg=rim,
        across_deg=2 * rim,
        radius_m=radius,
        diameter_m=2 * radius,
        per_depth=radius / pool.eye_m,
        straight_up=1 - transmitted(pool.index, 90.0),
        low_sky_deg=rim - seen_deg(pool.index, LOW_SKY_DEG),
        mirror_from_m=(pool.eye_m + pool.bottom_m) * math.tan(math.radians(rim)),
        red_rim_deg=red,
        blue_rim_deg=blue,
        fringe_deg=red - blue,
    )
