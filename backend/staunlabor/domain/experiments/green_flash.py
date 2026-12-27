"""The green flash: the last bit of the setting sun, why it is green, and why one seldom sees it.

The air bends the sun's light, green a little more than red. So the sun stands in the sky once for every
colour, each image a few seconds of arc above the next redder one; the red one sets first, and for about a
second the green one is left. That strip is thinner than the eye can make out. A sea warmer than the air
stretches it: at the height where the upright image of the sun's edge meets its mirage, the strip is drawn
out several times. After Andrew T. Young's pages on green flashes (https://aty.sdsu.edu), read on 2026-12-26.

**The air** (:func:`_air`). The U.S. Standard Atmosphere's lowest layers: 288.15 K and 101 325 Pa at the sea,
6.5 K/km colder to 11 km, then as cold as there; its density by the barometric formula. Over warm water the air
is warmer by ``ΔT·e^(−z/d)``, ``d`` = 0.5 m (assumed: Young takes the meteorologists' profile, which has a sharper
foot); the pressure is left as it was. Its refractivity at 15 °C is Peck and Reeder's (1972), and in
proportion to the density elsewhere.

**The ray** (:func:`ray`). Followed back from the eye through round shells of air: height ``z`` and slope ``θ``
over the path ``s``, ``dz/ds = sin θ``, ``dθ/ds = cos θ/(R + z) − b``, with the bend ``b = −cos θ·n′/n``; what the bend
adds up to is the refraction. Runge and Kutta's fourth order; a step is a share of the height it is at, and
one step ends at 11 km, where the air's gradient has a kink. With it goes the haze the ray crosses, over that
straight up. The standard air lifts the sun on the horizon by 32.9′ to 33.0′.

**The images** (:class:`Sky`). A place in the sky ``a`` shows in the colour ``λ`` what stands at ``a − R_λ(a)`` above
the airless horizon. Computed at 600 and 500 nm; the other colours lie between and beyond in the measure of
their refractivity. The lowest true height still in view is where a colour's last light comes from: at the sea's
horizon in the plain air, and in the mirage somewhat above it, where the curve turns and a little of the sun
fills much of the picture.

**The time.** The sun's true height follows from the turning earth, 15″ a second, the latitude and the
season. The green is counted as Young counts it, from the setting of 600 nm: here to that of 500 nm.

**The light** (:func:`left_light`). The sun's (5778 K) through the air and the ozone at the horizon, as ``sky`` has
them, and through the haze, whose depth goes as ``1/λ``.

**What it leaves out.** The red light of the sky in front of the strip, which in all but very clear air covers the
green (Young); waves, which cut off the mirage's foot, and the air's flicker; the sun's darker edge; that the light
low down is weakened more than that above it; the eye, which a look at the sun makes less sensitive to red; every
other kind of flash (inversions: mock mirage, duct). Each colour's horizon is taken as the same, though they
differ by a hundredth of a minute of arc.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments import sky
from staunlabor.domain.experiments.colour import WAVELENGTHS_NM, lamp

#: The sliders' ends: latitude, how much warmer the sea is than the air, the eye above the sea, the haze's depth straight up.
LATITUDE_DEG = (0.0, 65.0)
WARM_K = (0.0, 2.0)
EYE_M = (2.0, 30.0)
HAZE = (0.0, 0.1)
#: The colours the green is counted between: the last of the red and the last of the green.
RED_NM = 600.0
GREEN_NM = 500.0
#: The earth's radius, and the standard atmosphere's lowest layers.
EARTH_M = 6_371_000.0
AIR_K = 288.15
LAPSE_K_M = 0.0065
WEIGHT_K_M = 9.80665 * 28.9644 / 8314.32
TROPOPAUSE_M = 11_000.0
#: Above this the air bends nothing any more.
TOP_M = 90_000.0
#: How deep the warm air over the sea is, and the haze: each falls to 1/e over it.
LAYER_M = 0.5
HAZE_M = 1000.0
#: The sun's radius in the sky, the tilt of the earth's axis, and the earth's turning against the sun.
SEMI_ARCMIN = 16.0
TILT_DEG = 23.44
TURN_ARCSEC_S = 15.0
#: A step's share of the height it is at, and the most it takes that height as.
FINENESS = 0.35
DEEPEST_M = 8000.0
#: The places computed above the sea's horizon, and how far apart.
PLACES = 81
APART_ARCMIN = 0.1
#: The page's run: the sun's upper edge above the place where 600 nm sets, from and to.
FROM_ARCMIN = 2.0
TO_ARCMIN = -0.4


@dataclass(frozen=True)
class Setup:
    latitude_deg: float = 47.0
    #: "equinox", or "solstice": the summer's, at which the sun sets most aslant.
    season: str = "equinox"
    #: How much warmer the sea is than the air.
    warm_k: float = 1.0
    eye_m: float = 4.0
    #: The haze's optical depth straight up, at 550 nm.
    haze: float = 0.02

    def __post_init__(self) -> None:
        for value, (low, high), says in (
            (self.latitude_deg, LATITUDE_DEG, "the latitude is 0 to 65 degrees"),
            (self.warm_k, WARM_K, "the sea is 0 to 2 K warmer than the air"),
            (self.eye_m, EYE_M, "the eye is 2 to 30 m above the sea"),
            (self.haze, HAZE, "the haze's depth is 0 to 0.1"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(says)
        if self.season not in ("equinox", "solstice"):
            raise ValueError("the season is equinox or solstice")


@dataclass(frozen=True)
class Ray:
    #: By how much the air has bent it, minutes of arc.
    refraction_arcmin: float
    #: The haze it crossed, over that straight up from the sea.
    haze_path: float


@dataclass(frozen=True)
class Sky:
    """The sky over the sea's horizon: the places' heights, and what stands there in red and green, all in minutes of arc."""

    apparent: tuple[float, ...]
    red: tuple[float, ...]
    green: tuple[float, ...]
    #: The lowest true height in view in either colour: where its last light comes from; and where the green's is seen.
    red_last: float
    green_last: float
    last_at: float
    haze_path: float


@dataclass(frozen=True)
class GreenflashFigures:
    #: How long the green is left, and by how much the green image stands above the red.
    green_s: float
    apart_arcsec: float
    #: How fast the sun sinks.
    sinks_arcsec_s: float
    #: The green strip as the red goes: its height, its width, and its middle above the sea's horizon.
    strip_arcmin: float
    width_arcmin: float
    above_sea_arcmin: float
    #: The sea's horizon below the level, and how far the last light stands above where the sun is.
    dip_arcmin: float
    lift_arcmin: float
    #: The brightness left as the red goes, over the whole sun's, and the haze's depth along the ray.
    share: float
    haze_depth: float
    #: The run's ends, seconds from the red's setting.
    from_s: float
    to_s: float


def refractivity(nm: float) -> float:
    """``n − 1`` of standard air (15 °C, 101 325 Pa), Peck and Reeder's formula."""
    s = (1000 / nm) ** 2
    return 8.06051e-5 + 2.480990e-2 / (132.274 - s) + 1.74557e-4 / (39.32957 - s)


def _air(z: float, warm_k: float, low: bool) -> tuple[float, float]:
    """The air's density at ``z`` over standard air's, and how it changes a metre up; ``low``: below 11 km."""
    kelvin = AIR_K - LAPSE_K_M * (z if low else TROPOPAUSE_M)
    pressure = (kelvin / AIR_K) ** (WEIGHT_K_M / LAPSE_K_M)
    if not low:
        pressure *= math.exp(-WEIGHT_K_M * (z - TROPOPAUSE_M) / kelvin)
    extra = warm_k * math.exp(-z / LAYER_M) if low else 0.0
    slope = (-LAPSE_K_M if low else 0.0) - extra / LAYER_M
    density = pressure * AIR_K / (kelvin + extra)
    return density, -density * (WEIGHT_K_M + slope) / (kelvin + extra)


def _rates(state: tuple[float, ...], warm_k: float, n: float, low: bool) -> tuple[float, float, float, float]:
    """Along the path, a metre on: the height, the slope, the bend and the haze."""
    z, up = state[0], state[1]
    density, change = _air(z, warm_k, low)
    bend = -math.cos(up) * n * change / (1 + n * density)
    return math.sin(up), math.cos(up) / (EARTH_M + z) - bend, bend, math.exp(-z / HAZE_M) / HAZE_M


def ray(apparent_arcmin: float, warm_k: float, eye_m: float, n: float) -> Ray | None:
    """The ray that comes to the eye from ``apparent_arcmin`` above the level, for a colour of refractivity ``n``;
    None where it meets the sea."""
    state = (eye_m, math.radians(apparent_arcmin / 60), 0.0, 0.0)
    while state[0] < TOP_M:
        z, up = state[0], math.sin(state[1])
        size = min(z + LAYER_M, DEEPEST_M)
        step = FINENESS * size / (abs(up) + math.sqrt(2 * size / EARTH_M))
        climb = 2 * (TROPOPAUSE_M - z)
        # A metre short is there: otherwise the last steps would never end.
        low = climb > 2
        if low and up > 0:
            step = min(step, climb / (up + math.sqrt(up * up + climb / EARTH_M)))
        k1 = _rates(state, warm_k, n, low)
        k2 = _rates(tuple(v + step / 2 * k for v, k in zip(state, k1, strict=True)), warm_k, n, low)
        k3 = _rates(tuple(v + step / 2 * k for v, k in zip(state, k2, strict=True)), warm_k, n, low)
        k4 = _rates(tuple(v + step * k for v, k in zip(state, k3, strict=True)), warm_k, n, low)
        state = tuple(
            v + step / 6 * (a + 2 * b + 2 * c + d) for v, a, b, c, d in zip(state, k1, k2, k3, k4, strict=True)
        )
        if state[0] < 0:
            return None
    return Ray(refraction_arcmin=math.degrees(state[2]) * 60, haze_path=state[3])


def _lowest(values: list[float]) -> tuple[float, float]:
    """The least of ``values`` and its place among them, by a parabola through it and its neighbours."""
    k = values.index(min(values))
    if k in (0, len(values) - 1):
        return values[k], float(k)
    left, right = values[k - 1] - values[k], values[k + 1] - values[k]
    off = (left - right) / (2 * (left + right))
    return values[k] - (left + right) / 2 * off * off, k + off


@lru_cache(maxsize=64)
def sky_over(warm_k: float, eye_m: float) -> Sky:
    """The sky from the sea's horizon up, in red and green."""
    red_n, green_n = refractivity(RED_NM), refractivity(GREEN_NM)
    low, high = -60.0, 0.0
    for _ in range(30):
        middle = (low + high) / 2
        meets = ray(middle, warm_k, eye_m, red_n) is None or ray(middle, warm_k, eye_m, green_n) is None
        low, high = (middle, high) if meets else (low, middle)
    apparent, red, green, paths = [], [], [], []
    for k in range(PLACES):
        a = high + k * APART_ARCMIN
        in_red, in_green = ray(a, warm_k, eye_m, red_n), ray(a, warm_k, eye_m, green_n)
        if in_red is None or in_green is None:
            raise ValueError("above the horizon a ray meets no sea")
        apparent.append(a)
        red.append(a - in_red.refraction_arcmin)
        green.append(a - in_green.refraction_arcmin)
        paths.append(in_green.haze_path)
    red_last = _lowest(red)[0]
    green_last, at = _lowest(green)
    return Sky(
        apparent=tuple(apparent),
        red=tuple(red),
        green=tuple(green),
        red_last=red_last,
        green_last=green_last,
        last_at=high + at * APART_ARCMIN,
        haze_path=paths[round(at)],
    )


def edge_of(view: Sky, nm: float) -> float:
    """Where the sun's upper edge is as the colour ``nm`` sets, minutes of arc over the red's setting: below it, so
    negative, for every colour bent more."""
    red_n = refractivity(RED_NM)
    share = (refractivity(nm) - red_n) / (refractivity(GREEN_NM) - red_n)
    return share * (view.green_last - view.red_last)


def seconds(s: Setup, view: Sky, edge_arcmin: float) -> float:
    """When the sun's upper edge is ``edge_arcmin`` over the place where 600 nm sets, in seconds after that."""
    return (_turned(s, view.red_last + edge_arcmin) - _turned(s, view.red_last)) * 3600 / TURN_ARCSEC_S


def _turned(s: Setup, edge_true_arcmin: float) -> float:
    """How far the earth has turned since the sun's noon as the sun's upper edge truly stands so high, degrees."""
    tilt = math.radians(TILT_DEG if s.season == "solstice" else 0.0)
    here, height = math.radians(s.latitude_deg), math.radians((edge_true_arcmin - SEMI_ARCMIN) / 60)
    cosine = (math.sin(height) - math.sin(here) * math.sin(tilt)) / (math.cos(here) * math.cos(tilt))
    return math.degrees(math.acos(cosine))


def _strip(view: Sky) -> float:
    """How high the green image still stands in the sky as the red one goes, minutes of arc: every place whose
    green lies below the red's last, straight between the places computed."""
    total = 0.0
    for a, b in zip(view.green, view.green[1:], strict=False):
        under_a, under_b = view.red_last - a, view.red_last - b
        if under_a > 0 and under_b > 0:
            total += APART_ARCMIN
        elif under_a > 0 or under_b > 0:
            total += APART_ARCMIN * max(under_a, under_b) / abs(under_a - under_b)
    return total


def left_light(haze_depth: float, longest_nm: float) -> list[float]:
    """The sun's light at the horizon that is no longer than ``longest_nm``, per wavelength, as a share of that above the air."""
    return [
        through * math.exp(-haze_depth * 550 / nm) if nm <= longest_nm else 0.0
        for nm, through in zip(WAVELENGTHS_NM, sky.sun_light(0.0), strict=True)
    ]


def figures(s: Setup) -> GreenflashFigures:
    """The page's numbers for ``s``."""
    view = sky_over(s.warm_k, s.eye_m)
    apart = view.red_last - view.green_last
    depth = s.haze * view.haze_path
    sun = lamp(sky.SUN_K)
    whole = sky.brightness(sun, left_light(depth, WAVELENGTHS_NM[-1]))
    # The slope of the sun's height over the turned angle, at the moment the red sets.
    near = 0.01
    return GreenflashFigures(
        green_s=seconds(s, view, edge_of(view, GREEN_NM)),
        apart_arcsec=apart * 60,
        sinks_arcsec_s=2 * near * 60 / (seconds(s, view, -near) - seconds(s, view, near)),
        strip_arcmin=_strip(view),
        width_arcmin=2 * math.sqrt(apart * (2 * SEMI_ARCMIN - apart)),
        above_sea_arcmin=view.last_at - view.apparent[0],
        dip_arcmin=-view.apparent[0],
        lift_arcmin=view.last_at - view.green_last,
        share=sky.brightness(sun, left_light(depth, RED_NM)) / whole,
        haze_depth=depth,
        from_s=seconds(s, view, FROM_ARCMIN),
        to_s=seconds(s, view, TO_ARCMIN),
    )
