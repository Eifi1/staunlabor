"""Ebb and flow: why the sea rises twice a day, and more at full and new moon.

The moon pulls the side of the earth that faces it a little harder than the
earth's middle, and the far side a little less. What the water feels is that
difference, the tidal force: away from the earth's middle on both sides, along
the line to the moon, and towards it across that line. So the water stands in
two bulges, under the moon and opposite it, and a place on the turning earth
passes through both: two high waters a day. The sun does the same, less than
half as strongly; at full and new moon the two pairs of bulges line up (spring
tide), at half moon they stand across each other (neap tide).

**The tidal acceleration** (:func:`tidal_pull`, :func:`axial_m_s2`). The pull
at a point of the earth's surface minus the pull at its middle,
``GM·((D − P)/|D − P|³ − D/d³)`` (English Wikipedia, "Tidal force": "the vector
difference between the gravitational force exerted by the Moon on the particle,
and the gravitational force that would be exerted on the particle if it were
located at the Earth's center of mass"); along the line to the body it is
``≈ 2·Δr·G·M/R³`` outwards on both sides, across it half that, inwards ("in
linear approximation"). The page draws the exact difference; its figures give
the linear one.

**The equilibrium tide** (:func:`bulge_m`, :func:`water_m`). Truncated after
its second term the tide-generating potential is ``V = (GM/R)·(ρ/R)²·P₂(cos ξ)``,
``P₂(z) = (3z² − 1)/2`` (Hendershott, *Introduction to ocean tides*, WHOI GFD
lecture 1, eq. 6); an ocean that follows it at once stands ``V/g`` high, with
``g = GM_E/a²``: ``η = (m/M)·(a⁴/r³)·P₂(cos ξ)``, under the moon
``h = a⁴m/(r³M)``, "35.8cm" (his eq. 3), and across it ``−h/2``. From low to
high water ``3h/2``, 54 cm for the moon, 25 cm for the sun (English Wikipedia,
"Tide", the theoretical 54 and 25 cm, 79 at spring tide and 29 at neap tide,
93 with both at their nearest). The moon and the sun are taken over the
equator, in its plane, and the place on the equator; the two bodies' tides add.

**The clock** (:func:`hour_angles`). The earth turns once against the equinox
in a sidereal day, 86 164.0905 s (English Wikipedia, "Sidereal time"); against
the equinox too, the moon goes round once in a tropical month, 27.321582252
days ("Lunar month"), the sun once in a tropical year, 365.24219 days
("Tropical year"). So the moon is overhead again after a lunar day,
``1/(1/t₁ − 1/t₂)`` (German Wikipedia, "Gezeiten", which takes the sidereal
month and gets "24,8411997 Stunden"), 24 h 50 min 28 s, its half the M₂ tide's
"12.4206012" hours ("Theory of tides"); the sun after 24 h; the moon's angle
from the sun grows once in a synodic month, 29.53 days. The clock starts at
the place's noon; the moon stands ``α`` east of the sun (0 at new moon, 180°
at full moon), so its hour angle is the sun's less ``α``.

**The range over half a day** (:func:`range_m`). Each body's tide is
``h·(1/4 + (3/4)·cos 2H)``; two cosines of almost the same speed add to one of
amplitude ``(3/4)·√(h_M² + h_S² + 2·h_M·h_S·cos 2α)``, so a half day's range is
``(3/2)·√(…)``: ``3(h_M + h_S)/2`` at spring tide, ``3(h_M − h_S)/2`` at neap
tide, twice a synodic month each (derived from the sum of the two tides).

**The high waters** (:func:`highs`). Where the height stops rising: its rate,
``−(3/2)·Σ h·ω·sin 2H``, is sampled every quarter hour and each change from
rising to falling bisected to the last bit; the time from one to the next is
half a lunar day for the moon alone, 12 h for the sun alone, and in between
for both, drawn towards the sun's near spring and neap tides.

**The exhibit's sky** (:class:`Sky`): the moon 60° east of the sun, two days
past new moon by its angle, both at their mean distances, 384 399 km
(English Wikipedia, "Lunar distance") and one astronomical unit. Bounds: the
moon from its nearest to its farthest, 356 352.93 to 406 719.97 km (Meeus, in
"Lunar distance"), the sun from 147.10 to 152.10 million km (perihelion and
aphelion, English Wikipedia, "Earth's orbit").

**What it leaves out.** The ocean's own motion: real water never catches up
with the bulges, and waves round the basins, shelves and bays (resonance) make
the real tide a coast's own; the Bay of Fundy's range averages about 16 m
("Bay of Fundy"), thirty times the moon's 54 cm, while enclosed seas barely
rise. The earth's own give (the solid earth tide) and the water's pull on
itself. The moon's and sun's declination: off the equator the two highs of a
day differ, and some coasts get one a day. The moon's elliptic path within a
day, and the lag of the real high water behind the moon.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The bodies' gravitational parameters ``GM``, m³/s² (English Wikipedia,
#: "Standard gravitational parameter").
GM_EARTH = 3.986004418e14
GM_MOON = 4.902800118e12
GM_SUN = 1.32712440042e20
#: The earth's mean radius, m ("Earth radius": "globally averaged value is 6371 km").
RADIUS_M = 6_371_000.0
#: Standard gravity, for the accelerations in g.
G_STANDARD = 9.80665
#: The mean distances: the lunar distance and the astronomical unit, km.
MOON_KM = 384_399.0
SUN_KM = 149_597_870.7
#: The moon's nearest and farthest (Meeus, 1500 BC to AD 8000), the sun's
#: perihelion and aphelion, km: the engine's bounds.
MOON_NEAREST_KM = 356_352.93
MOON_FARTHEST_KM = 406_719.97
SUN_NEAREST_KM = 147_100_000.0
SUN_FARTHEST_KM = 152_100_000.0
#: The sidereal day, h, the earth's turn against the equinox; the tropical
#: month and year, days, the moon's and the sun's round against it too. (The
#: sidereal month and year are measured against the stars: paired with the
#: sidereal day they made the lunar day 1.1·10⁻⁷ short of the M₂ tide's.)
SIDEREAL_DAY_H = 86_164.0905 / 3600
TROPICAL_MONTH_D = 27.321582252
TROPICAL_YEAR_D = 365.24219
#: The Bay of Fundy's range, "averaging about 16 m due to tidal resonance", m.
FUNDY_RANGE_M = 16.0
#: Which bodies pull.
BODIES = ("both", "moon", "sun")
#: How far apart the rate is sampled for the high waters, h; how many halvings.
SAMPLE_H = 0.25
HALVINGS = 60
#: The latest moment the engine reckons, h (114 years); the widest window of
#: high waters; how far ahead the figures look for the next two, more than a
#: lunar day.
MOST_H = 1_000_000.0
WIDEST_H = 1_000.0
AHEAD_H = 26.0
#: Within this many degrees of a syzygy or a quadrature the page names the tide.
NAMED_DEG = 10.0


@dataclass(frozen=True)
class Sky:
    #: α at the clock's start: the moon's angle east of the sun, seen from the
    #: earth; 0 at new moon, 180 at full moon.
    phase_deg: float = 60.0
    #: The moon's and the sun's distance from the earth's middle, km.
    moon_km: float = MOON_KM
    sun_km: float = SUN_KM
    #: Which pull: "both", "moon" alone or "sun" alone.
    bodies: str = "both"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.phase_deg) and 0 <= self.phase_deg <= 360):
            raise ValueError("the moon stands 0 to 360 degrees east of the sun")
        if not (math.isfinite(self.moon_km) and MOON_NEAREST_KM <= self.moon_km <= MOON_FARTHEST_KM):
            raise ValueError(f"the moon is {MOON_NEAREST_KM:g} to {MOON_FARTHEST_KM:g} km away")
        if not (math.isfinite(self.sun_km) and SUN_NEAREST_KM <= self.sun_km <= SUN_FARTHEST_KM):
            raise ValueError(f"the sun is {SUN_NEAREST_KM:g} to {SUN_FARTHEST_KM:g} km away")
        if self.bodies not in BODIES:
            raise ValueError("the pull is the moon's and the sun's, the moon's or the sun's")


def _moment(t_h: float) -> None:
    if not (math.isfinite(t_h) and 0 <= t_h <= MOST_H):
        raise ValueError(f"the clock runs from 0 to {MOST_H:g} hours")


def synodic_month_d() -> float:
    """``1/(1/t_m − 1/t_y)``: from new moon to new moon, days."""
    return 1 / (1 / TROPICAL_MONTH_D - 1 / TROPICAL_YEAR_D)


def lunar_day_h() -> float:
    """``1/(1/t₁ − 1/t₂)``: from the moon overhead to the moon overhead again, h."""
    return 1 / (1 / SIDEREAL_DAY_H - 1 / (24 * TROPICAL_MONTH_D))


def solar_day_h() -> float:
    """``1/(1/t₁ − 1/t_y)``: from noon to noon, h."""
    return 1 / (1 / SIDEREAL_DAY_H - 1 / (24 * TROPICAL_YEAR_D))


def bulge_m(gm: float, distance_km: float) -> float:
    """``h = (m/M)·a⁴/r³``: how high the equilibrium tide of a body of ``gm``
    stands under it, above the undisturbed sea."""
    d = distance_km * 1000
    return gm / GM_EARTH * RADIUS_M**4 / d**3


def axial_m_s2(gm: float, distance_km: float) -> float:
    """``2·Δr·G·M/R³``: the tidal acceleration at the earth's surface along the
    line to the body, in linear approximation; across it half that, inwards."""
    d = distance_km * 1000
    return 2 * RADIUS_M * gm / d**3


def tidal_pull(gm: float, distance_km: float, angle: float) -> tuple[float, float]:
    """The exact tidal acceleration at the surface point ``angle`` (rad) from
    the point under the body: the body's pull there minus its pull at the
    earth's middle, as (outwards, along the surface towards larger angles), m/s²."""
    d = distance_km * 1000
    e, c, s = RADIUS_M / d, math.cos(angle), math.sin(angle)
    # With q = |D − P|/d the pull along the line less the middle's is
    # (1 − e·c)/q³ − 1; written as (1 − q²)(1 + q + q²)/((1 + q)·q³) − e·c/q³,
    # 1 − q² = e·(2c − e), it has no difference of near equals: across the line
    # (c near 0) the plain form lost nine digits to it, and the browser's last
    # bit of a square root moved the result by 2·10⁻⁷.
    w = e * (2 * c - e)
    q = math.sqrt(1 - w)
    g = gm / d**2
    ax = g * (w * (1 + q + q * q) / ((1 + q) * q**3) - e * c / q**3)
    ay = -g * e * s / q**3
    return ax * c + ay * s, -ax * s + ay * c


def bulges(sky: Sky) -> tuple[float, float]:
    """The moon's and the sun's bulge, each naught where it does not pull."""
    moon = bulge_m(GM_MOON, sky.moon_km) if sky.bodies != "sun" else 0.0
    sun = bulge_m(GM_SUN, sky.sun_km) if sky.bodies != "moon" else 0.0
    return moon, sun


def phase_at(sky: Sky, t_h: float) -> float:
    """α at ``t_h``: the moon's angle east of the sun, rad, growing once a synodic month."""
    _moment(t_h)
    return math.radians(sky.phase_deg) + 2 * math.pi * t_h / (24 * synodic_month_d())


def hour_angles(sky: Sky, t_h: float) -> tuple[float, float]:
    """The moon's and the sun's hour angle at the place, rad: the sun's from
    noon, once a solar day; the moon's that less α."""
    sun = 2 * math.pi * t_h / solar_day_h()
    return sun - phase_at(sky, t_h), sun


def _p2(c: float) -> float:
    return (3 * c * c - 1) / 2


def water_m(sky: Sky, t_h: float, angle: float) -> float:
    """The equilibrium tide at ``t_h`` on the equator, ``angle`` (rad) east of
    the point under the sun: ``Σ h·P₂(cos ξ)``."""
    moon, sun = bulges(sky)
    return moon * _p2(math.cos(angle - phase_at(sky, t_h))) + sun * _p2(math.cos(angle))


def parts_m(sky: Sky, t_h: float) -> tuple[float, float]:
    """The moon's and the sun's share of the water at the place, ``h·P₂(cos H)``."""
    moon, sun = bulges(sky)
    h_moon, h_sun = hour_angles(sky, t_h)
    return moon * _p2(math.cos(h_moon)), sun * _p2(math.cos(h_sun))


def height_m(sky: Sky, t_h: float) -> float:
    """The water at the place, above the undisturbed sea: the water round the
    equator where the place is, the sun's hour angle east of the point under it."""
    return water_m(sky, t_h, hour_angles(sky, t_h)[1])


def rate_m_h(sky: Sky, t_h: float) -> float:
    """``dη/dt = −(3/2)·Σ h·ω·sin 2H``: how fast the water rises at the place, m/h."""
    moon, sun = bulges(sky)
    h_moon, h_sun = hour_angles(sky, t_h)
    w_moon, w_sun = 2 * math.pi / lunar_day_h(), 2 * math.pi / solar_day_h()
    return -1.5 * (moon * w_moon * math.sin(2 * h_moon) + sun * w_sun * math.sin(2 * h_sun))


def _peak(sky: Sky, lo: float, hi: float) -> float:
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if rate_m_h(sky, mid) >= 0:
            lo = mid
        else:
            hi = mid
    return lo


def highs(sky: Sky, start_h: float, end_h: float) -> list[tuple[float, float]]:
    """The high waters at the place from ``start_h`` to ``end_h``, as (time, height):
    every change of the rate from rising (or still) to falling, bisected."""
    _moment(start_h)
    _moment(end_h)
    if not start_h <= end_h <= start_h + WIDEST_H:
        raise ValueError(f"a window of high waters is up to {WIDEST_H:g} hours long")
    steps = math.ceil((end_h - start_h) / SAMPLE_H)
    out = []
    before = rate_m_h(sky, start_h)
    for k in range(steps):
        a = start_h + k * SAMPLE_H
        b = min(end_h, a + SAMPLE_H)
        after = rate_m_h(sky, b)
        if before >= 0 > after:
            t = _peak(sky, a, b)
            out.append((t, height_m(sky, t)))
        before = after
    return out


def range_m(sky: Sky, alpha: float) -> float:
    """``(3/2)·√(h_M² + h_S² + 2·h_M·h_S·cos 2α)``: from low to high water over
    half a day, the moon ``alpha`` (rad) east of the sun."""
    moon, sun = bulges(sky)
    return 1.5 * math.sqrt(max(0.0, moon * moon + sun * sun + 2 * moon * sun * math.cos(2 * alpha)))


def tide_name(alpha: float) -> str:
    """The tide's name: "spring" within ``NAMED_DEG`` of new or full moon,
    "neap" within it of half moon, else "between"."""
    deg = math.degrees(alpha) % 180
    if min(deg, 180 - deg) <= NAMED_DEG:
        return "spring"
    return "neap" if abs(deg - 90) <= NAMED_DEG else "between"


@dataclass(frozen=True)
class TidesFigures:
    #: α now, degrees in [0, 360); the days since the clock's start; the tide's name.
    phase_deg: float
    day_d: float
    name: str
    #: h for the moon and the sun at their distances, whether they pull or not.
    moon_bulge_m: float
    sun_bulge_m: float
    #: Their ranges, 3h/2, and the sun's share of the moon's tide.
    moon_range_m: float
    sun_range_m: float
    sun_share: float
    #: Both together: the range at spring and at neap tide, and their ratio.
    spring_range_m: float
    neap_range_m: float
    spring_neap: float
    #: The range over this half day, of the bodies that pull.
    range_now_m: float
    #: The water at the place now, and the moon's and the sun's shares.
    height_m: float
    moon_part_m: float
    sun_part_m: float
    #: Hours to the next high water, its height, and the time on to the one after.
    next_high_h: float
    next_high_m: float
    between_h: float
    #: The lunar day, h; spring tide to spring tide, days.
    lunar_day_h: float
    fortnight_d: float
    #: The tidal acceleration along the line, the moon's and the sun's, in g,
    #: and the moon's exactly on the near and far side and across, m/s².
    moon_pull_g: float
    sun_pull_g: float
    near_m_s2: float
    far_m_s2: float
    side_m_s2: float
    #: The Bay of Fundy's 16 m against the moon's range.
    fundy_times: float


def figures(sky: Sky, t_h: float) -> TidesFigures:
    """The page's numbers for ``sky`` at ``t_h`` hours after the place's noon."""
    if not (math.isfinite(t_h) and 0 <= t_h <= MOST_H - AHEAD_H):
        raise ValueError(f"the figures are reckoned from 0 to {MOST_H - AHEAD_H:g} hours")
    both = Sky(phase_deg=sky.phase_deg, moon_km=sky.moon_km, sun_km=sky.sun_km)
    moon_h, sun_h = bulge_m(GM_MOON, sky.moon_km), bulge_m(GM_SUN, sky.sun_km)
    alpha = phase_at(sky, t_h)
    moon_part, sun_part = parts_m(sky, t_h)
    coming = highs(sky, t_h, t_h + AHEAD_H)
    spring, neap = range_m(both, 0.0), range_m(both, math.pi / 2)
    return TidesFigures(
        phase_deg=math.degrees(alpha) % 360,
        day_d=t_h / 24,
        name=tide_name(alpha),
        moon_bulge_m=moon_h,
        sun_bulge_m=sun_h,
        moon_range_m=1.5 * moon_h,
        sun_range_m=1.5 * sun_h,
        sun_share=sun_h / moon_h,
        spring_range_m=spring,
        neap_range_m=neap,
        spring_neap=spring / neap,
        range_now_m=range_m(sky, alpha),
        height_m=moon_part + sun_part,
        moon_part_m=moon_part,
        sun_part_m=sun_part,
        next_high_h=coming[0][0] - t_h,
        next_high_m=coming[0][1],
        between_h=coming[1][0] - coming[0][0],
        lunar_day_h=lunar_day_h(),
        fortnight_d=synodic_month_d() / 2,
        moon_pull_g=axial_m_s2(GM_MOON, sky.moon_km) / G_STANDARD,
        sun_pull_g=axial_m_s2(GM_SUN, sky.sun_km) / G_STANDARD,
        near_m_s2=tidal_pull(GM_MOON, sky.moon_km, 0.0)[0],
        far_m_s2=tidal_pull(GM_MOON, sky.moon_km, math.pi)[0],
        side_m_s2=tidal_pull(GM_MOON, sky.moon_km, math.pi / 2)[0],
        fundy_times=FUNDY_RANGE_M / (1.5 * moon_h),
    )
