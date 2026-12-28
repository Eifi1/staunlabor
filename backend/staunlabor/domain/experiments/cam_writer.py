"""The machine that writes (the page ``writingdoll``): a hand's way over the paper, cut into the rims of three turning discs and read
back from them by three round tips.

**What it follows.** The Writer, a doll of 70 cm by Pierre Jaquet-Droz, his son Henri-Louis and Jean-Frédéric Leschot, one of three
built between 1768 and 1774, still writes at Neuchâtel. Wikipedia ("Jaquet-Droz automata") tells of its brother the draughtsman "a
system of cams that code the movements of the hand in two dimensions, plus one to lift the pencil", and of a similar system for each
letter in the Writer. That is the model: one disc for across, one for up and down, one for the pen's lift, all on one axle.

**The rim.** The pen goes the whole way at an even pace, the strokes on the paper and the ways between them in the air, and back to
its start, in ``1/n`` of a turn: ``n`` pieces of writing as long as this one share the disc (:attr:`Machine.pieces`). A tip stands on
the rim straight above the axle (an in-line follower). Zhang, Finger and Behrens ("Introduction to Mechanisms", chapter 6, Carnegie
Mellon University) have its place by *inversion*: hold the disc still and let the tip go round, and it draws the rim,
``r(θ) = r₀ + s(θ)``, ``r₀`` the base circle, ``s`` the tip's rise. A lever makes the hand's way three times the tip's
(:data:`LEVER`), so ``s = x/3``.

**The round tip.** The rim is cut by a round file exactly as thick as the tip that will read it, and the file's middle goes along
``r(θ)``. What it leaves is the rim (:func:`cut`); the tip resting on that rim (:func:`rest`) then stands where it should, but for the
places where the way bends more sharply outwards than the tip is round: there the file, on its way past, has taken the peak off. So
the hand falls short of its corners, and the pen no longer comes off the paper. It is the best a round tip can do.

**What it leaves out.** Play, wear and friction, the lever's swing in an arc, the springs, the pen that is pressed harder or less
(the Writer's third cam does that too) and dips into ink; how the Writer picks a letter's discs by the pegs on a wheel. The sizes
here are the page's own: no source read gives the Writer's.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Sequence
from dataclasses import dataclass

type Point = tuple[float, float]
type Strokes = Sequence[Sequence[Point]]

#: The words the page brings: two strokes and a dot, one stroke, and a zigzag of four straight ones.
SHAPES = ("hi", "a", "w")
#: The places along the way that are reckoned.
PLACES = 600
#: How many times the tip's way the hand's is.
LEVER = 3.0
#: How far the third disc raises its tip to hold the pen in the air, mm, and up to where the pen still touches the paper, mm.
LIFT_MM = 4.0
TOUCH_MM = 1.0
#: The share of a way through the air in which the pen rises, and in which it comes down.
RAMP = 0.25
#: The paper, mm, the most points of a drawn line and the shortest way worth a disc, mm.
PAPER_MM = (60.0, 40.0)
MOST_POINTS = 1500
SHORTEST_MM = 5.0
#: The straight pieces of an arc.
ARC_PIECES = 24


@dataclass(frozen=True)
class Machine:
    """The discs and their tips; the start is the page's own choice."""

    #: r₀: from the axle to the rim's lowest place, for the tip's middle, mm.
    base_mm: float = 30.0
    #: ρ: how round the tip is, mm.
    tip_mm: float = 1.0
    #: n: how many pieces of writing as long as this one share a turn.
    pieces: int = 1

    def __post_init__(self) -> None:
        if not (math.isfinite(self.base_mm) and 15 <= self.base_mm <= 60):
            raise ValueError("base_mm must be 15 to 60")
        if not (math.isfinite(self.tip_mm) and 0.2 <= self.tip_mm <= 2):
            raise ValueError("tip_mm must be 0.2 to 2")
        n = self.pieces
        if isinstance(n, bool) or not isinstance(n, int) or not 1 <= n <= 40:
            raise ValueError("pieces must be a whole number from 1 to 40")


@dataclass(frozen=True)
class Setup(Machine):
    """The page's start: one of its words, and the machine."""

    shape: str = "hi"


def _arc(middle: Point, radius: float, start_deg: float, end_deg: float) -> list[Point]:
    turn = (end_deg - start_deg) / ARC_PIECES
    angles = [math.radians(start_deg + k * turn) for k in range(ARC_PIECES + 1)]
    return [(middle[0] + radius * math.cos(a), middle[1] + radius * math.sin(a)) for a in angles]


def word(shape: str) -> list[list[Point]]:
    """The strokes of one of the page's words, mm on the paper, from its lower left."""
    if shape == "hi":
        return [
            [(2, 30), (2, 0), *_arc((9, 11), 7, 180, 0), (16, 0)],
            [(25, 18), (25, 0)],
            [(25, 25), (25, 26)],
        ]
    if shape == "a":
        return [[*_arc((13, 12), 10, 45, 360), (23, 22), *_arc((27, 5), 4, 180, 300)]]
    if shape == "w":
        return [[(0, 15), (8, 0), (16, 15), (24, 0), (32, 15)]]
    raise ValueError(f"the words are {', '.join(SHAPES)}")


@dataclass(frozen=True)
class Place:
    """The hand at one moment: where on the paper, mm, and how far the third disc raises its tip, mm."""

    x: float
    y: float
    lift: float


def _legs(strokes: Strokes) -> list[tuple[Point, Point, bool]]:
    """The straight pieces of the whole way, in turn, and whether each goes through the air."""
    points = [p for stroke in strokes for p in stroke]
    if not all(strokes) or not 2 <= len(points) <= MOST_POINTS:
        raise ValueError(f"the strokes have 2 to {MOST_POINTS} points, none is empty")
    if not all(
        math.isfinite(x) and math.isfinite(y) and 0 <= x <= PAPER_MM[0] and 0 <= y <= PAPER_MM[1] for x, y in points
    ):
        raise ValueError("the points lie on the paper")
    legs = []
    for k, stroke in enumerate(strokes):
        legs += [(a, b, False) for a, b in itertools.pairwise(stroke)]
        legs.append((stroke[-1], strokes[(k + 1) % len(strokes)][0], True))
    legs = [leg for leg in legs if leg[0] != leg[1]]
    if sum(math.dist(a, b) for a, b, _ in legs) < SHORTEST_MM:
        raise ValueError(f"the way is at least {SHORTEST_MM} mm long")
    return legs


def way(strokes: Strokes) -> tuple[list[Place], float]:
    """The hand at :data:`PLACES` even steps of the whole way, air and all, and that way's length, mm."""
    legs = _legs(strokes)
    lengths = [math.dist(a, b) for a, b, _ in legs]
    whole = sum(lengths)
    out = []
    at, before = 0, 0.0
    for j in range(PLACES):
        gone = whole * j / PLACES
        while at < len(legs) - 1 and before + lengths[at] <= gone:
            before += lengths[at]
            at += 1
        (x0, y0), (x1, y1), air = legs[at]
        u = (gone - before) / lengths[at]
        lift = LIFT_MM * min(1.0, u / RAMP, (1 - u) / RAMP) if air else 0.0
        out.append(Place(x0 + u * (x1 - x0), y0 + u * (y1 - y0), lift))
    return out, whole


def _step(m: Machine) -> float:
    """The angle from one place to the next, rad."""
    return 2 * math.pi / (m.pieces * PLACES)


def _touching(m: Machine, radii: Sequence[float], file: bool) -> list[float]:
    """For every place the tip's (``file``: the rim's) distance from the axle, where a circle as round as the tip touches the points
    ``radii`` from outside (from inside): ``max(r·cos φ + √(ρ² − r²·sin² φ))``, ``min(r·cos φ − √(ρ² − r²·sin² φ))``."""
    step = _step(m)
    reach = int(math.asin(m.tip_mm / min(radii)) / step)
    turns = [(k, math.cos(k * step), math.sin(k * step)) for k in range(-reach, reach + 1)]
    out = []
    for j in range(PLACES):
        best = math.inf if file else 0.0
        for k, c, s in turns:
            r = radii[(j + k) % PLACES]
            left = m.tip_mm**2 - (r * s) ** 2
            if left < 0:
                continue
            best = min(best, r * c - math.sqrt(left)) if file else max(best, r * c + math.sqrt(left))
        out.append(best)
    return out


def cut(m: Machine, radii: Sequence[float]) -> list[float]:
    """The rim a round file leaves whose middle goes along ``radii``, mm from the axle."""
    return _touching(m, radii, file=True)


def rest(m: Machine, rim: Sequence[float]) -> list[float]:
    """Where the middle of the round tip stands on ``rim``, mm from the axle."""
    return _touching(m, rim, file=False)


@dataclass(frozen=True)
class Disc:
    """One disc, place by place, mm from the axle: where the tip's middle should be, the rim, and where the tip's middle is."""

    meant: list[float]
    rim: list[float]
    felt: list[float]


@dataclass(frozen=True)
class Work:
    """A piece of writing on its three discs, and what they make of it."""

    meant: list[Place]
    written: list[Place]
    #: Across, up and down, the pen's lift.
    discs: tuple[Disc, Disc, Disc]
    #: The whole way of the pen, through the air too, mm.
    way_mm: float


def work(strokes: Strokes, m: Machine) -> Work:
    """``strokes`` cut into three discs and written by them."""
    meant, way_mm = way(strokes)
    left, low = min(p.x for p in meant), min(p.y for p in meant)

    def disc(rises: list[float]) -> Disc:
        radii = [m.base_mm + s for s in rises]
        rim = cut(m, radii)
        return Disc(radii, rim, rest(m, rim))

    across = disc([(p.x - left) / LEVER for p in meant])
    up = disc([(p.y - low) / LEVER for p in meant])
    lift = disc([p.lift for p in meant])
    written = [
        Place(left + LEVER * (x - m.base_mm), low + LEVER * (y - m.base_mm), z - m.base_mm)
        for x, y, z in zip(across.felt, up.felt, lift.felt, strict=True)
    ]
    return Work(meant, written, (across, up, lift), way_mm)


def steepness(m: Machine, radii: Sequence[float]) -> float:
    """``tan α = Δr/(r·Δθ)`` at its greatest: how steeply the tip's way climbs or falls against the way round."""
    step = _step(m)
    pairs = zip(radii, [*radii[1:], radii[0]], strict=True)
    return max(abs(b - a) / (min(a, b) * step) for a, b in pairs)


@dataclass(frozen=True)
class WriterFigures:
    #: How far the pen is from where it should be, at most, while it writes, mm.
    furthest_mm: float
    #: The share of the way through the air on which the pen touches the paper all the same.
    dragged: float
    #: The steepest place of the three tips' ways, against the way round, degrees.
    steepest_deg: float
    #: The farthest a tip's middle has to be from the axle, mm.
    largest_mm: float
    #: What the piece of writing has of the base circle, mm.
    room_mm: float
    #: The whole way of the pen, mm.
    way_mm: float


def figures(m: Machine, w: Work) -> WriterFigures:
    """The page's numbers for a work ``w`` of the machine ``m``."""
    pairs = list(zip(w.meant, w.written, strict=True))
    air = [q for p, q in pairs if p.lift > TOUCH_MM]
    return WriterFigures(
        furthest_mm=max(math.hypot(q.x - p.x, q.y - p.y) for p, q in pairs if p.lift <= TOUCH_MM),
        dragged=sum(1 for q in air if q.lift <= TOUCH_MM) / len(air) if air else 0.0,
        steepest_deg=math.degrees(math.atan(max(steepness(m, disc.meant) for disc in w.discs))),
        largest_mm=max(max(disc.meant) for disc in w.discs),
        room_mm=2 * math.pi * m.base_mm / m.pieces,
        way_mm=w.way_mm,
    )
