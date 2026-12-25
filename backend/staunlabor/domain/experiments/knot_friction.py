"""What holds a knot (the page ``knots``): the reef knot and its half-turned-over double, the granny knot, held by
nothing but their own friction, and the trefoil, a knot that needs none.

**The force** (U. Leuthäusser, *Frictional mechanics of knots*, 2023, sigmadewe.com, eqs. 14 to 20). Two ropes, each
with one end pulled and one end free. On its way through the knot a rope is wrapped round the other through a total
angle ``Φ``, and at two places it is squeezed between two pieces of rope by the force ``M`` in the middle of the loop.
With ``x = μΦ/2`` the balance along the rope is ``F₀ = M·(eˣ + 2μ)`` at the pulled end and ``F₄ = M·(e⁻ˣ − 2μ)`` at the
free one (:func:`share` is ``F₄/F₀``). Without the squeeze it would be the rope round a bollard, ``e^(−μΦ)``, which
never comes to naught. With it, ``F₄`` is naught once ``2μ·e^(μΦ/2) ≥ 1``: the knot holds itself, however hard it is
pulled (:func:`threshold`). For ``Φ = 2π`` that is Maddocks and Keller's ``2μ·e^(μπ) = 1`` (1987).

**The angles** are Leuthäusser's estimates: the reef knot 2.6π to 3π, from loosely laid to very tight, the granny knot
1.6π to 2π, since its loops lie almost in a plane. The page runs between the two on a straight line, which is this
exhibit's own. His table gives the reef knot a pull of 2.68 at μ = 0.08; his own formula gives that at 2.5π, and 2.76
at the 2.6π he names. The page keeps the 2.6π of his text.

**The twists** (V. P. Patil et al., *Science* 367, 71, 2020). At each crossing the two ropes, sliding towards their pulled
ends, try to roll one another left or right, ``±1`` (:func:`crossings`: the sign of over × under). The twist fluctuation
``τ = 1 − mean²`` is 1 where three crossings work against three, 0 where all six turn alike. It ranks knots and is no force.

**The colours** (Wikipedia, "Tricolorability", "Fox n-coloring"). A closed rope's drawing is a chain of pieces from one
passage underneath to the next. A colouring is allowed if at every crossing the three pieces are all alike or all
different, which is ``a + b + c`` divisible by three (:func:`kept`). The number of allowed colourings does not change
however the rope is moved, so nine for the trefoil and three for the plain ring are the proof that they differ.

**Left out:** the rope's stiffness (it can be put in without changing the picture, says Leuthäusser), a jolt, and a knot
that changes its shape, which is how a reef knot spills when a free end is pulled sideways.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import product

KNOTS = ("reef", "granny")
DIAGRAMS = ("trefoil", "ring")
#: The whole angle a rope is wrapped through, loosely laid and very tight, rad (Leuthäusser, section 4).
WRAP_RAD = {"reef": (2.6 * math.pi, 3.0 * math.pi), "granny": (1.6 * math.pi, 2.0 * math.pi)}
#: The bounds: the friction coefficient, the pull on each rope and the hand at each free end, N.
FRICTION = (0.0, 0.5)
PULL_N = (10.0, 500.0)
HELD_N = (0.0, 100.0)
COLOURS = 3
HALVINGS = 60

#: Over (True) and under, crossing by crossing along the closed rope: the trefoil, and the same with crossing 1 turned over.
_CODES = {
    "trefoil": ((0, False), (1, True), (2, False), (0, True), (1, False), (2, True)),
    "ring": ((0, False), (1, False), (2, False), (0, True), (1, True), (2, True)),
}


@dataclass(frozen=True)
class Setup:
    """The page's start: which knot, how tight (0 to 1), the friction coefficient, the pull on each rope and the force
    each free end is held with, N, and the closed rope of the second card."""

    knot: str = "reef"
    tight: float = 0.0
    friction: float = 0.22
    pull_n: float = 100.0
    held_n: float = 0.0
    diagram: str = "trefoil"


@dataclass(frozen=True)
class Crossing:
    """Where two ropes cross in the drawing: column −1, 0 or 1, the half (the one tied first is lower), whether the left
    rope lies over, and which way they roll each other, ±1."""

    column: int
    upper: bool
    left_over: bool
    twist: int


@dataclass(frozen=True)
class KnotFigures:
    """The angle wrapped, rad, the friction from which the knot holds itself, the share of the pull that arrives at a free
    end, the same in N, whether the rope stays, and whether it needs no hand."""

    wrap_rad: float
    threshold: float
    share: float
    needed_n: float
    holds: bool
    locks: bool


def check(setup: Setup) -> None:
    if setup.knot not in KNOTS:
        raise ValueError("the knot is a reef knot or a granny knot")
    if setup.diagram not in DIAGRAMS:
        raise ValueError("the closed rope is a trefoil or a ring")
    if not 0.0 <= setup.tight <= 1.0:
        raise ValueError("how tight the knot is runs from 0 to 1")
    if not FRICTION[0] <= setup.friction <= FRICTION[1]:
        raise ValueError("the friction coefficient is 0 to 0.5")
    if not PULL_N[0] <= setup.pull_n <= PULL_N[1]:
        raise ValueError("the pull is 10 to 500 N")
    if not HELD_N[0] <= setup.held_n <= min(HELD_N[1], setup.pull_n):
        raise ValueError("a free end is held with 0 to 100 N, and no harder than the rope is pulled")


def wrap_rad(knot: str, tight: float) -> float:
    loose, most = WRAP_RAD[knot]
    return loose + tight * (most - loose)


def share(friction: float, wrap: float) -> float:
    """What of the pull arrives at the free end as the rope is about to slip; naught where the knot holds itself."""
    grown = math.exp(friction * wrap / 2)
    return max(0.0, (1 / grown - 2 * friction) / (grown + 2 * friction))


def threshold(wrap: float) -> float:
    """The friction coefficient at which ``2μ·e^(μΦ/2)`` reaches 1, by halving."""
    low, high = FRICTION
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if 2 * middle * math.exp(middle * wrap / 2) < 1:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def crossings(knot: str) -> list[Crossing]:
    """The six crossings of the knot laid open, both halves of three. The ropes wind round each other as two sines; the
    granny knot's upper half is the reef knot's with every crossing turned over."""
    found = []
    for upper in (False, True):
        for column in (-1, 0, 1):
            left_over = (column != 0) != (upper and knot == "granny")
            # Left rope: right along the upper half, back along the lower; the right rope is its mirror image.
            slope = -1 if column else 1
            left = (1, slope) if upper else (-1, slope)
            right = (-1, slope) if upper else (1, slope)
            turn = left[0] * right[1] - left[1] * right[0]
            found.append(Crossing(column, upper, left_over, int(math.copysign(1, turn if left_over else -turn))))
    return found


def fluctuation(knot: str) -> float:
    """Patil's twist fluctuation: 1 where the crossings' twists cancel, 0 where all are alike."""
    twists = [crossing.twist for crossing in crossings(knot)]
    return 1 - (sum(twists) / len(twists)) ** 2


def pieces(diagram: str) -> list[tuple[int, int, int]]:
    """For each crossing the piece on top and the two that end underneath, each piece numbered by the passage underneath
    it starts from."""
    top: dict[int, int] = {}
    below: dict[int, tuple[int, int]] = {}
    piece = COLOURS - 1
    for crossing, over in _CODES[diagram]:
        if over:
            top[crossing] = piece
        else:
            below[crossing] = (piece, (piece + 1) % 3)
            piece = (piece + 1) % 3
    return [(top[k], *below[k]) for k in range(3)]


def kept(diagram: str, colours: tuple[int, ...]) -> list[bool]:
    """At which crossings the rule of the three colours is kept: all alike or all different."""
    return [sum(colours[k] for k in at) % COLOURS == 0 for at in pieces(diagram)]


def colourings(diagram: str) -> int:
    """How many of the 27 ways to colour three pieces keep the rule at every crossing, the three plain ones included."""
    return sum(all(kept(diagram, colours)) for colours in product(range(COLOURS), repeat=3))


def figures(setup: Setup) -> KnotFigures:
    check(setup)
    wrap = wrap_rad(setup.knot, setup.tight)
    part = share(setup.friction, wrap)
    needed = part * setup.pull_n
    return KnotFigures(
        wrap_rad=wrap,
        threshold=threshold(wrap),
        share=part,
        needed_n=needed,
        holds=setup.held_n >= needed,
        locks=part == 0,
    )
