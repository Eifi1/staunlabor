"""A machine that learns from its mistakes: Rosenblatt's perceptron in the plane
(the page ``perceptron``).

What is modelled. A dot has two numbers and one of two colours. The machine holds
three weights and says which colour it takes a dot for: ``+1`` where ``w1·x1 +
w2·x2 + b`` is not below nought, else ``−1``, so the weights are a straight line
across the plane. It is shown the dots one after the other, round after round. If
it says the right colour, nothing happens; if not, the dot itself, with its
colour as the sign, is added to the weights (Rosenblatt 1958), and it stops once
it has got every dot right in a row (:func:`go_on`). With it

* how far the colours lie apart: :func:`margin`, the ``γ`` of Novikoff's theorem
  of 1962, as the distance of the origin from the hull of the signed dots
  (Gilbert's descent with Wolfe's corners), nought where no line parts them;
  with it the most mistakes the machine can make, ``(R/γ)²`` (:func:`most`);
* dots it was never taught (:func:`right_on`, :func:`curve`): the rule board has
  a hidden line, which only throws the dots and colours them;
* a second layer for the exclusive or, its nine weights set by hand
  (:func:`layered`): OR, NOT AND, and both.

Sources: Wikipedia, "Perceptron", "Linear separability", "Perceptrons (book)";
M. Collins, "Convergence Proof for the Perceptron Algorithm"; S. Raschka,
"Single-Layer Neural Networks and Gradient Descent" (2015), whose two pairs of
irises are two boards here, from the UCI repository's table (Fisher 1936; its 38th
flower differs from Fisher's own, as its notes say, and is left as Raschka used it).

Dots lie on a grid of ``per`` parts to a unit and everything is added up in whole
parts, so a dot exactly on the line is exactly on it. The size of the step then only
scales the weights shown (:func:`shown`). What it leaves out: the cells before
Rosenblatt's one, wired by chance, noise, and all learning of more than one layer
(gradient descent), which today's networks need.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass, replace
from functools import reduce

#: Whole parts east and north, and the colour, +1 or −1.
Dot = tuple[int, int, int]
#: w1 and w2, and b; in steps, the parts still in them.
Weights = tuple[int, int, int]
Vector = tuple[float, float, float]

BOARDS = ("rule", "own", "corners", "iris", "mixed")
#: How many dots the rule board teaches, and how far they stay from its line at least.
LEAST_DOTS, MOST_DOTS = 2, 100
LEAST_GAP, MOST_GAP = 0.05, 0.4
#: The square the dots lie in reaches so far from the middle; an own board's dots.
SIDE = 1.5
MOST_OWN, OWN_PER = 40, 20
EXHIBIT_DOTS, EXHIBIT_GAP, EXHIBIT_SEED, EXHIBIT_STEP = 20, 0.1, 5, 1.0
#: Dots the machine was never taught, on the rule board.
FRESH = 1000
#: The dots taught, and the boards averaged over, of :func:`curve`.
CURVE_DOTS = (2, 5, 10, 20, 50, 100)
CURVE_BOARDS = 100
#: The rounds whose mistakes are kept.
ROUNDS = 40
#: The own board's first dots: no three in a row, for the count of the colourings.
OWN: tuple[Dot, ...] = ((-20, 6, -1), (-6, 22, -1), (2, 3, 1), (12, 19, -1), (-4, -17, 1), (21, -9, 1))
#: The corners of a square coloured by the exclusive or: +1 where one of two is on.
CORNERS: tuple[Dot, ...] = ((0, 0, -1), (1, 0, 1), (0, 1, 1), (1, 1, -1))
#: Sepal and petal length, mm: fifty Iris setosa, then fifty Iris versicolor.
_LENGTHS = (
    "5114 4914 4713 4615 5014 5417 4614 5015 4414 4915 5415 4816 4814 4311 5812 5715 5413 5114 5717 5115 "
    "5417 5115 4610 5117 4819 5016 5016 5215 5214 4716 4816 5415 5215 5514 4915 5012 5513 4915 4413 5115 "
    "5013 4513 4413 5016 5119 4814 5116 4614 5315 5014 7047 6445 6949 5540 6546 5745 6347 4933 6646 5239 "
    "5035 5942 6040 6147 5636 6744 5645 5841 6245 5639 5948 6140 6349 6147 6443 6644 6848 6750 6045 5735 "
    "5538 5537 5839 6051 5445 6045 6747 6344 5641 5540 5544 6146 5840 5033 5642 5742 5742 6243 5130 5741"
)
#: Sepal and petal width, mm: fifty Iris versicolor, then fifty Iris virginica.
_WIDTHS = (
    "3214 3215 3115 2313 2815 2813 3316 2410 2913 2714 2010 3015 2210 2914 2913 3114 3015 2710 2215 2511 "
    "3218 2813 2515 2812 2913 3014 2814 3017 2915 2610 2411 2410 2712 2716 3015 3416 3115 2313 3013 2513 "
    "2612 3014 2612 2310 2713 3012 2913 2913 2511 2813 3325 2719 3021 2918 3022 3021 2517 2918 2518 3625 "
    "3220 2719 3021 2520 2824 3223 3018 3822 2623 2215 3223 2820 2820 2718 3321 3218 2818 3018 2821 3016 "
    "2819 3820 2822 2815 2614 3023 3424 3118 3018 3121 3124 3123 2719 3223 3325 3023 2519 3020 3423 3018"
)
_MASK, _STEP = 0xFFFFFFFF, 0x6D2B79F5
#: Squares nearer than this are alike; a hull nearer the origin holds it.
_ALIKE, _TOUCHES = 1e-10, 1e-9


@dataclass(frozen=True)
class Board:
    """The dots, ``per`` parts to a unit, and the hidden line that coloured them, if one did."""

    per: int
    dots: tuple[Dot, ...]
    rule: Weights | None = None


@dataclass(frozen=True)
class Lesson:
    """How far the machine is: its weights, and those before the last dot; the next
    dot's place in the order; the dots looked at, the mistakes, the dots right in a
    row, the rounds begun and the mistakes in the last ``ROUNDS`` of them; the dot
    just looked at and whether it was missed."""

    weights: Weights = (0, 0, 0)
    before: Weights = (0, 0, 0)
    next: int = 0
    looks: int = 0
    mistakes: int = 0
    streak: int = 0
    rounds: int = 0
    tail: tuple[int, ...] = ()
    last: int | None = None
    missed: bool = False


# ── the boards ────────────────────────────────────────────────────────────────


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + ((t ^ (t >> 7)) * (t | 61))) & _MASK
    return (t ^ (t >> 14)) / 2**32


class _Dice:
    """Whole numbers from one seed, one after the other."""

    def __init__(self, seed: int) -> None:
        self.seed, self.index = seed, 0

    def within(self, reach: int) -> int:
        value = math.floor((2 * reach + 1) * _draw(self.seed, self.index)) - reach
        self.index += 1
        return value


def _thrown(n: int, gap: float, seed: int) -> Board:
    """A line drawn by chance, then ``n`` dots, each at least ``gap`` away from it and
    no two in one place: a dot called never taught must not lie on one that was."""
    per, reach = 100, 150
    dice = _Dice(seed)
    while True:
        a, b = dice.within(100), dice.within(100)
        if 2500 <= a * a + b * b <= 10_000:
            break
    # Through a point near the middle, so that both colours have room.
    c = -(a * dice.within(60) + b * dice.within(60))
    least = gap * per * math.sqrt(a * a + b * b)
    # A dict keeps the order they were thrown in.
    dots: dict[tuple[int, int], int] = {}
    while len(dots) < n:
        x, y = dice.within(reach), dice.within(reach)
        side = a * x + b * y + c
        if abs(side) >= least:
            dots[x, y] = 1 if side > 0 else -1
    return Board(per, tuple((x, y, colour) for (x, y), colour in dots.items()), (a * per, b * per, c))


def _flowers(table: str) -> Board:
    dots = [(int(pair[:2]), int(pair[2:])) for pair in table.split()]
    first = 1 if table is _WIDTHS else -1
    return Board(10, tuple((x, y, first if k < 50 else -first) for k, (x, y) in enumerate(dots)))


def board(name: str, n: int = EXHIBIT_DOTS, gap: float = EXHIBIT_GAP, seed: int = EXHIBIT_SEED) -> Board:
    """A board by its name; ``n``, ``gap`` and ``seed`` count for the rule board alone."""
    if name not in BOARDS:
        raise ValueError(f"a board is one of {', '.join(BOARDS)}")
    if not LEAST_DOTS <= n <= MOST_DOTS:
        raise ValueError(f"the rule board teaches {LEAST_DOTS} to {MOST_DOTS} dots")
    if not LEAST_GAP <= gap <= MOST_GAP:
        raise ValueError(f"the dots stay {LEAST_GAP} to {MOST_GAP} away from the line")
    if not 0 <= seed < 2**32:
        raise ValueError("a seed is a whole number of 32 bits")
    if name == "rule":
        return _thrown(n, gap, seed)
    if name == "own":
        return own(OWN)
    return Board(1, CORNERS) if name == "corners" else _flowers(_LENGTHS if name == "iris" else _WIDTHS)


def own(dots: Sequence[Dot]) -> Board:
    """A board of the reader's dots."""
    reach = round(SIDE * OWN_PER)
    if len(dots) > MOST_OWN:
        raise ValueError(f"an own board has at most {MOST_OWN} dots")
    if any(max(abs(x), abs(y)) > reach or c not in (1, -1) for x, y, c in dots):
        raise ValueError("a dot lies on the board and has one of two colours")
    return Board(OWN_PER, tuple(dots))


def order(n: int, seed: int) -> tuple[int, ...]:
    """The order the dots are shown in: as they come for seed 0, else shuffled."""
    row = list(range(n))
    if seed:
        for i in range(n - 1, 0, -1):
            j = math.floor((i + 1) * _draw(seed, n - 1 - i))
            row[i], row[j] = row[j], row[i]
    return tuple(row)


# ── the machine ───────────────────────────────────────────────────────────────


def score(at: Board, weights: Weights, x: int, y: int) -> int:
    """``w1·x1 + w2·x2 + b`` for a dot, in whole parts of parts; the sign is the colour said."""
    return weights[0] * x + weights[1] * y + weights[2] * at.per


def shown(at: Board, weights: Weights, step: float = EXHIBIT_STEP) -> Vector:
    """The weights in units, learnt in steps of ``step``."""
    if not 0 < step <= 10:
        raise ValueError("a step is above 0 and at most 10")
    w1, w2, b = weights
    return step * w1 / at.per, step * w2 / at.per, step * b / at.per


def _look(at: Board, row: Sequence[int], lesson: Lesson) -> Lesson:
    """One dot looked at, and the weights moved if it was missed."""
    k = row[lesson.next]
    x, y, colour = at.dots[k]
    weights = lesson.weights
    missed = (score(at, weights, x, y) >= 0) != (colour > 0)
    fresh = lesson.next == 0 or not lesson.tail
    tail = (*lesson.tail, 0)[-ROUNDS:] if fresh else lesson.tail
    w1, w2, b = weights
    return Lesson(
        weights=(w1 + colour * x, w2 + colour * y, b + colour * at.per) if missed else weights,
        before=weights,
        next=(lesson.next + 1) % len(row),
        looks=lesson.looks + 1,
        mistakes=lesson.mistakes + missed,
        streak=0 if missed else lesson.streak + 1,
        rounds=lesson.rounds + fresh,
        tail=(*tail[:-1], tail[-1] + missed),
        last=k,
        missed=missed,
    )


def done(at: Board, lesson: Lesson) -> bool:
    """Whether it has got every dot right, one after the other; never on an empty board."""
    return 0 < len(at.dots) <= lesson.streak


def go_on(at: Board, row: Sequence[int], lesson: Lesson, looks: int, to_mistake: bool = False) -> Lesson:
    """Up to ``looks`` more dots, fewer once all are right or, if asked, at the next mistake."""
    if sorted(row) != list(range(len(at.dots))):
        raise ValueError("the order holds every dot of the board once")
    for _ in range(looks if at.dots else 0):
        if done(at, lesson):
            break
        lesson = _look(at, row, lesson)
        if to_mistake and lesson.missed:
            break
    return lesson


def joined(lesson: Lesson) -> Lesson:
    """The lesson after a dot joined the board's end: what was learnt stays, but nothing is right in a row."""
    return replace(lesson, streak=0, last=None, missed=False)


def right_on(at: Board, weights: Weights, dots: Sequence[Dot]) -> int:
    """How many of ``dots`` the weights give their colour."""
    return sum((score(at, weights, x, y) >= 0) == (colour > 0) for x, y, colour in dots)


def fresh(gap: float, seed: int) -> tuple[Dot, ...]:
    """The ``FRESH`` dots of a rule board that are never taught: those thrown after the most it teaches."""
    return _thrown(MOST_DOTS + FRESH, gap, seed).dots[MOST_DOTS:]


def curve(gap: float) -> tuple[tuple[int, float], ...]:
    """How many dots were taught, and the share of fresh dots then right, %, averaged over ``CURVE_BOARDS`` boards."""
    right = [0] * len(CURVE_DOTS)
    for seed in range(1, CURVE_BOARDS + 1):
        whole = _thrown(MOST_DOTS + FRESH, gap, seed)
        for k, n in enumerate(CURVE_DOTS):
            taught = Board(whole.per, whole.dots[:n])
            lesson, row = Lesson(), order(n, 0)
            while not done(taught, lesson):
                lesson = go_on(taught, row, lesson, 1000)
            right[k] += right_on(whole, lesson.weights, whole.dots[MOST_DOTS:])
    return tuple((n, 100 * r / (FRESH * CURVE_BOARDS)) for n, r in zip(CURVE_DOTS, right, strict=True))


# ── how many mistakes at most ─────────────────────────────────────────────────


def _dot(a: Vector, b: Vector) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _signed(at: Board) -> list[Vector]:
    """Every dot with a 1 as its third number, turned round if its colour is −1, in units."""
    return [(c * x / at.per, c * y / at.per, float(c)) for x, y, c in at.dots]


def _nearest_flat(corners: Sequence[Vector]) -> tuple[float, Vector, list[Vector]] | None:
    """The point nearest the origin on the flat through the corners, if it lies between
    them: its square, itself, and the corners that carry it. Elimination with pivots."""
    r = len(corners)
    rows = [[*(_dot(a, b) for b in corners), 1.0, 0.0] for a in corners] + [[1.0] * r + [0.0, 1.0]]
    for i in range(r + 1):
        j = reduce(lambda best, q: q if abs(rows[q][i]) > abs(rows[best][i]) else best, range(i, r + 1))
        if abs(rows[j][i]) < 1e-13:
            return None
        rows[i], rows[j] = rows[j], rows[i]
        for q in range(r + 1):
            if q != i:
                f = rows[q][i] / rows[i][i]
                rows[q] = [u - f * v for u, v in zip(rows[q], rows[i], strict=True)]
    shares = [rows[i][r + 1] / rows[i][i] for i in range(r)]
    if min(shares) < 0:
        return None
    x, y, z = (reduce(lambda s, k: s + shares[k] * corners[k][axis], range(r), 0.0) for axis in range(3))
    point = (x, y, z)
    return _dot(point, point), point, [v for v, share in zip(corners, shares, strict=True) if share > 0]


def _least(among: Sequence[Vector], towards: Vector) -> Vector:
    """The one that reaches least far ``towards``, the first of equals."""
    return reduce(lambda best, z: z if _dot(z, towards) < _dot(best, towards) else best, among)


def margin(at: Board) -> float:
    """``γ``: how far every dot lies on its right side of the best line there is, a dot
    taken as ``(x1, x2, 1)``; 0 if no line has every dot on its right side, and on an empty board."""
    signed = _signed(at)
    if not signed:
        return 0.0
    corners: list[Vector] = signed[:1]
    square = 0.0
    # Every round takes in one dot more and drops those that carry nothing, always nearer the origin.
    for _ in range(200):
        flats = [
            found
            for mask in range(1, 2 ** len(corners))
            if (found := _nearest_flat([v for k, v in enumerate(corners) if mask >> k & 1]))
        ]
        square, point, corners = reduce(lambda best, f: f if f[0] < best[0] else best, flats)
        if square < _TOUCHES:
            return 0.0
        z = _least(signed, point)
        if _dot(z, point) >= square - _ALIKE:
            break
        corners = [*corners, z]
    return math.sqrt(square)


def reach(at: Board) -> float:
    """``R``: the length of the longest dot, taken as ``(x1, x2, 1)``."""
    return math.sqrt(max(_dot(z, z) for z in _signed(at)))


def most(at: Board) -> float | None:
    """Novikoff's ``(R/γ)²``, the most mistakes from weights of nought, in any order; None if no line parts the colours."""
    gamma = margin(at)
    return (reach(at) / gamma) ** 2 if gamma else None


def lengths(at: Board, row: Sequence[int], mistakes: int) -> tuple[float, ...]:
    """How long the weights are, in units and steps of 1, after each of the first ``mistakes``."""
    lesson, found = Lesson(), []
    while len(found) < mistakes:
        lesson = go_on(at, row, lesson, len(row), to_mistake=True)
        if done(at, lesson):
            break
        w = shown(at, lesson.weights)
        found.append(math.sqrt(_dot(w, w)))
    return tuple(found)


# ── a second layer ────────────────────────────────────────────────────────────

#: Two machines side by side and a third that looks at them, their weights set by hand:
#: "at least one", "not both", and "both of these".
FIRST: Vector = (1.0, 1.0, -0.5)
SECOND: Vector = (-1.0, -1.0, 1.5)
LAST: Vector = (1.0, 1.0, -1.5)


def _fires(weights: Vector, x1: float, x2: float) -> int:
    return 1 if weights[0] * x1 + weights[1] * x2 + weights[2] >= 0 else 0


def layered(x1: float, x2: float) -> tuple[int, int, int]:
    """What the two of the first layer and the last one say, 1 or 0, for a dot in units."""
    first, second = _fires(FIRST, x1, x2), _fires(SECOND, x1, x2)
    return first, second, _fires(LAST, first, second)
