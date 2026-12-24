"""The phases of the moon: why it waxes and wanes in 29.53 days, and why it is
eclipsed only now and then.

The sun always lights one half of the moon. From the earth we see that half
from the side, more of it the farther the moon stands from the sun: nothing at
new moon, half of the disc at the quarters, all of it at full moon. The moon
goes round the earth in 27.32 days against the stars, but the earth has gone
on round the sun meanwhile, and the moon needs 2.21 days more to stand between
earth and sun again: 29.53 days from new moon to new moon. Its path is tilted
5.145° against the earth's, so at new and full moon it mostly passes above or
below the line from the sun through the earth, and there is no eclipse; only
when that line points along the two paths' crossing (the nodes) does the moon
cover the sun or enter the earth's shadow.

**The lit share** (:func:`lit_share`). ``k = (1 − cos θ)/2``, θ the elongation,
the angle between the moon and the sun seen from the earth (English
Wikipedia, "Lunar phase": "(1−cos θ)/2 = sin²(θ/2)"); the sun is taken
infinitely far, its rays parallel. The angle between two directions given by
their latitude and longitude, the sun's latitude naught:
``cos θ = cos β·cos D`` (spherical cosines, "Angular distance").

**The months** (:func:`synodic_month_d`). The moon's round against the stars
(the sidereal month, 27.321661554 days) and the earth's (the sidereal year,
365.256363004 days) give the round against the sun,
``1/S = 1/P − 1/Y`` ("Orbital period": "1/T_syn = 1/T₁ − 1/T₂"), 29.530588861
days ("Lunar month"'s own synodic month to its last digit). The moon from node
to node takes the draconic month, 27.212220815 days ("Lunar month"); so the
nodes turn back once in ``1/(1/DM − 1/P)``, 18.6 years, and the sun comes back
to a node after the eclipse year ``EY = S·DM/(S − DM)`` ("Eclipse cycle"),
346.62 days, to one of the two after 173.31.

**The clock** (:func:`elongation_lon_deg`, :func:`sun_node_deg`,
:func:`latitude_deg`). Circles at the mean rates, three angles growing
evenly: the moon's longitude east of the sun ``D`` (once a synodic month), the
sun's longitude past the moon's ascending node ``F`` (once an eclipse year), and
the moon's past the node ``F + D`` (once a draconic month). The moon stands on
a great circle tilted by ``i`` through the node, so its latitude is
``tan β = tan i·sin(F + D)``. ``D`` grows evenly along the ecliptic, not along
the moon's own path: the two differ by at most 0.12°, and new moons come
exactly every synodic month.

**The shadows** (:func:`latitude_limits`). As seen from the earth's middle,
with the moon's and the sun's horizontal parallax ``π`` and apparent radius
``r``: the earth's umbra at the moon's distance is ``f₂ = π_s + π_m − r_s``
across its radius, the penumbra ``f₁ = π_s + π_m + r_s`` (German Wikipedia,
"Mondfinsternis", with its contacts ``L = f ± r_m``). At full moon the moon is
eclipsed in the penumbra while its latitude is under ``f₁ + r_m``, partly in the
umbra under ``f₂ + r_m``, wholly under ``f₂ − r_m``. At new moon the moon's
shadow touches the earth somewhere while its latitude is under
``π_m − π_s + r_s + r_m``, and its axis does under ``π_m − π_s``: a central
eclipse, ring-shaped here, since at the mean distances the moon looks 2.8 %
smaller than the sun. The latitude at the moment of new or full moon decides:
the eclipse limits. Seen from the node, ``sin Δλ = tan β/tan i``: 16.6° for the
sun and 10.6° for the umbra at 5.145° (German Wikipedia, "Finsternis-Limit").

**The exhibit's orbit** (:class:`Orbit`): tilted 5.145° (NASA, Espenak,
"Eclipses and the Moon's Orbit": "a mean angle of 5.145°"), three days after
new moon, the sun 140° past the ascending node. The mean distances: the IAU's
(1976) 384 400 km and its earth radius of 6378.14 km ("Orbit of the Moon"),
the astronomical unit, the sun's nominal radius 695 700 km ("Solar radius"),
the moon's mean radius 1737.15 km ("Moon").

**What it leaves out.** Every ellipse: the moon's and the earth's distances
change (so a lunation lasts from 29.27 to 29.84 days, and a central eclipse of
the sun is total when the moon is near), and the tilt swings between 5.00°
and 5.30° (NASA). The moon's closest approach to the shadow's middle a little
before or after full moon. The earth's air, which widens its shadow a little
and lights the eclipsed moon red. Where on the earth an eclipse is seen. The
moon's light reflected from the earth (earthshine), and the moon's own
brightness, which is not its lit share.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The moon's round against the stars and from node to node, days (English
#: Wikipedia, "Lunar month", its table at J2000); the earth's round against the
#: stars ("Year": "365.256363004 days").
SIDEREAL_MONTH_D = 27.321661554
DRACONIC_MONTH_D = 27.212220815
SIDEREAL_YEAR_D = 365.256363004
#: The mean tilt of the moon's path against the ecliptic, degrees (NASA, Espenak).
TILT_DEG = 5.145
#: The mean solar day, hours.
SOLAR_DAY_H = 24.0
#: The IAU's (1976) mean distance of the moon and equatorial radius of the
#: earth, km; the astronomical unit; the sun's nominal radius (IAU 2015); the
#: moon's mean radius.
MOON_KM = 384_400.0
EARTH_RADIUS_KM = 6378.14
AU_KM = 149_597_870.7
SUN_RADIUS_KM = 695_700.0
MOON_RADIUS_KM = 1737.15
#: The engine's bounds: the most tilt, degrees; the clock's last day (a century).
MOST_TILT_DEG = 15.0
MOST_D = 36_525.0
#: How many new and full moons ahead the next eclipse is looked for (four years).
AHEAD = 100
#: The coming year the eclipses are counted over, days: the Gregorian year.
YEAR_D = 365.2425
#: Within this many degrees of 0, 90, 180 and 270 the phase is named as new
#: moon, a quarter or full moon: half a day either side.
NAMED_DEG = 6.0
#: The page's start: three days after new moon, the sun 140° past the ascending node.
START_AGE_D = 3.0
START_NODE_DEG = 140.0
#: The eclipses, the sun's first: ring-shaped (central at the mean distances)
#: and partial; then the moon's: total, partial and in the penumbra only.
KINDS = ("solar_annular", "solar_partial", "lunar_total", "lunar_partial", "lunar_penumbral")
#: The eight phases from new moon on.
PHASES = (
    "new",
    "waxing_crescent",
    "first_quarter",
    "waxing_gibbous",
    "full",
    "waning_gibbous",
    "last_quarter",
    "waning_crescent",
)


def synodic_month_d() -> float:
    """``1/S = 1/P − 1/Y``: from new moon to new moon, days."""
    return 1 / (1 / SIDEREAL_MONTH_D - 1 / SIDEREAL_YEAR_D)


def eclipse_year_d() -> float:
    """``S·DM/(S − DM)``: from the sun at a node to the sun at the same node, days."""
    s = synodic_month_d()
    return s * DRACONIC_MONTH_D / (s - DRACONIC_MONTH_D)


def node_period_d() -> float:
    """``1/(1/DM − 1/P)``: the nodes' turn back against the stars, days."""
    return 1 / (1 / DRACONIC_MONTH_D - 1 / SIDEREAL_MONTH_D)


def lunar_day_h() -> float:
    """``24 h·S/(S − 1)``: from the moon over a place to the moon over it again.
    The earth turns once against the sun in 24 h while the moon moves on by a
    synodic month's share; so the moon rises this much less 24 h later each day."""
    s = synodic_month_d()
    return SOLAR_DAY_H * s / (s - 1)


def _asin_deg(x: float) -> float:
    return math.degrees(math.asin(x))


def angles_deg() -> tuple[float, float, float, float]:
    """The moon's and the sun's horizontal parallax and apparent radius, degrees."""
    return (
        _asin_deg(EARTH_RADIUS_KM / MOON_KM),
        _asin_deg(EARTH_RADIUS_KM / AU_KM),
        _asin_deg(MOON_RADIUS_KM / MOON_KM),
        _asin_deg(SUN_RADIUS_KM / AU_KM),
    )


def shadow_deg() -> tuple[float, float]:
    """The earth's umbra and penumbra at the moon's distance, their radius as
    seen from the earth's middle: ``π_s + π_m ∓ r_s``, degrees."""
    pm, ps, _, rs = angles_deg()
    return ps + pm - rs, ps + pm + rs


def latitude_limits() -> dict[str, float]:
    """The moon's latitude at new or full moon under which each eclipse happens, degrees."""
    pm, ps, rm, rs = angles_deg()
    umbra, penumbra = shadow_deg()
    return {
        "solar_annular": pm - ps,
        "solar_partial": pm - ps + rs + rm,
        "lunar_total": umbra - rm,
        "lunar_partial": umbra + rm,
        "lunar_penumbral": penumbra + rm,
    }


def node_limit_deg(latitude: float, tilt_deg: float) -> float:
    """``sin Δλ = tan β/tan i``: how far from a node, along the ecliptic, new or
    full moon may fall for the moon's latitude to stay under ``latitude``;
    90° where it always does (a path tilted less than that, or not at all)."""
    if tilt_deg <= latitude:
        return 90.0
    return _asin_deg(math.tan(math.radians(latitude)) / math.tan(math.radians(tilt_deg)))


def lit_share(elongation_deg: float) -> float:
    """``k = (1 − cos θ)/2``: the share of the moon's disc we see lit."""
    return (1 - math.cos(math.radians(elongation_deg))) / 2


def elongation_deg(lon_deg: float, latitude: float) -> float:
    """``cos θ = cos β·cos D``: the angle between the moon and the sun, degrees in [0, 180]."""
    c = math.cos(math.radians(latitude)) * math.cos(math.radians(lon_deg))
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))


def phase_name(lon_deg: float) -> str:
    """The phase's name: new moon, a quarter or full moon within ``NAMED_DEG``
    of 0, 90, 180 or 270°, else the crescent or gibbous moon between them."""
    for k in range(4):
        if abs((lon_deg - 90 * k + 180) % 360 - 180) <= NAMED_DEG:
            return PHASES[2 * k]
    return PHASES[2 * int(lon_deg % 360 // 90) + 1]


@dataclass(frozen=True)
class Orbit:
    #: i: the tilt of the moon's path against the earth's, degrees.
    tilt_deg: float = TILT_DEG
    #: The moon's age at the clock's start: days since new moon, up to a synodic month.
    age_d: float = START_AGE_D
    #: The sun's longitude past the ascending node at the clock's start, degrees.
    node_deg: float = START_NODE_DEG

    def __post_init__(self) -> None:
        if not (math.isfinite(self.tilt_deg) and 0 <= self.tilt_deg <= MOST_TILT_DEG):
            raise ValueError(f"the moon's path is tilted 0 to {MOST_TILT_DEG:g} degrees")
        if not (math.isfinite(self.age_d) and 0 <= self.age_d <= synodic_month_d()):
            raise ValueError("the moon is 0 to 29.53 days past new moon")
        if not (math.isfinite(self.node_deg) and 0 <= self.node_deg <= 360):
            raise ValueError("the sun stands 0 to 360 degrees past the node")


def _moment(t_d: float) -> None:
    if not (math.isfinite(t_d) and 0 <= t_d <= MOST_D):
        raise ValueError(f"the clock runs from 0 to {MOST_D:g} days")


def elongation_lon_deg(orbit: Orbit, t_d: float) -> float:
    """D: the moon's longitude east of the sun at ``t_d``, degrees in [0, 360)."""
    _moment(t_d)
    return 360 * (orbit.age_d + t_d) / synodic_month_d() % 360


def sun_node_deg(orbit: Orbit, t_d: float) -> float:
    """F: the sun's longitude past the ascending node at ``t_d``, degrees in [0, 360)."""
    _moment(t_d)
    return (orbit.node_deg + 360 * t_d / eclipse_year_d()) % 360


def _latitude(tilt_deg: float, past_node_deg: float) -> float:
    return math.degrees(math.atan(math.tan(math.radians(tilt_deg)) * math.sin(math.radians(past_node_deg))))


def latitude_deg(orbit: Orbit, t_d: float) -> float:
    """β: the moon's latitude north of the ecliptic, ``tan β = tan i·sin(F + D)``, degrees."""
    return _latitude(orbit.tilt_deg, sun_node_deg(orbit, t_d) + elongation_lon_deg(orbit, t_d))


def _kind(new: bool, latitude: float) -> str | None:
    limits = latitude_limits()
    kinds = KINDS[:2] if new else KINDS[2:]
    return next((k for k in kinds if abs(latitude) <= limits[k]), None)


@dataclass(frozen=True)
class Syzygy:
    #: When, days on the clock; new or full moon; the moon's latitude then; the eclipse, if any.
    t_d: float
    new: bool
    latitude_deg: float
    kind: str | None


def syzygies(orbit: Orbit, start_d: float, end_d: float) -> list[Syzygy]:
    """Every new and full moon from ``start_d`` to ``end_d``, at the moments
    ``n·S/2`` after the last new moon, and the eclipse each brings."""
    _moment(start_d)
    _moment(end_d)
    half = synodic_month_d() / 2
    n = math.floor((orbit.age_d + start_d) / half)
    while n * half - orbit.age_d < start_d:
        n += 1
    out = []
    while (t := n * half - orbit.age_d) <= end_d:
        new = n % 2 == 0
        # At new moon the moon stands where the sun does, F + 0; at full moon opposite, F + 180.
        latitude = _latitude(orbit.tilt_deg, sun_node_deg(orbit, t) + (0 if new else 180))
        out.append(Syzygy(t_d=t, new=new, latitude_deg=latitude, kind=_kind(new, latitude)))
        n += 1
    return out


def next_eclipse(orbit: Orbit, t_d: float) -> Syzygy | None:
    """The first eclipse after ``t_d`` (not one at ``t_d`` itself), within ``AHEAD``
    new and full moons; none past the clock's end or where none comes so soon."""
    _moment(t_d)
    end = min(MOST_D, t_d + AHEAD * synodic_month_d() / 2)
    later = [s for s in syzygies(orbit, t_d, end) if s.t_d > t_d + 1e-6]
    return next((s for s in later if s.kind is not None), None)


def eclipse_now(orbit: Orbit, t_d: float) -> str | None:
    """The eclipse at ``t_d``, from the moon's angle to the sun (or to the
    shadow's middle opposite it) as it stands: what the page draws."""
    e = elongation_deg(elongation_lon_deg(orbit, t_d), latitude_deg(orbit, t_d))
    limits = latitude_limits()
    solar = next((k for k in KINDS[:2] if e <= limits[k]), None)
    return solar or next((k for k in KINDS[2:] if 180 - e <= limits[k]), None)


@dataclass(frozen=True)
class PhasesFigures:
    #: Days since the last new moon; D, F, β and θ, degrees; the lit share.
    age_d: float
    lon_deg: float
    sun_node_deg: float
    latitude_deg: float
    elongation_deg: float
    lit: float
    #: Waxing (the moon less than 180° east of the sun); the phase's name.
    waxing: bool
    phase: str
    #: The eclipse at this moment, if any; days to the next one and its kind.
    now: str | None
    next_d: float | None
    next_kind: str | None
    #: The coming year's eclipses: of the sun, of the moon in the umbra, in the penumbra only.
    solar_count: int
    lunar_count: int
    penumbral_count: int
    #: The months and years, days; the nodes' turn, years of the Gregorian year.
    synodic_d: float
    sidereal_d: float
    draconic_d: float
    eclipse_year_d: float
    season_d: float
    node_years: float
    #: How far the moon moves on against the sun each day, degrees; how much later it rises, minutes.
    daily_deg: float
    later_min: float
    #: The eclipse limits along the ecliptic at this tilt, degrees: the sun's and the umbra's;
    #: how long the sun takes through the sun's limits, days.
    solar_limit_deg: float
    lunar_limit_deg: float
    window_d: float


def figures(orbit: Orbit, t_d: float) -> PhasesFigures:
    """The page's numbers for ``orbit`` at ``t_d`` days on the clock."""
    if not (math.isfinite(t_d) and 0 <= t_d <= MOST_D - YEAR_D):
        raise ValueError(f"the figures are reckoned from 0 to {MOST_D - YEAR_D:g} days")
    s, ey = synodic_month_d(), eclipse_year_d()
    lon, latitude = elongation_lon_deg(orbit, t_d), latitude_deg(orbit, t_d)
    e = elongation_deg(lon, latitude)
    coming = next_eclipse(orbit, t_d)
    year = [z.kind for z in syzygies(orbit, t_d, t_d + YEAR_D) if z.kind is not None]
    limits = latitude_limits()
    solar_limit = node_limit_deg(limits["solar_partial"], orbit.tilt_deg)
    return PhasesFigures(
        age_d=lon / 360 * s,
        lon_deg=lon,
        sun_node_deg=sun_node_deg(orbit, t_d),
        latitude_deg=latitude,
        elongation_deg=e,
        lit=lit_share(e),
        waxing=lon < 180,
        phase=phase_name(lon),
        now=eclipse_now(orbit, t_d),
        next_d=coming.t_d - t_d if coming else None,
        next_kind=coming.kind if coming else None,
        solar_count=sum(k.startswith("solar") for k in year),
        lunar_count=sum(k in ("lunar_total", "lunar_partial") for k in year),
        penumbral_count=year.count("lunar_penumbral"),
        synodic_d=s,
        sidereal_d=SIDEREAL_MONTH_D,
        draconic_d=DRACONIC_MONTH_D,
        eclipse_year_d=ey,
        season_d=ey / 2,
        node_years=node_period_d() / YEAR_D,
        daily_deg=360 / s,
        later_min=60 * (lunar_day_h() - SOLAR_DAY_H),
        solar_limit_deg=solar_limit,
        lunar_limit_deg=node_limit_deg(limits["lunar_partial"], orbit.tilt_deg),
        window_d=2 * solar_limit / (360 / ey),
    )
