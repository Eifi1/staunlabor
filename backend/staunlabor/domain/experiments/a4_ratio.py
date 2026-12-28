"""The sheet that keeps its shape: a sheet of paper halved again and again (the page ``papersize``).

A sheet whose long side is ``v`` times its short one is cut in half across the long side. The old short side is now the long one, and the half's
ratio is ``2/v``, as long as ``v`` is at most 2. Only ``v = √2`` gives itself back; every other such sheet changes between two shapes. This is the A series of ISO 216: A0 has one
square metre and the ratio √2, A4 is A0 halved four times.

**The sources** (read on 2026-12-28). M. Kuhn, "International standard paper sizes" (the ratio, one square metre, ``2^(−1/4 − n/2)`` by
``2^(1/4 − n/2)`` m, rounding down at every halving, the American sheets' two ratios 17/11 and 22/17, the copier's 71 %); Wikipedia, "ISO 216";
Lichtenberg's letter to Beckmann of 25 October 1786 (Kuhn's transcript).

**The measures on the page** (:func:`_written`) are whole millimetres. The A sheets follow the standard: A0's sides rounded, then halved and
rounded down each time. The others are halved exactly and rounded to the nearest at the end, as the American sheets' millimetres are usually given.
The shape, the area and the empty share are those of the exact sheet, so the A series has √2 throughout.

**Two pages on one sheet** (:func:`figures`, ``factor`` and ``blank``). Two pages of the sheet's own size, side by side, are ``2·short`` wide and
``long`` tall; on the same sheet laid on its side they fit at ``min(v/2, 1/v)`` of their size. What they leave empty, ``1 − 2·factor²``, is
derived; Kuhn only says that an empty margin is left. It is the same for ``v`` and ``2/v``.

**Left out:** the cut's own width, the standard's tolerances, the margins a printer needs, the paper's thickness, the B and C series.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Sheet = Literal["a", "letter", "own"]
SHEETS: tuple[Sheet, ...] = ("a", "letter", "own")
#: A sheet of the reader's own: its long side over its short one. Beyond 2 the half would be the longer way round.
RATIO: tuple[float, float] = (1.0, 2.0)
MOST_CUTS = 10
#: The side of a square of one square metre, mm: the area of A0 and of the reader's own sheet.
METRE_MM = 1000.0
#: The American series' largest sheet, ANSI E, 34 by 44 inches; halved four times it is Letter.
LETTER_START_MM: tuple[float, float] = (863.6, 1117.6)


@dataclass(frozen=True)
class Setup:
    """Which sheet, the reader's own ratio (read for ``own`` only), and how many times it has been halved."""

    sheet: Sheet = "a"
    ratio: float = 1.5
    cuts: int = 0

    def __post_init__(self) -> None:
        if self.sheet not in SHEETS:
            raise ValueError(f"the sheet is one of {', '.join(SHEETS)}")
        if not RATIO[0] <= self.ratio <= RATIO[1]:
            raise ValueError(f"the ratio must be {RATIO[0]:g} to {RATIO[1]:g}")
        if not (0 <= self.cuts <= MOST_CUTS and self.cuts == int(self.cuts)):
            raise ValueError(f"the sheet is halved 0 to {MOST_CUTS} times")


@dataclass(frozen=True)
class SheetFigures:
    """The sheet's sides in whole mm; its long side over its short one, now and before the first cut; its area, cm²; by how much two of its pages
    must be reduced to fit on one, and the share of the sheet they leave empty."""

    short_mm: int
    long_mm: int
    ratio: float
    start_ratio: float
    area_cm2: float
    factor: float
    blank: float


def _start(s: Setup) -> tuple[float, float]:
    """The uncut sheet's short and long side, mm."""
    if s.sheet == "letter":
        return LETTER_START_MM
    root = math.sqrt(math.sqrt(2) if s.sheet == "a" else s.ratio)
    return METRE_MM / root, METRE_MM * root


def _nearest(mm: float) -> int:
    return math.floor(mm + 0.5)


def _written(s: Setup, short: float, long: float) -> tuple[int, int]:
    """The sides as they are given, whole mm: the A sheets by the standard's own rule."""
    if s.sheet != "a":
        return _nearest(short), _nearest(long)
    a, b = (_nearest(side) for side in _start(s))
    for _ in range(s.cuts):
        a, b = b // 2, a
    return a, b


def figures(s: Setup) -> SheetFigures:
    """The sheet after its cuts."""
    short, long = start_short, start_long = _start(s)
    for _ in range(s.cuts):
        short, long = sorted((long / 2, short))
    short_mm, long_mm = _written(s, short, long)
    ratio = long / short
    factor = min(ratio / 2, 1 / ratio)
    return SheetFigures(
        short_mm=short_mm,
        long_mm=long_mm,
        ratio=ratio,
        start_ratio=start_long / start_short,
        area_cm2=short * long / 100,
        factor=factor,
        blank=max(0.0, 1 - 2 * factor**2),
    )
