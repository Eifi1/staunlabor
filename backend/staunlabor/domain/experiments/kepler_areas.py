"""Fast when near, slow when far (the page ``areas``): why a comet hurries at the
sun. One body on a closed path round the sun, its lap cut into pieces of equal
time, and the area the line from the sun to it sweeps in each: always the same.

**The path** (:func:`at`). Only the sun pulls, by ``GM/r²``, and stands still. The
path is then an ellipse with the sun in one focus, ``r = a·(1 − e·cos E)``, the
helper angle ``E`` from the time by Kepler's equation ``2π·t/T = E − e·sin E``,
``T = 2π·√(a³/GM)`` (Wikipedia, "Kepler's laws of planetary motion", "Kepler's
equation"). Newton's method solves it from ``E = π``: over half a lap the function
bends one way only and is not negative there, so every step comes closer from the
same side, for any eccentricity below one.

**Equal areas** (:func:`figures`, :func:`sweep`). The sun's pull points at the sun
and has no lever arm about it, so the angular momentum stays, and with it
``r²·θ̇/2``, the area swept in a unit of time: ``π·a·b/T``. Nearest and farthest the
path runs square to the line to the sun, so ``r·v`` is the same at both. The half of
the path on the sun's side of the middle takes ``1/2 − e/π`` of the lap (derived:
half the ellipse less the triangle between its two ends and the sun).

**Newton's triangles** (:func:`kicked`). His proof (*Principia*, book I, proposition
I): from ``A`` to ``B`` in a tick, on to ``c`` in the next if nothing pulled; one tug
at ``B`` towards the sun moves ``c`` parallel to that line, to ``C``, and a triangle
over the same base with the same height keeps its area. The size of the tug does not
enter: the law of areas holds for every pull towards one point.

**The bodies**: Halley's comet with the elements of its return in 1986 (JPL Horizons,
rounded), Mercury and the earth with NASA's.

**Left out**: the planets, whose pull changes the comet's lap by years (it has been 74
to 80 years long since 240 BC), and the jets of its own gas; that the sun moves a little too; the
third dimension.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sun's pull, au³/d² (JPL Horizons, "Keplerian GM" of its orbits round the sun).
GM_AU3_D2 = 2.9591220828411951e-04
AU_KM = 149_597_870.7
DAY_S = 86_400.0
YEAR_D = 365.25

#: Half the long axis, au, and the eccentricity. Halley: Horizons has 17.9427 and
#: 0.967279 at the nearest point of 9 February 1986; Mercury and the earth: NASA's fact sheets.
BODIES: dict[str, tuple[float, float]] = {
    "halley": (17.94, 0.9673),
    "mercury": (0.3871, 0.2056),
    "earth": (1.0, 0.0167),
}
#: Where the earth is nearest the sun, degrees from the March equinox's direction, as it stood
#: in 2000 (NASA's "longitude of perihelion"). Seen from the sun the earth stands at 180° in March.
EARTH_PERIHELION_DEG = 102.94719

A_AU = (0.3, 20.0)
MOST_E = 0.98
PARTS = (2, 24)
#: Newton's steps never run out before they settle: 11 at the most over the page's bounds.
KEPLER_STEPS = 60

Point = tuple[float, float]


@dataclass(frozen=True)
class Orbit:
    """What the visitor sets: half the long axis, au, how long drawn the ellipse is, and into how
    many pieces of equal time the lap is cut."""

    a_au: float = BODIES["halley"][0]
    e: float = BODIES["halley"][1]
    parts: int = 12

    def __post_init__(self) -> None:
        if not (math.isfinite(self.a_au) and A_AU[0] <= self.a_au <= A_AU[1]):
            raise ValueError(f"half the long axis is {A_AU[0]:g} to {A_AU[1]:g} au")
        if not (math.isfinite(self.e) and 0 <= self.e <= MOST_E):
            raise ValueError(f"the eccentricity is 0 to {MOST_E:g}")
        if not (float(self.parts).is_integer() and PARTS[0] <= self.parts <= PARTS[1]):
            raise ValueError(f"a lap is cut into {PARTS[0]} to {PARTS[1]} pieces")


@dataclass(frozen=True)
class Moment:
    """The body at one moment: its place from the sun, au, the nearest point on the right; its
    distance, au; its speed's two parts and the speed, km/s."""

    x_au: float
    y_au: float
    r_au: float
    vx_km_s: float
    vy_km_s: float
    speed_km_s: float


@dataclass(frozen=True)
class OrbitFigures:
    """A lap, days; the nearest and farthest distance, au, and the speeds there, km/s; how many
    times faster near than far; the share of the lap on the sun's half of the path; a piece's
    time, days, and area, au²; the days a lap spends within 1 au of the sun."""

    period_d: float
    near_au: float
    far_au: float
    near_km_s: float
    far_km_s: float
    ratio: float
    near_half: float
    piece_d: float
    piece_au2: float
    inside_d: float


def period_d(orbit: Orbit) -> float:
    return math.tau * math.sqrt(orbit.a_au**3 / GM_AU3_D2)


def half_width_au(orbit: Orbit) -> float:
    """Half the short axis."""
    return orbit.a_au * math.sqrt(1 - orbit.e**2)


def helper_angle(e: float, share: float) -> float:
    """Kepler's equation solved: ``E`` after ``share`` of the lap since the nearest point."""
    if not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("a moment lies within one lap")
    # The second half of the lap is the first one's mirror image.
    mean = math.tau * min(share, 1 - share)
    if mean == 0:
        return math.tau * share
    angle = math.pi
    for _ in range(KEPLER_STEPS):
        step = (angle - e * math.sin(angle) - mean) / (1 - e * math.cos(angle))
        angle -= step
        if abs(step) < 1e-14:
            break
    return angle if share <= 0.5 else math.tau - angle


def at(orbit: Orbit, share: float) -> Moment:
    """The body after ``share`` of a lap, counted from the nearest point."""
    angle = helper_angle(orbit.e, share)
    b = half_width_au(orbit)
    r = orbit.a_au * (1 - orbit.e * math.cos(angle))
    # dE/dt = 2π/T · a/r, in km/s for every au of the ellipse's axes.
    rate = math.tau / period_d(orbit) * orbit.a_au / r * AU_KM / DAY_S
    vx = -orbit.a_au * math.sin(angle) * rate
    vy = b * math.cos(angle) * rate
    return Moment(orbit.a_au * (math.cos(angle) - orbit.e), b * math.sin(angle), r, vx, vy, math.hypot(vx, vy))


def sweep(orbit: Orbit, start: float, end: float, points: int) -> list[Point]:
    """``points`` places from ``start`` to ``end`` of the lap, evenly in the helper angle, so the
    bend at the sun gets its share: with the sun the outline of the area swept."""
    if points < 2 or end < start:
        raise ValueError("a piece has a beginning, a later end and two places at least")
    first, last = helper_angle(orbit.e, start), helper_angle(orbit.e, end)
    b = half_width_au(orbit)
    angles = [first + (last - first) * i / (points - 1) for i in range(points)]
    return [(orbit.a_au * (math.cos(v) - orbit.e), b * math.sin(v)) for v in angles]


def inside_d(orbit: Orbit, r_au: float) -> float:
    """The days of a lap spent nearer the sun than ``r_au``."""
    if r_au <= orbit.a_au * (1 - orbit.e):
        return 0.0
    if r_au >= orbit.a_au * (1 + orbit.e):
        return period_d(orbit)
    angle = math.acos((1 - r_au / orbit.a_au) / orbit.e)
    return period_d(orbit) * (angle - orbit.e * math.sin(angle)) / math.pi


def days_between(orbit: Orbit, from_deg: float, to_deg: float) -> float:
    """The days from one direction to another, seen from the sun and counted from the nearest point."""

    def share(deg: float) -> float:
        turns, rest = divmod(deg, 360)
        half = math.radians(rest) / 2
        angle = 2 * math.atan2(math.sqrt(1 - orbit.e) * math.sin(half), math.sqrt(1 + orbit.e) * math.cos(half))
        return turns + (angle - orbit.e * math.sin(angle)) / math.tau

    return period_d(orbit) * (share(to_deg) - share(from_deg))


def figures(orbit: Orbit) -> OrbitFigures:
    near, far = at(orbit, 0.0), at(orbit, 0.5)
    lap = period_d(orbit)
    return OrbitFigures(
        period_d=lap,
        near_au=near.r_au,
        far_au=far.r_au,
        near_km_s=near.speed_km_s,
        far_km_s=far.speed_km_s,
        ratio=(1 + orbit.e) / (1 - orbit.e),
        near_half=0.5 - orbit.e / math.pi,
        piece_d=lap / orbit.parts,
        piece_au2=math.pi * orbit.a_au * half_width_au(orbit) / orbit.parts,
        inside_d=inside_d(orbit, 1.0),
    )


def kicked(a: Point, b: Point, tug: float) -> tuple[Point, Point]:
    """Newton's next tick, the sun at the origin: where the body would be without a pull (``c``),
    and with one tug at ``b`` towards the sun, ``tug`` times that line long (``C``)."""
    c = (2 * b[0] - a[0], 2 * b[1] - a[1])
    return c, (c[0] - tug * b[0], c[1] - tug * b[1])
