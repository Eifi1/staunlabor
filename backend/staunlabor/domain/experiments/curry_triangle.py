"""Four pieces and a hole: Curry's triangle, whose pieces laid another way leave one square empty (the page ``missingsquare``).

Two right-angled triangles and a rectangle of unit squares lie so that together they look like one large right-angled triangle, 13 wide and 5
high. Laid the other way round, the same pieces look like the same triangle, but one square in it is empty.

**The sources** (read on 2026-12-28). Wikipedia, "Missing square puzzle" (the pieces cover 32 squares, a true triangle would cover 32.5, the two
figures cover 32 and 33 with the hole; the strip between the two slanted edges has an area of one square); Wikipedia, "Chessboard paradox" (the
same two slopes, the angle of 1.24536° between them, the strip's sides √29 and √73, and that larger Fibonacci numbers make it harder to see);
A. Bogomolny, "Curry's Paradox" (cut-the-knot: the two rectangles made of Fibonacci numbers always differ by 1); MathWorld, "Triangle Dissection
Paradox" (each figure is off the true triangle by half a square).

**The pieces** (:func:`figures`). Of two triangles whose sides are Fibonacci numbers two steps apart, the ``flat`` one is less steep than the
``steep`` one. With the flat one in the sharp corner the slanted edge sags below the straight line, and the rectangle under the steep one is full.
With the steep one in the corner the edge bulges above the line, and the rectangle under the flat one has one square more than there are to fill it.

**The strip.** Both edges run from corner to corner; one has its kink ``1/wide`` of a square below the straight line, the other as much above it.
What lies between them is a parallelogram with an area of exactly one square, worked out here from its corners. Its width is that area over its
longer side.

**Our own choices.** The figure's width on paper, 26 cm to begin with, so that a square is 2 cm; how the squares are numbered. Up to 13 by 5 the
squares form two pieces, at 13 by 5 the two well-known ones; in the larger figures they lie loose, for no source gives a cut into two there.

**Left out:** the thickness of a drawn line, the width of a cut, and what an eye can still see: no limit is modelled.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Laid = Literal["full", "gap"]
LAID: tuple[Laid, ...] = ("full", "gap")
#: Which figure: the place in the Fibonacci numbers 1, 1, 2, 3, 5, 8 … of the longer triangle's base.
SIZES: tuple[int, ...] = (4, 5, 6, 7, 8, 9)
CLASSIC = 6
WIDTH_CM: tuple[float, float] = (10.0, 60.0)
#: How many squares the first of two pieces has in the two smallest figures; the classic one has its own cut.
FIRST_PIECE: dict[int, int] = {4: 1, 5: 3}


@dataclass(frozen=True)
class Setup:
    """Which figure, how wide it is on paper, and which way its pieces are laid."""

    size: int = CLASSIC
    width_cm: float = 26.0
    laid: Laid = "full"

    def __post_init__(self) -> None:
        if self.size not in SIZES:
            raise ValueError(f"the size is one of {', '.join(str(size) for size in SIZES)}")
        if not WIDTH_CM[0] <= self.width_cm <= WIDTH_CM[1]:
            raise ValueError(f"the figure is {WIDTH_CM[0]:g} to {WIDTH_CM[1]:g} cm wide")
        if self.laid not in LAID:
            raise ValueError(f"the pieces are laid one of {', '.join(LAID)}")


@dataclass(frozen=True)
class Square:
    """A unit square's lower left corner in its rectangle, with no gap and with one, and which of the two pieces it belongs to."""

    full_x: int
    full_y: int
    gap_x: int
    gap_y: int
    piece: int


@dataclass(frozen=True)
class PuzzleFigures:
    """The figure's sides and the two triangles', in squares; the areas of all pieces, of the figure as it is laid with its hole and of a true
    triangle; the hole's place in its rectangle; how far a kink is off the straight line, squares; the angle between the slopes, degrees; the
    strip between the two edges, its area and its width in squares and in mm; a square's side, mm; and every square's two places."""

    wide: int
    tall: int
    flat_w: int
    flat_h: int
    steep_w: int
    steep_h: int
    pieces: float
    outline: float
    triangle: float
    places: int
    hole_x: int
    hole_y: int
    off_line: float
    bend_deg: float
    strip: float
    strip_width: float
    square_mm: float
    strip_mm: float
    squares: tuple[Square, ...]


def _fibonacci(n: int) -> int:
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a


def _square(size: int, i: int, full_w: int, gap_w: int) -> Square:
    """The i-th square, counted along the rows from below; in the classic figure the upper piece slides as a whole."""
    x, y = i % full_w, i // full_w
    if size == CLASSIC:
        upper = int(y == 2 or (y == 1 and x >= 2))
        return Square(x, y, x + 3 * upper, y - upper, upper)
    return Square(x, y, i % gap_w, i // gap_w, int(i >= FIRST_PIECE.get(size, i + 1)))


def figures(s: Setup) -> PuzzleFigures:
    """The pieces, their areas and the strip between the two slanted edges."""
    long, short = ((_fibonacci(s.size - i), _fibonacci(s.size - i - 2)) for i in (0, 1))
    (flat_w, flat_h), (steep_w, steep_h) = sorted((long, short), key=lambda side: side[1] / side[0])
    wide, tall = flat_w + steep_w, flat_h + steep_h
    count, places = steep_w * flat_h, flat_w * steep_h
    pieces = (flat_w * flat_h + steep_w * steep_h) / 2 + count
    corners = ((0, 0), (flat_w, flat_h), (wide, tall), (steep_w, steep_h))
    strip = sum(x * v - u * y for (x, y), (u, v) in zip(corners, (*corners[1:], corners[0]), strict=True)) / 2
    strip_width = strip / math.hypot(*long)
    square_mm = 10 * s.width_cm / wide
    return PuzzleFigures(
        wide=wide,
        tall=tall,
        flat_w=flat_w,
        flat_h=flat_h,
        steep_w=steep_w,
        steep_h=steep_h,
        pieces=pieces,
        outline=pieces + (places - count if s.laid == "gap" else 0),
        triangle=wide * tall / 2,
        places=places,
        hole_x=2 if s.size == CLASSIC else flat_w - 1,
        hole_y=steep_h - 1,
        off_line=steep_h - steep_w * tall / wide,
        bend_deg=math.degrees(math.atan(steep_h / steep_w) - math.atan(flat_h / flat_w)),
        strip=strip,
        strip_width=strip_width,
        square_mm=square_mm,
        strip_mm=strip_width * square_mm,
        squares=tuple(_square(s.size, i, steep_w, flat_w) for i in range(count)),
    )
