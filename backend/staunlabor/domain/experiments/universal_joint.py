"""The joint that jerks (the page ``cardanjoint``): three shafts in a row, joined by two universal joints (Hooke's or Cardan joints), the
first one turned evenly.

**One joint.** Each shaft ends in a fork, and a cross with two arms at right angles sits in both. That the arms stay at right angles gives
``tan φ = tan θ / cos β`` (Wikipedia "Universal joint"; H. Stachel, TU Wien, equation 2), with ``θ`` the driving fork's angle from the plane
of the bend, ``φ`` the driven one's from the upright to it, ``β`` the bend. So the driven shaft turns
``cos β / (1 − sin²β·cos²θ)`` times as fast: between ``cos β`` and ``1/cos β``, each twice a turn.

**Two joints.** The middle shaft's second fork drives the second joint. With its two forks in line (``twist_deg`` = 0) that joint is a
quarter turn behind the first and takes back what the first gave, if both bends are equal; at 90° they add up. **Derived here:** one joint
is a stretching of the plane by ``1/cos β``, two are two stretchings with a turn between, and that is again a stretching: any two joints
drive the last shaft as a single one with one bend would (:func:`spread`).

**Left out:** friction, play, the shafts' masses and their bending; how the jerking middle shaft pulls at the drive. The drive is taken to
turn evenly whatever happens. Whether the second joint bends back or on in the same plane makes no difference to the turning; the page
draws it bending back.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The most a joint is bent here: "capable of operating at up to a 45-degree angle" (Mustansiriyah University's lecture).
MOST_BEND_DEG = 45.0


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: The bend at the first and at the second joint, degrees.
    first_deg: float = 40.0
    second_deg: float = 40.0
    #: By how much the middle shaft's two forks are turned against each other, degrees.
    twist_deg: float = 0.0
    #: The driving shaft's turns a minute.
    rpm: float = 1000.0

    def __post_init__(self) -> None:
        _within("first_deg", self.first_deg, 0, MOST_BEND_DEG)
        _within("second_deg", self.second_deg, 0, MOST_BEND_DEG)
        _within("twist_deg", self.twist_deg, 0, 90)
        _within("rpm", self.rpm, 100, 3000)


def lead(angle: float, bend: float) -> float:
    """How far the driven fork is ahead of the driving one at ``angle`` from the plane of the bend, rad; smooth all the way round."""
    c = math.cos(bend)
    return math.atan2((1 - c) * math.sin(angle) * math.cos(angle), c * math.cos(angle) ** 2 + math.sin(angle) ** 2)


def ratio(angle: float, bend: float) -> float:
    """How many times as fast as the driving fork the driven one turns at this moment."""
    return math.cos(bend) / (1 - (math.sin(bend) * math.cos(angle)) ** 2)


@dataclass(frozen=True)
class Moment:
    #: How far the middle and the last shaft are ahead of even turning, degrees.
    middle_lead_deg: float
    last_lead_deg: float
    #: How many times as fast as the drive they turn.
    middle_ratio: float
    last_ratio: float


def moment(s: Setup, turns: float) -> Moment:
    """The shafts when the drive has made ``turns`` turns, its fork in the plane of the bend at the start."""
    if not math.isfinite(turns):
        raise ValueError("turns must be a number")
    angle = 2 * math.pi * (turns - math.floor(turns))
    first, second = math.radians(s.first_deg), math.radians(s.second_deg)
    ahead = lead(angle, first)
    # The middle shaft's second fork: a quarter turn on from the plane of the bend when both forks are in line.
    fork = angle + ahead + math.radians(s.twist_deg) + math.pi / 2
    middle = ratio(angle, first)
    return Moment(
        middle_lead_deg=math.degrees(ahead),
        last_lead_deg=math.degrees(ahead + lead(fork, second)),
        middle_ratio=middle,
        last_ratio=middle * ratio(fork, second),
    )


def spread(s: Setup) -> float:
    """``x`` where the last shaft turns between ``exp(−x)`` and ``exp(x)`` times as fast as the drive: naught if it turns evenly."""
    a, b = math.cos(math.radians(s.first_deg)), math.cos(math.radians(s.second_deg))
    twist = math.radians(s.twist_deg)
    # cosh x − 1, written so that equal bends and forks in line give naught and not a rounding error.
    over = ((math.sin(twist) * (1 - a * b)) ** 2 + (math.cos(twist) * (a - b)) ** 2) / (2 * a * b)
    return 2 * math.asinh(math.sqrt(over / 2))


def hardest_rad_s2(bend: float, rpm: float) -> float:
    """The driven shaft's greatest angular acceleration behind one joint, rad/s²."""
    k = math.sin(bend) ** 2
    omega = 2 * math.pi * rpm / 60
    # cos 2θ where it is greatest: the root of (k/2)·x² + (1 − k/2)·x − k = 0.
    x = 2 * k / (1 - k / 2 + math.sqrt((1 - k / 2) ** 2 + 2 * k * k))
    return omega**2 * math.cos(bend) * k * math.sqrt(1 - x * x) / (1 - k * (1 + x) / 2) ** 2


@dataclass(frozen=True)
class Figures:
    #: The slowest and the fastest the middle and the last shaft turn, 1/min.
    middle_low: float
    middle_high: float
    last_low: float
    last_high: float
    #: The most they are ahead of or behind their own mean, even turning, degrees: half of the lead's whole swing.
    middle_lead_deg: float
    last_lead_deg: float
    #: The bend of a single joint that would drive the last shaft just so, degrees.
    like_deg: float
    #: The middle shaft's greatest angular acceleration, rad/s².
    middle_rad_s2: float


def figures(s: Setup) -> Figures:
    """The page's numbers of the shafts ``s``."""
    first = math.radians(s.first_deg)
    c = math.cos(first)
    x = spread(s)
    # tan²(β/2) of the single joint, which is also the sine of its greatest lead.
    half = math.tanh(x / 2)
    return Figures(
        middle_low=s.rpm * c,
        middle_high=s.rpm / c,
        last_low=s.rpm * math.exp(-x),
        last_high=s.rpm * math.exp(x),
        middle_lead_deg=math.degrees(math.asin((1 - c) / (1 + c))),
        last_lead_deg=math.degrees(math.asin(half)),
        like_deg=math.degrees(2 * math.atan(math.sqrt(half))),
        middle_rad_s2=hardest_rad_s2(first, s.rpm),
    )
