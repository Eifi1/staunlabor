"""A phone finds itself by listening to clocks: rings of distance round satellites, the phone's own
wrong clock, and why one satellite more puts both right.

The exhibit (the page ``gps``). Every satellite says what time it is and where it is. The phone
compares that with its own clock; the delay times the speed of light is the distance, so the phone
lies on a ring round the satellite (Ashby 2003, eq. 1: ``c²(t − t_j)² = |r − r_j|²``). Its own
clock is a cheap one and wrong by some ``b``, so every distance is wrong by the same ``c·b``, the
"pseudorange". That is one unknown more than the place has: four satellites in space, three in the
plane drawn here.

**The plane** (:class:`Sky`). A cut through the Earth's middle, to scale: the phone on top of a
round Earth, three satellites on their orbit, placed by the angle at the Earth's middle between
them and the phone's vertical. Every satellite stands still for the moment of the reading.

**The rings** (:func:`rings_km`). True distance plus ``c`` times what the phone's clock is fast,
less ``c`` times what the reader has taken off it. Rings 1 and 2 always cross
(:func:`crossing_km`, on the Earth's side of the line that joins the satellites) as long as they
are long enough, right or wrong; the third ring misses the crossing (:func:`miss_km`) unless the
clock is right. Derived from eq. 1.

**The reckoning** (:func:`reckon`). Newton's method on the three equations, from the Earth's
middle and a right clock: each step solves the straightened equations for the place and the clock.

**The blur** (:func:`dilution`, :func:`fixes_m`). Small errors in the readings move the place
found by ``G⁻¹`` times them, ``G``'s rows the unit vector between satellite and phone and a one
(English Wikipedia, "Dilution of precision (navigation)"). The errors here are drawn from the bell
curve, the same for all satellites and independent, with a generator whose seed is given
(Mulberry32); real ones are neither.

**The orbit and its clocks** (:func:`height_km`, :func:`clock_gain`). Half a sidereal day by
Kepler's third law; the satellites' clocks run fast by ``Φ₀/c² − 3GM/(2ac²)`` against clocks at sea
level (Ashby, eq. 35; ``Φ₀`` includes the Earth's rotation).

Left out: the air, which slows the signal, echoes from walls, the satellites' motion and the
Earth's turning during the 0.07 to 0.08 s of the signal's way, the satellites' own clock and
orbit errors, and how the phone reads the signals out of the noise.
"""

from __future__ import annotations

import math
from collections.abc import Iterator, Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.cart_pole_matrix import inverse, solve

__all__ = [
    "EARTH_KM",
    "EXHIBIT_SEED",
    "FIXES",
    "KM_PER_MS",
    "LEAST_GAP_DEG",
    "MOST_CLOCK_MS",
    "MOST_JITTER_NS",
    "MOST_SIDE_DEG",
    "ORBIT_KM",
    "ORBIT_KM_S",
    "PHONE_M",
    "Figures",
    "Sky",
    "clock_gain",
    "crossing_km",
    "dilution",
    "figures",
    "fixes_m",
    "height_km",
    "miss_km",
    "places_km",
    "ranges_km",
    "reading_m",
    "reckon",
    "rings_km",
    "side_deg",
    "solved",
    "spread",
]

#: Light's way in a millisecond, km; a nanosecond gives as many millionths of it, 0.30 m.
KM_PER_MS = 299.792458
#: The Earth's mean radius, km.
EARTH_KM = 6371.0
#: The orbit's radius, km: :func:`height_km` over the Earth's middle, to a kilometre.
ORBIT_KM = 26_562.0
#: The Earth's pull, G·M in m³/s² (WGS 84), and its turn against the stars, s.
EARTH_GM = 3.986004418e14
SIDEREAL_DAY_S = 86_164.0905
#: The pull and the turning at sea level over c² (Ashby 2003, eq. 18: −6.96927·10⁻¹⁰).
SEA_LEVEL = -6.96927e-10
DAY_S = 86_400.0
#: The satellites' speed round the Earth's middle, km/s.
ORBIT_KM_S = math.sqrt(EARTH_GM / (ORBIT_KM * 1000)) / 1000
#: How near a phone's place typically is under an open sky, m (GPS.gov, "GPS Accuracy").
PHONE_M = 4.9

#: How far to the side a satellite may stand, degrees at the Earth's middle (there it is 17° above
#: the horizon), and how close to the next.
MOST_SIDE_DEG = 60.0
LEAST_GAP_DEG = 8.0
#: How wrong the phone's clock may be, and the correction, ms; how uneven the readings, ns.
MOST_CLOCK_MS = 5.0
MOST_JITTER_NS = 30.0
#: The dots of the cloud, and the page's first seed.
FIXES = 200
EXHIBIT_SEED = 137

#: Newton's method stops when a step moves less than this, km, or gives up.
_CLOSE_KM = 1e-7
_MOST_STEPS = 20
_MASK = 0xFFFFFFFF

Point = tuple[float, float]


@dataclass(frozen=True)
class Sky:
    """Three satellites, the phone's clock, and what the reader has taken off it."""

    #: Where satellites 1 (left), 2 (right) and 3 (between) stand: degrees at the Earth's middle
    #: from the phone's vertical, to the right counted positive.
    left_deg: float = -40.0
    right_deg: float = 45.0
    third_deg: float = 5.0
    #: How much the phone's clock is fast, ms (slow where negative), and what is taken off it.
    fast_ms: float = 3.0
    taken_ms: float = 0.0
    #: The scatter of one reading, one standard deviation, ns.
    jitter_ns: float = 10.0

    def __post_init__(self) -> None:
        if not (self.left_deg >= -MOST_SIDE_DEG and self.right_deg <= MOST_SIDE_DEG):
            raise ValueError(f"a satellite stands at most {MOST_SIDE_DEG:g} degrees to the side")
        if not (self.third_deg - self.left_deg >= LEAST_GAP_DEG and self.right_deg - self.third_deg >= LEAST_GAP_DEG):
            raise ValueError(f"the third satellite stands between the others, {LEAST_GAP_DEG:g} degrees off or more")
        if not (abs(self.fast_ms) <= MOST_CLOCK_MS and abs(self.taken_ms) <= MOST_CLOCK_MS):
            raise ValueError(f"the clock and its correction are at most {MOST_CLOCK_MS:g} ms")
        if not 1 <= self.jitter_ns <= MOST_JITTER_NS:
            raise ValueError(f"a reading scatters by 1 to {MOST_JITTER_NS:g} ns")


@dataclass(frozen=True)
class Figures:
    """What the page prints for a :class:`Sky`."""

    #: The rings' radii, km.
    rings_km: tuple[float, ...]
    #: Where rings 1 and 2 cross, km to the right of and above the Earth's middle, and how far
    #: from the phone; none where they are too short to meet.
    crossing_km: Point | None
    off_km: float | None
    #: How far the crossing lies outside the third ring, km; inside where negative.
    miss_km: float | None
    #: The place's blur for one of reading error: across, upwards; and in metres, both together.
    across: float
    up: float
    blur_m: float


# ── the places and the rings ────────────────────────────────────────────────


def places_km(sky: Sky) -> tuple[Point, ...]:
    """Satellites 1, 2 and 3, km to the right of and above the Earth's middle."""
    angles = (math.radians(a) for a in (sky.left_deg, sky.right_deg, sky.third_deg))
    return tuple((ORBIT_KM * math.sin(a), ORBIT_KM * math.cos(a)) for a in angles)


def _apart(p: Point, q: Point) -> float:
    return math.hypot(p[0] - q[0], p[1] - q[1])


def ranges_km(sky: Sky) -> tuple[float, ...]:
    """What the phone reckons with its clock as it is: each distance, and ``c·b`` more."""
    return tuple(_apart(s, (0.0, EARTH_KM)) + KM_PER_MS * sky.fast_ms for s in places_km(sky))


def rings_km(sky: Sky) -> tuple[float, ...]:
    """The rings' radii with the correction taken off."""
    return tuple(p - KM_PER_MS * sky.taken_ms for p in ranges_km(sky))


def crossing_km(sky: Sky) -> Point | None:
    """Where rings 1 and 2 cross, on the Earth's side of the line between the satellites."""
    (x1, y1), (x2, y2), _ = places_km(sky)
    r1, r2, _ = rings_km(sky)
    d = math.hypot(x2 - x1, y2 - y1)
    ex, ey = (x2 - x1) / d, (y2 - y1) / d
    along = (r1 * r1 - r2 * r2 + d * d) / (2 * d)
    square = r1 * r1 - along * along
    if square < 0:
        return None
    # Satellite 1 left, 2 right: a quarter turn clockwise from the line points at the Earth.
    down = math.sqrt(square)
    return x1 + along * ex + down * ey, y1 + along * ey - down * ex


def miss_km(sky: Sky) -> float | None:
    """How far the crossing lies outside the third ring, km; negative inside."""
    at = crossing_km(sky)
    return None if at is None else _apart(at, places_km(sky)[2]) - rings_km(sky)[2]


# ── the reckoning ───────────────────────────────────────────────────────────


def solved(satellites: Sequence[Point], ranges: Sequence[float]) -> list[tuple[float, float, float]]:
    """Newton's method from the Earth's middle and a right clock: every step's place, km, and how
    much the clock is fast, ms, the start first."""
    x, y, late = 0.0, 0.0, 0.0
    steps = [(x, y, late)]
    for _ in range(_MOST_STEPS):
        rows, off = [], []
        for (sx, sy), p in zip(satellites, ranges, strict=True):
            r = math.hypot(x - sx, y - sy)
            rows.append([(x - sx) / r, (y - sy) / r, 1.0])
            off.append(p - r - late)
        dx, dy, dlate = solve(rows, off)
        x, y, late = x + dx, y + dy, late + dlate
        steps.append((x, y, late / KM_PER_MS))
        if abs(dx) + abs(dy) + abs(dlate) < _CLOSE_KM:
            return steps
    raise ValueError("the reckoning found no place")


def reckon(sky: Sky) -> list[tuple[float, float, float]]:
    """The phone's reckoning for this sky, step by step; the correction plays no part."""
    return solved(places_km(sky), ranges_km(sky))


# ── the blur ────────────────────────────────────────────────────────────────


def reading_m(jitter_ns: float) -> float:
    """What a reading's scatter makes of a distance, m."""
    return KM_PER_MS * jitter_ns / 1000


def _undone(sky: Sky) -> list[list[float]]:
    """``G⁻¹``: from the readings' errors to the place's and the clock's."""
    rows = []
    for sx, sy in places_km(sky):
        r = math.hypot(sx, EARTH_KM - sy)
        rows.append([-sx / r, (EARTH_KM - sy) / r, 1.0])
    return inverse(rows)


def dilution(sky: Sky) -> tuple[float, float]:
    """The place's scatter across and upwards, for readings that scatter by one."""
    across, up, _ = _undone(sky)
    return math.hypot(*across), math.hypot(*up)


def spread(directions: Sequence[tuple[float, float]]) -> tuple[float, float]:
    """The same in space for four satellites, each by its height above the horizon and its bearing,
    degrees: the scatter across, both ways together, and upwards."""
    rows = []
    for height, bearing in directions:
        h, b = math.radians(height), math.radians(bearing)
        rows.append([-math.cos(h) * math.sin(b), -math.cos(h) * math.cos(b), -math.sin(h), 1.0])
    east, north, up, _ = inverse(rows)
    return math.hypot(*east, *north), math.hypot(*up)


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``, evenly in [0, 1)."""
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    state = seed
    while True:
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield (t ^ (t >> 14)) / 4294967296


def fixes_m(sky: Sky, seed: int) -> tuple[Point, ...]:
    """:data:`FIXES` places found one after the other, m across and above the phone, each from
    three readings with errors of their own (Box and Muller's bell curve, two draws an error)."""
    across, up, _ = _undone(sky)
    size = reading_m(sky.jitter_ns)
    draw = _draws(seed)
    out = []
    for _ in range(FIXES):
        errors = []
        for _ in range(3):
            far = math.sqrt(-2 * math.log(1 - next(draw)))
            errors.append(size * far * math.cos(2 * math.pi * next(draw)))
        out.append(
            (
                sum(a * e for a, e in zip(across, errors, strict=True)),
                sum(u * e for u, e in zip(up, errors, strict=True)),
            )
        )
    return tuple(out)


# ── the orbit and its clocks ────────────────────────────────────────────────


def height_km() -> float:
    """How high a satellite flies that goes round in half a sidereal day, km above the ground."""
    half = SIDEREAL_DAY_S / 2
    return float(math.cbrt(EARTH_GM * half * half / (4 * math.pi**2))) / 1000 - EARTH_KM


def clock_gain() -> float:
    """By what share a satellite's clock runs fast against one at sea level."""
    a = ORBIT_KM * 1000
    c = KM_PER_MS * 1e6
    return -(3 * EARTH_GM / (2 * a * c * c) + SEA_LEVEL)


def side_deg(height_deg: float) -> float:
    """At which angle at the Earth's middle a satellite stands ``height_deg`` above the horizon."""
    if not 0 <= height_deg <= 90:
        raise ValueError("a satellite stands 0 to 90 degrees above the horizon")
    return 90 - height_deg - math.degrees(math.asin(EARTH_KM / ORBIT_KM * math.cos(math.radians(height_deg))))


def figures(sky: Sky) -> Figures:
    """The page's figures."""
    at = crossing_km(sky)
    across, up = dilution(sky)
    return Figures(
        rings_km=rings_km(sky),
        crossing_km=at,
        off_km=None if at is None else _apart(at, (0.0, EARTH_KM)),
        miss_km=miss_km(sky),
        across=across,
        up=up,
        blur_m=math.hypot(across, up) * reading_m(sky.jitter_ns),
    )
