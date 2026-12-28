"""The high throw into the basket (the page ``freethrow``): which angles and speeds bring a ball into the ring, and at which angle a hand
that is never quite steady scores most often.

**The flight.** No air and no spin: from the release height ``h`` the ball's middle runs on the parabola ``y = h + x·tan θ − k·x²``,
``k = g/(2v²cos²θ)`` (Wikipedia, "Projectile motion"; I. Barzykina, "The physics of an optimal basketball free throw", arXiv:1702.07234, eqs.
(1) to (4)). The slowest throw that still reaches the ring's middle leaves halfway between the target and the zenith (Wikipedia).

**What counts as in** is Barzykina's (sections II B and C): the ball passes over the front of the ring without touching it, its middle never
within ``r`` of that edge, and comes through the ring's height at most ``R − r`` behind the ring's middle. For a given angle that is a window
of speeds. She lowers the speed in steps of 0.001 m/s until the ball hits the front; here the bounds are found directly, each the one ``k`` at
which the parabola touches a quarter circle of radius ``r`` round an edge (:func:`_front`) or passes a point. Between the last speed that
clears the back edge as well (:func:`_clean`) and the window's top, the ball touches the back edge from inside, below its middle: she counts
it as in, and so does this model.

**The slit.** Coming down at ``α``, the ball sees a ring ``2R`` across and ``2R·sin α`` high. A straight path clears both edges where that is
at least the ball's ``2r``, and counts as in from ``sin α = r/(2R − r)`` on (her eq. (5)).

**The hand** is hers too: angle and speed miss the aim independently, both normally distributed. She draws a million throws; here the chance
is summed over narrow strips of angle, the normal distribution exact in each (:func:`chance`), and :func:`best_aim` looks for its top. With a
speed kept to 0.1 % the strips show as ripples at angles of 75° and more, and :func:`best_at` may there stand on one a few per cent lower than the
highest; the best aim lies flatter and is not touched by it.

**The sizes** are the paper's, ``r`` = 0.12 m, ``R`` = 0.23 m, the ring 3.05 m up. Its distance, 4.6 m, is longer than a free throw: FIBA's
line lies 5.80 m from the end line and the ring's middle 1.575 m, which leaves 4.225 m; the page starts at 4.2 m.

**What it leaves out.** The air's drag and lift, backspin, buoyancy (1.5 % of the weight, as she writes), every error to the side (real throws
score less often for it) and throws that go in off the board or after bouncing on the ring (more often). How steady a hand is at different
speeds is not in it either: the error of the speed is the same share of every speed.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

from staunlabor.domain.experiments.brownian import normals

#: The paper's sizes, m: the ball's and the ring's radius, the ring's height; and gravity, m/s².
BALL_M = 0.12
RING_M = 0.23
RIM_M = 3.05
G = 9.81
#: What the page and the engine take: the release height and the distance to the ring's middle, m; the angle, degrees; the speed, m/s;
#: the hand's errors, one standard deviation: degrees, and per cent of the speed. From nearer or lower a steep throw could graze the ring's
#: front on its way up, where the bounds of the speed do not look.
HEIGHT_M = (1.2, 2.8)
DISTANCE_M = (1.5, 9.0)
ANGLE_DEG = (20.0, 85.0)
SPEED_M_S = (3.0, 20.0)
ANGLE_ERROR_DEG = (0.1, 5.0)
SPEED_ERROR_PCT = (0.1, 10.0)
#: The steepest angle the chance is summed to, degrees, and in how many strips from the flattest that scores.
STEEPEST_DEG = 89.0
STRIPS = 300
#: Beyond this many standard deviations a strip no longer counts.
REACH = 6.0
#: Where the search for the best speed looks first, in standard deviations of the angle, and into how many parts that for the best angle is cut.
LOOKS = (-2, -1, 0, 1, 2)
PARTS = 20
#: The angles of the page's curve, degrees: from, to, and the step.
CURVE_DEG = (30.0, 80.0, 1.25)
#: The most throws of one series.
MOST_THROWS = 1000

_GOLDEN = (math.sqrt(5) - 1) / 2


@dataclass(frozen=True)
class Place:
    """From where the ball is thrown."""

    height_m: float = 2.0
    distance_m: float = 4.2

    def __post_init__(self) -> None:
        _within(self.height_m, HEIGHT_M, "the ball leaves the hand 1.2 to 2.8 m up")
        _within(self.distance_m, DISTANCE_M, "the ring's middle is 1.5 to 9 m away")


@dataclass(frozen=True)
class Hand:
    """How steady the hand is: one standard deviation of the angle, degrees, and of the speed, per cent."""

    angle_error_deg: float = 1.0
    speed_error_pct: float = 1.0

    def __post_init__(self) -> None:
        _within(self.angle_error_deg, ANGLE_ERROR_DEG, "the angle's error is 0.1 to 5 degrees")
        _within(self.speed_error_pct, SPEED_ERROR_PCT, "the speed's error is 0.1 to 10 per cent")


@dataclass(frozen=True)
class Aim:
    """What the thrower means to do: the angle over the horizontal, degrees, and the speed, m/s."""

    angle_deg: float = 45.0
    speed_m_s: float = 7.45

    def __post_init__(self) -> None:
        _within(self.angle_deg, ANGLE_DEG, "the throw leaves at 20 to 85 degrees")
        _within(self.speed_m_s, SPEED_M_S, "the ball is thrown at 3 to 20 m/s")


def _within(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


def _bend(place: Place, tan: float, x: float, y: float) -> float:
    """The ``k`` of the parabola that leaves with slope ``tan`` and runs through ``(x, y)``."""
    return (place.height_m + x * tan - y) / (x * x)


def _touching(place: Place, tan: float, edge_x: float, side: int) -> float:
    """The ``k`` at which the ball grazes a ring's edge at ``edge_x``: from above (``side`` 1), the least over the quarter circle of the
    ball's middle that faces the thrower's side away, or from below (``side`` −1), the greatest. At the touching point the path runs
    along the circle, so its slope there is ``−tan φ``; that point is found by halving."""
    low, high = 0.0, math.pi / 2
    for _ in range(50):
        phi = (low + high) / 2
        x = edge_x + side * BALL_M * math.sin(phi)
        k = _bend(place, tan, x, RIM_M + side * BALL_M * math.cos(phi))
        # The path's fall there against the circle's: still flatter, the touching point lies nearer the top.
        if (2 * k * x - tan) * math.cos(phi) > math.sin(phi):
            low = phi
        else:
            high = phi
    phi = (low + high) / 2
    return _bend(place, tan, edge_x + side * BALL_M * math.sin(phi), RIM_M + side * BALL_M * math.cos(phi))


def _speed(k: float, angle: float) -> float:
    """The speed whose parabola bends by ``k``; endless where the path would have to be straight."""
    return math.sqrt(G / (2 * k)) / math.cos(angle) if k > 0 else math.inf


def _front(place: Place, angle: float) -> float:
    """The slowest speed that clears the front edge."""
    return _speed(_touching(place, math.tan(angle), place.distance_m - RING_M, 1), angle)


def _back(place: Place, angle: float) -> float:
    """The fastest speed that still counts: the middle comes through the ring's height ``r`` before the back edge."""
    return _speed(_bend(place, math.tan(angle), place.distance_m + RING_M - BALL_M, RIM_M), angle)


def _clean(place: Place, angle: float) -> float:
    """The fastest speed that touches nothing, not even the back edge from inside."""
    return _speed(_touching(place, math.tan(angle), place.distance_m + RING_M, -1), angle)


def flattest_deg(place: Place) -> float:
    """The flattest throw that scores at all: there the slowest and the fastest speed that count are one."""
    low, high = 0.0, STEEPEST_DEG
    for _ in range(50):
        angle = (low + high) / 2
        tan = math.tan(math.radians(angle))
        over = _touching(place, tan, place.distance_m - RING_M, 1)
        if over < _bend(place, tan, place.distance_m + RING_M - BALL_M, RIM_M):
            low = angle
        else:
            high = angle
    return high


@dataclass(frozen=True)
class Basket:
    """The window of every angle at once: strips of angle, all as wide, from the flattest throw that scores to ``STEEPEST_DEG``, and in the
    middle of each the slowest and the fastest speed that count, m/s."""

    flattest_deg: float
    slow: tuple[float, ...]
    fast: tuple[float, ...]


def basket(place: Place) -> Basket:
    flattest = flattest_deg(place)
    width = (STEEPEST_DEG - flattest) / STRIPS
    middles = [math.radians(flattest + (i + 0.5) * width) for i in range(STRIPS)]
    return Basket(flattest, tuple(_front(place, a) for a in middles), tuple(_back(place, a) for a in middles))


def _phi(x: float) -> float:
    return (1 + math.erf(x / math.sqrt(2))) / 2


def _chance(b: Basket, angle_deg: float, speed: float, hand: Hand) -> float:
    width = (STEEPEST_DEG - b.flattest_deg) / STRIPS
    spread = hand.speed_error_pct / 100 * speed
    total = 0.0
    for i in range(STRIPS):
        low = (b.flattest_deg + i * width - angle_deg) / hand.angle_error_deg
        high = low + width / hand.angle_error_deg
        if high < -REACH or low > REACH:
            continue
        total += (_phi(high) - _phi(low)) * (_phi((b.fast[i] - speed) / spread) - _phi((b.slow[i] - speed) / spread))
    return total


def chance(b: Basket, aim: Aim, hand: Hand) -> float:
    """The share of many throws at ``aim`` that count, the angle and the speed each normally distributed about it."""
    return _chance(b, aim.angle_deg, aim.speed_m_s, hand)


def _top(value, points: list[float], near: float) -> float:
    """Where ``value`` is greatest, to within ``near``: the best of ``points``, which rise, then the golden section between its neighbours.
    Without the first look a steady hand is lost: its chance is naught over most of the range, and two equal noughts lead nowhere."""
    at = [value(p) for p in points]
    first = at.index(max(at))
    low, high = points[max(0, first - 1)], points[min(len(points) - 1, first + 1)]
    a, b = high - _GOLDEN * (high - low), low + _GOLDEN * (high - low)
    at_a, at_b = value(a), value(b)
    while high - low > near:
        if at_a < at_b:
            low, a, at_a = a, b, at_b
            b = low + _GOLDEN * (high - low)
            at_b = value(b)
        else:
            high, b, at_b = b, a, at_a
            a = high - _GOLDEN * (high - low)
            at_a = value(a)
    return (low + high) / 2


@dataclass(frozen=True)
class Best:
    """The best speed at an angle, or the best throw of all: degrees, m/s, and the share that counts."""

    angle_deg: float
    speed_m_s: float
    chance: float


def best_at(b: Basket, angle_deg: float, hand: Hand) -> Best:
    """The best speed for a throw meant at ``angle_deg``."""
    width = (STEEPEST_DEG - b.flattest_deg) / STRIPS
    looks = [(angle_deg + n * hand.angle_error_deg - b.flattest_deg) / width for n in LOOKS]
    strips = [min(STRIPS - 1, max(0, int(at))) for at in looks]
    # The windows' ends at those angles: the chance peaks between two of them, or a little outside where the speed scatters widely.
    ends = sorted(speed for i in strips for speed in (b.slow[i], b.fast[i]))
    spread = hand.speed_error_pct / 100
    points = [ends[0] * (1 - spread), *((x + y) / 2 for x, y in itertools.pairwise(ends)), ends[-1] * (1 + spread)]
    speed = _top(lambda v: _chance(b, angle_deg, v, hand), points, 1e-3)
    return Best(angle_deg, speed, _chance(b, angle_deg, speed, hand))


def best_aim(b: Basket, hand: Hand) -> Best:
    """The angle and the speed with which ``hand`` scores most often."""
    low, high = max(ANGLE_DEG[0], b.flattest_deg), ANGLE_DEG[1]
    points = [low + i * (high - low) / PARTS for i in range(PARTS + 1)]
    return best_at(b, _top(lambda angle: best_at(b, angle, hand).chance, points, 1e-2), hand)


def curve(b: Basket, hand: Hand) -> tuple[Best, ...]:
    """The best that can be had at each angle of ``CURVE_DEG``."""
    start, stop, step = CURVE_DEG
    return tuple(best_at(b, start + i * step, hand) for i in range(round((stop - start) / step) + 1))


@dataclass(frozen=True)
class Throw:
    angle_deg: float
    speed_m_s: float
    scores: bool


def throws(place: Place, aim: Aim, hand: Hand, count: int, seed: int) -> tuple[Throw, ...]:
    """``count`` single throws at ``aim`` from ``seed``: what the hand made of each, and whether it counts."""
    if isinstance(count, bool) or not isinstance(count, int) or not 1 <= count <= MOST_THROWS:
        raise ValueError(f"a series has 1 to {MOST_THROWS} throws")
    out = []
    for z_angle, z_speed in normals(seed, count):
        angle = aim.angle_deg + hand.angle_error_deg * z_angle
        speed = aim.speed_m_s * (1 + hand.speed_error_pct / 100 * z_speed)
        a = math.radians(angle)
        scores = 0 < angle < STEEPEST_DEG and _front(place, a) <= speed <= _back(place, a)
        out.append(Throw(angle, speed, scores))
    return tuple(out)


@dataclass(frozen=True)
class ThrowFigures:
    #: "clean", "back" (in off the back edge), "short" or "long".
    outcome: str
    #: The slowest and the fastest speed that count at this angle, m/s, and the fastest that touches nothing; None where there is none.
    slow_m_s: float | None
    clean_m_s: float | None
    fast_m_s: float | None
    #: The flattest throw that counts; the angle and the speed of the slowest throw to the ring's middle.
    flattest_deg: float
    slowest_deg: float
    slowest_m_s: float
    #: The highest the ball's middle comes, m.
    top_m: float
    #: How steeply it comes down through the ring's height, degrees, and how high the ring looks from there, m; None if it stays below.
    descent_deg: float | None
    slit_m: float | None


def figures(place: Place, aim: Aim) -> ThrowFigures:
    """The page's numbers for one throw exactly as meant."""
    angle = math.radians(aim.angle_deg)
    v = aim.speed_m_s
    slow, clean, fast = _front(place, angle), _clean(place, angle), _back(place, angle)
    outcome = "short" if v < slow else "clean" if v <= clean else "back" if v <= fast else "long"
    rise = RIM_M - place.height_m
    away = math.hypot(place.distance_m, rise)
    up, along = v * math.sin(angle), v * math.cos(angle)
    left = up * up - 2 * G * rise
    descent = math.atan2(math.sqrt(left), along) if left >= 0 else None
    return ThrowFigures(
        outcome=outcome,
        slow_m_s=slow if slow <= fast < math.inf else None,
        clean_m_s=clean if slow <= clean < math.inf else None,
        fast_m_s=fast if slow <= fast < math.inf else None,
        flattest_deg=flattest_deg(place),
        slowest_deg=math.degrees((math.pi / 2 + math.atan2(rise, place.distance_m)) / 2),
        slowest_m_s=math.sqrt(G * (rise + away)),
        top_m=place.height_m + up * up / (2 * G),
        descent_deg=None if descent is None else math.degrees(descent),
        slit_m=None if descent is None else 2 * RING_M * math.sin(descent),
    )
