"""Backwards over the bar (the page ``highjump``): how high a bar a high jumper clears for a given height of the centre of
mass, and whether that centre passes over or under it.

**The leap.** Once the foot has left the ground the centre of mass runs along a parabola nobody can change any more:
``H = h₀ + v²/(2g)``. It leaves the ground 1.35 m up and crosses the bar at 2.67 m/s, the means of the successful attempts of
seven men, 1.94 m tall, in the final of the World Indoor Championships 2018 (G. Nicholson and others, *Frontiers in Sports and
Active Living* 6 (2024) 1352725, tables 2 and 4). The page starts at 4.37 m/s upwards, chosen to give their measured rise of
0.97 m; the study's own 4.62 m/s would give 1.09 m.

**The body.** Seen from the side, eight pieces: head, chest, middle and lower trunk, thighs, shanks, feet and the arms along
the back. Masses, centres and radii of gyration are de Leva's for men (*J. Biomech.* 29 (1996) 1223, from the tables of M.
Duarte's notebook), stretched from 1.741 to 1.94 m. That notebook gives no lengths: those of trunk, head and legs, and the
1.741 m, are set from memory of de Leva's paper and unchecked. The bend is shared evenly by four joints: hips, navel,
breastbone and neck.

**The movement.** From take-off to the peak the body bends, more and more; from the chosen moment on it folds the other way in
0.2 s, hips 60 degrees forwards, knees straight, as J. Dapena describes it ("needs to arch in order to lift the hips, and then to
un-arch in order to speed up the rotation of the legs"). How it turns meanwhile follows from its angular momentum, which stays
the same in the air. That is chosen so that the body, upright at take-off, lies flat at the peak.

**The clear height** is Dapena's: the lowest place at which any piece of the back crosses the bar's plane, over the whole
flight. A higher bar would be touched.

**Ours, not a source's:** how thick the body is, the arm's and the foot's length, the even sharing of the bend, the 0.2 s and the
60 degrees. The clear height goes with the thickness centimetre by centimetre.

**Left out:** the run-up and the push, the turn about the long axis on the way up, everything sideways, arms and lead leg that
are up at take-off (they lift the centre there: this body, straight, hovers a little at the start), the air, and that a bar may be brushed without falling.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

G = 9.80665
#: The centre of mass as the foot leaves the ground, m, its speed towards the bar, m/s, and the jumper's height, m (measured means).
TAKEOFF_M = 1.35
ACROSS_M_S = 2.67
TALL_M = 1.94
#: The height of the men of de Leva's table, m (from memory, unchecked, as the lengths are).
TABLE_M = 1.741
#: The lengths there, m: head, chest, middle and lower trunk, thigh, shank; and, assumed, the foot from the ankle to the tip.
LENGTHS_M = (0.2429, 0.2421, 0.2155, 0.1457, 0.4222, 0.4340, 0.19)
#: Each piece's share of the mass, both sides, percent; how far from its head end its centre lies; its radius of gyration: both as
#: shares of its length.
SHARES_PCT = (6.94, 15.96, 16.33, 11.17, 28.32, 8.66, 2.74)
CENTRES = (0.5002, 0.5066, 0.4502, 0.6115, 0.4095, 0.4395, 0.25)
GYRATIONS = (0.315, 0.32, 0.383, 0.551, 0.329, 0.246, 0.33)
#: The arms as one piece along the back: mass, percent; length, m, centre and radius of gyration (length assumed); where the
#: shoulder sits on the chest, from the neck.
ARM_PCT = 9.88
ARM_M = 0.64
ARM_CENTRE = 0.468
ARM_GYRATION = 0.279
SHOULDER = 0.36
#: Half the body's thickness at the crown, the neck, the breastbone, the navel, the hips, the knees, the ankles and the toes, m (assumed).
HALF_THICK_M = (0.09, 0.09, 0.12, 0.11, 0.12, 0.075, 0.045, 0.035)
#: The folding after the bar: how long it takes, s, and how far the hips go, degrees (assumed).
UNBEND_S = 0.2
FOLD_DEG = 60.0
#: The flight in steps from take-off to the peak and from there on for ``AFTER_S``.
RISE_STEPS = 110
FALL_STEPS = 150
AFTER_S = 0.6
#: Places looked at between two points of the back.
FINE = 12
#: The centre of mass as the body reaches the landing mat, m (assumed; only the drawing ends there).
LYING_M = 1.3

BEND_DEG = (0.0, 100.0)
KNEE_DEG = (0.0, 100.0)
UNBEND_AT_S = (-0.2, 0.3)
SPEED_M_S = (3.4, 4.8)
PEAK_CM = (-20.0, 20.0)
BAR_CM = (150.0, 260.0)

Point = tuple[float, float]


@dataclass(frozen=True)
class Jump:
    """The bend from the thighs to the head and the knees', degrees; when the body begins to fold the other way, s after the
    peak; the speed upwards at take-off, m/s; how far behind the bar the peak lies, and the bar's height, cm."""

    bend_deg: float = 80.0
    knee_deg: float = 70.0
    unbend_s: float = 0.1
    speed_m_s: float = 4.37
    peak_cm: float = 0.0
    bar_cm: float = 230.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.bend_deg, BEND_DEG, "the body bends 0 to 100 degrees"),
            (self.knee_deg, KNEE_DEG, "the knees bend 0 to 100 degrees"),
            (self.unbend_s, UNBEND_AT_S, "the body unbends from 0.2 s before to 0.3 s after the peak"),
            (self.speed_m_s, SPEED_M_S, "the speed upwards is 3.4 to 4.8 m/s"),
            (self.peak_cm, PEAK_CM, "the peak lies at most 20 cm before or behind the bar"),
            (self.bar_cm, BAR_CM, "the bar lies 150 to 260 cm high"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class Body:
    """A posture, metres about the centre of mass, the lower trunk level, the belly up: the eight points from the crown to the
    toes, the way along the body at each, radians, shoulder and hand, and every piece as mass share, place, turn, radius of
    gyration."""

    points: tuple[Point, ...]
    ways: tuple[float, ...]
    arm: tuple[Point, Point]
    pieces: tuple[tuple[float, float, float, float, float], ...]


@dataclass(frozen=True)
class Figures:
    """The centre's highest point, the highest bar that is not touched and how far that lies over the centre's highest point
    (negative: below), m; which of the eight points of the back sets it, and when, s after the peak; the hips over the centre at
    the peak, m; the same bar for a body straight as a board; the bar a jumper clears who stays upright; how fast the body
    turns on the way up, degrees a second; whether the bar stays up, and when it is touched first; take-off and landing, s; the
    body's turn at every step, radians."""

    peak_m: float
    clear_m: float
    over_m: float
    part: int
    worst_s: float
    hips_m: float
    board_m: float
    upright_m: float
    turn_deg_s: float
    cleared: bool
    hit_s: float | None
    start_s: float
    end_s: float
    turns: tuple[float, ...]


@dataclass(frozen=True)
class Pose:
    """The body at one moment, metres from the bar's plane and above the ground: the back's and the belly's line from the crown to
    the toes, shoulder and hand, the centre of mass, and the share of the mass whose pieces' centres lie below the bar."""

    back: tuple[Point, ...]
    belly: tuple[Point, ...]
    arm: tuple[Point, Point]
    centre: Point
    below: float


def _smooth(u: float) -> float:
    """From 0 to 1 without a jolt."""
    u = min(1.0, max(0.0, u))
    return u * u * (3 - 2 * u)


def _bends(jump: Jump, t: float) -> tuple[float, float, float]:
    """How far hips, each joint of the spine, and knees are bent ``t`` after the peak, radians."""
    up = jump.speed_m_s / G
    bent = _smooth((t + up) / up)
    back = _smooth((t - jump.unbend_s) / UNBEND_S)
    joint = math.radians(jump.bend_deg / 4) * bent * (1 - back)
    return joint - math.radians(FOLD_DEG) * back, joint, math.radians(jump.knee_deg) * bent * (1 - back)


def _body(hip: float, joint: float, knee: float) -> Body:
    """The posture with these bends. The way along the body points to the head; the hips are the origin until the centre of mass
    is known."""
    scale = TALL_M / TABLE_M
    turns = (-3 * joint, -2 * joint, -joint, 0.0, hip, hip + knee, hip + knee)
    points: list[Point] = [(0.0, 0.0)] * 8
    for k in (3, 2, 1, 0):
        x, y = points[k + 1]
        points[k] = (x + scale * LENGTHS_M[k] * math.cos(turns[k]), y + scale * LENGTHS_M[k] * math.sin(turns[k]))
    for k in (4, 5, 6):
        x, y = points[k]
        points[k + 1] = (x - scale * LENGTHS_M[k] * math.cos(turns[k]), y - scale * LENGTHS_M[k] * math.sin(turns[k]))
    pieces = []
    for k, turn in enumerate(turns):
        (x, y), (x2, y2) = points[k], points[k + 1]
        at = CENTRES[k]
        radius = GYRATIONS[k] * LENGTHS_M[k] * scale
        pieces.append((SHARES_PCT[k] / 100, x + at * (x2 - x), y + at * (y2 - y), turn, radius))
    (x, y), (x2, y2) = points[1], points[2]
    shoulder = (x + SHOULDER * (x2 - x), y + SHOULDER * (y2 - y))
    along = math.atan2(shoulder[1], shoulder[0])
    arm = scale * ARM_M
    hand = (shoulder[0] - arm * math.cos(along), shoulder[1] - arm * math.sin(along))
    middle = [a + ARM_CENTRE * (b - a) for a, b in zip(shoulder, hand, strict=True)]
    pieces.append((ARM_PCT / 100, middle[0], middle[1], along, ARM_GYRATION * arm))
    cx = sum(m * x for m, x, *_ in pieces)
    cy = sum(m * y for m, _, y, *_ in pieces)
    ways = (turns[0], *((a + b) / 2 for a, b in itertools.pairwise(turns)), turns[-1])
    return Body(
        points=tuple((x - cx, y - cy) for x, y in points),
        ways=ways,
        arm=((shoulder[0] - cx, shoulder[1] - cy), (hand[0] - cx, hand[1] - cy)),
        pieces=tuple((m, x - cx, y - cy, turn, r) for m, x, y, turn, r in pieces),
    )


def _times(jump: Jump) -> list[float]:
    up = jump.speed_m_s / G
    rise = [-up * (1 - k / RISE_STEPS) for k in range(RISE_STEPS + 1)]
    return rise + [AFTER_S * k / FALL_STEPS for k in range(1, FALL_STEPS + 1)]


def _turned(bodies: list[Body], times: list[float]) -> tuple[float, ...]:
    """The body's turn at every step: what its angular momentum brings, less what its pieces' own movement takes up. The momentum is
    the one that brings it from upright at take-off to flat at the peak."""
    momentum, own = [0.0], [0.0]
    inertias = [sum(m * (x * x + y * y + r * r) for m, x, y, _, r in body.pieces) for body in bodies]
    for k in range(1, len(times)):
        moved = sum(
            m * (x * y2 - y * x2 + r * r * (turn2 - turn))
            for (m, x, y, turn, r), (_, x2, y2, turn2, _) in zip(bodies[k - 1].pieces, bodies[k].pieces, strict=True)
        )
        inertia = (inertias[k - 1] + inertias[k]) / 2
        momentum.append(momentum[-1] + (times[k] - times[k - 1]) / inertia)
        own.append(own[-1] - moved / inertia)
    share = (own[RISE_STEPS] + math.pi / 2) / momentum[RISE_STEPS]
    return tuple(math.pi / 2 - share * a + b for a, b in zip(momentum, own, strict=True))


def _placed(jump: Jump, t: float, turn: float, point: Point) -> Point:
    """A point of the body ``t`` after the peak: from the bar's plane, and above the centre's highest point."""
    c, s = math.cos(turn), math.sin(turn)
    x, y = point
    return ACROSS_M_S * t + jump.peak_cm / 100 + x * c - y * s, x * s + y * c - G * t * t / 2


def _skin(body: Body, side: int) -> list[Point]:
    """The line of the back (``side`` −1) or the belly (+1), half the thickness off the eight points."""
    return [
        (x - side * half * math.sin(way), y + side * half * math.cos(way))
        for (x, y), way, half in zip(body.points, body.ways, HALF_THICK_M, strict=True)
    ]


def _crossings(
    jump: Jump, bodies: list[Body], times: list[float], turns: tuple[float, ...]
) -> list[tuple[float, float, int]]:
    """Every place of the back that goes through the bar's plane: how high, over the centre's highest point, when, and next to which of
    the eight points."""
    found = []
    before: list[Point] = []
    for t, body, turn in zip(times, bodies, turns, strict=True):
        line = [_placed(jump, t, turn, point) for point in _skin(body, -1)]
        places = [line[0]]
        for (x, y), (x2, y2) in itertools.pairwise(line):
            places += [(x + (x2 - x) * k / FINE, y + (y2 - y) * k / FINE) for k in range(1, FINE + 1)]
        for k, ((x, y), (x2, y2)) in enumerate(zip(before, places, strict=False)):
            if (x < 0) != (x2 < 0):
                share = x / (x - x2)
                step = AFTER_S / FALL_STEPS if t > 0 else jump.speed_m_s / G / RISE_STEPS
                found.append((y + share * (y2 - y), t - (1 - share) * step, (k + FINE // 2) // FINE))
        before = places
    return found


def _over_bar(jump: Jump) -> tuple[list[tuple[float, float, int]], list[Body], tuple[float, ...]]:
    times = _times(jump)
    bodies = [_body(*_bends(jump, t)) for t in times]
    turns = _turned(bodies, times)
    return _crossings(jump, bodies, times, turns), bodies, turns


def figures(jump: Jump) -> Figures:
    """The leap's figures, and whether the bar stays up."""
    crossings, bodies, turns = _over_bar(jump)
    over, worst, part = min(crossings)
    board = Jump(0.0, 0.0, UNBEND_AT_S[1], jump.speed_m_s, jump.peak_cm, jump.bar_cm)
    up = jump.speed_m_s / G
    peak = TAKEOFF_M + jump.speed_m_s**2 / (2 * G)
    hits = [t for height, t, _ in crossings if peak + height < jump.bar_cm / 100]
    return Figures(
        peak_m=peak,
        clear_m=peak + over,
        over_m=over,
        part=part,
        worst_s=worst,
        hips_m=bodies[RISE_STEPS].points[4][1],
        board_m=peak + min(_over_bar(board)[0])[0],
        # Upright the soles hang below the centre as far as they do in standing.
        upright_m=peak + _body(0.0, 0.0, 0.0).points[6][0] - TALL_M + sum(LENGTHS_M[:6]) * TALL_M / TABLE_M,
        turn_deg_s=90 / up,
        cleared=not hits,
        hit_s=min(hits) if hits else None,
        start_s=-up,
        end_s=math.sqrt(2 * (peak - LYING_M) / G),
        turns=turns,
    )


def pose(jump: Jump, turns: tuple[float, ...], t: float) -> Pose:
    """The body ``t`` seconds after the peak, its turn read between two steps of ``turns``."""
    up = jump.speed_m_s / G
    if not -up <= t <= AFTER_S:
        raise ValueError("the moment lies between take-off and 0.6 s after the peak")
    at = (1 + t / up) * RISE_STEPS if t < 0 else RISE_STEPS + t / AFTER_S * FALL_STEPS
    k = min(int(at), len(turns) - 2)
    turn = turns[k] + (at - k) * (turns[k + 1] - turns[k])
    body = _body(*_bends(jump, t))
    peak = TAKEOFF_M + jump.speed_m_s**2 / (2 * G)

    def place(point: Point) -> Point:
        x, y = _placed(jump, t, turn, point)
        return x, peak + y

    return Pose(
        back=tuple(place(point) for point in _skin(body, -1)),
        belly=tuple(place(point) for point in _skin(body, 1)),
        arm=(place(body.arm[0]), place(body.arm[1])),
        centre=place((0.0, 0.0)),
        below=sum(m for m, x, y, *_ in body.pieces if place((x, y))[1] < jump.bar_cm / 100),
    )
