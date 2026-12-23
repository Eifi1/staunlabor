"""How big is the earth? (the page ``eratosthenes``): two upright sticks at two
places on a north–south line, their shadows at noon, and the earth's girth from
the angle between them; a third stick that tells a ball from a disc.

Eratosthenes' account is lost; what is left is Cleomedes' (*On the orbits of the
heavenly bodies*, I 10, in T. L. Heath's translation of 1932, quoted by Roger
Pearse, "Cleomedes: how big is the earth?"): Syene and Alexandria "lie under the
same meridian circle", "the distance between the two cities is 5,000 stades",
and "the rays sent down from different parts of the sun on different parts of the
earth are parallel". At noon of the summer solstice the pointers in Syene throw
no shadow; in Alexandria the shadow's arc is "one-fiftieth of its proper circle",
so the earth is fifty times 5000 stades round, 250,000.

**The shadows** (:func:`zenith_deg`). At noon the sun stands ``z = φ − δ`` from
straight up (Wikipedia, "Solar zenith angle": "at solar noon, θs = Φ − δ"), ``φ``
the place's latitude, ``δ`` the latitude over which the sun stands straight
overhead that day. An upright stick of length ``ℓ``, here one metre, throws a
shadow ``s = ℓ·tan z``; northwards positive, southwards negative.

**The girth** (:func:`girth_m`). The sticks' uprights meet at the earth's
centre; the rays being parallel, the angle there is the difference of the two
shadow angles, ``Δz = z₂ − z₁``, whatever the day: ``δ`` drops out. The ground
between them is ``D`` long, so ``U = D·360°/Δz``.

**The ground** (:func:`meridian_m`). The shadows come from the real latitudes,
so the ground must too: the arc of a meridian on the WGS 84 ellipsoid, ``m(φ₂) −
m(φ₁)`` with ``m(φ) = a(1 − e²)·∫₀^φ (1 − e²·sin²φ)^(−3/2) dφ`` (Wikipedia,
"Meridian arc"), ``a`` = 6,378,137 m, ``f = 1/298.257223563`` ("World Geodetic
System"), by Simpson's rule in 200 steps. A degree is therefore a little longer
near the pole, and the girth that comes out is not exactly the one put in: from
Syene and Alexandria 39,893 km, from Lugano and Hamburg 40,041 km, the whole
meridian being 40,007.863 km.

**What is measured** (``measure``). ``north``: the way due north, which is right.
``direct``: the way from place to place, the great circle on a sphere of the
meridian's mean radius (Wikipedia, "Great-circle distance"), too long where the
places are not on one meridian. ``stadia``: Eratosthenes' 5000 stadia, of a
length nobody knows today: "between 150 and 210 m" (Wikipedia, "Stadion (unit)").
Each stick is read at its own noon, 4 minutes later for every degree further west.

**The reading** (:func:`girth_range_m`). Each shadow's end is read to within
``e``: the girth lies between the ones with one shadow ``e`` too long and the
other ``e`` too short, and the other way round. The sun is a disc of
``2·asin(R_sun/au)`` = 0.533°, so the shadow's end is blurred over
:func:`blur_m`, some 9 mm for a stick of a metre, and reading it to 5 mm is good
work.

**The disc** (:func:`disc_sun_m`). On a flat earth under a near sun at the height
``H`` the same two shadows appear if ``tan z₂ − tan z₁ = D/H``: any two shadows
give some height, some 6300 km from Syene and Alexandria. A third stick decides:
on the disc its shadow is ``tan z₁ + D₁₃/H``, along a straight line, on the ball
``tan(φ₃ − δ)``. Derived; that a near sun over flat ground does as well is in the
European eTwinning project "Eratosthenes 2024", and in Wikipedia's "Flat Earth"
(the Huainanzi reckoned the sun's height so, in the 2nd century BC).

**What the reading can explain** (:func:`disc_slack_m`). The disc's third shadow is
drawn out from two shadows that are read no better than the third: ``s₃ = (1 − a)·s₁ +
a·s₂`` with ``a = D₁₃/D``. So a disc fits all three as long as the two third shadows
differ by no more than ``e·(1 + |a| + |1 − a|)``, and only beyond that is it refuted
(derived). In Hamburg 49 mm stand against 42 at 5 mm of error, in St Petersburg 95
against 51: the page starts with the third stick there.

**The rays are not quite parallel** (:func:`ray_spread_deg`). Seen from the
ground the sun, one astronomical unit off, stands further from straight up than
from the earth's centre, by ``atan(R·sin z/(au − R·cos z))``, 8.8″ at most;
between Syene and Alexandria this adds 1.1″ and takes 1.7 km off the girth. The
page's shadows leave it out.

**The page's start.** Syene (Aswan, 24.0889° N) and Alexandria (31.1975° N, 3.0°
further west), Wikipedia's coordinates, on the summer solstice of 240 BC: the
axis's tilt, 23.44° now and shrinking by 46.8″ a century ("Axial tilt"), was
23.73° then, so the sun stood straight over 23.73° N and a metre's stick in
Syene did throw a shadow, of 6 mm. The third stick stands as far north as St Petersburg
(59°56′15″ N), whose 30.3° E are nearly Alexandria's.

**What it leaves out.** The air, which bends the light and lifts a low sun; the
hills; sticks that lean; an error in the ground's length; the difference between
the plumb line and the ellipsoid's upright; the sun's drift in ``δ`` between the
two noons (at the solstice next to nothing).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The WGS 84 ellipsoid: its equator's radius, m, and flattening.
AXIS_M = 6_378_137.0
FLATTENING = 1 / 298.257223563
#: Its eccentricity squared, ``f·(2 − f)``.
ECC2 = FLATTENING * (2 - FLATTENING)
#: The steps of Simpson's rule along a meridian; even.
ARC_STEPS = 200
#: The mean distance to the sun and the sun's radius, m.
AU_M = 149_597_870_700.0
SUN_RADIUS_M = 695_700_000.0

#: The sticks' length, m.
STICK_M = 1.0
#: Eratosthenes' distance, in stadia.
STADIA = 5000.0
#: The earth turns a degree in four minutes.
NOON_MIN_DEG = 4.0

#: How the ground between the sticks is measured.
MEASURES = ("north", "direct", "stadia")

#: The furthest a stick stands from the equator, the sun's furthest, and the
#: least distance between the two sticks, degrees; the furthest east or west.
MOST_LAT_DEG = 65.0
MOST_SUN_DEG = 24.0
LEAST_APART_DEG = 1.0
MOST_EAST_DEG = 60.0
#: The worst reading, mm.
MOST_ERROR_MM = 50.0
#: Two shadows closer than this are the same one, rounded, m.
SAME_M = 1e-9


@dataclass(frozen=True)
class Trial:
    """Two sticks and a third, the day's sun, and how the ground is measured."""

    #: φ₁, φ₂: the southern and the northern stick, degrees north.
    south_deg: float = 24.0889
    north_deg: float = 31.1975
    #: How far the northern stick stands east of the southern one, degrees.
    east_deg: float = -3.0
    #: φ₃: the third stick, on the southern one's meridian.
    third_deg: float = 59.9375
    #: δ: where the sun stands straight overhead at noon.
    sun_deg: float = 23.73
    #: e: how well a shadow is read, mm either way.
    error_mm: float = 5.0
    measure: str = "north"
    #: How long a stadion is taken to be, m.
    stadion_m: float = 185.0

    def __post_init__(self) -> None:
        for lat in (self.south_deg, self.north_deg, self.third_deg):
            if not (math.isfinite(lat) and abs(lat) <= MOST_LAT_DEG):
                raise ValueError(f"a stick stands up to {MOST_LAT_DEG:g}° from the equator")
        if self.north_deg - self.south_deg < LEAST_APART_DEG:
            raise ValueError("the northern stick stands at least a degree north of the southern")
        if not (math.isfinite(self.east_deg) and abs(self.east_deg) <= MOST_EAST_DEG):
            raise ValueError(f"the sticks stand up to {MOST_EAST_DEG:g}° of longitude apart")
        if not (math.isfinite(self.sun_deg) and abs(self.sun_deg) <= MOST_SUN_DEG):
            raise ValueError(f"the sun stands overhead up to {MOST_SUN_DEG:g}° from the equator")
        if not (math.isfinite(self.error_mm) and 0 <= self.error_mm <= MOST_ERROR_MM):
            raise ValueError(f"a shadow is read to within naught to {MOST_ERROR_MM:g} mm")
        if self.measure not in MEASURES:
            raise ValueError(f"the ground is measured as one of {', '.join(MEASURES)}")
        if not (math.isfinite(self.stadion_m) and 150 <= self.stadion_m <= 210):
            raise ValueError("a stadion was 150 to 210 m long")


def zenith_deg(lat_deg: float, sun_deg: float) -> float:
    """``z = φ − δ``: how far from straight up the noon sun stands, positive to the south."""
    return lat_deg - sun_deg


def shadow_m(z_deg: float) -> float:
    """``s = ℓ·tan z``: the shadow of an upright stick on level ground, northwards positive."""
    return STICK_M * math.tan(math.radians(z_deg))


def angle_deg(shadow: float) -> float:
    """``z = atan(s/ℓ)``: the sun's angle read back from a shadow."""
    return math.degrees(math.atan(shadow / STICK_M))


def meridian_m(from_deg: float, to_deg: float) -> float:
    """The ground due north from one latitude to another on the WGS 84 ellipsoid,
    m: ``∫ a(1 − e²)·(1 − e²·sin²φ)^(−3/2) dφ`` by Simpson's rule; southwards negative."""
    start = math.radians(from_deg)
    step = (math.radians(to_deg) - start) / ARC_STEPS
    total = 0.0
    for i in range(ARC_STEPS + 1):
        weight = 1 if i in (0, ARC_STEPS) else 4 if i % 2 else 2
        total += weight * (1 - ECC2 * math.sin(start + i * step) ** 2) ** -1.5
    return AXIS_M * (1 - ECC2) * total * step / 3


#: The whole meridian, 40,007.863 km, and the radius of a circle as long.
MERIDIAN_M = 4 * meridian_m(0.0, 90.0)
RADIUS_M = MERIDIAN_M / (2 * math.pi)


def direct_m(t: Trial) -> float:
    """The way from stick to stick, m: the great circle on a sphere of the
    meridian's mean radius, by the arctangent form that holds near and far."""
    a, b, east = math.radians(t.south_deg), math.radians(t.north_deg), math.radians(t.east_deg)
    across = math.cos(b) * math.sin(east)
    along = math.cos(a) * math.sin(b) - math.sin(a) * math.cos(b) * math.cos(east)
    level = math.sin(a) * math.sin(b) + math.cos(a) * math.cos(b) * math.cos(east)
    return RADIUS_M * math.atan2(math.sqrt(across * across + along * along), level)


def ground_m(t: Trial) -> float:
    """``D``: the ground between the sticks as it is measured."""
    if t.measure == "stadia":
        return STADIA * t.stadion_m
    return direct_m(t) if t.measure == "direct" else meridian_m(t.south_deg, t.north_deg)


def girth_m(ground: float, apart_deg: float) -> float:
    """``U = D·360°/Δz``: the whole circle from a piece of it and its angle."""
    if not (math.isfinite(ground) and ground > 0 and 0 < apart_deg <= 360):
        raise ValueError("the ground and its angle are above naught")
    return ground * 360 / apart_deg


def girth_range_m(t: Trial) -> tuple[float, float | None]:
    """The least and the most the girth comes out with each shadow read up to
    ``e`` wrong; no most where the two could be read as the same angle."""
    e = t.error_mm / 1000
    s1, s2 = (shadow_m(zenith_deg(lat, t.sun_deg)) for lat in (t.south_deg, t.north_deg))
    wide = angle_deg(s2 + e) - angle_deg(s1 - e)
    narrow = angle_deg(s2 - e) - angle_deg(s1 + e)
    ground = ground_m(t)
    return girth_m(ground, wide), girth_m(ground, narrow) if narrow > 0 else None


def blur_m(z_deg: float) -> float:
    """How wide the shadow's end is blurred, m: from where the sun's upper edge is
    hidden to where its lower edge is."""
    half = math.degrees(math.asin(SUN_RADIUS_M / AU_M))
    return shadow_m(abs(z_deg) + half) - shadow_m(abs(z_deg) - half)


def disc_sun_m(t: Trial) -> float:
    """``H = D·ℓ/(s₂ − s₁)``: how high a near sun must stand over a flat earth to
    throw the same two shadows, the sticks as far apart as the way due north."""
    s1, s2 = (shadow_m(zenith_deg(lat, t.sun_deg)) for lat in (t.south_deg, t.north_deg))
    return meridian_m(t.south_deg, t.north_deg) * STICK_M / (s2 - s1)


def disc_shadow_m(t: Trial, lat_deg: float) -> float:
    """``s = s₁ + ℓ·D₁₃/H``: the shadow the disc expects of a stick as far north
    of the first as ``lat_deg`` lies."""
    s1 = shadow_m(zenith_deg(t.south_deg, t.sun_deg))
    return s1 + STICK_M * meridian_m(t.south_deg, lat_deg) / disc_sun_m(t)


def disc_slack_m(t: Trial) -> float:
    """``e·(1 + |a| + |1 − a|)``, ``a = D₁₃/D``: how far apart the third shadow and the
    disc's can lie by wrong readings alone, all three wrong the worst way."""
    a = meridian_m(t.south_deg, t.third_deg) / meridian_m(t.south_deg, t.north_deg)
    return t.error_mm / 1000 * (1 + abs(a) + abs(1 - a))


def ray_spread_deg(t: Trial) -> float:
    """How much the angle between the two shadows grows because the sun is not
    endlessly far: the difference of ``atan(R·sin z/(au − R·cos z))``."""

    def lift(lat: float) -> float:
        z = math.radians(zenith_deg(lat, t.sun_deg))
        return math.degrees(math.atan(RADIUS_M * math.sin(z) / (AU_M - RADIUS_M * math.cos(z))))

    return lift(t.north_deg) - lift(t.south_deg)


@dataclass(frozen=True)
class EratosthenesFigures:
    #: The three shadows, m, and the sun's angle from straight up, degrees: southern, northern, third.
    south_shadow_m: float
    north_shadow_m: float
    third_shadow_m: float
    south_z_deg: float
    north_z_deg: float
    third_z_deg: float
    #: Δz, and how many times it goes into the circle.
    apart_deg: float
    parts: float
    #: D as measured, due north, and from place to place.
    ground_m: float
    north_m: float
    direct_m: float
    #: U, its least and most by the reading, and its share over the true meridian's.
    girth_m: float
    girth_low_m: float
    girth_high_m: float | None
    off: float
    meridian_m: float
    #: The northern stick's noon after the southern one's, minutes.
    noon_later_min: float
    #: How wide the northern shadow's end is blurred.
    blur_m: float
    #: The disc: its sun's height, and the third shadow it expects.
    disc_sun_m: float
    disc_third_m: float
    #: How much of the difference wrong readings explain, and whether it is more than that.
    disc_slack_m: float
    disc_fails: bool
    #: How much further apart the shadows' angles are for the sun's real distance.
    ray_spread_deg: float


def figures(t: Trial) -> EratosthenesFigures:
    """The page's numbers for one trial."""
    south, north, third = (zenith_deg(lat, t.sun_deg) for lat in (t.south_deg, t.north_deg, t.third_deg))
    # Read back from the shadows, as the visitor does; the latitudes are not known to him.
    apart = angle_deg(shadow_m(north)) - angle_deg(shadow_m(south))
    ground = ground_m(t)
    girth = girth_m(ground, apart)
    low, high = girth_range_m(t)
    disc_third, slack = disc_shadow_m(t, t.third_deg), disc_slack_m(t)
    return EratosthenesFigures(
        south_shadow_m=shadow_m(south),
        north_shadow_m=shadow_m(north),
        third_shadow_m=shadow_m(third),
        south_z_deg=south,
        north_z_deg=north,
        third_z_deg=third,
        apart_deg=apart,
        parts=360 / apart,
        ground_m=ground,
        north_m=meridian_m(t.south_deg, t.north_deg),
        direct_m=direct_m(t),
        girth_m=girth,
        girth_low_m=low,
        girth_high_m=high,
        off=girth / MERIDIAN_M - 1,
        meridian_m=MERIDIAN_M,
        # From naught down: on one meridian the noon is 0 later, not −0.
        noon_later_min=0.0 - NOON_MIN_DEG * t.east_deg,
        blur_m=blur_m(north),
        disc_sun_m=disc_sun_m(t),
        disc_third_m=disc_third,
        disc_slack_m=slack,
        disc_fails=abs(shadow_m(third) - disc_third) > slack + SAME_M,
        ray_spread_deg=ray_spread_deg(t),
    )
