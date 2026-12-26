"""Why nobody jumps at 45 degrees: a long jump at any take-off angle, with the speed a jumper really has at that angle.

A body thrown from the ground at a given speed goes farthest at 45 degrees. A long jumper has no given speed: he has a fast run
ahead and a much weaker push upwards, and the push costs run. N. P. Linthorne, M. S. Guzman and L. A. Bridgett ("Optimum take-off
angle in the long jump", J. Sports Sci. 23, 703-712, 2005, https://bura.brunel.ac.uk/handle/2438/544) let three experienced men
jump at every angle, always with full effort, measured their speed at the take-off, and put it into the flight of a thrown body.
This is their calculation.

**The jump** (:func:`figures`). The official distance is a sum of three (their equation 1): how far the centre of mass is ahead of
the line at the take-off, how far it flies, and how far ahead of it the sand is broken. The flight is a parabola without air from
the height at the take-off to the lower one at the landing (their equation 2). Speed (equation 4, table III), take-off height
(equation 5, table IV) and take-off distance (equation 7, table V) are their fits to each man's jumps; landing height and distance
(equations 6 and 8) they did not film but took from standing long jumps, scaled with the body's height.

**The speed held** (``held``). The textbook's jump beside it: the same body, but at every angle the speed of the man's
competition jumps (their table II). It is nobody's jump; it shows what the 45 degrees assume.

**The best angle** (:func:`best_angle`) is found by trying every tenth of a degree.

**This page's own**: ``pace``, a faster or slower man, all of whose take-off speeds are the measured ones times one factor.

**What it leaves out**: the air, which matters far less than the weight here (they cite Ward-Smith 1985); a jumper's fall back into
the sand; the scatter from jump to jump, 4 % in speed for the first man. The angles end at 50 degrees, for the take-off distance is
fitted below some 60 only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G_M_S2 = 9.81

#: What the page lets one set: the angle, in tenths of a degree when searched, and the speeds in percent of the measured ones.
ANGLE_DEG = (5.0, 50.0)
PACE = (90.0, 110.0)
#: How many parts of a degree the search tries.
PARTS = 10

#: The landing, for a body one metre tall: height and its growth per degree (equation 6), distance and its loss (equation 8).
LANDS_HIGH = (0.27, 0.0038)
LANDS_AHEAD = (0.17, 0.0020)


@dataclass(frozen=True)
class Athlete:
    """One of the three men: his height and best jump (table I), the fits (tables III, IV, V), his competition jumps (table II)."""

    height_m: float
    record_m: float
    fastest_m_s: float
    slowest_m_s: float
    slope: float
    bend_deg: float
    tallest_m: float
    stoop: float
    rises: float
    leans: float
    straightens: float
    usual_m_s: float
    usual_deg: float
    usual_m: float


ATHLETES = {
    "first": Athlete(1.88, 8.30, 9.9, 3.9, 6.8, 30.2, 1.34, 0.37, 0.058, 0.34, 0.0053, 9.56, 21.4, 7.89),
    "second": Athlete(1.80, 7.94, 10.7, 3.1, 4.0, 36.8, 1.29, 0.20, 0.070, 0.31, 0.0058, 9.78, 23.5, 7.80),
    "third": Athlete(1.75, 7.58, 8.8, 3.9, 6.0, 38.2, 1.40, 0.51, 0.035, 0.40, 0.0067, 8.70, 22.7, 7.05),
}


@dataclass(frozen=True)
class Jump:
    """A jump: who, how steeply off the board, and his speeds in percent of the measured ones."""

    athlete: str = "first"
    angle_deg: float = 45.0
    pace: float = 100.0


@dataclass(frozen=True)
class Figures:
    """The jump with the speed he has at this angle, and the reach of the same one with his competition speed (``held``)."""

    reach_m: float
    flight_m: float
    ahead_of_line_m: float
    lands_ahead_m: float
    takeoff_height_m: float
    landing_height_m: float
    speed_m_s: float
    ahead_m_s: float
    up_m_s: float
    rise_m: float
    time_s: float
    held_speed_m_s: float
    held_m: float
    held_rise_m: float


@dataclass(frozen=True)
class Best:
    angle_deg: float
    reach_m: float


@dataclass(frozen=True)
class Point:
    """The curves at one angle: his speed ahead and upwards, how far he gets, and how far with the speed held."""

    angle_deg: float
    ahead_m_s: float
    up_m_s: float
    reach_m: float
    held_m: float


def _check(jump: Jump) -> Athlete:
    if jump.athlete not in ATHLETES:
        raise ValueError("the athlete is first, second or third")
    if not ANGLE_DEG[0] <= jump.angle_deg <= ANGLE_DEG[1]:
        raise ValueError(f"the angle in degrees is {ANGLE_DEG[0]:g} to {ANGLE_DEG[1]:g}")
    if not PACE[0] <= jump.pace <= PACE[1]:
        raise ValueError(f"the pace in percent is {PACE[0]:g} to {PACE[1]:g}")
    return ATHLETES[jump.athlete]


def _speed(man: Athlete, angle: float) -> float:
    """Equation 4: near his fastest while flat, falling past the bend towards a jump straight up."""
    return man.slowest_m_s + (man.fastest_m_s - man.slowest_m_s) / (1 + (angle / man.bend_deg) ** man.slope)


def _flight(speed: float, angle: float, drop: float) -> tuple[float, float, float]:
    """A thrown body that lands ``drop`` lower: how long, how far, and how high above its start."""
    up = speed * math.sin(math.radians(angle))
    time = (up + math.sqrt(up * up + 2 * G_M_S2 * drop)) / G_M_S2
    return time, speed * math.cos(math.radians(angle)) * time, up * up / (2 * G_M_S2)


def figures(jump: Jump) -> Figures:
    """The whole jump at its angle, his own and the one with the speed held."""
    man = _check(jump)
    angle = jump.angle_deg
    speed = _speed(man, angle) * jump.pace / 100
    held = man.usual_m_s * jump.pace / 100
    starts = man.tallest_m * math.exp(-man.stoop * math.exp(-man.rises * angle))
    lands = man.height_m * (LANDS_HIGH[0] + LANDS_HIGH[1] * angle)
    before = man.height_m * (man.leans - man.straightens * angle)
    after = man.height_m * (LANDS_AHEAD[0] - LANDS_AHEAD[1] * angle)
    time, flown, rise = _flight(speed, angle, starts - lands)
    _, held_flown, held_rise = _flight(held, angle, starts - lands)
    return Figures(
        reach_m=before + flown + after,
        flight_m=flown,
        ahead_of_line_m=before,
        lands_ahead_m=after,
        takeoff_height_m=starts,
        landing_height_m=lands,
        speed_m_s=speed,
        ahead_m_s=speed * math.cos(math.radians(angle)),
        up_m_s=speed * math.sin(math.radians(angle)),
        rise_m=rise,
        time_s=time,
        held_speed_m_s=held,
        held_m=before + held_flown + after,
        held_rise_m=held_rise,
    )


def best_angle(athlete: str, pace: float, held: bool = False) -> Best:
    """The angle that carries farthest, to a tenth of a degree; with ``held`` for the speed that stays the same."""
    best = Best(ANGLE_DEG[0], 0.0)
    for part in range(int(ANGLE_DEG[0]) * PARTS, int(ANGLE_DEG[1]) * PARTS + 1):
        found = figures(Jump(athlete, part / PARTS, pace))
        reach = found.held_m if held else found.reach_m
        if reach > best.reach_m:
            best = Best(part / PARTS, reach)
    return best


def curve(athlete: str, pace: float) -> tuple[Point, ...]:
    """Both reaches and his two speeds at every whole degree."""
    points = []
    for angle in range(int(ANGLE_DEG[0]), int(ANGLE_DEG[1]) + 1):
        f = figures(Jump(athlete, float(angle), pace))
        points.append(Point(float(angle), f.ahead_m_s, f.up_m_s, f.reach_m, f.held_m))
    return tuple(points)
