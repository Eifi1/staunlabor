"""Kites and darts (the page ``penrose``): Penrose's two tiles cover the plane
without a gap and never repeat; cut into smaller ones step by step, they grow
in number as Fibonacci's numbers do, and the kites per dart tend to the
golden ratio.

The exhibit is a floor of two shapes, the kite and the dart, which visitors lay
as a patch of a tiling that goes on for ever and never repeats. Here the patch
is not laid by hand but grown by cutting: every tile is cut into smaller kites
and darts by Penrose's and Conway's substitution, again and again.

**The tiles** (Wikipedia, "Penrose tiling", §Kite and dart tiling, after
Gardner 1997 and Grünbaum & Shephard 1987). The kite has the angles 72°, 72°,
72° and 144°; the dart 36°, 72°, 36° and 216°. Each is two Robinson
triangles, cut along its axis: the kite two acute ones (36°, 72°, 72°), the
dart two obtuse ones (36°, 36°, 108°). Their long sides are ``φ`` times their
short ones, ``φ = (1 + √5)/2``, and so is the kite's area over the dart's.

**The cut** (:func:`deflate`). A half kite, its head ``A`` (36°), its tail
``C`` (the axis's other end) and its side corner ``B``, becomes a half dart
and two half kites: the points ``p = A + (B − A)/φ²`` and
``w = A + (C − A)/φ`` give the half dart ``(p, A, w)`` (its notch at ``p``, its
tip at ``A``, its wing at ``w``) and the half kites ``(B, w, p)`` and
``(B, w, C)``, a whole kite with its head at ``B``. A half dart, its notch
``P`` (108°), its tip ``Q`` and its wing ``R``, becomes a half kite ``(Q, P, s)``
and a half dart ``(s, R, P)`` with ``s = Q + (R − Q)/φ``. Every new tile is
``1/φ`` of the old one's size; the patch keeps its outline. Wikipedia's
substitution, ``φA_L = 2A_L + A_S`` and ``φA_S = A_L + A_S`` with the two
``A_L`` in a kite, fixes what each becomes; which way round each is laid was
taken from Wikipedia's own figures of the half tiles, the sun and the star,
whose first three cuts this engine draws triangle for triangle (derived).

**The numbers.** Half kites and half darts after ``n`` cuts are the
substitution matrix's power, ``(k_n, d_n) = Mⁿ·(k₀, d₀)``,
``M = [[2, 1], [1, 1]]``, ``Mⁿ = [[F₂ₙ₊₁, F₂ₙ], [F₂ₙ, F₂ₙ₋₁]]`` with
Fibonacci's numbers (:func:`substitution`): from the sun (ten half kites)
``10·F₂ₙ₊₁`` and ``10·F₂ₙ``, from the star (ten half darts) ``10·F₂ₙ`` and
``10·F₂ₙ₋₁``. Their ratio tends to ``φ``, the matrix's eigenvector
``(φ, 1)``; after five cuts of the sun 890 half kites and 550 half darts,
1.6182 kites a dart. A half tile at the patch's rim counts as half a tile.

**The vertices** (:func:`vertices`). Where tiles meet, their corners add up to
360° (counted here in steps of 36°, whole numbers, so nothing is rounded). A
vertex inside the patch is one of seven figures (Wikipedia, after Gardner
pp. 10–11): the sun, the star, the ace, the deuce, the jack, the queen and
the king, told apart by their kites and darts (counted in Wikipedia's figure
of the seven): 5 and 0, 0 and 5, 2 and 1, 2 and 2, 3 and 2, 4 and 1, 2 and 3.

**Exact points.** Every corner is a whole-number sum of the tenth roots of
unity, ``a + b·ζ + c·ζ² + d·ζ³`` with ``ζ = e^(iπ/5)`` (``ζ⁴ = ζ³ − ζ² + ζ − 1``),
since ``1/φ = ζ² − ζ³``: the cuts are integer arithmetic, a vertex is found
again exactly, and only the drawing turns a point into ``x`` and ``y``.

**What it leaves out.** A floor laid by hand, and its dead ends: here the
cuts lay every tile, and laid by the matching rules alone a patch can get
stuck. The arcs or the coloured corners that enforce the rules (the cut keeps
them by itself). The rhombs (Penrose's third tiling) and de Bruijn's
pentagrids, another way to the same tilings. Tilings that are not the sun's
or the star's.
"""

from __future__ import annotations

import math
from collections import Counter
from dataclasses import dataclass
from functools import cache

#: φ, the golden ratio.
PHI = (1 + math.sqrt(5)) / 2

#: The two patches with fivefold symmetry the cuts start from.
STARTS = ("sun", "star")
#: The page's start: the sun, cut three times.
START = "sun"
START_STEPS = 3
#: The most cuts: 9870 half tiles from the sun, each 1/29 of its first size.
MOST_STEPS = 7

KITE = "kite"
DART = "dart"

#: The seven vertex figures and each one's kites and darts, counted in
#: Wikipedia's figure of the seven ("Penrose vertex figures.svg").
FIGURES = ("sun", "star", "ace", "deuce", "jack", "queen", "king")
FIGURE_KITES = (5, 0, 2, 2, 3, 4, 2)
FIGURE_DARTS = (0, 5, 1, 2, 2, 1, 3)

#: The tiles' corners: a kite's head, tail and side corner, a dart's notch,
#: tip and wing; each one's angle in a half tile, in steps of 36°; and how many
#: halves make it (the axis's ends are cut in two, the others are not).
CORNERS = ("head", "tail", "side", "notch", "tip", "wing")
CORNER_ANGLES = (1, 2, 2, 3, 1, 1)
CORNER_HALVES = (2, 2, 1, 2, 2, 1)
#: All the way round, in steps of 36°.
ROUND = 10

#: cos and sin of 36° and 72° in closed form: square roots, rounded alike in
#: every language, where cos(π/5) need not be.
COS_36 = PHI / 2
COS_72 = (PHI - 1) / 2
SIN_36 = math.sqrt(10 - 2 * math.sqrt(5)) / 4
SIN_72 = math.sqrt(10 + 2 * math.sqrt(5)) / 4

#: A point ``a + b·ζ + c·ζ² + d·ζ³``, ``ζ = e^(iπ/5)``.
Point = tuple[int, int, int, int]

_ORIGIN: Point = (0, 0, 0, 0)
_ONE: Point = (1, 0, 0, 0)
#: 1/φ = ζ² − ζ³ and 1/φ² = 1 − ζ² + ζ³.
_INV_PHI: Point = (0, 0, 1, -1)
_INV_PHI_2: Point = (1, 0, -1, 1)


@dataclass(frozen=True)
class Half:
    """Half a tile, cut along its axis. A kite's: ``a`` its head (36°), ``b`` its
    tail, ``c`` its side corner. A dart's: ``a`` its notch (108°), ``b`` its tip,
    ``c`` its wing. ``a`` to ``b`` is the axis it shares with its other half."""

    kind: str
    a: Point
    b: Point
    c: Point


def _turned(p: Point) -> Point:
    """``ζ·p``, with ``ζ⁴ = ζ³ − ζ² + ζ − 1``."""
    a, b, c, d = p
    return (-d, a + d, b - d, c + d)


def _plus(p: Point, q: Point) -> Point:
    return (p[0] + q[0], p[1] + q[1], p[2] + q[2], p[3] + q[3])


def _minus(p: Point, q: Point) -> Point:
    return (p[0] - q[0], p[1] - q[1], p[2] - q[2], p[3] - q[3])


def _times(p: Point, k: Point) -> Point:
    """``p·k``: ``Σ k_i·ζ^i·p``."""
    out, turned = _ORIGIN, p
    for coefficient in k:
        out = _plus(out, tuple(coefficient * x for x in turned))  # type: ignore[arg-type]
        turned = _turned(turned)
    return out


def _toward(p: Point, q: Point, share: Point) -> Point:
    """``p + (q − p)·share``."""
    return _plus(p, _times(_minus(q, p), share))


def _power(k: int) -> Point:
    """``ζ^k`` for a whole ``k``, ``ζ¹⁰ = 1``."""
    out = _ONE
    for _ in range(k % 10):
        out = _turned(out)
    return out


def xy(p: Point) -> tuple[float, float]:
    """The point in the plane, the patch's middle at naught and the start's
    long side 1: ``ζ`` at 36°, ``ζ²`` at 72°, ``ζ³`` at 108°."""
    a, b, c, d = p
    return (a + b * COS_36 + c * COS_72 - d * COS_72, b * SIN_36 + c * SIN_72 + d * SIN_72)


def _start(name: str) -> None:
    if name not in STARTS:
        raise ValueError(f"a patch starts as one of {', '.join(STARTS)}")


def _steps(steps: int) -> None:
    if isinstance(steps, bool) or not isinstance(steps, int) or not 0 <= steps <= MOST_STEPS:
        raise ValueError(f"a patch is cut 0 to {MOST_STEPS} times")


def start(name: str) -> tuple[Half, ...]:
    """The sun, five kites with their heads together, or the star, five darts
    with their tips together; the long side 1, the middle at naught."""
    _start(name)
    out: list[Half] = []
    for i in range(5):
        axis = _power(2 * i)
        for side in (_power(2 * i + 1), _power(2 * i - 1)):
            if name == "sun":
                out.append(Half(KITE, _ORIGIN, axis, side))
            else:
                out.append(Half(DART, _times(axis, _INV_PHI), _ORIGIN, side))
    return tuple(out)


def deflate(halves: tuple[Half, ...]) -> tuple[Half, ...]:
    """Every half tile cut into smaller ones, ``1/φ`` of its size (the module's
    docstring): a half kite into a half dart and two half kites, a half dart
    into a half kite and a half dart."""
    out: list[Half] = []
    for h in halves:
        if h.kind == KITE:
            p = _toward(h.a, h.c, _INV_PHI_2)
            w = _toward(h.a, h.b, _INV_PHI)
            out += [Half(DART, p, h.a, w), Half(KITE, h.c, w, p), Half(KITE, h.c, w, h.b)]
        else:
            s = _toward(h.b, h.c, _INV_PHI)
            out += [Half(KITE, h.b, h.a, s), Half(DART, s, h.c, h.a)]
    return tuple(out)


@cache
def _patch(name: str, steps: int) -> tuple[Half, ...]:
    return start(name) if steps == 0 else deflate(_patch(name, steps - 1))


def patch(name: str, steps: int) -> tuple[Half, ...]:
    """The start cut ``steps`` times."""
    _start(name)
    _steps(steps)
    return _patch(name, steps)


def substitution(n: int) -> tuple[tuple[int, int], tuple[int, int]]:
    """``Mⁿ``, ``M = [[2, 1], [1, 1]]``, multiplied out: what ``n`` cuts make of a
    half kite (first column) and of a half dart (second), half kites on top."""
    if isinstance(n, bool) or not isinstance(n, int) or n < 0:
        raise ValueError("a matrix power is taken naught or more times")
    (a, b), (c, d) = (1, 0), (0, 1)
    for _ in range(n):
        (a, b), (c, d) = (2 * a + c, 2 * b + d), (a + c, b + d)
    return (a, b), (c, d)


@dataclass(frozen=True)
class Tally:
    #: Half tiles by kind.
    half_kites: int
    half_darts: int
    #: Whole tiles, both halves in the patch, and halves alone at its rim.
    whole_kites: int
    whole_darts: int
    rim_kites: int
    rim_darts: int


def tally(name: str, steps: int) -> Tally:
    """The patch's tiles, halves paired by the axis they share."""
    halves = patch(name, steps)
    axes = Counter((h.kind, frozenset((h.a, h.b))) for h in halves)
    whole = Counter(kind for (kind, _), n in axes.items() if n == 2)
    alone = Counter(kind for (kind, _), n in axes.items() if n == 1)
    kinds = Counter(h.kind for h in halves)
    return Tally(
        half_kites=kinds[KITE],
        half_darts=kinds[DART],
        whole_kites=whole[KITE],
        whole_darts=whole[DART],
        rim_kites=alone[KITE],
        rim_darts=alone[DART],
    )


@dataclass(frozen=True)
class Vertex:
    """A vertex inside the patch, where the corners add up to 360°."""

    x: float
    y: float
    #: One of :data:`FIGURES`.
    figure: str
    #: The whole tiles' corners there, in :data:`CORNERS`' order.
    corners: tuple[int, ...]


def _corners(halves: tuple[Half, ...]) -> dict[Point, list[int]]:
    """For every corner point, how many half tiles have each corner there, in
    :data:`CORNERS`' order."""
    found: dict[Point, list[int]] = {}
    for h in halves:
        first = 0 if h.kind == KITE else 3
        for i, p in enumerate((h.a, h.b, h.c)):
            found.setdefault(p, [0] * len(CORNERS))[first + i] += 1
    return found


def _figure(kites: int, darts: int) -> str:
    for name, k, d in zip(FIGURES, FIGURE_KITES, FIGURE_DARTS, strict=True):
        if (k, d) == (kites, darts):
            return name
    raise ValueError(f"{kites} kites and {darts} darts at a vertex are no Penrose vertex")


@cache
def _vertices(name: str, steps: int) -> tuple[Vertex, ...]:
    out = []
    for p, halves in _corners(_patch(name, steps)).items():
        if sum(n * angle for n, angle in zip(halves, CORNER_ANGLES, strict=True)) == ROUND:
            # Inside, both halves of a tile whose axis ends here are here too.
            whole = tuple(n // cut for n, cut in zip(halves, CORNER_HALVES, strict=True))
            x, y = xy(p)
            out.append(Vertex(x, y, _figure(sum(whole[:3]), sum(whole[3:])), whole))
    return tuple(out)


def vertices(name: str, steps: int) -> tuple[Vertex, ...]:
    """Every vertex inside the patch, in the order its corners first appear,
    with its figure and its tiles' corners: a vertex whose corners make 360°;
    at the rim they make less."""
    _start(name)
    _steps(steps)
    return _vertices(name, steps)


def figure_counts(name: str, steps: int) -> tuple[int, ...]:
    """How many of the inner vertices are each figure, in :data:`FIGURES`' order."""
    found = Counter(v.figure for v in vertices(name, steps))
    return tuple(found[f] for f in FIGURES)


def corner_patterns(name: str, steps: int) -> int:
    """How many different ways the tiles' corners meet at the inner vertices,
    told apart by the corners alone, not by the figures' names."""
    return len({v.corners for v in vertices(name, steps)})


def notches_filled(name: str, steps: int) -> tuple[int, int]:
    """The darts' notches inside the patch, and how many hold two kites and
    nothing else, told by the corners alone."""
    notch = CORNERS.index("notch")
    notches = [v.corners for v in vertices(name, steps) if v.corners[notch]]
    return len(notches), sum(sum(c[:3]) == 2 and sum(c[3:]) == 1 for c in notches)


def half_area(h: Half) -> float:
    """The half tile's area, the start's long side 1 (the shoelace)."""
    (ax, ay), (bx, by), (cx, cy) = xy(h.a), xy(h.b), xy(h.c)
    return abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2


def tile_area(kind: str) -> float:
    """A whole kite's or dart's area at the start, long side 1: two halves of
    the sun's or of the star's."""
    if kind not in (KITE, DART):
        raise ValueError("a tile is a kite or a dart")
    return 2 * half_area(start("sun" if kind == KITE else "star")[0])


@dataclass(frozen=True)
class PenroseFigures:
    steps: int
    #: Half tiles, and tiles counting a half at the rim as half a tile.
    half_kites: int
    half_darts: int
    kites: float
    darts: float
    #: Kites per dart, and less φ; ``None`` with no darts.
    kites_per_dart: float | None
    off_golden: float | None
    #: Whole tiles and halves alone at the rim.
    whole_kites: int
    whole_darts: int
    rim_kites: int
    rim_darts: int
    #: A tile's long side, the start's 1: ``φ^−n``.
    long_side: float
    #: The kites' share of the patch's area.
    kite_area_share: float
    #: The vertices inside, and how many are each figure.
    inner_vertices: int
    figure_counts: tuple[int, ...]


def figures(name: str, steps: int) -> PenroseFigures:
    """The page's numbers for the start ``name`` cut ``steps`` times."""
    t = tally(name, steps)
    ratio = t.half_kites / t.half_darts if t.half_darts else None
    kite_area = t.half_kites * tile_area(KITE) / 2
    return PenroseFigures(
        steps=steps,
        half_kites=t.half_kites,
        half_darts=t.half_darts,
        kites=t.half_kites / 2,
        darts=t.half_darts / 2,
        kites_per_dart=ratio,
        off_golden=None if ratio is None else ratio - PHI,
        whole_kites=t.whole_kites,
        whole_darts=t.whole_darts,
        rim_kites=t.rim_kites,
        rim_darts=t.rim_darts,
        long_side=PHI**-steps,
        kite_area_share=kite_area / (kite_area + t.half_darts * tile_area(DART) / 2),
        inner_vertices=len(vertices(name, steps)),
        figure_counts=figure_counts(name, steps),
    )
