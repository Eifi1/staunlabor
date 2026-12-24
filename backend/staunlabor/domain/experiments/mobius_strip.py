"""A strip of paper, twisted, glued into a ring and cut lengthwise (the page
``mobius``).

**The rule of the join** (:func:`home`). The strip is :data:`LENGTH_CM` long and
:data:`WIDTH_CM` wide; ``v`` says how far from its middle line one is. Its end is
turned by ``n`` half-twists before it is glued on. An odd number swaps left and
right and front and back: whoever leaves on ``(v, front)`` comes round to
``(−v, back)``. An even number changes neither. Everything the page counts
follows from walking on by that rule until one is back where one began: the
sides, the edges (:func:`figures`), and the pieces a cut leaves
(:func:`pieces`), which are the lanes between the lines cut.

**The cut.** ``middle`` runs along ``v = 0``, ``third`` a third of the width in
from the edge. After an odd number of half-twists the line at a third comes back
a third from the *other* edge, so the scissors go round twice before they meet
their own beginning; every other cut closes after one round.

**The surface** (:func:`at`). The segment across the strip turns by ``n·φ/2``
while its middle goes round a circle of ``R = L/2π``. For ``n = 1`` it is the
surface English Wikipedia's "Möbius strip" and MathWorld give, begun half a round
later, so that a strip without a twist is a ring standing up. A piece is pulled
off the middle line for the eye (:func:`lane_cm`) along that same segment: no
piece passes through another on the way, so their links and knots are the cut
paper's.

**The count of twists** (:func:`linking`, :attr:`Piece.twists`). How often a
strip's edge winds round its middle line is a whole number that no bending
changes. How much of it shows as twist along the strip depends on how the strip
lies; the rest is in the middle line's own coiling. Laid out as a plain round
ring, a strip shows all of it, two half-twists to a winding. The long band out of
one half-twist has two windings, so four half-twists laid out like that. As it is
drawn, going round twice, about two of them can be seen along it and the other two
are in its double loop. English Wikipedia says the same of the cut down the middle;
of the cut at a third it says "two half-twists" (after Pickover), and it is the
same band. Out of three half-twists comes a trefoil knot, which cannot be laid out
as a plain ring, so its twists are left open (``None``).

**What paper adds** (:data:`SHORTEST_CM`). The surface drawn is stretched, paper
only bends. Richard Schwartz proved in 2023 that a smooth paper Möbius band
without self-crossings is longer than ``√3`` times its width
(arXiv:2308.12641, by its note accepted by the *Annals of Mathematics*). The
engine states the bound for this strip; it proves nothing.

**What it leaves out.** The paper's stiffness and thickness, the glued overlap,
the width the scissors take, twists the other way round (the mirror image), more
than three half-twists. The walker's and the scissors' pace are the page's own.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: The strip before it is glued (cm).
LENGTH_CM = 40.0
WIDTH_CM = 5.0
#: The circle its middle line lies on (cm).
RADIUS_CM = LENGTH_CM / (2 * math.pi)
#: Half-twists the page offers, at most.
TWISTS_MOST = 3
CUTS = ("none", "third", "middle")
#: How far a cut piece is pulled off the middle line at most (cm).
PULL_CM = 2.3
#: Schwartz' bound for a strip of this width with one half-twist (cm).
SHORTEST_CM = math.sqrt(3) * WIDTH_CM

Point = tuple[float, float, float]


@dataclass(frozen=True)
class Strip:
    #: Half-twists before the ends are glued.
    twists: int = 1
    #: Where it is cut lengthwise: one of :data:`CUTS`.
    cut: str = "none"
    #: Rounds the walker or the scissors have made, 0 to 2.
    way: float = 0.0
    #: How far the pieces are pulled apart, 0 to 1.
    apart: float = 0.0

    def __post_init__(self) -> None:
        if self.twists not in range(TWISTS_MOST + 1):
            raise ValueError(f"the half-twists are a whole number from 0 to {TWISTS_MOST}")
        if self.cut not in CUTS:
            raise ValueError("the cut is none, at a third or down the middle")
        if not (math.isfinite(self.way) and 0 <= self.way <= 2):
            raise ValueError("the way is 0 to 2 rounds")
        if not (math.isfinite(self.apart) and 0 <= self.apart <= 1):
            raise ValueError("the pieces are pulled apart by 0 to 1")


@dataclass(frozen=True)
class Piece:
    #: The middle of its lane where it begins, from the strip's middle line (cm).
    lane_cm: float
    width_cm: float
    #: How often it goes round before it closes, and its length.
    rounds: int
    length_cm: float
    sides: int
    edges: int
    #: How long one of its edges is on the paper.
    edge_cm: float
    #: Half-twists once laid out as a plain round ring; None where the piece is a knot (see the module's text).
    twists: int | None


@dataclass(frozen=True)
class StripFigures:
    #: Rounds until the walker or the scissors are back where they began.
    goal: int
    #: Whether they are.
    closed: bool
    #: The share of the paper, front and back, that the walker has painted.
    painted: float
    #: What lies there now: the whole strip, or the pieces once the cut is closed.
    pieces: tuple[Piece, ...]
    #: How often two pieces go through one another; 0 for one piece alone.
    links: int
    #: Whether the long piece is a trefoil knot.
    knotted: bool


def home(twists: int, v: float, side: int) -> tuple[float, int]:
    """Where one is after a round: an odd number of half-twists swaps left with right, front with back."""
    return (-v, -side) if twists % 2 else (v, side)


def _rounds_home(twists: int, v: float, side: int = 0) -> int:
    """Rounds until one is back at ``v`` (and, with ``side`` ±1, on the same face)."""
    place, rounds = home(twists, v, side), 1
    while abs(place[0] - v) > 1e-9 or place[1] != side:
        place, rounds = home(twists, *place), rounds + 1
    return rounds


def cut_lines(twists: int, cut: str) -> tuple[float, ...]:
    """Where the paper is cut, seen across it (cm from the middle line): a line at
    a third comes back on the other side after an odd number of half-twists."""
    if cut == "none":
        return ()
    if cut == "middle":
        return (0.0,)
    first = WIDTH_CM / 6
    return tuple(sorted({first, home(twists, first, 1)[0]}))


def _piece(twists: int, low: float, high: float) -> Piece:
    lane, width = (low + high) / 2, high - low
    rounds = _rounds_home(twists, lane)
    # Once round itself, a piece has been turned by its rounds' half-twists.
    own = rounds * twists
    turned = own % 2 == 1
    if rounds == 1:
        counted: int | None = twists
    else:
        # Two windings of its edge for each half-twist of the strip. Out of one
        # half-twist comes a band without a knot: laid out round, four half-twists.
        counted = 4 if twists == 1 else None
    one = 1 if turned else 2
    length = rounds * LENGTH_CM
    return Piece(lane, width, rounds, length, one, one, 2 * length / one, counted)


def pieces(twists: int, cut: str) -> tuple[Piece, ...]:
    """The strip's pieces after the cut, the lane at the lowest ``v`` first."""
    bounds = (-WIDTH_CM / 2, *cut_lines(twists, cut), WIDTH_CM / 2)
    out: list[Piece] = []
    for low, high in pairwise(bounds):
        met = home(twists, (low + high) / 2, 1)[0]
        # The lane that this one comes round to is the same piece.
        if not any(p.rounds == 2 and abs(p.lane_cm - met) < 1e-9 for p in out):
            out.append(_piece(twists, low, high))
    return tuple(out)


def goal(twists: int, cut: str) -> int:
    """Rounds until the walker (on his side of the paper) or the scissors close."""
    if cut == "none":
        return _rounds_home(twists, 0.0, 1)
    return _rounds_home(twists, cut_lines(twists, cut)[-1])


def figures(s: Strip) -> StripFigures:
    rounds = goal(s.twists, s.cut)
    closed = s.way >= rounds
    now = pieces(s.twists, s.cut if closed else "none")
    # Two halves of an even strip wind once round each other for two half-twists;
    # the long band goes round the middle one once for every half-twist.
    links = 0 if len(now) == 1 else s.twists if s.twists % 2 else s.twists // 2
    painted = min(s.way, rounds) / 2 if s.cut == "none" else 0.0
    return StripFigures(rounds, closed, painted, now, links, now[0].twists is None)


def lane_cm(lane: float, apart: float) -> float:
    """How far off the middle line a piece is drawn; the one in the middle stays."""
    return lane + math.copysign(PULL_CM * apart, lane) if abs(lane) > 1e-9 else 0.0


def at(twists: int, rounds: float, v: float) -> Point:
    """The point ``v`` cm off the middle line, ``rounds`` round from the join (cm)."""
    phi = 2 * math.pi * rounds
    tilt = math.pi / 2 + twists * phi / 2
    out = RADIUS_CM + v * math.cos(tilt)
    return (out * math.cos(phi), out * math.sin(phi), v * math.sin(tilt))


def curve(twists: int, v: float, rounds: int, steps: int = 180) -> list[Point]:
    """The closed line that keeps ``v`` cm from the middle line, ``rounds`` round."""
    return [at(twists, k / steps, v) for k in range(rounds * steps)]


def linking(first: list[Point], second: list[Point]) -> int:
    """How often two closed lines wind round each other: seen from one direction,
    half the sum of the signs of the crossings."""
    # A direction that no symmetry of the strip shares.
    a, b = _seen(first), _seen(second)
    twice = 0
    for i, p in enumerate(a):
        q = a[(i + 1) % len(a)]
        for j, r in enumerate(b):
            twice += _crossing(p, q, r, b[(j + 1) % len(b)])
    return round(twice / 2)


def _seen(line: list[Point]) -> list[Point]:
    """The line turned into a view from the side: x and y in the picture, z to the eye."""
    (s1, c1), (s2, c2) = (math.sin(0.7), math.cos(0.7)), (math.sin(0.41), math.cos(0.41))
    turned = [(c1 * x - s1 * y, s1 * x + c1 * y, z) for x, y, z in line]
    return [(x, c2 * y - s2 * z, s2 * y + c2 * z) for x, y, z in turned]


def _crossing(p: Point, q: Point, r: Point, s: Point) -> int:
    """±1 where ``pq`` and ``rs`` cross in the picture, by which lies on top; else 0."""
    ax, ay, bx, by = q[0] - p[0], q[1] - p[1], s[0] - r[0], s[1] - r[1]
    cross = ax * by - ay * bx
    if cross == 0:
        return 0
    dx, dy = r[0] - p[0], r[1] - p[1]
    t, u = (dx * by - dy * bx) / cross, (dx * ay - dy * ax) / cross
    if not (0 <= t < 1 and 0 <= u < 1):
        return 0
    over = p[2] + t * (q[2] - p[2]) - r[2] - u * (s[2] - r[2])
    return 1 if cross * over > 0 else -1
