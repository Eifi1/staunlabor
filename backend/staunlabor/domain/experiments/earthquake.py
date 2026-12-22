"""Where did the earth shake? Three seismographs of the Swiss network, the P
and the S wave of a quake, and how the seconds between them find the place.

A quake sends two waves through the rock at once: the P wave, which pushes
and pulls along its way, and the slower S wave, which shakes across it. A
seismograph writes first the P wave, then the S wave; the farther away the
quake, the longer the S wave lags behind. One station so knows how far, not
where: the quake lies on a circle round it. Two circles cross in two places;
the third circle picks one ("Only with a third seismograph would there be a
precise location", English Wikipedia, "Epicenter", after Michigan Tech's
"How Can I Locate the Earthquake Epicenter?").

**The crust** (:class:`Quake`). One layer of rock, the same everywhere, the
upper crust of the IASPEI 1991 model (Kennett & Engdahl 1991, "Traveltimes for
global earthquake location and phase identification", Geophys. J. Int. 105,
429, as ObsPy's ``iasp91.tvel`` gives it): ``v_P = 5.80`` km/s and
``v_S = 3.36`` km/s from the surface to 20 km. The Swiss Seismological Service
(SED) gives "etwa 6 bis 8 km/s" and "etwa 3 bis 4 km/s". The waves run straight
from the hypocentre to each station, the P wave in ``t_P = r/v_P``, the S wave
in ``t_S = r/v_S``, ``r`` the hypocentral distance.

**The lag** (:func:`lag_factor_km_s`). ``Δt = t_S − t_P = r·(1/v_S − 1/v_P)``,
so ``r = Δt·v_P·v_S/(v_P − v_S)``: 7.99 km for every second of lag, English
Wikipedia's "multiply by 8 kilometers per second" ("Seismic wave"). Derived
from the two travel times; the page says so.

**The place** (:func:`locate`). Each station's lag gives a sphere round it,
``(x − x_i)² + (y − y_i)² + h² = r_i²``. All stations are at the surface, so
subtracting the first sphere from the other two cancels the unknown depth ``h``
and the squares of ``x`` and ``y``: two straight lines (the circles' common
chords) that cross at the epicentre, a 2 × 2 system solved by Cramer's rule.
The depth is then what is left of each sphere, ``h² = r_i² − d_i²`` (the mean
of the three, naught if less). With a quake at the surface the three circles on
the map meet in one point, as the sources draw them; a deeper quake makes each
circle wider than its distance along the ground, and they overlap round the
epicentre. Derived; the page says so.

**The reading** (:func:`read_lag_s`). Read exactly, the circles meet where the
quake is. Read to the nearest second, as from a paper seismogram, they miss:
a second is 8 km, and the place found moves by kilometres.

**The magnitude** (:func:`amplitude_nm`, :func:`magnitude_of`). Richter's
local magnitude, ``M_L = log₁₀ A − log₁₀ A₀(δ)``, in the IASPEI standard form
(Bormann & Dewey 2012, NMSOP-2, IS 3.3, eq. 1, after Hutton & Boore 1987):
``M_L = log₁₀ A + 1.11·log₁₀ R + 0.00189·R − 2.09``, ``A`` the largest swing in
nm on a Wood–Anderson seismograph simulated with a magnification of 1, ``R``
the hypocentral distance in km. The page writes each station's swing from the
quake's magnitude and reads the magnitude back from the swing and the distance
the lag gave. Richter's zero, 1 µm on a Wood–Anderson at 100 km (English
Wikipedia, "Richter scale"), is the standard's 0.48 nm times the 2080 the
standard takes as the instrument's magnification. Closer than 1 km the formula
is taken at 1 km.

**The map** (:func:`station_km`). The stations' places from the SED's station
service (FDSN, ``eida.ethz.ch``), laid flat about the map's middle at 46.8° N,
8.2° E on a sphere of 6371 km (equirectangular): east is the longitude's
difference times the radius and the cosine of 46.8°, north the latitude's.
Across 350 km the flat map is good to well under a percent.

**What it leaves out.** The crust's layers: below 20 km the IASPEI model is
faster, and beyond some 100 km the first P wave runs along the top of the
mantle, so the USGS table's lag (iasp91, a quake 33 km deep) is 13.5 s at
111 km where the one layer gives 14.5 s. The bending of the rays, the
mountains, the sediments under the Mittelland (the SED's own velocity model
has them). The clock: the stations share an exact one. Noise, and the surface
waves after the S wave. The magnitude's station corrections and its saturation
above about 6. Many stations: the SED locates with dozens, here three.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The upper crust of the IASPEI 1991 model, 0 to 20 km: P and S wave speeds.
VP_KM_S = 5.80
VS_KM_S = 3.36

#: The IASPEI standard's local magnitude: ``log₁₀ A + 1.11·log₁₀ R + 0.00189·R − 2.09``,
#: ``A`` in nm, ``R`` in km; and the Wood–Anderson's measured magnification.
ML_LOG = 1.11
ML_PER_KM = 0.00189
ML_CONSTANT = -2.09
WOOD_ANDERSON = 2080.0
#: Closer than this the formula is taken here: at naught it has no value.
NEAREST_KM = 1.0

#: The earth's mean radius, and the map's middle, which the stations are laid flat about.
EARTH_KM = 6371.0
MIDDLE_LAT_DEG = 46.8
MIDDLE_LON_DEG = 8.2
#: The map: this far east and west, north and south of its middle.
MAP_EAST_KM = 175.0
MAP_NORTH_KM = 115.0
#: The deepest quake: the SED's Moho under the Alps, "bis zu 50 Kilometer".
DEEPEST_KM = 50.0
#: The magnitudes, the speeds and the reading the engine takes.
LEAST_MAGNITUDE = -1.0
MOST_MAGNITUDE = 7.0
VP_RANGE = (4.0, 8.0)
VS_RANGE = (2.0, 5.0)
#: The S wave at most this share of the P wave's speed: the rocks' ratio is 1.5 to 2.
MOST_SHARE = 0.8
MOST_READING_S = 2.0
#: What is left of the spheres under this share of the largest one's square is rounding.
SQUARE_ROUNDING = 1e-9


@dataclass(frozen=True)
class Station:
    #: The SED's code and where it stands, as its station service gives them.
    code: str
    lat_deg: float
    lon_deg: float


#: Three stations of the Swiss network: Zürich (Degenried), Davos (Dischmatal),
#: Lac de Senin (Sanetsch).
STATIONS = (
    Station("ZUR", 47.36921, 8.58088),
    Station("DAVOX", 46.7805, 9.87952),
    Station("SENIN", 46.36335, 7.29938),
)


@dataclass(frozen=True)
class Quake:
    #: The epicentre, km east and north of the map's middle.
    east_km: float = 0.0
    north_km: float = 0.0
    #: h: the hypocentre's depth under it.
    depth_km: float = 8.0
    #: M_L: the local magnitude.
    magnitude: float = 4.0
    #: The crust's wave speeds.
    vp_km_s: float = VP_KM_S
    vs_km_s: float = VS_KM_S
    #: The lags read to this many seconds; naught reads them exactly.
    reading_s: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.east_km) and abs(self.east_km) <= MAP_EAST_KM):
            raise ValueError(f"the quake is at most {MAP_EAST_KM:g} km east or west of the middle")
        if not (math.isfinite(self.north_km) and abs(self.north_km) <= MAP_NORTH_KM):
            raise ValueError(f"the quake is at most {MAP_NORTH_KM:g} km north or south of the middle")
        if not (math.isfinite(self.depth_km) and 0 <= self.depth_km <= DEEPEST_KM):
            raise ValueError(f"the quake is naught to {DEEPEST_KM:g} km deep")
        if not (math.isfinite(self.magnitude) and LEAST_MAGNITUDE <= self.magnitude <= MOST_MAGNITUDE):
            raise ValueError(f"the magnitude is {LEAST_MAGNITUDE:g} to {MOST_MAGNITUDE:g}")
        if not (math.isfinite(self.vp_km_s) and VP_RANGE[0] <= self.vp_km_s <= VP_RANGE[1]):
            raise ValueError(f"the P wave runs {VP_RANGE[0]:g} to {VP_RANGE[1]:g} km/s")
        if not (math.isfinite(self.vs_km_s) and VS_RANGE[0] <= self.vs_km_s <= VS_RANGE[1]):
            raise ValueError(f"the S wave runs {VS_RANGE[0]:g} to {VS_RANGE[1]:g} km/s")
        if self.vs_km_s > MOST_SHARE * self.vp_km_s:
            raise ValueError(f"the S wave is at most {MOST_SHARE:g} times as fast as the P wave")
        if not (math.isfinite(self.reading_s) and 0 <= self.reading_s <= MOST_READING_S):
            raise ValueError(f"the lags are read to naught to {MOST_READING_S:g} s")


def station_km(station: Station) -> tuple[float, float]:
    """The station on the flat map: km east and north of the middle."""
    east = EARTH_KM * math.radians(station.lon_deg - MIDDLE_LON_DEG) * math.cos(math.radians(MIDDLE_LAT_DEG))
    north = EARTH_KM * math.radians(station.lat_deg - MIDDLE_LAT_DEG)
    return east, north


def epicentral_km(q: Quake, east: float, north: float) -> float:
    """The distance along the ground from the epicentre to a point of the map."""
    return math.hypot(east - q.east_km, north - q.north_km)


def hypocentral_km(q: Quake, east: float, north: float) -> float:
    """``r``: the straight way from the hypocentre to a point of the map."""
    return math.hypot(epicentral_km(q, east, north), q.depth_km)


def lag_factor_km_s(vp: float, vs: float) -> float:
    """``v_P·v_S/(v_P − v_S)``: the km of distance for each second of lag."""
    if not (math.isfinite(vp) and math.isfinite(vs) and 0 < vs < vp):
        raise ValueError("the S wave is slower than the P wave, and both run")
    return vp * vs / (vp - vs)


def read_lag_s(lag: float, step: float) -> float:
    """The lag as read: exactly, or to the nearest ``step`` seconds (a half
    rounds up, as the browser's ``Math.round``)."""
    if not (math.isfinite(lag) and lag >= 0):
        raise ValueError("a lag is naught or more")
    if not (math.isfinite(step) and 0 <= step <= MOST_READING_S):
        raise ValueError(f"the lags are read to naught to {MOST_READING_S:g} s")
    return lag if step == 0 else math.floor(lag / step + 0.5) * step


def amplitude_nm(magnitude: float, r_km: float) -> float:
    """``A = 10^(M_L − 1.11·log₁₀ R − 0.00189·R + 2.09)``: the largest swing a
    quake of ``magnitude`` writes ``r_km`` away, nm."""
    if not (math.isfinite(magnitude) and math.isfinite(r_km) and r_km >= 0):
        raise ValueError("a magnitude and a distance of naught or more")
    r = max(r_km, NEAREST_KM)
    return 10 ** (magnitude - ML_LOG * math.log10(r) - ML_PER_KM * r - ML_CONSTANT)


def magnitude_of(amplitude: float, r_km: float) -> float:
    """``M_L = log₁₀ A + 1.11·log₁₀ R + 0.00189·R − 2.09``: the magnitude a
    station reads from its largest swing and its distance."""
    if not (math.isfinite(amplitude) and amplitude > 0 and math.isfinite(r_km) and r_km >= 0):
        raise ValueError("a swing above naught and a distance of naught or more")
    r = max(r_km, NEAREST_KM)
    return math.log10(amplitude) + ML_LOG * math.log10(r) + ML_PER_KM * r + ML_CONSTANT


def front_km(t_s: float, v_km_s: float, depth_km: float) -> float | None:
    """How far from the epicentre a wave has come along the ground ``t_s``
    after the quake, ``√((v·t)² − h²)``; ``None`` before it reaches the surface."""
    if not (math.isfinite(t_s) and t_s >= 0 and math.isfinite(v_km_s) and v_km_s > 0):
        raise ValueError("a time of naught or more and a speed above naught")
    reach = v_km_s * t_s
    return None if reach < depth_km else math.sqrt(reach * reach - depth_km * depth_km)


def crossings(a: tuple[float, float], ra: float, b: tuple[float, float], rb: float) -> tuple[tuple[float, float], ...]:
    """Where two circles on the map cross: none, one where they touch, or two."""
    d = math.hypot(b[0] - a[0], b[1] - a[1])
    if d == 0 or d > ra + rb or d < abs(ra - rb):
        return ()
    along = (d * d + ra * ra - rb * rb) / (2 * d)
    half = math.sqrt(max(0.0, ra * ra - along * along))
    ux, uy = (b[0] - a[0]) / d, (b[1] - a[1]) / d
    mx, my = a[0] + along * ux, a[1] + along * uy
    if half == 0:
        return ((mx, my),)
    return ((mx - half * uy, my + half * ux), (mx + half * uy, my - half * ux))


@dataclass(frozen=True)
class Located:
    #: The epicentre found, km east and north of the middle, and the depth.
    east_km: float
    north_km: float
    depth_km: float


def locate(points: tuple[tuple[float, float], ...], radii: tuple[float, ...]) -> Located | None:
    """The hypocentre three spheres about stations at the surface share: the
    common chords of their circles cross at the epicentre, ``h² = r² − d²``
    gives the depth. ``None`` where the three stations stand in a line."""
    if len(points) != 3 or len(radii) != 3:
        raise ValueError("three stations and three distances")
    (x1, y1), (x2, y2), (x3, y3) = points
    r1, r2, r3 = radii
    a11, a12 = 2 * (x2 - x1), 2 * (y2 - y1)
    a21, a22 = 2 * (x3 - x1), 2 * (y3 - y1)
    b1 = r1 * r1 - r2 * r2 + x2 * x2 - x1 * x1 + y2 * y2 - y1 * y1
    b2 = r1 * r1 - r3 * r3 + x3 * x3 - x1 * x1 + y3 * y3 - y1 * y1
    det = a11 * a22 - a12 * a21
    if det == 0:
        return None
    x = (b1 * a22 - a12 * b2) / det
    y = (a11 * b2 - b1 * a21) / det
    left = sum(r * r - (px - x) ** 2 - (py - y) ** 2 for (px, py), r in zip(points, radii, strict=True)) / 3
    # A quake at the surface leaves some 1e-11 km² of rounding here, whose root
    # is a depth of metres that the browser's last bits put elsewhere: naught.
    if left <= SQUARE_ROUNDING * max(r * r for r in radii):
        left = 0.0
    return Located(east_km=x, north_km=y, depth_km=math.sqrt(left))


@dataclass(frozen=True)
class Reading:
    #: The station's code and place on the map.
    code: str
    east_km: float
    north_km: float
    #: Its distances from the epicentre and from the hypocentre.
    epicentral_km: float
    hypocentral_km: float
    #: When the P and the S wave arrive after the quake, and the lag between them.
    p_s: float
    s_s: float
    lag_s: float
    #: The lag as read, and the distance it gives.
    read_lag_s: float
    distance_km: float
    #: The largest swing, nm, and the magnitude read from it and the distance.
    amplitude_nm: float
    magnitude: float


@dataclass(frozen=True)
class QuakeFigures:
    #: The km for each second of lag.
    factor_km_s: float
    #: The three stations, as they record the quake.
    readings: tuple[Reading, ...]
    #: The hypocentre found from the read lags, and how far its epicentre is from the true one.
    located: Located
    miss_km: float
    #: The magnitude, the stations' mean.
    magnitude: float
    #: The first P and the last S wave to arrive.
    first_p_s: float
    last_s_s: float
    #: How far the P and the S wave have come along the ground as the last S wave
    #: arrives: the S wave just at the farthest station, the P wave ahead of it.
    p_front_km: float | None
    s_front_km: float | None


def reading(q: Quake, station: Station) -> Reading:
    """What one station records of ``q``."""
    east, north = station_km(station)
    r = hypocentral_km(q, east, north)
    lag = r / q.vs_km_s - r / q.vp_km_s
    read = read_lag_s(lag, q.reading_s)
    distance = read * lag_factor_km_s(q.vp_km_s, q.vs_km_s)
    swing = amplitude_nm(q.magnitude, r)
    return Reading(
        code=station.code,
        east_km=east,
        north_km=north,
        epicentral_km=epicentral_km(q, east, north),
        hypocentral_km=r,
        p_s=r / q.vp_km_s,
        s_s=r / q.vs_km_s,
        lag_s=lag,
        read_lag_s=read,
        distance_km=distance,
        amplitude_nm=swing,
        magnitude=magnitude_of(swing, distance),
    )


def figures(q: Quake) -> QuakeFigures:
    """The page's numbers for ``q``: the three stations and what they find."""
    readings = tuple(reading(q, s) for s in STATIONS)
    located = locate(tuple((r.east_km, r.north_km) for r in readings), tuple(r.distance_km for r in readings))
    if located is None:  # the three stations are fixed and not in a line
        raise ValueError("the stations stand in a line")
    last = max(r.s_s for r in readings)
    return QuakeFigures(
        factor_km_s=lag_factor_km_s(q.vp_km_s, q.vs_km_s),
        readings=readings,
        located=located,
        miss_km=math.hypot(located.east_km - q.east_km, located.north_km - q.north_km),
        magnitude=sum(r.magnitude for r in readings) / len(readings),
        first_p_s=min(r.p_s for r in readings),
        last_s_s=last,
        p_front_km=front_km(last, q.vp_km_s, q.depth_km),
        s_front_km=front_km(last, q.vs_km_s, q.depth_km),
    )
