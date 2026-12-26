"""Three balls, one post (the page ``bolas``): why a bola winds itself round whatever it strikes.

A bola is "three balls united by the thongs to a common centre", and "the balls no sooner strike any object, than, winding
round it, they cross each other, and become firmly hitched" (Darwin, *The Voyage of the Beagle*, chapter III). Seen from
above: the knot flies at ``V`` along x, the balls turn round it counterclockwise at ``ω``, 120° apart, and the knot meets
the middle of a post of radius ``a``, which stops it. The balls fly on. For each of them, three things follow.

**What the cord takes.** A cord pulls along itself only, and one that pulls taut without giving takes the velocity along it
("the component of the velocity of the particle becomes zero in the direction along the string", L. Bostock and S. Chandler,
*Applied Mathematics 1*, as quoted on Physics Forums). What is left is the velocity across it, ``v = ω·ℓ − V·sin φ`` with
the cord at the angle ``φ`` to the flight. Its sign is the way round. The three signs differ as soon as ``V`` is large
beside ``ω·ℓ``: then the cords cross. Of the flight's energy half is left whatever ``φ``, of the turning's all, since
``sin²`` of three angles 120° apart adds up to 3/2 and ``sin`` to naught (derived).

**A ball that comes towards the post** has a slack cord. It flies straight on, across a chord of the circle it was on, until
the cord is taut again, after ``2·ℓ·|v_r|/(v² + v_r²)`` (derived). Neither the flight nor the jerk, which points to the
middle, changes the angular momentum about it, so the speed across the cord is the same as if the jerk had come at once.
If the straight line leads into the post, the ball strikes it and is not followed any further.

**Then the cord winds up.** It leaves the rim as a tangent, so the ball moves across it, on the circle's involute, and
keeps its speed: "the massless string can't store any energy, and the post doesn't do work on the string, which means the
string can't do any work on the mass" (K. Zhou, handout M5, on Kleppner and Kolenkow 6.13). The free cord is
``s = √(ℓ² − 2·a·|v|·t)`` and the turning rate ``|v|/s`` grows as it shrinks, until the ball lies against the post.
The page ``tetherball`` compares this with a cord pulled in through a tube.

**``ℓ`` is the free cord from the post's rim**, so a ball starts winding at ``√(ℓ² + a²)`` from the middle. The balls are
placed that far from the knot before the strike as well, at most 3 % more than ``ℓ``, or they would jump as it happens.

**What it leaves out**: gravity (a cord pulls with ``m·v²/s``; where that is less than the ball's weight at first the ball
is marked as sagging), the air, a cord that gives and throws the ball back, its mass and thickness, a knot that slips or a
cord that meets the post elsewhere than at the knot, balls and cords that hit one another, unequal balls and cords.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: What a setup may be: the flight, m/s; turns a second; the cord, the post's radius, m; the first cord's angle, degrees.
SPEED_M_S = (5.0, 25.0)
SPIN_S = (0.0, 4.0)
CORD_M = (0.6, 1.5)
POST_M = (0.03, 0.15)
ANGLE_DEG = (0.0, 120.0)
#: The balls, 120° apart; a ball's radius, m (Darwin: "not larger than an apple"; the number is assumed).
BALLS = 3
BALL_M = 0.035
#: Slower than this across its cord a ball counts as going nowhere, m/s.
STILL_M_S = 0.01
#: The run is followed no longer than this after the strike, s.
LONGEST_S = 4.0
#: How far before the post the knot starts, in cords.
APPROACH = 1.4
G0 = 9.80665


@dataclass(frozen=True)
class Setup:
    #: V: the knot's speed (assumed).
    speed_m_s: float = 15.0
    #: Turns a second round the knot (assumed: some three on 40 m of way).
    spin_s: float = 1.0
    #: ℓ: half of the eight feet between the two balls of Darwin's simpler bola.
    cord_m: float = 1.2
    #: a: the post's radius (assumed).
    post_m: float = 0.05
    #: φ: the first cord's angle to the flight as the knot strikes, counterclockwise.
    angle_deg: float = 75.0

    def __post_init__(self) -> None:
        _between(self.speed_m_s, SPEED_M_S, "the bola flies at 5 to 25 m/s")
        _between(self.spin_s, SPIN_S, "the balls turn 0 to 4 times a second")
        _between(self.cord_m, CORD_M, "a cord is 0.6 to 1.5 m long")
        _between(self.post_m, POST_M, "the post's radius is 3 to 15 cm")
        _between(self.angle_deg, ANGLE_DEG, "the first cord's angle is 0 to 120 degrees")


@dataclass(frozen=True)
class Ball:
    #: v: the speed across the cord, m/s, more than naught counterclockwise.
    across_m_s: float
    #: The speed along the cord, m/s, away from the knot; the cord takes it.
    along_m_s: float
    #: "winds", "strikes" (its straight way leads into the post) or "hangs" (no speed across the cord).
    fate: str
    #: When its cord is taut and starts to wind, or it strikes the post, s after the knot did.
    taut_s: float
    #: When it lies against the post, s; None if it never winds.
    wound_s: float | None
    #: Whether its cord pulls less than its weight as it starts to wind.
    sags: bool


@dataclass(frozen=True)
class Place:
    """A ball at one moment, seen from above, m from the post's middle."""

    x: float
    y: float
    #: Where its cord ends: the knot, or the post's rim once it winds.
    foot_x: float
    foot_y: float
    #: "flies" (before the strike), "slack", "winds", "rests" (against the post, or hanging).
    phase: str
    #: The free cord, m, and how often it has gone round, more than naught counterclockwise.
    free_m: float
    turns: float


@dataclass(frozen=True)
class BolasFigures:
    balls: tuple[Ball, ...]
    #: How many wind counterclockwise and how many clockwise.
    left: int
    right: int
    #: How many are against the post when the run ends.
    wound: int
    #: How often each cord goes round until its ball lies against the post.
    turns: float
    #: How many times as often a second a ball goes round at the end as at the start.
    quicker: float
    #: The part of the winding time that the first half of the turns takes.
    half_time: float
    #: The part of the energy left once every cord has pulled taut; it holds for no run in which a ball strikes the post.
    kept: float
    #: The run's end after the strike, s, and the flight before it, s.
    run_s: float
    before_s: float


def _between(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


def _last_m(setup: Setup) -> float:
    """``√(b·(2·a + b))``: the free cord when a ball of radius ``b`` touches the post."""
    return math.sqrt(BALL_M * (2 * setup.post_m + BALL_M))


def _angle(setup: Setup, k: int) -> float:
    """φ of cord ``k`` as the knot strikes, radians."""
    return math.radians(setup.angle_deg) + k * 2 * math.pi / BALLS


def ball(setup: Setup, k: int) -> Ball:
    """What becomes of ball ``k`` of the three."""
    if k not in range(BALLS):
        raise ValueError("the balls are 0, 1 and 2")
    cord, post = setup.cord_m, setup.post_m
    phi = _angle(setup, k)
    across = 2 * math.pi * setup.spin_s * cord - setup.speed_m_s * math.sin(phi)
    along = setup.speed_m_s * math.cos(phi)
    fast2 = across**2 + along**2
    # Places are drawn √(ℓ² + a²)/ℓ as far out as the cord is long; so the touching distance is scaled back.
    touch = (post + BALL_M) * cord / math.hypot(cord, post)
    passes = cord * abs(across) / math.sqrt(fast2) if fast2 > 0 else cord
    if along < 0 and passes < touch:
        taut = (cord * -along / math.sqrt(fast2) - math.sqrt(touch**2 - passes**2)) / math.sqrt(fast2)
        return Ball(across, along, "strikes", taut, None, False)
    if abs(across) < STILL_M_S:
        return Ball(across, along, "hangs", 0.0, None, False)
    taut = 2 * cord * -along / fast2 if along < 0 else 0.0
    winding = (cord**2 - _last_m(setup) ** 2) / (2 * post * abs(across))
    return Ball(across, along, "winds", taut, taut + winding, across**2 / cord < G0)


def place(setup: Setup, k: int, seconds: float) -> Place:
    """Ball ``k``, ``seconds`` after the knot strikes the post (before it: less than naught)."""
    if not math.isfinite(seconds):
        raise ValueError("the time is a number")
    cord, post = setup.cord_m, setup.post_m
    fate = ball(setup, k)
    out = math.hypot(cord, post)
    phi = _angle(setup, k)
    if seconds < 0:
        knot = setup.speed_m_s * seconds
        now = phi + 2 * math.pi * setup.spin_s * seconds
        return Place(knot + out * math.cos(now), out * math.sin(now), knot, 0.0, "flies", cord, 0.0)
    # The straight way with a slack cord, stretched as the places are.
    slack = min(seconds, fate.taut_s) * out / cord
    x = out * math.cos(phi) + slack * setup.speed_m_s - slack * 2 * math.pi * setup.spin_s * cord * math.sin(phi)
    y = out * math.sin(phi) + slack * 2 * math.pi * setup.spin_s * cord * math.cos(phi)
    if fate.wound_s is None or seconds < fate.taut_s:
        return Place(x, y, 0.0, 0.0, "slack" if seconds < fate.taut_s else "rests", cord, 0.0)
    way = math.copysign(1.0, fate.across_m_s)
    rests = seconds >= fate.wound_s
    wound = 2 * post * abs(fate.across_m_s) * (seconds - fate.taut_s)
    free = _last_m(setup) if rests else math.sqrt(cord**2 - wound)
    # The cord's own direction: ahead of the ball's by atan(a/ℓ) at first, and round by the arc of cord wound up.
    turned = (cord - free) / post
    points = math.atan2(y, x) + way * (math.atan2(post, cord) + turned)
    foot_x, foot_y = way * post * math.sin(points), -way * post * math.cos(points)
    return Place(
        x=foot_x + free * math.cos(points),
        y=foot_y + free * math.sin(points),
        foot_x=foot_x,
        foot_y=foot_y,
        phase="rests" if rests else "winds",
        free_m=free,
        turns=way * turned / (2 * math.pi),
    )


def figures(setup: Setup) -> BolasFigures:
    """The page's numbers for a whole run."""
    balls = tuple(ball(setup, k) for k in range(BALLS))
    cord, last = setup.cord_m, _last_m(setup)
    ends = [b.taut_s if b.wound_s is None else b.wound_s for b in balls]
    run = min(LONGEST_S, max(ends))
    middle = (cord + last) / 2
    before = sum(b.across_m_s**2 + b.along_m_s**2 for b in balls)
    return BolasFigures(
        balls=balls,
        left=sum(b.fate == "winds" and b.across_m_s > 0 for b in balls),
        right=sum(b.fate == "winds" and b.across_m_s < 0 for b in balls),
        wound=sum(b.wound_s is not None and b.wound_s <= run for b in balls),
        turns=(cord - last) / (2 * math.pi * setup.post_m),
        quicker=cord / last,
        half_time=(cord**2 - middle**2) / (cord**2 - last**2),
        kept=sum(b.across_m_s**2 for b in balls) / before,
        run_s=run,
        before_s=APPROACH * cord / setup.speed_m_s,
    )
