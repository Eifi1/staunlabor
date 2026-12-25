"""Every sunset on the moon (the page ``redmoon``): the eclipsed moon is lit by sunlight the earth's air has bent into the
shadow, and that air has kept the blue.

The exhibit is a full moon crossing the earth's shadow. Without air the shadow's core, the umbra, would be black. The air
round the earth's edge bends sunlight inwards, by up to about 1.1°, and the moon's middle of the shadow lies only 0.95°
in, so light reaches all of it. How red it is depends on how much air it came through.

**One ray** (:func:`bend_rad`, :func:`air_masses`). An air whose density falls as ``e^{−h/H}`` bends a ray that passes at
the height ``h`` by ``δ = (n₀ − 1)·√(2πR/H)·e^{−h/H}`` (Baum and Code 1953; written out, with ``n₀ − 1`` = 2.8·10⁻⁴,
``H`` = 8 km and 1.14° at the ground, in García Muñoz and others, *Glancing views of the Earth*, arXiv:1206.4344). The same ray
crosses ``m = √(2πR/H)·e^{−h/H}`` times the air straight overhead. So ``m = δ/(n₀ − 1)`` (derived): how far a ray is
bent says how much air it has crossed, whatever its height.

**Where it lands** (:func:`lands_rad`). A ray from the sun's middle past the edge at ``h`` arrives at the moon's distance
``D`` at the angle ``a = (R + h)·(1/D + 1/D_s) − δ(h)`` from the shadow's axis, as seen from the earth; below naught it
has crossed the axis. The sun is a disc of angular radius ``s``, so a point ``η`` from the axis sees, along the earth's edge
at the angle ``φ`` and the height ``h``, a piece of the sun where ``a² − 2aη·cos φ + η² < s²``.

**How much light** (:func:`light_at`). Bending changes the size of the sun's picture, never its brightness. So a point's
light, as a share of the full sun's, is the solid angle of what it sees over that of the sun's disc, each piece dimmed by
its way: ``E(λ)/E₀ = [∫ T(λ, h)·2φ₀(h)·(R + h)/D² dh]/(π s²)``, ``φ₀`` the half of the edge's angle that shows the sun. The
"focusing" and the thinning of the rays that Mallama's *Lunar Eclipse Phenomena* (arXiv:2112.08966) treats one by one are
in that solid angle. Above 80 km the sun is taken as seen past the edge undimmed.

**What the way takes** (:func:`through`). ``T = e^{−m·(τ_R(λ) + τ_h(λ)) − w·τ₃(λ) − v·τ_d}``: the air's scattering, 0.097
straight up at 550 nm and as ``1/λ⁴`` (``sky``); a thin haze, 0.05 at 550 nm and as ``1/λ^1.2`` (the exponent García Muñoz
and others take for the background's), thinning with height as the air does. The haze's 0.05 is chosen: with it 90 % of the
red and 75 % of the blue come straight down, where Mallama gives 90 % and 73 % as typical. Then ozone, ``sky``'s measured cross-sections and 300 Dobson units, spread evenly from
15 to 35 km, crossed ``w`` times; and a volcano's dust, the same for every colour, spread evenly from 15 to 25 km.
Clouds up to a chosen height block the edge below it, all round the earth.

**The moon** (:func:`offset_rad`) crosses in a straight line at ``360°`` in a synodic month of 29.53 days.

**What it leaves out.** Light that the air and its dust scatter towards the moon (García Muñoz and Pallé 2011 estimate up to
10⁻⁷ to 10⁻⁶ of the sun's, more than the blue bent into the shadow's middle here); clouds in patches; haze that hugs the ground; the
real air's temperature, so its bending near the ground; the spread of colours by bending; the sun's darker edge; the
earth's flattening; the moon's own light and dark plains; the changing distances. The dust's grey is an assumption.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments import sky
from staunlabor.domain.experiments.colour import WAVELENGTHS_NM, lamp

#: The earth's and the moon's radius, the mean distances of the moon and the sun, the sun's radius, km.
EARTH_KM = 6371.0
MOON_KM = 1737.4
MOON_AWAY_KM = 384_400.0
SUN_AWAY_KM = 149_597_870.7
SUN_KM = 695_700.0
#: The air's scale height, km, and how much more than 1 its refractive index is at the ground.
SCALE_KM = 8.0
REFRACTIVITY = 2.8e-4
#: The haze straight up at 550 nm (chosen, see above) and how it falls with the wavelength.
HAZE = 0.05
HAZE_POWER = 1.2
#: Above this the air is left out, km.
TOP_KM = 80.0
#: Between these heights the ozone and a volcano's dust are spread evenly, km.
OZONE_KM = (15.0, 35.0)
DUST_KM = (15.0, 25.0)
#: From one full moon to the next, days.
MONTH_D = 29.530589
#: Where the profile across the shadow is worked out, minutes of arc from its axis: every one of them, to 90.
PROFILE_ARCMIN = tuple(range(91))
#: The pieces a point's light, one place of the ring and the moon's disc are summed from.
STEPS = 120
RING_STEPS = 60
DISC_STEPS = 60

ARCMIN = math.pi / 180 / 60
#: The sun's and the moon's angular radius, seen from the earth.
SUN_RAD = SUN_KM / SUN_AWAY_KM
MOON_RAD = MOON_KM / MOON_AWAY_KM

_SUNLIGHT = lamp(sky.SUN_K)
_AIR = [sky.scattering(sky.AIR_DEPTH, nm) + HAZE * (sky.REFERENCE_NM / nm) ** HAZE_POWER for nm in WAVELENGTHS_NM]
_OZONE = sky.ozone_depth()


@dataclass(frozen=True)
class Air:
    """The earth's air: there or not, a volcano's dust and the clouds."""

    #: Without it there is neither dust nor cloud.
    there: bool = True
    #: The dust's optical depth straight up.
    dust: float = 0.0
    #: The clouds reach this high all round the earth, km.
    cloud_km: float = 0.0

    def __post_init__(self) -> None:
        if not 0 <= self.dust <= 0.5:
            raise ValueError("the dust's optical depth is naught to 0.5")
        if not 0 <= self.cloud_km <= 15:
            raise ValueError("the clouds reach from the ground to 15 km at most")


@dataclass(frozen=True)
class Eclipse(Air):
    """An eclipse: the air, how close the moon passes to the shadow's axis, and the time."""

    #: The least distance of the moon's middle from the shadow's axis, minutes of arc.
    miss_arcmin: float = 12.0
    #: Hours from the middle of the eclipse.
    hours: float = 0.0

    def __post_init__(self) -> None:
        super().__post_init__()
        if not 0 <= self.miss_arcmin <= 90:
            raise ValueError("the moon passes 0 to 90 minutes of arc from the axis")
        if not -4 <= self.hours <= 4:
            raise ValueError("the time is within four hours of the middle")


def _height(h_km: float) -> None:
    if not 0 <= h_km <= TOP_KM:
        raise ValueError(f"a ray passes between the ground and {TOP_KM:g} km")


def air_masses(h_km: float) -> float:
    """``m = √(2πR/H)·e^{−h/H}``: how many times the air straight overhead a ray crosses that passes at ``h_km``."""
    _height(h_km)
    return math.sqrt(2 * math.pi * EARTH_KM / SCALE_KM) * math.exp(-h_km / SCALE_KM)


def bend_rad(h_km: float) -> float:
    """``δ = (n₀ − 1)·m``: how far that ray is bent towards the earth."""
    return REFRACTIVITY * air_masses(h_km)


def lands_rad(h_km: float, there: bool) -> float:
    """``a = (R + h)·(1/D + 1/D_s) − δ(h)``: how far from the shadow's axis a ray from the sun's middle arrives."""
    straight = (EARTH_KM + h_km) * (1 / MOON_AWAY_KM + 1 / SUN_AWAY_KM)
    return straight - bend_rad(h_km) if there else straight


def height_for(a_rad: float) -> float:
    """The height at which a ray from the sun's middle must pass to arrive ``a_rad`` from the axis, by halving; the
    ground or the top where none does."""
    low, high = 0.0, TOP_KM
    if lands_rad(low, True) >= a_rad:
        return low
    if lands_rad(high, True) <= a_rad:
        return high
    for _ in range(50):
        middle = (low + high) / 2
        if lands_rad(middle, True) < a_rad:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def layer_crossings(h_km: float, layer: tuple[float, float]) -> float:
    """How many times a layer's own thickness a ray crosses in it that passes at ``h_km``, taken as straight."""
    bottom, top = layer
    r = EARTH_KM + h_km

    def half(edge: float) -> float:
        return math.sqrt(max(0.0, (EARTH_KM + edge) ** 2 - r * r))

    return 2 * (half(top) - half(bottom)) / (top - bottom)


def through(air: Air, h_km: float) -> list[float]:
    """``T(λ, h)``: the share of each of ``WAVELENGTHS_NM`` that comes through at ``h_km``."""
    m = air_masses(h_km)
    w = layer_crossings(h_km, OZONE_KM)
    grey = layer_crossings(h_km, DUST_KM) * air.dust
    return [math.exp(-m * a - w * o - grey) for a, o in zip(_AIR, _OZONE, strict=True)]


def half_angle(ring: float, off: float, disc: float) -> float:
    """Half the angle of a circle of radius ``ring`` that lies inside a disc of radius ``disc`` whose middle is ``off``
    from the circle's: ``arccos((ring² + off² − disc²)/(2·ring·off))``."""
    if ring + off <= disc:
        return math.pi
    if abs(ring - off) >= disc:
        return 0.0
    return math.acos((ring * ring + off * off - disc * disc) / (2 * ring * off))


def free_share(eta_rad: float, edge_rad: float) -> float:
    """The share of the sun's disc, ``eta_rad`` off, that stands clear of a round edge of radius ``edge_rad``."""
    s = SUN_RAD
    if eta_rad >= edge_rad + s:
        return 1.0
    if eta_rad <= edge_rad - s:
        return 0.0
    # The lens the two circles share: each one's sector less its triangle.
    at_sun = half_angle(s, eta_rad, edge_rad)
    at_edge = half_angle(edge_rad, eta_rad, s)
    lens = s * s * (at_sun - math.sin(2 * at_sun) / 2) + edge_rad**2 * (at_edge - math.sin(2 * at_edge) / 2)
    return 1 - lens / (math.pi * s * s)


def light_at(air: Air, eta_rad: float) -> list[float]:
    """The light at a point ``eta_rad`` from the shadow's axis, each wavelength as a share of the full sun's."""
    if not 0 <= eta_rad <= math.pi / 60:
        raise ValueError("a place in the shadow is 0 to 3 degrees from its axis")
    if not air.there:
        return [free_share(eta_rad, lands_rad(0.0, False))] * len(WAVELENGTHS_NM)
    out = [free_share(eta_rad, lands_rad(TOP_KM, True))] * len(WAVELENGTHS_NM)
    low, high = air.cloud_km, height_for(eta_rad + SUN_RAD)
    if high <= low:
        return out
    step = (high - low) / STEPS
    for k in range(STEPS):
        h = low + (k + 0.5) * step
        half = half_angle(abs(lands_rad(h, True)), eta_rad, SUN_RAD)
        if half > 0:
            share = 2 * half * (EARTH_KM + h) * step / (MOON_AWAY_KM**2 * math.pi * SUN_RAD**2)
            out = [o + share * t for o, t in zip(out, through(air, h), strict=True)]
    return out


def ring_light(air: Air, eta_rad: float, phi: float) -> list[float]:
    """What the edge of the earth shows a point ``eta_rad`` from the axis at the angle ``phi`` from the sun's side:
    the air's glow summed over the height, each wavelength, as km of undimmed sun."""
    out = [0.0] * len(WAVELENGTHS_NM)
    low, high = air.cloud_km, height_for(eta_rad + SUN_RAD)
    if not air.there or high <= low:
        return out
    step = (high - low) / RING_STEPS
    for k in range(RING_STEPS):
        h = low + (k + 0.5) * step
        a = lands_rad(h, True)
        if a * a - 2 * a * eta_rad * math.cos(phi) + eta_rad**2 < SUN_RAD**2:
            out = [o + step * t for o, t in zip(out, through(air, h), strict=True)]
    return out


def bright(light: list[float]) -> float:
    """How bright the light looks (``Y``), as a share of full sunlight."""
    return sky.brightness(_SUNLIGHT, light)


def hue(light: list[float]) -> tuple[float, float, float]:
    """Its colour on the screen, as bright as the screen lets it be."""
    return sky.hue(_SUNLIGHT, light)


def at_nm(light: list[float], nm: float) -> float:
    """The light's share at one of ``WAVELENGTHS_NM``."""
    return light[WAVELENGTHS_NM.index(int(nm))]


@dataclass(frozen=True)
class Place:
    """One place in the shadow: how bright, its colour, and what is left of the red and the blue."""

    bright: float
    hue: tuple[float, float, float]
    red: float
    blue: float


def place(air: Air, eta_rad: float) -> Place:
    light = light_at(air, eta_rad)
    return Place(bright=bright(light), hue=hue(light), red=at_nm(light, sky.RED_NM), blue=at_nm(light, sky.BLUE_NM))


def profile(air: Air) -> list[Place]:
    """The shadow from its axis outwards, at ``PROFILE_ARCMIN``."""
    return [place(air, arcmin * ARCMIN) for arcmin in PROFILE_ARCMIN]


def moon_bright(shadow: list[Place], off_rad: float) -> float:
    """The whole moon's light as a share of the full moon's: the profile's brightness, straight between its places,
    averaged over the moon's disc with its middle ``off_rad`` from the axis."""
    low, high = max(0.0, off_rad - MOON_RAD), off_rad + MOON_RAD
    step = (high - low) / DISC_STEPS
    total = area = 0.0
    for k in range(DISC_STEPS):
        eta = low + (k + 0.5) * step
        piece = 2 * half_angle(eta, off_rad, MOON_RAD) * eta
        at = eta / ARCMIN
        n = int(at)
        here = 1.0
        if n + 1 < len(shadow):
            here = shadow[n].bright + (at - n) * (shadow[n + 1].bright - shadow[n].bright)
        total += piece * here
        area += piece
    return total / area


def umbra_rad() -> float:
    """The radius of the umbra, by the earth's edge alone: ``R·(1/D + 1/D_s) − s``."""
    return lands_rad(0.0, False) - SUN_RAD


def penumbra_rad() -> float:
    """The radius of the penumbra: ``R·(1/D + 1/D_s) + s``."""
    return lands_rad(0.0, False) + SUN_RAD


def speed_rad_h() -> float:
    """How fast the moon crosses the shadow: once round in a synodic month."""
    return 2 * math.pi / (MONTH_D * 24)


def offset_rad(eclipse: Eclipse) -> float:
    """How far the moon's middle is from the axis."""
    return math.hypot(eclipse.miss_arcmin * ARCMIN, speed_rad_h() * eclipse.hours)


def phase(off_rad: float) -> str:
    """Where the moon stands by the earth's edge alone: ``out``, ``penumbral``, ``partial`` or ``total``."""
    if off_rad >= penumbra_rad() + MOON_RAD:
        return "out"
    if off_rad >= umbra_rad() + MOON_RAD:
        return "penumbral"
    return "partial" if off_rad > umbra_rad() - MOON_RAD else "total"


def total_h(miss_arcmin: float) -> float:
    """How long the whole moon stays in the umbra, hours; naught where it never does."""
    reach = umbra_rad() - MOON_RAD
    miss = miss_arcmin * ARCMIN
    return 2 * math.sqrt(reach**2 - miss**2) / speed_rad_h() if miss < reach else 0.0


@dataclass(frozen=True)
class RedmoonFigures:
    #: The moon's middle from the axis, minutes of arc, and its phase.
    off_arcmin: float
    phase: str
    #: The light at the moon's middle.
    middle: Place
    #: The whole moon's brightness as a share of the full moon's.
    moon_bright: float
    #: The heights of the rays from the sun's nearest and furthest edge to the moon's middle, km.
    lowest_km: float
    highest_km: float
    #: The ray from the sun's middle: its height, km, its bend, minutes of arc, and the air it crosses.
    ray_km: float
    ray_arcmin: float
    ray_masses: float
    #: How long the eclipse is total, hours.
    total_h: float


def figures(eclipse: Eclipse) -> RedmoonFigures:
    off = offset_rad(eclipse)
    ray = height_for(off)
    return RedmoonFigures(
        off_arcmin=off / ARCMIN,
        phase=phase(off),
        middle=place(eclipse, off),
        moon_bright=moon_bright(profile(eclipse), off),
        lowest_km=height_for(off - SUN_RAD),
        highest_km=height_for(off + SUN_RAD),
        ray_km=ray,
        ray_arcmin=bend_rad(ray) / ARCMIN,
        ray_masses=air_masses(ray),
        total_h=total_h(eclipse.miss_arcmin),
    )
