"""Counting an area: a rubber band round the nails of a board (the page ``pegboard``).

**The rule.** The band's corners sit on nails, which stand in a square grid; the unit of area is the square between four neighbouring nails. With
``i`` nails inside and ``b`` on the band the area is ``i + b/2 − 1``: Georg Pick's theorem of 1899 (Wikipedia, "Pick's theorem"). A second band
inside the first, whose inside does not count, is a hole and adds one (the same page, Generalizations). :func:`figures` counts the nails one by
one and works the same area out from the corners' coordinates alone (the shoelace formula), so that the one can be held against the other.

**Why.** Two pictures, both computed here. :func:`halves` joins nails until no more line fits: every triangle left has nails at its corners only,
and all of these have the area one half (the same page, Via Euler's formula). :func:`pieces` gives each nail the angle under which it sees the
area, as a share of a full turn: a whole one inside, half a one on a straight side, less or more at a corner. A triangle's three corners make
half a turn, and it has half a square, so the turns add up to the area (A. Bogomolny, cut-the-knot, "Pick's Theorem: Proof").

**What it leaves out**: the band is a line through the middles of the nails. A real one is thick and lies round the outside of nails that are
thick themselves, so it encloses a little more. Nothing here is about the band's force.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

Nail = tuple[int, int]
Band = tuple[Nail, ...]

#: The board has the nails 0 to this in both directions: 9 by 9.
LAST_NAIL = 8
#: The most corners one band may have.
MOST_CORNERS = 20
#: The bands the page offers: the outer one and, in the frame, the hole's.
SHAPES: dict[str, tuple[Band, ...]] = {
    "fish": (((0, 4), (2, 2), (5, 2), (8, 0), (7, 4), (8, 7), (5, 6), (2, 6)),),
    "star": (((4, 8), (3, 5), (0, 4), (3, 3), (4, 0), (5, 3), (8, 4), (5, 5)),),
    "splinter": (((0, 0), (7, 6), (8, 7)),),
    "frame": (((1, 1), (7, 1), (7, 7), (1, 7)), ((4, 2), (6, 4), (4, 6), (2, 4))),
    # The tightest band round all nails within 4 of the board's middle.
    "round": (((8, 4), (7, 6), (6, 7), (4, 8), (2, 7), (1, 6), (0, 4), (1, 2), (2, 1), (4, 0), (6, 1), (7, 2)),),
}
#: What the page draws into the area: the nails counted, the smallest triangles, or every nail's piece of a turn.
LOOKS = ("nails", "halves", "turns")


@dataclass(frozen=True)
class Setup:
    """Which of the ``SHAPES`` the band shows, and which of the ``LOOKS`` is drawn."""

    shape: str = "fish"
    look: str = "nails"

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError(f"the shape is one of {', '.join(SHAPES)}")
        if self.look not in LOOKS:
            raise ValueError(f"the look is one of {', '.join(LOOKS)}")


@dataclass(frozen=True)
class AreaFigures:
    """The nails inside, those on the bands, the holes; the area counted from them and the one worked out from the corners' coordinates, in
    squares; and the turns that all nails' pieces make together."""

    inside: int
    on_band: int
    holes: int
    counted: float
    measured: float
    turns: float


@dataclass(frozen=True)
class Piece:
    """A nail on a band and the angle under which it sees the area: counterclockwise from ``start_rad``, so much of a full turn."""

    x: int
    y: int
    start_rad: float
    turn: float


def _cross(a: Nail, b: Nail, c: Nail) -> int:
    """Twice the triangle's area, positive if ``a``, ``b``, ``c`` run counterclockwise."""
    return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])


def _on(p: Nail, a: Nail, b: Nail) -> bool:
    """Whether the nail lies on the line from ``a`` to ``b``, its ends included."""
    return _cross(a, b, p) == 0 and (p[0] - a[0]) * (p[0] - b[0]) + (p[1] - a[1]) * (p[1] - b[1]) <= 0


def _cut(a: Nail, b: Nail, c: Nail, d: Nail) -> bool:
    """Whether the lines from ``a`` to ``b`` and from ``c`` to ``d`` cross between their ends."""
    return _cross(a, b, c) * _cross(a, b, d) < 0 and _cross(c, d, a) * _cross(c, d, b) < 0


def _sides(band: Band) -> list[tuple[Nail, Nail]]:
    return [(a, band[(k + 1) % len(band)]) for k, a in enumerate(band)]


def _within(bands: tuple[Band, ...], x: int, y: int, scale: int) -> bool:
    """Whether the point ``(x, y) / scale``, which lies on no band, is in the area: a ray to the right crosses the bands an odd number of times."""
    odd = False
    for band in bands:
        for (ax, ay), (bx, by) in _sides(band):
            if (ay * scale > y) != (by * scale > y):
                left = (bx - ax) * (y - ay * scale) - (x - ax * scale) * (by - ay)
                if (left > 0) == (by > ay):
                    odd = not odd
    return odd


def _tangled(bands: tuple[Band, ...]) -> bool:
    """Whether two sides meet anywhere but at the corner that neighbours share, or a corner folds the band back on itself."""
    sides = [(k, i, len(band), a, b) for k, band in enumerate(bands) for i, (a, b) in enumerate(_sides(band))]
    for (k, i, n, a, b), (m, j, _, c, d) in itertools.combinations(sides, 2):
        if k == m and (j == i + 1 or (i == 0 and j == n - 1)):
            before, corner, after = (a, b, d) if j == i + 1 else (c, a, b)
            back = (before[0] - corner[0]) * (after[0] - corner[0]) + (before[1] - corner[1]) * (after[1] - corner[1])
            if _cross(before, corner, after) == 0 and back >= 0:
                return True
        elif _cut(a, b, c, d) or _on(c, a, b) or _on(d, a, b) or _on(a, c, d) or _on(b, c, d):
            return True
    return False


def fault(bands: tuple[Band, ...]) -> str | None:
    """Why the rule cannot be used on these bands, or nothing if it can."""
    if not 1 <= len(bands) <= 2:
        return "one band, and at most one more for a hole"
    if any(not 3 <= len(band) <= MOST_CORNERS for band in bands):
        return f"a band has 3 to {MOST_CORNERS} corners"
    if any(not isinstance(v, int) or not 0 <= v <= LAST_NAIL for band in bands for nail in band for v in nail):
        return "every corner sits on a nail of the board"
    if _tangled(bands):
        return "a band touches neither itself nor the other"
    if len(bands) == 2 and not _within(bands[:1], *bands[1][0], 1):
        return "the hole lies inside the outer band"
    return None


def _checked(bands: tuple[Band, ...]) -> tuple[Band, ...]:
    """The bands, the area always on their left: the outer one counterclockwise, the hole's clockwise."""
    wrong = fault(bands)
    if wrong:
        raise ValueError(wrong)
    out = []
    for k, band in enumerate(bands):
        ahead = _twice(band) > 0
        out.append(band if ahead == (k == 0) else band[::-1])
    return tuple(out)


def _twice(band: Band) -> int:
    """Twice the area a band encloses, positive if it runs counterclockwise."""
    return sum(ax * by - bx * ay for (ax, ay), (bx, by) in _sides(band))


def pieces(bands: tuple[Band, ...]) -> list[Piece]:
    """Every nail on the bands, corners and those the band only passes, with its piece of a turn."""
    out = []
    for band in _checked(bands):
        for k, (corner, after) in enumerate(_sides(band)):
            before = band[k - 1]
            dx, dy = after[0] - corner[0], after[1] - corner[1]
            start = math.atan2(dy, dx)
            wide = math.atan2(before[1] - corner[1], before[0] - corner[0]) - start
            turn = (wide + 2 * math.pi if wide < 0 else wide) / (2 * math.pi)
            out.append(Piece(corner[0], corner[1], start, turn))
            steps = math.gcd(dx, dy)
            out += [
                Piece(corner[0] + j * dx // steps, corner[1] + j * dy // steps, start, 0.5) for j in range(1, steps)
            ]
    return out


def nails_inside(bands: tuple[Band, ...]) -> list[Nail]:
    """Every nail in the area that touches no band, row by row from below."""
    sides = [side for band in _checked(bands) for side in _sides(band)]
    return [
        (x, y)
        for y in range(LAST_NAIL + 1)
        for x in range(LAST_NAIL + 1)
        if not any(_on((x, y), a, b) for a, b in sides) and _within(bands, x, y, 1)
    ]


def figures(bands: tuple[Band, ...]) -> AreaFigures:
    """The nails counted, and the area by both ways."""
    ring = pieces(bands)
    inside = len(nails_inside(bands))
    holes = len(bands) - 1
    return AreaFigures(
        inside=inside,
        on_band=len(ring),
        holes=holes,
        counted=inside + len(ring) / 2 - 1 + holes,
        measured=sum(_twice(band) for band in _checked(bands)) / 2,
        turns=inside + sum(piece.turn for piece in ring),
    )


def _lines() -> list[tuple[Nail, Nail]]:
    """Every line between two nails of the board that passes no other nail, the shortest first."""
    board = [(x, y) for x in range(LAST_NAIL + 1) for y in range(LAST_NAIL + 1)]
    free = [(a, b) for a, b in itertools.combinations(board, 2) if math.gcd(b[0] - a[0], b[1] - a[1]) == 1]
    return sorted(free, key=lambda line: ((line[1][0] - line[0][0]) ** 2 + (line[1][1] - line[0][1]) ** 2, line))


def halves(bands: tuple[Band, ...]) -> list[tuple[Nail, Nail, Nail]]:
    """The area cut into triangles that have nails at their corners only: the bands' own sides from nail to nail, then line after line, the
    shortest first, as long as one fits without crossing another."""
    drawn: list[tuple[Nail, Nail]] = []
    for band in bands:
        for a, b in _sides(band):
            steps = math.gcd(b[0] - a[0], b[1] - a[1])
            dx, dy = (b[0] - a[0]) // steps, (b[1] - a[1]) // steps
            drawn += [
                ((a[0] + j * dx, a[1] + j * dy), (a[0] + (j + 1) * dx, a[1] + (j + 1) * dy)) for j in range(steps)
            ]
    taken = {frozenset(line) for line in drawn}
    # Every nail inside brings three lines, every one on a band two, less three and three more for a hole: then no other fits.
    shown = figures(bands)
    most = 3 * shown.inside + 2 * shown.on_band - 3 + 3 * shown.holes
    for a, b in _lines():
        if len(drawn) == most:
            break
        if frozenset((a, b)) in taken or not _within(bands, a[0] + b[0], a[1] + b[1], 2):
            continue
        if not any(_cut(a, b, c, d) for c, d in drawn):
            drawn.append((a, b))
            taken.add(frozenset((a, b)))
    return _triangles(bands, drawn)


def _triangles(bands: tuple[Band, ...], drawn: list[tuple[Nail, Nail]]) -> list[tuple[Nail, Nail, Nail]]:
    """The triangles between the lines, each with its corners from left to right; a hole that is one itself is left out."""
    beyond: dict[Nail, set[Nail]] = {}
    for line in drawn:
        a, b = sorted(line)
        beyond.setdefault(a, set()).add(b)
    out = []
    for a in sorted(beyond):
        for b, c in itertools.combinations(sorted(beyond[a]), 2):
            small = c in beyond.get(b, ()) and abs(_cross(a, b, c)) == 1
            if small and _within(bands, a[0] + b[0] + c[0], a[1] + b[1] + c[1], 3):
                out.append((a, b, c))
    return out
