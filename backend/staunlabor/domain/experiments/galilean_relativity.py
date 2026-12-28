"""The ball in the moving train (the page ``movingtrain``): where a ball lands that is let go inside a train.

A ball hangs in a gripper under the ceiling of a closed car and is let go. It keeps the speed it had at that moment, the train's. So as long
as the train runs on steadily, the ball stays below the gripper all the way down and lands at the spot straight below it, at any speed; seen
from the platform the same fall is half a parabola, "the horizontal motion occurs at a constant velocity, while the vertical motion
experiences uniform acceleration" (English Wikipedia, "Projectile motion"). Galileo argued so with a stone let go at the top of a ship's mast,
in a letter of 1624 and in the *Dialogue* of 1632 ("Galileo's ship"); Gassendi had weights dropped from the mast of a moving ship (Stanford
Encyclopedia of Philosophy, "Pierre Gassendi").

**The model.** With ``v`` the train's speed at the letting go, ``g`` standard gravity and ``h`` the height, the ball is at ``v·t`` and
``h − ½·g·t²``; it lands after ``√(2h/g)``. The train is at ``v·t`` too, or, if it changes its speed by ``a`` from the letting go on, at
``v·t ± ½·a·t²``; a braking train that comes to a stand before the ball is down stays where it is. What lies between the two is where the ball
is, seen from inside: ahead of the gripper's foot by ``½·a·t²``, which at the landing is ``(a/g)·h``, whatever the speed. That last form is
derived here. A train that has braked for a while already gives the same: at the letting go ball and train still have one speed.

What is ours: the car, the start's 100 km/h and 1.5 m. The start's braking, 1.15 m/s², is the service braking of London's S Stock as English
Wikipedia's "London Underground S Stock" gives it (1.4 m/s² in an emergency).

**Left out**: the air, which in a closed car travels along and slows the ball a little; on an open car the wind of the journey would blow it
back. The earth's turning, bends and jolts, and what the ball does once it is down.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Ride = Literal["steady", "brakes", "gains"]

#: Standard gravity, m/s².
G = 9.80665

#: Whether the train falls behind its even run (1) or gets ahead of it (−1).
_LAG = {"steady": 0.0, "brakes": 1.0, "gains": -1.0}


@dataclass(frozen=True)
class Setup:
    """The train's speed as the ball is let go, km/h, what it does from then on, by how much its speed changes, m/s² (not read in a steady
    ride), and the height of the ball over the floor, m."""

    speed_km_h: float = 100.0
    ride: Ride = "steady"
    change_m_s2: float = 1.15
    height_m: float = 1.5

    def __post_init__(self) -> None:
        if self.ride not in _LAG:
            raise ValueError("ride must be steady, brakes or gains")
        for name, value, least, most in (
            ("speed_km_h", self.speed_km_h, 0, 300),
            ("change_m_s2", self.change_m_s2, 0.2, 3),
            ("height_m", self.height_m, 0.5, 2),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least} to {most}")


@dataclass(frozen=True)
class Moment:
    """One moment: how far the train and the ball have come since the letting go, m, the ball's height, m, and how far it is ahead of the
    spot below the gripper, m, below naught when behind."""

    train_m: float
    ball_m: float
    height_m: float
    ahead_m: float


@dataclass(frozen=True)
class DropFigures:
    """The whole fall: how long it takes, s, how far the train and the ball come meanwhile, m, how far ahead of the spot below the gripper
    the ball lands, m, the train's speed then, km/h, and by what angle such a change of speed tilts the plumb line, degrees."""

    fall_s: float
    train_m: float
    ball_m: float
    ahead_m: float
    end_km_h: float
    tilt_deg: float


def _fall_s(s: Setup) -> float:
    return math.sqrt(2 * s.height_m / G)


def _changing_s(s: Setup, t: float) -> float:
    """For how much of the first ``t`` seconds the train's speed has been changing: a braking train stands in the end."""
    return min(t, s.speed_km_h / 3.6 / s.change_m_s2) if s.ride == "brakes" else t


def moment(s: Setup, t: float) -> Moment:
    """``t`` seconds after the letting go; from the landing on, the landing."""
    if not 0 <= t < math.inf:
        raise ValueError("t must be a time from the letting go on")
    speed = s.speed_km_h / 3.6
    fall = _fall_s(s)
    now = min(t, fall)
    changing = _changing_s(s, now)
    # What the train lacks to the ball, which keeps its speed: while it brakes, and once it stands.
    ahead = _LAG[s.ride] * s.change_m_s2 * changing * (now - changing / 2)
    ball = speed * now
    return Moment(
        train_m=ball - ahead,
        ball_m=ball,
        height_m=s.height_m * (1 - (now / fall) ** 2),
        ahead_m=ahead,
    )


def figures(s: Setup) -> DropFigures:
    """The fall's numbers at one setting."""
    fall = _fall_s(s)
    down = moment(s, fall)
    lost = _LAG[s.ride] * s.change_m_s2 * _changing_s(s, fall)
    return DropFigures(
        fall_s=fall,
        train_m=down.train_m,
        ball_m=down.ball_m,
        ahead_m=down.ahead_m,
        end_km_h=s.speed_km_h - 3.6 * lost,
        tilt_deg=math.degrees(math.atan(abs(_LAG[s.ride]) * s.change_m_s2 / G)),
    )
