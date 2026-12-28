"""The falling apple (the page ``fallingapple``): somebody throws a ball straight at an apple, and the apple lets go of its branch in the
moment the ball leaves the hand.

**The idea** (Wikipedia, "Monkey and hunter"; University of Maryland, lecture demonstration C2-22). Without air both have the same
acceleration, so the ball drops below its line of aim by ``g·t²/2`` and the apple below its branch by as much. Seen from the falling apple the
ball flies straight on at a steady speed, and it hits whatever that speed is, as long as they meet above the ground.

**The ball** (:func:`path_of`). ``x'' = −k·v·vₓ``, ``y'' = −g − k·v·v_y`` with ``k = ρ·C_D·A/(2m)`` (Wikipedia, "Projectile motion", Newton
drag), nought without air. Classical Runge–Kutta every :data:`STEP_S`; without air that step is exact, the path being a parabola. Between two
steps (:func:`ball_at`) a shorter step is taken from the one before.

**The apple** (:func:`apple_at`). It hangs until ``late_s``; then ``g·t²/2``, or with air ``(v∞²/g)·ln cosh(g·t/v∞)``, ``v∞² = g/k``
(Wikipedia, "Free fall"). On the ground it stays.

**The touch** (:func:`shot`). Ball and apple are balls of their real size; between two steps the way of one past the other counts as
straight, which is wrong by a tenth of a millimetre at most.

**Where the numbers come from.** The ball is a tennis ball: 57 g, radius 3.3 cm, ``C_D`` 0.55, in air of 1.21 kg/m³ (R. Cross, "Ball
Trajectories"). The apple: 118 g and 63.4 mm across, the mean of the cultivar Delbarstival (K. Kheiralipour and others, *Int. Agrophysics* 22, 225,
2008); its ``C_D`` is a sphere's, 0.47 (Wikipedia, "Drag coefficient"). **Chosen**: the distances, the speed, a hand 1.5 m over the
ground, and drag coefficients that do not change with the speed.

**What it leaves out**: wind, spin, the stalk's tug, leaves and branches, and how well anybody aims.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

Apple = Literal["falls", "stays"]
Air = Literal["without", "with"]
State = tuple[float, float, float, float]

#: The ball: mass, kg, radius, m, and drag coefficient; the air, kg/m³ (Cross).
BALL_KG = 0.057
BALL_RADIUS_M = 0.033
BALL_CD = 0.55
AIR_KG_M3 = 1.21
#: The apple: mass, kg, and radius, m (Kheiralipour and others, Delbarstival), and a sphere's drag coefficient.
APPLE_KG = 0.11843
APPLE_RADIUS_M = 0.03169
APPLE_CD = 0.47
#: The hand over the ground, m (chosen).
HAND_M = 1.5
#: So far past the apple's branch the ball is followed, m.
PAST_M = 2.0
#: The step of the flight, s, and how often a step is halved to find where the ball lands or passes.
STEP_S = 0.01
HALVINGS = 50


@dataclass(frozen=True)
class Throw:
    """The apple's place, the throw, and what the apple and the air do."""

    #: The branch from the hand: along the ground and upwards, m.
    apart_m: float = 9.0
    up_m: float = 4.0
    speed_m_s: float = 15.0
    #: How far above the apple the thrower aims, m.
    above_m: float = 0.0
    #: Whether the apple lets go, and how long after the ball has left the hand, s.
    apple: Apple = "falls"
    late_s: float = 0.0
    air: Air = "without"

    def __post_init__(self) -> None:
        bounds = {
            "apart_m": (4.0, 20.0),
            "up_m": (1.0, 8.0),
            "speed_m_s": (5.0, 30.0),
            "above_m": (-1.0, 6.0),
            "late_s": (0.0, 0.5),
        }
        for name, (lowest, highest) in bounds.items():
            if not lowest <= getattr(self, name) <= highest:
                raise ValueError(f"{name} must be {lowest:g} to {highest:g}")
        if self.apple not in ("falls", "stays"):
            raise ValueError("apple must be one of falls, stays")
        if self.air not in ("without", "with"):
            raise ValueError("air must be one of without, with")


@dataclass(frozen=True)
class Shot:
    """How a throw goes: the ball's states every step, and what comes of it."""

    path: tuple[State, ...]
    #: Until ball and apple touch, the ball lands or it is well past the tree, s.
    end_s: float
    hit: bool
    #: When the ball crosses the vertical under the branch, s, and how far above the apple it does, m; none if it lands before.
    pass_s: float | None
    gap_m: float | None


@dataclass(frozen=True)
class Moment:
    """Ball and apple at one time, m from the hand, and how far each is below where it would be without falling."""

    x_m: float
    y_m: float
    apple_m: float
    under_m: float
    fallen_m: float


@dataclass(frozen=True)
class ThrowFigures:
    """What the page's tiles say of a throw, both without air."""

    #: The slowest throw straight at the apple that meets it above the ground, m/s.
    least_m_s: float
    #: How far above an apple that stays one has to aim, m; none if the throw does not reach it.
    still_above_m: float | None


def _drag(kg: float, radius_m: float, cd: float) -> float:
    """``k = ρ·C_D·A/(2m)``, 1/m."""
    return AIR_KG_M3 * cd * math.pi * radius_m**2 / (2 * kg)


def _step(throw: Throw, state: Sequence[float], h: float) -> State:
    k = _drag(BALL_KG, BALL_RADIUS_M, BALL_CD) if throw.air == "with" else 0.0

    def rates(_: float, y: tuple[float, ...]) -> tuple[float, ...]:
        speed = math.hypot(y[2], y[3])
        return y[2], y[3], -k * speed * y[2], -G - k * speed * y[3]

    x, y, vx, vy = rk4(rates, 0.0, tuple(state), h)
    return x, y, vx, vy


def path_of(throw: Throw) -> tuple[State, ...]:
    """The ball every :data:`STEP_S`, ``(x, y, vₓ, v_y)``, up to the first step past the ground or well past the tree."""
    aim = math.atan2(throw.up_m + throw.above_m, throw.apart_m)
    states: list[State] = [(0.0, 0.0, throw.speed_m_s * math.cos(aim), throw.speed_m_s * math.sin(aim))]
    while states[-1][1] > -HAND_M and states[-1][0] < throw.apart_m + PAST_M:
        states.append(_step(throw, states[-1], STEP_S))
    return tuple(states)


def ball_at(throw: Throw, path: Sequence[State], t: float) -> State:
    """The ball at ``t``, by a shorter step from the one before."""
    k = min(int(t / STEP_S), len(path) - 1)
    return _step(throw, path[k], t - k * STEP_S)


def apple_at(throw: Throw, t: float) -> float:
    """The apple's height over the hand at ``t``, m."""
    if throw.apple == "stays" or t <= throw.late_s:
        return throw.up_m
    since = t - throw.late_s
    if throw.air == "with":
        k = _drag(APPLE_KG, APPLE_RADIUS_M, APPLE_CD)
        fallen = math.log(math.cosh(math.sqrt(G * k) * since)) / k
    else:
        fallen = G * since**2 / 2
    return max(throw.up_m - fallen, -HAND_M)


def _crossing(throw: Throw, path: Sequence[State], beyond: Callable[[State], bool]) -> float | None:
    """When the ball first is ``beyond`` a line, s, by halving the step in which it gets there; none if it never does."""
    k = next((i for i, state in enumerate(path) if beyond(state)), None)
    if k is None:
        return None
    low, high = 0.0, STEP_S
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if beyond(_step(throw, path[k - 1], middle)):
            high = middle
        else:
            low = middle
    return (k - 1) * STEP_S + high


def _touch(before: tuple[float, float], after: tuple[float, float]) -> float | None:
    """At which share of a straight way from ``before`` to ``after``, the ball as seen from the apple, the two touch."""
    dx, dy = after[0] - before[0], after[1] - before[1]
    a = dx * dx + dy * dy
    b = before[0] * dx + before[1] * dy
    c = before[0] ** 2 + before[1] ** 2 - (BALL_RADIUS_M + APPLE_RADIUS_M) ** 2
    inside = b * b - a * c
    if a == 0 or inside < 0:
        return None
    share = (-b - math.sqrt(inside)) / a
    return share if 0 <= share <= 1 else None


def shot(throw: Throw) -> Shot:
    """The whole throw: the ball's path, when it ends and how, and by how much the ball passes over the apple."""
    path = path_of(throw)
    landed = _crossing(throw, path, lambda s: s[1] <= -HAND_M)
    past = _crossing(throw, path, lambda s: s[0] >= throw.apart_m + PAST_M)
    end = min(t for t in (landed, past) if t is not None)
    passed = _crossing(throw, path, lambda s: s[0] >= throw.apart_m)
    if passed is not None and passed > end:
        passed = None
    gap = None if passed is None else ball_at(throw, path, passed)[1] - apple_at(throw, passed)

    def seen(t: float) -> tuple[float, float]:
        ball = ball_at(throw, path, t)
        return ball[0] - throw.apart_m, ball[1] - apple_at(throw, t)

    before = seen(0.0)
    for k in range(len(path) - 1):
        start, stop = k * STEP_S, min((k + 1) * STEP_S, end)
        after = seen(stop)
        share = _touch(before, after)
        if share is not None:
            return Shot(path, start + share * (stop - start), True, passed, gap)
        before = after
    return Shot(path, end, False, passed, gap)


def moment(throw: Throw, path: Sequence[State], t: float) -> Moment:
    """Where ball and apple are at ``t``, and how far each has dropped: the ball below the line of aim, the apple below its branch."""
    x, y, _, _ = ball_at(throw, path, t)
    apple = apple_at(throw, t)
    line = x * (throw.up_m + throw.above_m) / throw.apart_m
    return Moment(x, y, apple, line - y, throw.up_m - apple)


def figures(throw: Throw) -> ThrowFigures:
    """The slowest direct hit, ``L·√(g/(2(H + h)))``, and the aim at an apple that stays (Wikipedia, "Projectile motion", the flatter angle)."""
    d, up, v2 = throw.apart_m, throw.up_m, throw.speed_m_s**2
    least = math.hypot(d, up) * math.sqrt(G / (2 * (up + HAND_M)))
    inside = v2**2 - G * (G * d**2 + 2 * up * v2)
    above = None if inside < 0 else (v2 - math.sqrt(inside)) / G - up
    return ThrowFigures(least, above)
