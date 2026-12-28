"""Shooting stars from one point (the page ``meteorradiant``): the Perseids fly side by side, and in the sky they all come from one place.

A visitor in the middle of Switzerland looks into the night of the Perseids' greatest number, 13 August. He sets the hour, which way he
looks, how faint a star he can still see, and whether the meteors fly side by side or each its own way.

**One direction** (:func:`paths`). The meteors of a shower are "parallel lines in three-dimensional space", and the radiant is their
vanishing point (Wikipedia, "Radiant (meteor shower)"). Here every path runs exactly along one direction, away from the radiant, and glows
from 100 to 80 km above flat ground; the middle, 90 km, is where "most large Perseids burn up" (NASA, 2010). Where in the sky they appear is
spread evenly over all of it higher than 15 degrees.

**The picture** (:func:`picture`). A camera's: straight lines of sight through one point onto a plane, the gnomonic projection, in which
every straight path stays straight. That is why observers plot meteors on such maps, where "you can trace them back to their radiants by
extending their straight line paths" (International Meteor Organization, 2027 Meteor Shower Calendar, §7).

**Where the radiant stands** (:func:`figures`). At right ascension 48 and declination +58 degrees, with the Sun at the ecliptic longitude of
140.0 degrees (IMO, §Perseids). The Sun's right ascension follows from that longitude (Wikipedia, "Astronomical coordinate systems"); at solar
midnight the opposite one stands in the south, and the sky turns on by 15.04 degrees an hour (``star_trails``).

**How many** (:func:`figures`). The zenithal hourly rate turned round: ``HR = ZHR·sin h / r^(6.5 − lm)`` (Wikipedia, "Zenithal hourly rate"),
without clouds, with ZHR 100 (Wikipedia, "Perseids") and ``r = 2.2`` (IMO).

**Why a point** (:func:`apart_deg`). Seen from the eye, the place on a path that lies ``s`` back along it from the place nearest to the eye
stands at the angle ``arctan(b/s)`` from the direction the path comes from, ``b`` being the path's nearest distance.

**What it leaves out.** The Earth's roundness, which matters for the far, low meteors. The pull of the Earth, which bends the paths, and the
braking. The turning of the sky while the hour passes. That the radiant is a small patch and drifts by about a degree a day. That the shower
swells and fades during the night. The brightness: every path is drawn alike. The sine is a rule of thumb that fails with the radiant on the
horizon; here it always stands higher than 22 degrees.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.star_trails import SIDEREAL_DAY_H, direction

#: The middle of Switzerland, degrees north.
LATITUDE_DEG = 47.0
#: The Perseids at their greatest: the radiant's place among the stars, the Sun's ecliptic longitude, the speed, the population index and the
#: zenithal hourly rate.
RADIANT_RA_DEG = 48.0
RADIANT_DEC_DEG = 58.0
SUN_LONGITUDE_DEG = 140.0
SPEED_KM_S = 59.0
POPULATION = 2.2
ZHR = 100.0
#: The faintest star the zenithal hourly rate is reckoned for, magnitudes.
FAINTEST_MAG = 6.5
#: The tilt of the Earth's axis, degrees.
TILT_DEG = 23.4
#: The heights between which a meteor glows, km.
GLOW_KM = (100.0, 80.0)
#: The least height in the sky at which a meteor is drawn, degrees.
LOWEST_DEG = 15.0
#: The camera: how high it looks, degrees, and half the picture's width and height, in units of its distance from the eye.
CAMERA_DEG = 38.0
FRAME = (1.2, 0.85)
#: What lies less far ahead of the camera than this (straight ahead 1) is left out of the picture.
AHEAD = 0.05
#: How far the page lets each go: hours from solar midnight, the way one looks (north 0, east 90), the faintest star seen.
HOURS = (-3.0, 3.0)
LOOK_DEG = (0.0, 360.0)
LIMIT_MAG = (3.0, 6.5)
FLIGHTS = ("parallel", "any")
#: Steps, as shares of a whole, that never repeat: they spread places, hours and flights evenly without a draw.
STEPS = (0.7548776662466927, 0.5698402909980532, 0.6180339887498949, 0.4142135623730951, 0.7320508075688772)
#: The least share of its speed with which a meteor that flies its own way comes down.
STEEP = 0.3

Vector = tuple[float, float, float]
Point = tuple[float, float]


@dataclass(frozen=True)
class Setup:
    """The hour, the way one looks, the faintest star one sees, and how the meteors fly."""

    #: Hours from solar midnight; before it negative.
    hours: float = 2.0
    look_deg: float = 50.0
    limit_mag: float = 6.5
    flight: str = "parallel"

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("hour", self.hours, HOURS),
            ("way one looks", self.look_deg, LOOK_DEG),
            ("faintest star", self.limit_mag, LIMIT_MAG),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"the {name} is {least:g} to {most:g}")
        if self.flight not in FLIGHTS:
            raise ValueError("the meteors fly parallel or any way")


@dataclass(frozen=True)
class RadiantFigures:
    #: How high the radiant stands, and in which direction (north 0, east 90).
    height_deg: float
    azimuth_deg: float
    #: "in" the picture, "outside" it but ahead, or "behind" the camera.
    where: str
    #: The share of the zenithal rate that its height leaves, and that the brightness of the sky leaves.
    sine: float
    seen: float
    #: The meteors one person sees in an hour, and as whole ones, as many as are drawn.
    rate_h: float
    count: int
    #: How long a Perseid's glowing path is, and how long it flies along it.
    trail_km: float
    flight_s: float


@dataclass(frozen=True)
class Path:
    """A meteor's glowing path: its two ends seen from the visitor (north, east, up), km, and when in the hour it comes, as a share."""

    start: Vector
    end: Vector
    at: float


@dataclass(frozen=True)
class Streak:
    """A path in the picture: its two ends, the way back along it, and when it comes; ``number`` is its place among the hour's paths."""

    number: int
    start: Point
    end: Point
    back: Point
    at: float


def sun_ra_deg() -> float:
    """The Sun's right ascension: ``tan α = tan λ·cos ε``, in the quadrant of ``λ``."""
    longitude = math.radians(SUN_LONGITUDE_DEG)
    return math.degrees(math.atan2(math.sin(longitude) * math.cos(math.radians(TILT_DEG)), math.cos(longitude)))


def star(ra_deg: float, dec_deg: float, hours: float) -> Vector:
    """Where a star stands ``hours`` from solar midnight, as parts towards the north, the east and straight up."""
    south = sun_ra_deg() + 180 + 360 * hours / SIDEREAL_DAY_H
    return direction(LATITUDE_DEG, dec_deg, south - ra_deg)


def _seen_by_camera(towards: Vector, look_deg: float) -> Vector:
    """A direction's parts to the camera's right, up in its picture, and ahead."""
    turn, tilt = math.radians(look_deg), math.radians(CAMERA_DEG)
    north, east, up = towards
    level = north * math.cos(turn) + east * math.sin(turn)
    right = east * math.cos(turn) - north * math.sin(turn)
    return right, up * math.cos(tilt) - level * math.sin(tilt), level * math.cos(tilt) + up * math.sin(tilt)


def picture(towards: Vector, look_deg: float) -> Point | None:
    """Where a direction falls in the picture, to the right and up from its middle; None beside and behind the camera."""
    right, over, ahead = _seen_by_camera(towards, look_deg)
    if ahead < AHEAD * math.hypot(*towards):
        return None
    return right / ahead, over / ahead


def _share(k: int, step: float) -> float:
    """The ``k``-th of a row of numbers from 0 to 1 that fill the space between evenly, however many there are."""
    return (k * step) % 1.0


def _any_way(k: int) -> Vector:
    """Where the ``k``-th meteor comes from if each flies its own way: evenly from the whole sky but its lowest part."""
    up = STEEP + (1 - STEEP) * _share(k, STEPS[3])
    round_ = 2 * math.pi * _share(k, STEPS[4])
    level = math.sqrt(1 - up * up)
    return level * math.cos(round_), level * math.sin(round_), up


def paths(setup: Setup) -> list[Path]:
    """The hour's meteors: the middle of each path evenly somewhere in the sky, its ends where it enters and leaves the glowing layer."""
    top, foot = GLOW_KM
    low = math.sin(math.radians(LOWEST_DEG))
    radiant = star(RADIANT_RA_DEG, RADIANT_DEC_DEG, setup.hours)
    out = []
    for k in range(1, figures(setup).count + 1):
        up = low + (1 - low) * _share(k, STEPS[0])
        round_ = 2 * math.pi * _share(k, STEPS[1])
        away = (top + foot) / 2 / up * math.sqrt(1 - up * up)
        from_ = radiant if setup.flight == "parallel" else _any_way(k)
        half = (top - foot) / 2 / from_[2]
        middle = (away * math.cos(round_), away * math.sin(round_))
        out.append(
            Path(
                start=(middle[0] + half * from_[0], middle[1] + half * from_[1], top),
                end=(middle[0] - half * from_[0], middle[1] - half * from_[1], foot),
                at=_share(k, STEPS[2]),
            )
        )
    return out


def streaks(setup: Setup) -> list[Streak]:
    """The hour's meteors as the camera sees them, without those beside and behind it. The way back along a path is the way its picture
    moves as one goes back along it: to the radiant's place in the picture, where that lies ahead."""
    out = []
    for number, path in enumerate(paths(setup)):
        start, end = picture(path.start, setup.look_deg), picture(path.end, setup.look_deg)
        if start is None or end is None:
            continue
        from_: Vector = (path.start[0] - path.end[0], path.start[1] - path.end[1], path.start[2] - path.end[2])
        right, over, ahead = _seen_by_camera(from_, setup.look_deg)
        back = (right - start[0] * ahead, over - start[1] * ahead)
        size = math.hypot(*back)
        out.append(Streak(number, start, end, (back[0] / size, back[1] / size), path.at))
    return out


def apart_deg(nearest_km: float, back_km: float) -> float:
    """``arctan(b/s)``: how far from the direction a path comes from one sees the place ``back_km`` back along it."""
    if not (nearest_km > 0 and back_km > 0 and math.isfinite(nearest_km) and math.isfinite(back_km)):
        raise ValueError("both distances are more than naught")
    return math.degrees(math.atan2(nearest_km, back_km))


def figures(setup: Setup) -> RadiantFigures:
    """The page's numbers for one hour, one way to look and one sky."""
    radiant = star(RADIANT_RA_DEG, RADIANT_DEC_DEG, setup.hours)
    north, east, sine = radiant
    spot = picture(radiant, setup.look_deg)
    where = "behind"
    if spot is not None:
        where = "in" if abs(spot[0]) <= FRAME[0] and abs(spot[1]) <= FRAME[1] else "outside"
    seen = POPULATION ** (setup.limit_mag - FAINTEST_MAG)
    rate = ZHR * sine * seen
    trail = (GLOW_KM[0] - GLOW_KM[1]) / sine
    return RadiantFigures(
        height_deg=math.degrees(math.asin(sine)),
        azimuth_deg=math.degrees(math.atan2(east, north)),
        where=where,
        sine=sine,
        seen=seen,
        rate_h=rate,
        count=math.floor(rate + 0.5),
        trail_km=trail,
        flight_s=trail / SPEED_KM_S,
    )
