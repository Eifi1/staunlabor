"""Circles round the pole star: how the night sky turns, seen from any latitude.

A camera on a tripod with its shutter left open draws every star as an arc. The page (``startrails``) turns the sky over a
visitor who chooses where on the Earth he stands, which way he looks and how long the shutter stays open.

**The turning** (:func:`figures`). The stars are taken as fixed directions; the Earth turns once in a sidereal day,
23.9344696 h (Wikipedia, "Sidereal time"), so the sky seems to turn the other way about the two celestial poles, by
15.041 degrees an hour. A star at the declination ``δ`` (its angle from the celestial equator) covers ``cos δ`` of that
along its circle (Wikipedia, "Diurnal motion").

**Where a star stands** (:func:`direction`). From the latitude ``φ``, the declination and the hour angle ``h`` (how far the
star has turned since it stood highest) follow its parts towards the north, the east and straight up; the last is
``sin a = sin φ·sin δ + cos φ·cos δ·cos h`` (Wikipedia, "Astronomical coordinate systems"). So the pole stands as high as
the latitude, a star is at most ``90° − |φ − δ|`` and at least ``|φ + δ| − 90°`` high, and it is up while
``cos h > −tan φ·tan δ`` (Wikipedia, "Sunrise equation"). It meets the horizon at the angle ``ψ``, ``cos ψ = sin|φ|/cos δ``,
derived here: on the equator 90 degrees for every star, and for ``δ = 0`` the ``90° − φ`` of Wikipedia's "Star trail".

**The picture** (:func:`picture`). The half of the sky in front of the camera as a half disc, projected stereographically
about the point of the horizon it looks at: that projection keeps every circle a circle (Wikipedia, "Stereographic
projection"), and this one the horizon straight.

**What it leaves out.** The bending of light in the air, which lifts a star at the horizon by about half a degree; the
Sun, whose daylight ends every real exposure outside the polar night; hills, and the height of the eye. The slow wander of
the axis among the stars (25,700 years a round) and the stars' own motions. The scattered stars of the drawing are no real
ones; only the pole star stands at its real distance from the pole.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: One turn of the Earth against the stars, hours.
SIDEREAL_DAY_H = 23.9344696
#: How far the page lets each go: the latitude (south negative), the shutter's time, the marked star's declination.
LATITUDE_DEG = (-90.0, 90.0)
OPEN_H = (0.0, SIDEREAL_DAY_H)
DECLINATION_DEG = (-90.0, 90.0)
#: The page's four places.
PLACES = {"pole": 90.0, "middle": 47.0, "equator": 0.0, "south": -34.0}
#: The picture leaves out what lies further behind the camera than this (ahead 1, beside it 0, straight behind -1).
BEHIND = -0.5
#: An angle counts as naught below this, degrees: only rounding.
FLAT_DEG = 1e-9


def _within(name: str, value: float, bounds: tuple[float, float]) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(f"the {name} is {bounds[0]:g} to {bounds[1]:g}")


@dataclass(frozen=True)
class Watch:
    """Where the visitor stands, how long the shutter has been open, and which star is marked."""

    latitude_deg: float = 47.0
    open_h: float = 3.0
    #: The marked star's angle from the celestial equator; Vega's.
    declination_deg: float = 38.78

    def __post_init__(self) -> None:
        _within("latitude", self.latitude_deg, LATITUDE_DEG)
        _within("time", self.open_h, OPEN_H)
        _within("declination", self.declination_deg, DECLINATION_DEG)


@dataclass(frozen=True)
class WatchFigures:
    #: How high the visible celestial pole stands.
    pole_deg: float
    #: How far the sky has turned, and how long the marked star's trail is on the sky.
    turned_deg: float
    trail_deg: float
    #: The marked star's highest and lowest place in a turn; below the horizon negative.
    highest_deg: float
    lowest_deg: float
    #: "always" up, "never" up, "crosses" the horizon, or stays on the "edge".
    course: str
    #: How long it is above the horizon in one turn.
    up_h: float
    #: The angle at which it meets the horizon; None where it does not cross it.
    steep_deg: float | None
    #: From this latitude on, towards the star's own pole, it never sets.
    never_sets_deg: float


def direction(latitude_deg: float, declination_deg: float, hour_deg: float) -> tuple[float, float, float]:
    """A star's direction as parts towards the north, the east and straight up, together of length one."""
    lat, dec, hour = (math.radians(v) for v in (latitude_deg, declination_deg, hour_deg))
    north = math.cos(lat) * math.sin(dec) - math.sin(lat) * math.cos(dec) * math.cos(hour)
    east = -math.cos(dec) * math.sin(hour)
    up = math.sin(lat) * math.sin(dec) + math.cos(lat) * math.cos(dec) * math.cos(hour)
    return north, east, up


def picture(north: float, east: float, up: float, azimuth_deg: float) -> tuple[float, float] | None:
    """A direction in the picture of a camera looking at the horizon towards ``azimuth_deg`` (north 0, east 90): how far
    to the right and up. What lies ahead falls inside the circle of radius 1, the horizon on its level diameter and the
    zenith at its top; None for what lies far behind the camera, which the projection would throw out of sight."""
    turn = math.radians(azimuth_deg)
    ahead = north * math.cos(turn) + east * math.sin(turn)
    if ahead < BEHIND:
        return None
    right = east * math.cos(turn) - north * math.sin(turn)
    return right / (1 + ahead), up / (1 + ahead)


def _course(highest: float, lowest: float) -> str:
    if abs(highest) < FLAT_DEG and abs(lowest) < FLAT_DEG:
        return "edge"
    if lowest >= -FLAT_DEG:
        return "always"
    return "never" if highest <= FLAT_DEG else "crosses"


def figures(watch: Watch) -> WatchFigures:
    """The page's numbers for one place, one time and one star."""
    lat, dec = watch.latitude_deg, watch.declination_deg
    turned = 360 * watch.open_h / SIDEREAL_DAY_H
    highest = 90 - abs(lat - dec)
    lowest = abs(lat + dec) - 90
    course = _course(highest, lowest)
    steep = None
    up_h = 0.0 if course == "never" else SIDEREAL_DAY_H
    if course == "crosses":
        rises = math.acos(-math.tan(math.radians(lat)) * math.tan(math.radians(dec)))
        up_h = SIDEREAL_DAY_H * rises / math.pi
        steep = math.degrees(math.acos(math.sin(math.radians(abs(lat))) / math.cos(math.radians(dec))))
    return WatchFigures(
        pole_deg=abs(lat),
        turned_deg=turned,
        trail_deg=turned * math.cos(math.radians(dec)),
        highest_deg=highest,
        lowest_deg=lowest,
        course=course,
        up_h=up_h,
        steep_deg=steep,
        never_sets_deg=90 - abs(dec),
    )
