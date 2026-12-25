"""Turning in the head (the page ``mentalrotation``): two drawings of a thing made of ten cubes, turned against each
other; is it the same thing twice, or once its mirror image?

**What was measured.** R. N. Shepard, J. Metzler, "Mental Rotation of Three-Dimensional Objects", *Science* 171 (1971)
701–703 (10.1126/science.171.3972.701), read in a university course's copy: eight adults, 1600 pairs each, half of them
the same thing turned by 0 to 180° in steps of 20, half mirrored as well. For the same pairs the time grew in a straight
line with the angle, from about 1 s to 4 to 6 s, depending on the person, whether the sheet or the thing in space had been turned; they
read it as turning in the head at "roughly 60° per second". G. Ganis, R. Kievit, *Journal of Open Psychology Data* 3
(2015) e3 (10.5334/jopd.ai): 54 people, shaded cubes, 0, 50, 100 and 150°, same and different pairs together
(:data:`TIMES_2015_S`), about 100° a second, the line bending at the largest angle.

**The model** is Shepard and Metzler's reading: everything but the turning takes ``t₀``, the turning goes at one rate
``ω``, so ``t = t₀ + θ/ω``. A mirrored thing is turned just as far; then some of its cubes still do not fit, and finding
that out takes :data:`MIRROR_S` more, a round number set after their "nearly a second longer" for the different pairs.
That no turn can help is geometry: a rotation's determinant is +1, a mirroring's −1; :func:`figures` tries all 24 turns
of a cube and every shift and counts how many of the ten cubes fit at best.

**The things** (:data:`SHAPES`) are the site's own, built to their rule: ten cubes face to face, three right-angled
elbows, none the same as another or as its mirror image. They are drawn without perspective, seen from 25° above, faces
shaded by one lamp, the far cubes first (:func:`faces`). For cubes on one grid that order is always right.

**The visitor's run** (:func:`session`, :func:`fit`): a least-squares line through the right answers to the same pairs,
its slope's standard error and the rates two of them either way.

**What it leaves out,** and the page says so: whether anything turns in the head at all. Eye movements between the
drawings, or comparing part by part, have been put forward for the same straight line. Nor is there scatter, a mistake,
practice, or a choice of the axis.
"""

from __future__ import annotations

import math
from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass
from itertools import permutations, product

from staunlabor.domain.experiments.stroop_effect import draw

#: Shepard and Metzler (1971): the rate, degrees a second, the time at 0° and the persons' times at 180°, s.
RATE_1971 = 60.0
START_1971_S = 1.0
HALF_TURN_1971_S = (4.0, 6.0)
#: Ganis and Kievit (2015), Table 1: the angles, the mean times of the right answers and their standard errors, s.
ANGLES_2015 = (0.0, 50.0, 100.0, 150.0)
TIMES_2015_S = (1.801, 2.415, 3.026, 3.191)
SPREAD_2015_S = (0.077, 0.106, 0.120, 0.117)

#: The things: nine steps from the first cube to the tenth, x to the right, y up, z to the viewer, capitals back.
SHAPES = ("yyxxyyyZZ", "yxxYYYzzz", "xYYYXXXzz", "yzzzyyyxx", "yXXyyyZZZ")
#: How far above the drawing's horizon the eye stands, degrees.
EYE_DEG = 25.0
#: What a mirrored pair takes longer in the model, s.
MIRROR_S = 1.0

#: The run: the angles, how often each comes the same and mirrored, the pairs before that do not count.
ANGLES = (0.0, 60.0, 120.0, 180.0)
REPEATS = (3, 6)
PRACTICE = 4
#: The left drawing's turns about the upright axis: from each of them no cube is hidden, nor after a turn by ANGLES.
YAWS = tuple(15.0 + 30.0 * k for k in range(12))
#: The fewest right answers a line is drawn through.
FEWEST = 6

_MASK = 0xFFFFFFFF
#: Where the lamp stands, as the viewer sees it: to the left, above, in front.
_LAMP = (-0.35, 0.8, 0.49)
_AXES = "xyz"

Cube = tuple[int, int, int]
Point = tuple[float, float, float]


@dataclass(frozen=True)
class Pair:
    #: Which of the things, 0 to 4.
    shape: int = 0
    #: Whether the right one is the mirror image.
    mirrored: bool = False
    #: Whether it is turned about the upright axis, in space, or in the plane of the sheet.
    in_depth: bool = True
    #: θ: by how much, degrees.
    angle_deg: float = 120.0
    #: ω: the rate of the turning in the head, degrees a second.
    rate_deg_s: float = RATE_1971
    #: t₀: everything but the turning, s.
    start_s: float = START_1971_S

    def __post_init__(self) -> None:
        if isinstance(self.shape, bool) or not isinstance(self.shape, int) or not 0 <= self.shape < len(SHAPES):
            raise ValueError("there are things 0 to 4")
        if not (math.isfinite(self.angle_deg) and 0 <= self.angle_deg <= 180):
            raise ValueError("the angle is 0 to 180 degrees")
        if not (math.isfinite(self.rate_deg_s) and 20 <= self.rate_deg_s <= 300):
            raise ValueError("the rate is 20 to 300 degrees a second")
        if not (math.isfinite(self.start_s) and 0.3 <= self.start_s <= 3):
            raise ValueError("everything but the turning takes 0.3 to 3 s")


@dataclass(frozen=True)
class PairFigures:
    #: The turning alone, and the whole time to the answer.
    turn_s: float
    answer_s: float
    #: The turning's share of it, 0 to 1.
    turn_share: float
    #: The time for the same thing half a turn away.
    half_turn_s: float
    #: What one degree more costs.
    ms_a_degree: float
    #: How many of the ten cubes fit at best, however the right thing is turned.
    fitting: int


@dataclass(frozen=True)
class Face:
    """One face of a cube as drawn: its corners, x to the right and y up, in cubes."""

    corners: tuple[tuple[float, float], ...]
    #: How much of the lamp's light falls on it, 0 to 1.
    light: float
    #: The cube's number along the thing, 0 to 9.
    cube: int


@dataclass(frozen=True)
class Trial:
    shape: int
    mirrored: bool
    angle_deg: float
    #: The left drawing's turn.
    yaw_deg: float


@dataclass(frozen=True)
class Answer:
    angle_deg: float
    mirrored: bool
    right: bool
    seconds: float


@dataclass(frozen=True)
class Line:
    """The straight line nearest to some times: its start, what a degree costs, that slope's standard error, and
    the rates of turning it stands for, two standard errors either way."""

    start_s: float
    ms_a_degree: float
    error_ms: float
    #: Degrees a second; ``None`` where the slope, or the slope less two errors, is not above naught.
    rate: float | None
    fastest: float | None
    slowest: float | None


# ── the things ───────────────────────────────────────────────────────────────


def _cubes(shape: int, mirrored: bool) -> tuple[Cube, ...]:
    """The ten cubes in their order. The mirror stands in the plane of the first two arms, so these and all that lies
    in their plane stay, and the end that sticks out of it changes sides."""
    steps = SHAPES[shape]
    first = _AXES.index(steps[0].lower())
    second = next(axis for step in steps if (axis := _AXES.index(step.lower())) != first)
    flipped = 3 - first - second
    at = [0, 0, 0]
    row = [(0, 0, 0)]
    for step in steps:
        axis = _AXES.index(step.lower())
        at[axis] += (1 if step.islower() else -1) * (-1 if mirrored and axis == flipped else 1)
        row.append((at[0], at[1], at[2]))
    return tuple(row)


def _middle(cubes: Sequence[Cube]) -> Point:
    """The middle of the box around them, about which they are turned."""
    x, y, z = ((min(c[k] for c in cubes) + max(c[k] for c in cubes)) / 2 for k in range(3))
    return x, y, z


def _best_fit(cubes: Sequence[Cube], others: Sequence[Cube]) -> int:
    """The most cubes of ``others`` that lie in ``cubes`` after one of the 24 turns of a cube and any shift."""
    best = 0
    for order in permutations(range(3)):
        swaps = sum(order[i] > order[j] for i, j in ((0, 1), (0, 2), (1, 2)))
        for signs in product((1, -1), repeat=3):
            # The determinant: +1 for a turn; those with −1 mirror as well.
            if signs[0] * signs[1] * signs[2] * (-1) ** swaps != 1:
                continue
            turned = [tuple(signs[k] * c[order[k]] for k in range(3)) for c in others]
            shifts = Counter((a[0] - b[0], a[1] - b[1], a[2] - b[2]) for a in cubes for b in turned)
            best = max(best, max(shifts.values()))
    return best


def figures(p: Pair) -> PairFigures:
    """The page's numbers for ``p``."""
    turn = p.angle_deg / p.rate_deg_s
    answer = p.start_s + turn + (MIRROR_S if p.mirrored else 0.0)
    return PairFigures(
        turn_s=turn,
        answer_s=answer,
        turn_share=turn / answer,
        half_turn_s=p.start_s + 180 / p.rate_deg_s,
        ms_a_degree=1000 / p.rate_deg_s,
        fitting=_best_fit(_cubes(p.shape, False), _cubes(p.shape, p.mirrored)),
    )


def turned_back(p: Pair, seconds: float) -> float:
    """How far the right thing is turned back in the head ``seconds`` after the pair appeared, degrees."""
    return min(p.angle_deg, max(0.0, seconds - p.start_s) * p.rate_deg_s)


# ── the drawing ──────────────────────────────────────────────────────────────


def _seen(at: Point, yaw_deg: float) -> Point:
    """``at`` turned about the upright axis by ``yaw_deg`` and seen from :data:`EYE_DEG` above: to the right, up, and
    towards the eye."""
    yaw, eye = math.radians(yaw_deg), math.radians(EYE_DEG)
    x = at[0] * math.cos(yaw) + at[2] * math.sin(yaw)
    z = at[2] * math.cos(yaw) - at[0] * math.sin(yaw)
    return x, at[1] * math.cos(eye) - z * math.sin(eye), at[1] * math.sin(eye) + z * math.cos(eye)


def _corners(axis: int, side: int) -> tuple[Point, ...]:
    """The corners of a unit cube's face on ``side`` of ``axis``, round it."""
    out = []
    for a, b in ((-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)):
        corner = [0.0, 0.0, 0.0]
        corner[axis], corner[(axis + 1) % 3], corner[(axis + 2) % 3] = side / 2, a, b
        out.append((corner[0], corner[1], corner[2]))
    return tuple(out)


def faces(shape: int, mirrored: bool, yaw_deg: float, roll_deg: float, own_middle: bool) -> tuple[Face, ...]:
    """The faces to draw, one over the other: the thing turned by ``yaw_deg`` about the upright axis, then the sheet
    by ``roll_deg`` against the clock. A mirrored thing stands on its own middle, or on the unmirrored one's, so that
    the cubes both have lie alike."""
    cubes = _cubes(Pair(shape=shape).shape, mirrored)
    middle = _middle(cubes if own_middle else _cubes(shape, False))
    roll = math.radians(roll_deg)
    placed = [_seen((c[0] - middle[0], c[1] - middle[1], c[2] - middle[2]), yaw_deg) for c in cubes]
    out = []
    # Rounded, so that equal depths keep the cubes' order whatever the last bit says.
    for i in sorted(range(len(cubes)), key=lambda i: round(placed[i][2], 6)):
        for axis, side in product(range(3), (1, -1)):
            normal = _seen((side * (axis == 0), side * (axis == 1), side * (axis == 2)), yaw_deg)
            beside = tuple(cubes[i][k] + side * (k == axis) for k in range(3))
            if normal[2] <= 1e-9 or beside in cubes:
                continue
            flat = [_seen(corner, yaw_deg) for corner in _corners(axis, side)]
            points = [(placed[i][0] + x, placed[i][1] + y) for x, y, _ in flat]
            out.append(
                Face(
                    corners=tuple(
                        (x * math.cos(roll) - y * math.sin(roll), x * math.sin(roll) + y * math.cos(roll))
                        for x, y in points
                    ),
                    light=max(0.0, sum(n * lamp for n, lamp in zip(normal, _LAMP, strict=True))),
                    cube=i,
                )
            )
    return tuple(out)


# ── the visitor's run ────────────────────────────────────────────────────────


def session(seed: int, repeats: int) -> tuple[Trial, ...]:
    """A run: :data:`PRACTICE` pairs that do not count, then every angle ``repeats`` times the same and mirrored, in a
    drawn order, each a drawn thing seen from a drawn side."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    if isinstance(repeats, bool) or not isinstance(repeats, int) or not 1 <= repeats <= 20:
        raise ValueError("every pair comes 1 to 20 times")
    kinds = [(angle, mirrored) for angle in ANGLES for mirrored in (False, True) for _ in range(repeats)]
    for i in range(len(kinds) - 1, 0, -1):
        j = math.floor(draw(seed, i) * (i + 1))
        kinds[i], kinds[j] = kinds[j], kinds[i]
    row = [(ANGLES[k % len(ANGLES)], k % 2 == 1) for k in range(PRACTICE)] + kinds
    # Things and sides from draws past those of the order.
    past = len(kinds)
    return tuple(
        Trial(
            shape=math.floor(draw(seed, past + 2 * i) * len(SHAPES)),
            mirrored=mirrored,
            angle_deg=angle,
            yaw_deg=YAWS[math.floor(draw(seed, past + 2 * i + 1) * len(YAWS))],
        )
        for i, (angle, mirrored) in enumerate(row)
    )


def fit(answers: Sequence[Answer]) -> Line | None:
    """The least-squares line through the times of the right answers to the same pairs; ``None`` for fewer than
    :data:`FEWEST` or a single angle."""
    points = [(a.angle_deg, a.seconds) for a in answers if a.right and not a.mirrored]
    if len(points) < FEWEST or len({angle for angle, _ in points}) < 2:
        return None
    return line(points)


def line(points: Sequence[tuple[float, float]]) -> Line:
    """The least-squares line through at least three points, angle and seconds, of two angles or more."""
    middle = sum(angle for angle, _ in points) / len(points)
    mean = sum(seconds for _, seconds in points) / len(points)
    across = sum((angle - middle) ** 2 for angle, _ in points)
    slope = sum((angle - middle) * (seconds - mean) for angle, seconds in points) / across
    start = mean - slope * middle
    left = sum((seconds - start - slope * angle) ** 2 for angle, seconds in points)
    error = math.sqrt(left / (len(points) - 2) / across)

    def rate(steepness: float) -> float | None:
        return 1 / steepness if steepness > 0 else None

    return Line(
        start_s=start,
        ms_a_degree=1000 * slope,
        error_ms=1000 * error,
        rate=rate(slope),
        fastest=rate(slope - 2 * error),
        slowest=rate(slope + 2 * error),
    )
