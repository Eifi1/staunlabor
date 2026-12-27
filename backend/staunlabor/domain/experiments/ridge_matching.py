"""A finger told by the ends and forks of its lines (the page ``fingerprint``): how many points must agree before a
sensor opens, and which of its two mistakes it then makes.

The skin's lines end here and there, or one splits in two. Such places are called minutiae, and an automatic comparison
mostly rests on them (English Wikipedia, "Fingerprint"). What is kept of a finger is then a list: where each point lies and
which way its line runs there. No print of a real finger is in here; every finger is drawn by chance.

**The lines** (:func:`make_finger`, :func:`phase`). Larkin and Fletcher (Opt. Express 15, 8667, 2007) write a print as
``cos ψ``, a line where the cosine is positive, with ``ψ = ψ_C + Σ pₙ·arctan((y − yₙ)/(x − xₙ))``. The smooth part here is
``2π`` times the distance to a short stroke (a whorl) or a long one (a loop), over the lines' spacing of 0.463 mm. Each
spiral term adds one line on one side of its point. Whether a line begins there or a groove, which is what splits a line in
two, is decided by the phase the other points leave there, not chosen: an end of a groove is a fork.

**The numbers** are those of Pankanti, Prabhakar and Jain ("On the Individuality of Fingerprints", IEEE TPAMI 24, 1010,
2002): the spacing (Stoney's), 0.246 points per mm² (Kingston's), so 36 points on an oval of 147 mm²; two points agree if
they lie within 15 pixels at 500 dpi, 0.762 mm, and their directions within 22.5°. 97.5 % of the same finger's points did so
in the paper's 450 pairs of prints, which gives the scatter here (a normal one is assumed).

**A try** (:func:`place`). The finger, the owner's or a stranger's, lands turned and shifted, some of its points are not
read, the others scatter. How far it turns and shifts is assumed.

**The comparison** (:func:`match`). Every stored point is laid on every read one, if that takes a turn of at most 30°, and
the pairs that agree are counted; the best position is then fitted to all its pairs by least squares, as long as that gains.
The count is the score. The kind of point is not compared, as in the paper, for a smudge turns the one into the other.

**One fixed position** (:func:`chance_of`) is the paper's equation 19: ``M`` cells, ``m`` and ``n`` points, ``q`` that agree
in place and direction.

**What it leaves out**: points a sensor sees where none are; the skin's stretching; the deltas and arches of real prints; how
real points crowd; pores and edges, which a telephone may use too. Makers do not say how theirs decides.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Stoney's spacing of the lines, mm.
PERIOD_MM = 0.463
#: The print is an oval, mm from its middle to its edge across and along; that many points lie on it.
HALF_WIDTH_MM = 6.1
HALF_HEIGHT_MM = 7.65
POINTS = 36
#: The oval's area, mm².
AREA_MM2 = math.pi * HALF_WIDTH_MM * HALF_HEIGHT_MM
#: No point lies closer than this to another, to the stroke the lines run round, or (as a share) to the edge.
APART_MM = 1.0
EDGE_SHARE = 0.94
#: Two points agree within this, mm (15 pixels at 500 dpi) and degrees; the same finger's do so in 97.5 of 100 cases.
REACH_MM = 15 * 25.4 / 500
REACH_DEG = 22.5
#: The scatter that follows, normal in x, y and direction: ``√(2·ln 40)`` and 2.2414 standard deviations hold 97.5 %.
SCATTER_MM = REACH_MM / math.sqrt(2 * math.log(40))
SCATTER_DEG = REACH_DEG / 2.241402727604947
#: The chance that two points alike in place are so in direction, measured by the paper on different fingers.
SAME_DIRECTION = 0.267
#: How a finger lands: turned and shifted by up to this, and up to which turn the comparison looks (assumed).
TURN_DEG = 20.0
SHIFT_MM = 1.0
TURN_TRIED_DEG = 30.0
#: What a setup may be, and how many tries of each sort a run makes.
NEEDED = (4, 30)
READ = (0.3, 1.0)
TRIES = 100
MOST_SEED = 4_294_967_295

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw, and how many draws each finger and each try has to itself.
_STEP = 0x6D2B79F5
_BLOCK = 4096


@dataclass(frozen=True)
class Setup:
    #: So many points must agree before the lock opens.
    needed: int = 12
    #: The share of the points that is read, on average.
    read: float = 0.8
    #: The draw of all the fingers and tries (picked: its owner's finger is a clean whorl).
    seed: int = 2

    def __post_init__(self) -> None:
        if not (isinstance(self.needed, int) and NEEDED[0] <= self.needed <= NEEDED[1]):
            raise ValueError("4 to 30 points are needed")
        if not (math.isfinite(self.read) and READ[0] <= self.read <= READ[1]):
            raise ValueError("a share of 0.3 to 1 of the points is read")
        if not (isinstance(self.seed, int) and 0 <= self.seed <= MOST_SEED):
            raise ValueError("the seed is a whole number from 0 to 4294967295")


@dataclass(frozen=True)
class Point:
    x_mm: float
    y_mm: float
    #: The way the added line (or groove) runs from the point, degrees from x towards y.
    deg: float
    #: Whether its spiral turns with the angle (1) or against it (−1).
    polarity: int
    #: A line forks here; else it ends.
    fork: bool


@dataclass(frozen=True)
class Finger:
    #: The stroke round which the lines run: its upper end, its direction, its length.
    core_x_mm: float
    core_y_mm: float
    core_deg: float
    core_mm: float
    points: tuple[Point, ...]


@dataclass(frozen=True)
class Placed:
    """A finger on the sensor: how it lies, and its points as they are read."""

    turn_deg: float
    x_mm: float
    y_mm: float
    #: Which of the finger's points were read, and where: x, y, mm, and direction, degrees.
    which: tuple[int, ...]
    seen: tuple[tuple[float, float, float], ...]


@dataclass(frozen=True)
class Match:
    #: The pairs that agree: a stored point's number and a read one's place in the list.
    pairs: tuple[tuple[int, int], ...]
    #: How the stored points were laid on the read ones: turned, then shifted.
    turn_deg: float
    x_mm: float
    y_mm: float


@dataclass(frozen=True)
class Attempt:
    """One finger laid on the sensor and compared with what is stored of the owner's."""

    finger: Finger
    placed: Placed
    match: Match


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _from_core(core: tuple[float, float, float, float], x: float, y: float) -> tuple[float, float]:
    """The way from the nearest place of the stroke to a place, mm."""
    cx, cy, deg, long = core
    ux, uy = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    along = min(long, max(0.0, (x - cx) * ux + (y - cy) * uy))
    return x - cx - along * ux, y - cy - along * uy


def _phase(
    core: tuple[float, float, float, float], spirals: list[tuple[float, float, int]], x: float, y: float
) -> float:
    whole = 2 * math.pi * math.hypot(*_from_core(core, x, y)) / PERIOD_MM
    for px, py, polarity in spirals:
        whole += polarity * math.atan2(y - py, x - px)
    return whole


def phase(finger: Finger, x: float, y: float) -> float:
    """``ψ`` at a place of the finger, mm from its middle: a line where its cosine is positive."""
    core = (finger.core_x_mm, finger.core_y_mm, finger.core_deg, finger.core_mm)
    return _phase(core, [(p.x_mm, p.y_mm, p.polarity) for p in finger.points], x, y)


def make_finger(seed: int, number: int) -> Finger:
    """Finger ``number`` of a draw: 0 is the owner's, the strangers' count from 1."""
    index = number * _BLOCK

    def draw() -> float:
        nonlocal index
        index += 1
        return _draw(seed, index - 1)

    # Two in three are loops, which leave the print at its foot, the others whorls.
    loop, side = draw() < 2 / 3, 1 if draw() < 0.5 else -1
    core = (
        2 * draw() - 1,
        -1.5 + 2 * draw() - 1,
        90 + side * (20 + 25 * draw()) if loop else 90.0,
        30.0 if loop else 1.5 * draw(),
    )
    places: list[tuple[float, float]] = []
    while len(places) < POINTS:
        x, y = HALF_WIDTH_MM * (2 * draw() - 1), HALF_HEIGHT_MM * (2 * draw() - 1)
        if math.hypot(x / HALF_WIDTH_MM, y / HALF_HEIGHT_MM) > EDGE_SHARE:
            continue
        if math.hypot(*_from_core(core, x, y)) < APART_MM:
            continue
        if all(math.hypot(x - px, y - py) >= APART_MM for px, py in places):
            places.append((x, y))
    spirals = [(x, y, 1 if k % 2 == 0 else -1) for k, (x, y) in enumerate(places)]
    points = []
    for k, (x, y, polarity) in enumerate(spirals):
        across_x, across_y = _from_core(core, x, y)
        # Along the added line the point's own spiral stands a quarter turn behind the way across the lines.
        way = math.atan2(across_y, across_x) - polarity * math.pi / 2
        others = _phase(core, spirals[:k] + spirals[k + 1 :], x, y)
        points.append(Point(x, y, math.degrees(way) % 360, polarity, math.cos(others + polarity * way) < 0))
    return Finger(*core, tuple(points))


def place(finger: Finger, setup: Setup, number: int) -> Placed:
    """Try ``number`` with a finger: how it lands, and what is read of it."""
    base = -(number + 1) * _BLOCK
    turn = TURN_DEG * (2 * _draw(setup.seed, base) - 1)
    dx, dy = (SHIFT_MM * (2 * _draw(setup.seed, base + i) - 1) for i in (1, 2))
    cos, sin = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    which, seen = [], []
    for k, p in enumerate(finger.points):
        read, far, way, deg, deg2 = (_draw(setup.seed, base + 3 + 5 * k + i) for i in range(5))
        if read >= setup.read:
            continue
        # Box and Muller's normal draws; ``1 − u`` is never naught.
        out = SCATTER_MM * math.sqrt(-2 * math.log(1 - far))
        off = SCATTER_DEG * math.sqrt(-2 * math.log(1 - deg)) * math.cos(2 * math.pi * deg2)
        x = p.x_mm * cos - p.y_mm * sin + dx + out * math.cos(2 * math.pi * way)
        y = p.x_mm * sin + p.y_mm * cos + dy + out * math.sin(2 * math.pi * way)
        which.append(k)
        seen.append((x, y, (p.deg + turn + off) % 360))
    return Placed(turn, dx, dy, tuple(which), tuple(seen))


def _between_deg(a: float, b: float) -> float:
    """From direction ``b`` to ``a``, −180 to 180 degrees."""
    return (a - b + 540) % 360 - 180


def _agree(
    stored: tuple[Point, ...], seen: tuple[tuple[float, float, float], ...], lie: tuple[float, float, float]
) -> list[tuple[int, int]]:
    """The pairs that agree with the stored points turned and shifted so: each stored point takes the nearest one left."""
    turn, dx, dy = lie
    cos, sin = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    free = [True] * len(seen)
    pairs = []
    for i, p in enumerate(stored):
        x, y = p.x_mm * cos - p.y_mm * sin + dx, p.x_mm * sin + p.y_mm * cos + dy
        best, nearest = REACH_MM * REACH_MM, -1
        for j, (sx, sy, deg) in enumerate(seen):
            far = (sx - x) * (sx - x) + (sy - y) * (sy - y)
            if far <= best and free[j] and abs(_between_deg(deg, p.deg + turn)) <= REACH_DEG:
                best, nearest = far, j
        if nearest >= 0:
            free[nearest] = False
            pairs.append((i, nearest))
    return pairs


def _fit(
    stored: tuple[Point, ...], seen: tuple[tuple[float, float, float], ...], pairs: list[tuple[int, int]]
) -> tuple[float, float, float]:
    """The turn and shift that lay the paired stored points on the read ones with the least squares."""
    n = len(pairs)
    ax, ay = (sum(v) / n for v in zip(*((stored[i].x_mm, stored[i].y_mm) for i, _ in pairs), strict=True))
    bx, by = (sum(v) / n for v in zip(*(seen[j][:2] for _, j in pairs), strict=True))
    dot = cross = 0.0
    for i, j in pairs:
        px, py, qx, qy = stored[i].x_mm - ax, stored[i].y_mm - ay, seen[j][0] - bx, seen[j][1] - by
        dot += px * qx + py * qy
        cross += px * qy - py * qx
    turn = math.atan2(cross, dot)
    cos, sin = math.cos(turn), math.sin(turn)
    return math.degrees(turn), bx - ax * cos + ay * sin, by - ax * sin - ay * cos


def match(stored: tuple[Point, ...], seen: tuple[tuple[float, float, float], ...]) -> Match:
    """The position in which most stored points agree with a read one, the first of equals."""
    best: list[tuple[int, int]] = []
    lie = (0.0, 0.0, 0.0)
    for p in stored:
        for x, y, deg in seen:
            turn = _between_deg(deg, p.deg)
            if abs(turn) > TURN_TRIED_DEG:
                continue
            cos, sin = math.cos(math.radians(turn)), math.sin(math.radians(turn))
            here = (turn, x - p.x_mm * cos + p.y_mm * sin, y - p.x_mm * sin - p.y_mm * cos)
            pairs = _agree(stored, seen, here)
            if len(pairs) > len(best):
                best, lie = pairs, here
    while len(best) > 1:
        here = _fit(stored, seen, best)
        pairs = _agree(stored, seen, here)
        if abs(here[0]) > TURN_TRIED_DEG or len(pairs) <= len(best):
            break
        best, lie = pairs, here
    return Match(tuple(best), *lie)


def attempt(setup: Setup, stranger: bool, number: int) -> Attempt:
    """Try ``number`` (from 0) of the owner's finger, or of a stranger's, a new one each time."""
    if not (isinstance(number, int) and 0 <= number < TRIES):
        raise ValueError("the tries count from 0 to 99")
    owner = make_finger(setup.seed, 0)
    finger = make_finger(setup.seed, number + 1) if stranger else owner
    placed = place(finger, setup, 2 * number + stranger)
    return Attempt(finger, placed, match(owner.points, placed.seen))


def scores(setup: Setup, stranger: bool, tries: int) -> tuple[int, ...]:
    """How many points agreed in each of the first tries of a sort."""
    return tuple(len(attempt(setup, stranger, number).match.pairs) for number in range(tries))


def errors(needed: int, owner: tuple[int, ...], strangers: tuple[int, ...]) -> tuple[int, int]:
    """How often the lock was wrong, from the points that agreed in each try: the strangers let in, the owner turned away."""
    return sum(n >= needed for n in strangers), sum(n < needed for n in owner)


def cells(area_mm2: float) -> float:
    """Into how many places the paper divides a print: the lines' whole length by twice the reach."""
    return area_mm2 / PERIOD_MM / (2 * REACH_MM)


def chance_of(places: int, stored: int, seen: int, agree: int) -> float:
    """Equation 19: the chance that exactly ``agree`` points of two different fingers agree, laid down once."""
    return sum(
        math.comb(stored, near)
        * math.comb(places - stored, seen - near)
        / math.comb(places, seen)
        * math.comb(near, agree)
        * SAME_DIRECTION**agree
        * (1 - SAME_DIRECTION) ** (near - agree)
        for near in range(agree, min(stored, seen) + 1)
    )


def fixed_chances(read: float) -> tuple[float, ...]:
    """The chance of each count, from naught on, for a stranger's finger laid down once on this page's oval."""
    seen = math.floor(POINTS * read + 0.5)
    places = math.floor(cells(AREA_MM2) + 0.5)
    return tuple(chance_of(places, POINTS, seen, agree) for agree in range(seen + 1))
