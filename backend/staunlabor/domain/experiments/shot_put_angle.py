"""The shot starts above the shoulder (the page ``shotput``): at which angle a shot flies farthest, reckoned with more and more of the
person who puts it.

A ball that starts and lands on the ground goes farthest at 45 degrees. A shot leaves the hand some two metres up, and that alone lowers
the best angle to about 41 degrees; the best putters of the world put at 37 on average. N. P. Linthorne ("Optimum release angle in the
shot put", J. Sports Sci. 19, 359-372, 2001, https://doi.org/10.1080/02640410152006135) explained the rest with five college putters whom
A. V. Maheras had filmed (1995) at angles from 16 to 54 degrees, always with full effort. This is his calculation.

**The flight** (his equation 1) is a parabola without air from the hand to the shot's middle at rest on level ground.

**What counts** (``counts``), each with all of the one before it but the held height:

* ``ground``: a ball from the ground; the same speed at every angle.
* ``shoulder``: from the height of the hand at the man's own angle; still the same speed. This is the older calculation of
  D. B. Lichtenberg and J. G. Wills (1978).
* ``weight``: the hand rises with the arm (equation 3), and he pushes with the same force at every angle along 1.65 m. Of the force, a part
  carries the shot, the more the steeper; the rest makes it fast (equation 9, his model A).
* ``body``: the force itself falls by some newtons with every degree, for a body pushes forwards more strongly than upwards (equations 10
  and 11, his model B). He fitted force and loss to each man's throws (table 3), shoulder and arm too (table 2).

**This page's own**: the held speed, height and force of the first three are those of the ``body`` model at the man's own angle (table 1), so
that they part from one throw; and ``force_pct``, a stronger or weaker man, his force and its loss times one factor.

**What it leaves out**: the air (8 cm of the first man's distance, by the paper), how far the hand is ahead of the board, the glide or turn
before the push but for the 2.5 m/s it leaves the shot, the bend of the push's path; and that a man may rise on his toes.

The best angle is found by trying every tenth of a degree.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G_M_S2 = 9.81
#: The men's shot, and its radius as the paper takes it.
MASS_KG = 7.26
RADIUS_M = 0.06
#: The push: along how long a way, and how fast the shot already is as it begins (his choice for all five men).
PATH_M = 1.65
START_M_S = 2.5

ANGLE_DEG = (15.0, 55.0)
FORCE_PCT = (80.0, 120.0)
#: How many parts of a degree the search tries.
PARTS = 10

COUNTS = ("ground", "shoulder", "weight", "body")


@dataclass(frozen=True)
class Putter:
    """One of the five men: shoulder height and arm (table 2, fitted), force put level and its loss for every degree (table 3), the angle
    he puts at by himself, its scatter, and the official distance there (table 1)."""

    shoulder_m: float
    arm_m: float
    force_n: float
    loss_n: float
    own_deg: float
    spread_deg: float
    own_m: float


ATHLETES = {
    "first": Putter(1.68, 0.87, 462.0, 3.2, 34.1, 1.5, 15.9),
    "second": Putter(1.55, 1.04, 365.0, 1.6, 31.0, 1.9, 15.6),
    "third": Putter(1.60, 0.98, 392.0, 2.4, 34.9, 2.6, 15.1),
    "fourth": Putter(1.60, 0.93, 338.0, 1.6, 36.4, 2.4, 14.6),
    "fifth": Putter(1.50, 1.13, 407.0, 3.7, 31.6, 1.7, 13.8),
}


@dataclass(frozen=True)
class Put:
    """A put: who, what counts, how steeply, and his force in percent of the fitted one."""

    athlete: str = "first"
    counts: str = "body"
    angle_deg: float = 45.0
    force_pct: float = 100.0


@dataclass(frozen=True)
class Figures:
    """The put. ``force_n``, ``net_n`` (what is left of it to make the shot faster) and ``push_s`` are naught where the speed is given."""

    range_m: float
    release_m: float
    speed_m_s: float
    flight_s: float
    top_m: float
    force_n: float
    net_n: float
    push_s: float


@dataclass(frozen=True)
class Best:
    angle_deg: float
    range_m: float


def _check(put: Put) -> Putter:
    if put.athlete not in ATHLETES:
        raise ValueError("the athlete is first, second, third, fourth or fifth")
    if put.counts not in COUNTS:
        raise ValueError(f"what counts is one of {', '.join(COUNTS)}")
    if not ANGLE_DEG[0] <= put.angle_deg <= ANGLE_DEG[1]:
        raise ValueError(f"the angle in degrees is {ANGLE_DEG[0]:g} to {ANGLE_DEG[1]:g}")
    if not FORCE_PCT[0] <= put.force_pct <= FORCE_PCT[1]:
        raise ValueError(f"the force in percent is {FORCE_PCT[0]:g} to {FORCE_PCT[1]:g}")
    return ATHLETES[put.athlete]


def _net(force: float, angle: float) -> float:
    """Of a force that keeps the shot on a straight way at this angle, what is left along the way after the weight (equation 9)."""
    weight = MASS_KG * G_M_S2
    across = weight * math.cos(math.radians(angle))
    return math.sqrt(force * force - across * across) - weight * math.sin(math.radians(angle))


def _speed(net: float) -> float:
    """How fast the shot is after the push (equation 7)."""
    return math.sqrt(START_M_S**2 + 2 * net * PATH_M / MASS_KG)


def figures(put: Put) -> Figures:
    """The put at its angle."""
    man = _check(put)
    pushed = put.counts in ("weight", "body")
    # Force and loss belong to the throw at his own angle, unless the body counts.
    at = put.angle_deg if put.counts == "body" else man.own_deg
    force = (man.force_n - man.loss_n * at) * put.force_pct / 100
    net = _net(force, put.angle_deg if pushed else man.own_deg)
    speed = _speed(net)
    arm = put.angle_deg if pushed else man.own_deg
    release = RADIUS_M if put.counts == "ground" else man.shoulder_m + man.arm_m * math.sin(math.radians(arm))
    up = speed * math.sin(math.radians(put.angle_deg))
    flight = (up + math.sqrt(up * up + 2 * G_M_S2 * (release - RADIUS_M))) / G_M_S2
    return Figures(
        range_m=speed * math.cos(math.radians(put.angle_deg)) * flight,
        release_m=release,
        speed_m_s=speed,
        flight_s=flight,
        top_m=release + up * up / (2 * G_M_S2),
        force_n=force if pushed else 0.0,
        net_n=net if pushed else 0.0,
        push_s=2 * PATH_M / (START_M_S + speed) if pushed else 0.0,
    )


def best_angle(athlete: str, counts: str, force_pct: float) -> Best:
    """The angle that carries farthest, to a tenth of a degree."""
    best = Best(ANGLE_DEG[0], 0.0)
    for part in range(int(ANGLE_DEG[0]) * PARTS, int(ANGLE_DEG[1]) * PARTS + 1):
        found = figures(Put(athlete, counts, part / PARTS, force_pct)).range_m
        if found > best.range_m:
            best = Best(part / PARTS, found)
    return best


def curve(athlete: str, counts: str, force_pct: float) -> tuple[float, ...]:
    """The distance at every whole degree, metres."""
    return tuple(
        figures(Put(athlete, counts, float(angle), force_pct)).range_m
        for angle in range(int(ANGLE_DEG[0]), int(ANGLE_DEG[1]) + 1)
    )
