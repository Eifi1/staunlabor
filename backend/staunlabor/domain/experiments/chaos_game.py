"""The chaos game (the page ``chaosgame``): a point jumps towards a corner drawn by lot, always the same share of the way, and the
places it lands on draw a fractal.

**One jump** towards the corner ``c`` takes ``x`` to ``x + r (c - x)``: the whole figure shrunk to ``1 - r`` and pushed into that
corner. So whatever the start, after ``n`` jumps only ``(1 - r)^n`` of its distance to any other start is left, and the point lies
in the small copy of the polygon that its last draws name. With ``N`` corners there are ``N^k`` such copies ``k`` jumps deep.

* The copies of neighbouring corners just touch at ``r = w/(w + 1)``, ``w`` the polygon's width along a side, in sides: 1/2 for the
  triangle and the square, 0.618 for the pentagon, 2/3 for the hexagon (Wikipedia, "Chaos game", has the same as ``r_opt``).
* Where they do not overlap, the figure's dimension is ``ln N / ln(1/(1 - r))`` (Wikipedia, "Sierpiński triangle": 3 = 2^d); if
  no corner may come twice running, each copy holds one copy fewer, and ``N - 1`` stands for ``N``.
* **Taken in turn** instead of drawn, the corners give no figure: the point runs into a round of ``N`` places.

**The fern** is the same game with Barnsley's four rules (*Fractals Everywhere*, table III.3, as Wikipedia has it), each a shrinking
with a turn or a squeeze, drawn with unequal chances.

Lengths are in the polygon's circumradius, its centre at 0, y upwards. The draws are Mulberry32's, the site's generator. Left out:
corners with unequal chances, jumps past the corner (r > 1), and other bans than the one on the corner just drawn.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

Draw = Literal["free", "no_repeat", "in_turn"]
Contact = Literal["overlap", "touch", "apart"]

SIDES = (3, 6)
SHARE = (0.4, 0.8)
POINTS = (0, 10_000)
DRAWS: tuple[Draw, ...] = ("free", "no_repeat", "in_turn")
#: How many jumps deep the small copies are counted.
DEPTH = 5
#: Copies closer to touching than this count as touching: the page's field shows three decimals.
NEAR = 5e-4
#: Barnsley's fern, a rule a line: a, b, c, d of the matrix, the shift upwards, and the rule's chance. The stem, the rest of the
#: fern, its largest left-hand and its largest right-hand leaflet.
FERN = (
    (0.0, 0.0, 0.0, 0.16, 0.0, 0.01),
    (0.85, 0.04, -0.04, 0.85, 1.6, 0.85),
    (0.2, -0.26, 0.23, 0.22, 1.6, 0.07),
    (-0.15, 0.28, 0.26, 0.24, 0.44, 0.07),
)
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    """The polygon's corners, the share of the way that is jumped, how the next corner is found, how many jumps are done, and the
    draws' seed. The start is the polygon's centre."""

    sides: int = 3
    share: float = 0.5
    draw: Draw = "free"
    points: int = 0
    seed: int = 1

    def __post_init__(self) -> None:
        if self.sides not in range(SIDES[0], SIDES[1] + 1):
            raise ValueError("the polygon has 3 to 6 corners")
        if not SHARE[0] <= self.share <= SHARE[1]:
            raise ValueError("a jump covers 0.4 to 0.8 of the way")
        if self.draw not in DRAWS:
            raise ValueError("the corners are drawn free, never twice running, or in turn")
        if self.points not in range(POINTS[0], POINTS[1] + 1):
            raise ValueError("0 to 10000 jumps are done")
        if self.seed not in range(_MASK + 1):
            raise ValueError("the seed is a whole number of 32 bits")


@dataclass(frozen=True)
class Jump:
    """Where a jump landed, and the corner it went for (in the fern: the rule), counted from 0."""

    x: float
    y: float
    corner: int


@dataclass(frozen=True)
class Figures:
    #: The share at which neighbouring copies just touch, and how they lie at the share set.
    touch_share: float
    contact: Contact
    #: The figure's dimension; None if copies overlap or the corners come in turn.
    dimension: float | None
    #: How many small copies there are ``DEPTH`` jumps deep, and how many of them have been landed in.
    tiles: int
    hit: int
    #: The share of the polygon's area those copies cover; None as the dimension.
    covered: float | None
    #: What is left of the distance between two starts.
    memory: float
    #: From the last place to the corner it was a jump towards, in sides of the polygon; None before the first jump.
    corner_gap: float | None


def _mulberry(seed: int) -> Callable[[], float]:
    """The site's generator: numbers from 0 to 1."""
    state = seed & _MASK

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
        return ((t ^ (t >> 14)) & _MASK) / 4_294_967_296

    return draw


def corners(sides: int) -> tuple[tuple[float, float], ...]:
    """The polygon's corners, counter-clockwise: the first at the top, or the square's and with it its side level."""
    first = 90 + (45 if sides == 4 else 0)
    turns = [math.radians(first + 360 * n / sides) for n in range(sides)]
    return tuple((math.cos(turn), math.sin(turn)) for turn in turns)


def _touch_share(sides: int) -> float:
    """The width along a side, in sides, is that of the chord from corner to corner that runs along it."""
    # Of the chords beside a side, the widest spans the most corners that leave it parallel to the side.
    spans = range(1, sides, 2)
    width = max(math.sin(math.pi * span / sides) for span in spans) / math.sin(math.pi / sides)
    return width / (width + 1)


def _next_corner(setup: Setup, last: int | None, n: int, chance: float) -> int:
    if setup.draw == "in_turn":
        return n % setup.sides
    if setup.draw == "free" or last is None:
        return math.floor(chance * setup.sides)
    return (last + 1 + math.floor(chance * (setup.sides - 1))) % setup.sides


def jumps(setup: Setup) -> tuple[Jump, ...]:
    """Every place landed on, in order; the start itself is not among them."""
    draw = _mulberry(setup.seed)
    at = corners(setup.sides)
    x = y = 0.0
    corner: int | None = None
    done = []
    for n in range(setup.points):
        corner = _next_corner(setup, corner, n, draw())
        x += setup.share * (at[corner][0] - x)
        y += setup.share * (at[corner][1] - y)
        done.append(Jump(x, y, corner))
    return tuple(done)


def _tiles(setup: Setup) -> int:
    if setup.draw == "in_turn":
        return setup.sides
    return setup.sides * (setup.sides - (setup.draw == "no_repeat")) ** (DEPTH - 1)


def _hit(setup: Setup, done: tuple[Jump, ...]) -> int:
    """How many different runs of ``DEPTH`` draws have come: each names one small copy."""
    seen = set()
    name = 0
    for n, jump in enumerate(done, start=1):
        name = (name * setup.sides + jump.corner) % setup.sides**DEPTH
        if n >= DEPTH:
            seen.add(name)
    return len(seen)


def figures(setup: Setup) -> Figures:
    """The page's numbers."""
    done = jumps(setup)
    left = 1 - setup.share
    touch = _touch_share(setup.sides)
    off = setup.share - touch
    contact: Contact = "touch" if abs(off) <= NEAR else "apart" if off > 0 else "overlap"
    tiles = _tiles(setup)
    lace = contact != "overlap" and setup.draw != "in_turn"
    ways = setup.sides - (setup.draw == "no_repeat")
    gap = None
    if done:
        at = corners(setup.sides)
        last = done[-1]
        gap = math.dist((last.x, last.y), at[last.corner]) / math.dist(at[0], at[1])
    return Figures(
        touch_share=touch,
        contact=contact,
        dimension=math.log(ways) / math.log(1 / left) if lace else None,
        tiles=tiles,
        hit=_hit(setup, done),
        covered=tiles * left ** (2 * DEPTH) if lace else None,
        memory=left**setup.points,
        corner_gap=gap,
    )


def fern(points: int, seed: int) -> tuple[Jump, ...]:
    """The same game by the fern's four rules, from the foot of its stem; ``corner`` is the rule drawn."""
    draw = _mulberry(seed)
    x = y = 0.0
    done = []
    for _ in range(points):
        chance = draw()
        rule = 0
        while rule < len(FERN) - 1 and chance >= FERN[rule][5]:
            chance -= FERN[rule][5]
            rule += 1
        a, b, c, d, up, _p = FERN[rule]
        x, y = a * x + b * y, c * x + d * y + up
        done.append(Jump(x, y, rule))
    return tuple(done)
