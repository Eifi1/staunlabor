"""Why there is not an eclipse every month (the page ``eclipse``): every new moon
from 2001 to 2100, and how far the moon's shadow passes from the earth's middle.

The moon's path is tilted 5.145° against the earth's. Sixty earth radii away
that is up to five earth radii, and the earth is a small target: a new moon
brings an eclipse only when its shadow's axis passes within some 1.55 radii.
That happens near the two crossings of the paths, the nodes, which the sun
passes every 173.31 days. The page ``phases`` has the geometry with mean
motions; this one has the calendar.

**The reckoning** is Jean Meeus's (*Astronomical Algorithms*, chapter 54, with
the mean new moon of chapter 49), read in Sonia Keys's open transcription
(github.com/soniakeys/meeus, ``v3/eclipse/eclipse.go`` and
``v3/moonphase/moonphase.go``), not in the book. New moons are counted by ``k``
from that of 6 January 2000; four angles grow with ``k`` (the sun's and the
moon's anomaly ``M`` and ``M′``, the moon past its node ``F``, the node ``Ω``),
and short series in them give the time the shadow's axis is nearest the earth's
middle, its distance then ``γ`` (positive to the north) and the umbra's radius
there ``u`` (negative while its tip lies beyond), both in earth radii. The
kinds are his: none beyond ``1.5433 + u``, central within 0.9972, total for
``u < 0``, annular above 0.0047, in between by the globe's bulge.

**Against NASA's list** (F. Espenak, "Five Millennium Catalog of Solar
Eclipses", 2001 to 2100) the tests hold every one of its 224 eclipses: the same
new moons, the same kinds, the time to 1.2 minutes, ``γ`` to 0.0027.

**Not from there:** another tilt scales ``γ`` by ``sin i/sin 5.145°`` (derived;
the moon's height over the earth's plane goes with it). The slope of the
shadow's way, ``(S/D)·tan i·cos F`` (derived), and its speed, Meeus's hourly
motion for eclipses of the moon, place the shadow in the drawing.

**What it leaves out.** Where on the earth an eclipse is seen, which needs the
earth's turning and the sun's height. The times are terrestrial time, a good
minute ahead of the clocks at present, 204 s by 2100 in NASA's list. Far from the nodes the series, made for
eclipses, are good for a drawing, not for a catalogue.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The mean tilt of the moon's path, degrees (NASA, Espenak), and the page's most.
TILT_DEG = 5.145
MOST_TILT_DEG = 6.0
#: The first and last new moon of the 21st century, 24 January 2001 and 31 December 2100, by Meeus's count.
FIRST_MOON = 13
LAST_MOON = 1249
#: The page's start: the new moon of 7 January 2027.
START_MOON = 334
#: New moons in a Julian century, and the mean synodic month, days (Meeus).
MOONS_A_CENTURY = 1236.85
SYNODIC_D = 29.530588861
#: How far the moon moves past its node, and past its nearest point, from new moon to new moon, degrees (Meeus).
NODE_STEP_DEG = 390.67050284
ANOMALY_STEP_DEG = 385.81693528
#: The earth's equatorial radius, km, and as Meeus has it for the shadow's edge: the penumbra's
#: radius over the umbra's, and the flattened earth's radius for the axis.
EARTH_RADIUS_KM = 6378.14
PENUMBRA_OVER = 0.5461
CENTRAL = 0.9972
TOUCH = 1.5433
#: How much the umbra narrows over one earth radius, in earth radii (Meeus).
NARROWS = 0.00464
#: The saros, in new moons.
SAROS_MOONS = 223
#: The moon's mean distance (IAU 1976), nearest and farthest, km ("Solar eclipse", its table); the
#: astronomical unit; the sun's nominal and the moon's mean radius.
MOON_KM = 384_400.0
MOON_NEAR_KM = 363_104.0
MOON_FAR_KM = 405_696.0
AU_KM = 149_597_870.7
SUN_RADIUS_KM = 695_700.0
MOON_RADIUS_KM = 1737.15
#: The kinds of an eclipse of the sun.
KINDS = ("partial", "annular", "hybrid", "total")
#: The trick's bars: how wide, earth radii, and how many from the middle to either side.
BIN = 0.5
SIDE_BINS = 14


def _series(k: int) -> tuple[float, float, float, float, float, float]:
    """Meeus's angles at new moon ``k``: ``T``, ``E``, and ``M``, ``M′``, ``F``, ``Ω`` in radians."""
    t = k / MOONS_A_CENTURY
    e = 1 - 0.002516 * t - 0.0000074 * t * t
    m = 2.5534 + 29.1053567 * k - 0.0000014 * t * t - 0.00000011 * t**3
    mp = 201.5643 + ANOMALY_STEP_DEG * k + 0.0107582 * t * t + 0.00001238 * t**3 - 0.000000058 * t**4
    f = 160.7108 + NODE_STEP_DEG * k - 0.0016118 * t * t - 0.00000227 * t**3 + 0.000000011 * t**4
    o = 124.7746 - 1.56375588 * k + 0.0020672 * t * t + 0.00000215 * t**3
    return t, e, math.radians(m), math.radians(mp), math.radians(f), math.radians(o)


def _nearest_jde(k: int, f1: float) -> float:
    """When the shadow's axis is nearest the earth's middle: Julian day, terrestrial time."""
    sin = math.sin
    t, e, m, mp, _, o = _series(k)
    a1 = math.radians(299.77 + 0.107408 * k - 0.009173 * t * t)
    mean = 2451550.09766 + SYNODIC_D * k + 0.00015437 * t * t - 0.00000015 * t**3 + 0.00000000073 * t**4
    return (
        mean
        - 0.4075 * sin(mp)
        + 0.1721 * sin(m) * e
        + 0.0161 * sin(2 * mp)
        - 0.0097 * sin(2 * f1)
        + 0.0073 * sin(mp - m) * e
        - 0.0050 * sin(mp + m) * e
        - 0.0023 * sin(mp - 2 * f1)
        + 0.0021 * sin(2 * m) * e
        + 0.0012 * sin(mp + 2 * f1)
        + 0.0006 * sin(2 * mp + m) * e
        - 0.0004 * sin(3 * mp)
        - 0.0003 * sin(m + 2 * f1) * e
        + 0.0003 * sin(a1)
        - 0.0002 * sin(m - 2 * f1) * e
        - 0.0002 * sin(2 * mp - m) * e
        - 0.0002 * sin(o)
    )


def kind_of(gamma: float, u: float) -> str | None:
    """Meeus's kinds: what a shadow whose axis passes at ``gamma`` with an umbra of radius ``u`` brings."""
    off = abs(gamma)
    if off > TOUCH + u:
        return None
    if off >= CENTRAL + abs(u):
        return "partial"
    if u < 0:
        return "total"
    # Between 0 and 0.0047 the globe's bulge may still reach the umbra's tip.
    if u <= 0.0047 and off < CENTRAL and u < NARROWS * math.sqrt(1 - gamma * gamma):
        return "hybrid"
    return "annular"


@dataclass(frozen=True)
class Passing:
    """One new moon: the moon's shadow going past the earth, or over it."""

    moon: int
    #: When its axis is nearest the earth's middle, Julian day in terrestrial time.
    jde: float
    #: Its distance then, north positive, and the umbra's radius there, earth radii.
    gamma: float
    u: float
    kind: str | None
    #: The way's slope against the earth's plane, radians, and the speed, earth radii an hour.
    slope: float
    speed: float


def _checked(k: int, tilt_deg: float) -> None:
    if not (isinstance(k, int) and FIRST_MOON <= k <= LAST_MOON):
        raise ValueError(f"the new moons run from {FIRST_MOON} to {LAST_MOON}")
    if not (math.isfinite(tilt_deg) and 0 <= tilt_deg <= MOST_TILT_DEG):
        raise ValueError(f"the moon's path is tilted 0 to {MOST_TILT_DEG:g} degrees")


def passing(k: int, tilt_deg: float = TILT_DEG) -> Passing:
    """The shadow at new moon ``k``, on a path tilted ``tilt_deg``."""
    _checked(k, tilt_deg)
    sin, cos = math.sin, math.cos
    _, e, m, mp, f, o = _series(k)
    f1 = f - math.radians(0.02665) * sin(o)
    p = (
        0.2070 * sin(m) * e
        + 0.0024 * sin(2 * m) * e
        - 0.0392 * sin(mp)
        + 0.0116 * sin(2 * mp)
        - 0.0073 * sin(mp + m) * e
        + 0.0067 * sin(mp - m) * e
        + 0.0118 * sin(2 * f1)
    )
    q = (
        5.2207
        - 0.0048 * cos(m) * e
        + 0.0020 * cos(2 * m) * e
        - 0.3299 * cos(mp)
        - 0.0060 * cos(mp + m) * e
        + 0.0041 * cos(mp - m) * e
    )
    tilted = math.sin(math.radians(tilt_deg)) / math.sin(math.radians(TILT_DEG))
    gamma = (p * cos(f1) + q * sin(f1)) * (1 - 0.0048 * abs(cos(f1))) * tilted
    u = 0.0059 + 0.0046 * cos(m) * e - 0.0182 * cos(mp) + 0.0004 * cos(2 * mp) - 0.0005 * cos(m + mp)
    return Passing(
        moon=k,
        jde=_nearest_jde(k, f1),
        gamma=gamma,
        u=u,
        kind=kind_of(gamma, u),
        slope=math.atan(NODE_STEP_DEG / 360 * math.tan(math.radians(tilt_deg)) * cos(f1)),
        speed=0.5458 + 0.04 * cos(mp),
    )


def century(tilt_deg: float = TILT_DEG) -> list[Passing]:
    """Every new moon from 2001 to 2100."""
    return [passing(k, tilt_deg) for k in range(FIRST_MOON, LAST_MOON + 1)]


def calendar(jde: float) -> tuple[int, int, int, float]:
    """Year, month, day and hour of a Julian day (Gregorian)."""
    z = math.floor(jde + 0.5)
    a = math.floor((z - 1867216.25) / 36524.25)
    b = z + 1 + a - a // 4 + 1524
    c = math.floor((b - 122.1) / 365.25)
    d = math.floor(365.25 * c)
    n = math.floor((b - d) / 30.6001)
    month = n - 1 if n < 14 else n - 13
    return (c - 4716 if month > 2 else c - 4715), month, b - d - math.floor(30.6001 * n), (jde + 0.5 - z) * 24


def hours_on_earth(p: Passing) -> float | None:
    """``2·√((1.5433 + u)² − γ²)/n``: from the penumbra's first touch of the earth to its last, hours."""
    if p.kind is None:
        return None
    return 2 * math.sqrt((TOUCH + p.u) ** 2 - p.gamma * p.gamma) / p.speed


def ground_km(p: Passing) -> float | None:
    """``2·|u − 0.0046·√(1 − γ²)|``: how thick the umbra, or the ring-shaped
    zone behind its tip, is where its axis meets the ground, square to the light, km. Where the light
    falls slantwise the track is wider."""
    if p.kind is None or abs(p.gamma) >= CENTRAL:
        return None
    return 2 * abs(p.u - NARROWS * math.sqrt(1 - p.gamma * p.gamma)) * EARTH_RADIUS_KM


def season_d() -> float:
    """The sun from node to node, days: a new moon moves on by ``NODE_STEP_DEG − 360°`` against the node."""
    return SYNODIC_D * 180 / (NODE_STEP_DEG - 360)


def saros_shift_deg() -> float:
    """How far a new moon has moved against the node after a saros, degrees: 242 rounds less so much."""
    return 242 * 360 - SAROS_MOONS * NODE_STEP_DEG


def offset_radii(tilt_deg: float = TILT_DEG) -> float:
    """``a·sin i``: how far the moon can stand above the earth's plane, earth radii."""
    return MOON_KM / EARTH_RADIUS_KM * math.sin(math.radians(tilt_deg))


def umbra_km(sun_km: float, moon_km: float) -> float:
    """``r_m·d/(R_s − r_m)``: how long the moon's umbra is, ``d`` from the sun to the moon, km."""
    return MOON_RADIUS_KM * (sun_km - moon_km) / (SUN_RADIUS_KM - MOON_RADIUS_KM)


def bars(tilt_deg: float = TILT_DEG) -> list[list[int]]:
    """The century's new moons by where the shadow passes: a row a bar from south to north, all and eclipses."""
    out = [[0, 0] for _ in range(2 * SIDE_BINS)]
    for p in century(tilt_deg):
        row = out[math.floor(p.gamma / BIN) + SIDE_BINS]
        row[0] += 1
        row[1] += p.kind is not None
    return out


@dataclass(frozen=True)
class Setup:
    #: The new moon, by Meeus's count, and the tilt of the moon's path, degrees.
    moon: int = START_MOON
    tilt_deg: float = TILT_DEG

    def __post_init__(self) -> None:
        _checked(self.moon, self.tilt_deg)


@dataclass(frozen=True)
class EclipseFigures:
    passing: Passing
    year: int
    month: int
    day: int
    hour: float
    #: How far the penumbra's edge passes from the earth, km; naught where it touches.
    gap_km: float
    hours: float | None
    ground_km: float | None
    #: The next eclipse of the century after this new moon, and the days to it.
    next_moon: int | None
    next_d: float | None
    #: How many eclipses this calendar year and the century have, and of each kind.
    year_count: int
    century_count: int
    kinds: dict[str, int]


def figures(setup: Setup) -> EclipseFigures:
    """The page's numbers for one new moon."""
    every = century(setup.tilt_deg)
    here = every[setup.moon - FIRST_MOON]
    year, month, day, hour = calendar(here.jde)
    eclipses = [p for p in every if p.kind is not None]
    coming = next((p for p in eclipses if p.moon > setup.moon), None)
    return EclipseFigures(
        passing=here,
        year=year,
        month=month,
        day=day,
        hour=hour,
        gap_km=max(0.0, abs(here.gamma) - TOUCH - here.u) * EARTH_RADIUS_KM,
        hours=hours_on_earth(here),
        ground_km=ground_km(here),
        next_moon=coming.moon if coming else None,
        next_d=coming.jde - here.jde if coming else None,
        year_count=sum(calendar(p.jde)[0] == year for p in eclipses),
        century_count=len(eclipses),
        kinds={kind: sum(p.kind == kind for p in eclipses) for kind in KINDS},
    )
