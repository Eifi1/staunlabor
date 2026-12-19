"""The picture from two patterns: Naor and Shamir's visual cryptography, a
picture split into two sheets of random dots that show it only together.

The exhibit is two sheets of black dots on clear film. Each alone is an even
grey noise; laid exactly on each other, a picture appears, and shifted by a dot
it is gone again. The page's question is whether one sheet alone gives anything
of the picture away.

**The sharing** (:func:`shares`; M. Naor and A. Shamir, "Visual Cryptography",
EUROCRYPT '94, LNCS 950, 1–12, 1995, read in the authors' longer version on
Naor's page, §3). Each pixel of a black-and-white picture becomes 2 × 2
subpixels on each sheet, two of them black: one of the six patterns of their
Figure 1, two horizontal, two vertical, two diagonal. Sheet 1 takes one of them
at random for every pixel; sheet 2 takes the same one where the pixel is white
and its complement where it is black: "A white pixel is shared into two
identical arrays from this list, and a black pixel is shared into two
complementary arrays from this list." A black subpixel stays black whatever lies
over it (their "or"), so stacked, a white pixel shows two black subpixels of
four, a medium grey, and a black one all four: the contrast, their relative
difference ``α``, is ``(4 − 2)/4 = 1/2``, their ``1/2^(k−1)`` for two sheets.

**One sheet alone.** Sheet 1 is drawn before the picture is looked at, so it
cannot depend on it. Sheet 2 is sheet 1's pattern or its complement; the
complement of a pattern drawn evenly from the six is again drawn evenly from the
six, so on white and on black pixels alike each pattern comes with 1/6: their
condition 3, "the same matrices with the same frequencies". What a reader can
do with one sheet is count: the patterns on the picture's white pixels against
those on its black ones, a 2 × 6 table, tested for independence by Pearson's
``χ² = Σ (O − E)²/E`` (:func:`chi_square`) with ``(r − 1)(c − 1)`` degrees of
freedom, its ``p`` the chi-squared distribution's tail (:func:`p_value`, the
regularised gamma function ``Q(k/2, χ²/2)`` in closed form: ``erfc`` and a sum
for odd ``k``, a sum for even). Over many sheets (:func:`run`) the test flags
about one in twenty at the 5 % level, as it does pure noise, and its mean is
the distribution's mean ``k``.

**Without chance** (the schemes ``"two"`` and ``"one"``, the page's own
comparison, not the paper's). Sheet 1 drawn from the two horizontal patterns
only is still safe: either is as likely on either colour. Sheet 1 always the
same pattern is not: sheet 2 then carries the picture itself, one pattern on
white and the other on black, and the test finds it at once, ``χ²`` as large as
the number of pixels.

**A shift** (:func:`stacked`, :func:`expected_darkness`). Sheet 2 lies ``dx``
subpixels to the right and ``dy`` down. A subpixel then meets one of another
pixel of sheet 2, or another subpixel of its own pixel. From another pixel the
two are independent, each black with one chance in two, so the pair is black
with ``1 − (1/2)² = 3/4`` whatever the picture: shifted by a whole pixel the
picture is gone. Within its own pixel the patterns still meet; one subpixel to
the side, a white pixel is ``19/24`` dark and a black one ``17/24``, a faint
negative of the picture. The expectation is summed exactly over sheet 1's
choices, pixel by pixel; what the page's two sheets show is counted.

**The eye** (:func:`merge_m`). The subpixels are meant to be "printed in close
proximity to each other so that the human visual system averages their
individual black/white contributions" (§2). A normal eye resolves a minute of
arc (Wikipedia, "Visual acuity": 6/6 or 20/20 vision resolves "two points of
light separated by a visual angle of one minute of arc"); by the visual angle
``V = 2·arctan(S/(2D))`` (Wikipedia, "Visual angle") a subpixel ``S`` across
is under a minute from ``D = S/(2·tan(V/2))`` on. The page takes that as a
threshold: nearer, the dots; farther, each pixel's average grey.

**The pictures** are the site's own, twenty pixels square, drawn here as rows
of ``#`` (black) and ``.`` (white). The sheets come from this module's own
Mulberry32 (forest's, birthday's, written again here so a change there unchecks
nothing here), seeded, so a seed is a pair of sheets: pixel ``i``, row by row,
takes the ``i``-th draw ``u_i`` and the pattern ``⌊u_i·n⌋`` of the scheme's
``n``.

**What it leaves out.** The eye's gradual blur (a threshold stands for it); a
sheet's film, which is not quite clear, and dots that are not quite black; a
sheet laid on slanted or turned; the schemes for three sheets and more, and for
grey pictures; and a sheet used twice. That last one the module's functions
show (its tests do): two second sheets made for two pictures from one first
sheet show, stacked, where the pictures differ, which is why a first sheet,
like a one-time pad, serves once.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The picture's pixels across and down, and each pixel's subpixels across.
SIZE = 20
SUB = 2
#: A pixel's four subpixels, top left, top right, bottom left, bottom right; 1 is
#: black. Naor and Shamir's six: two horizontal, two vertical, two diagonal, each
#: pattern's complement the next or the one before (``k ^ 1``).
PATTERNS = (
    (1, 1, 0, 0),
    (0, 0, 1, 1),
    (1, 0, 1, 0),
    (0, 1, 0, 1),
    (1, 0, 0, 1),
    (0, 1, 1, 0),
)
#: The patterns sheet 1 draws from: Naor and Shamir's six, the two horizontal
#: ones only, or always the first (no chance at all).
SCHEMES = {"six": (0, 1, 2, 3, 4, 5), "two": (0, 1), "one": (0,)}


def _mirror(halves: tuple[str, ...]) -> tuple[str, ...]:
    return tuple(h + h[::-1] for h in halves)


#: The site's own pictures, twenty rows of twenty, ``#`` black.
PICTURES = {
    "heart": _mirror(
        (
            "..........",
            "..........",
            "..........",
            "...####...",
            "..######..",
            ".########.",
            ".#########",
            ".#########",
            ".#########",
            "..########",
            "..########",
            "...#######",
            "....######",
            ".....#####",
            "......####",
            ".......###",
            "........##",
            ".........#",
            "..........",
            "..........",
        )
    ),
    "key": (
        "....................",
        "....................",
        "....................",
        "....................",
        "....................",
        "..####..............",
        ".######.............",
        "###..###............",
        "##....##............",
        "##....##############",
        "##....##############",
        "##....##.....##.###.",
        "###..###.....##.###.",
        ".######......##.....",
        "..####..............",
        "....................",
        "....................",
        "....................",
        "....................",
        "....................",
    ),
    "star": _mirror(
        (
            "..........",
            "..........",
            ".........#",
            ".........#",
            "........##",
            "........##",
            ".......###",
            "##########",
            ".#########",
            "...#######",
            "....######",
            ".....#####",
            ".....#####",
            "....######",
            "....####..",
            "...###....",
            "...##.....",
            "..##......",
            "..........",
            "..........",
        )
    ),
    "eye": _mirror(
        (
            "..........",
            "..........",
            "..........",
            "..........",
            ".......###",
            ".....####.",
            "...###..##",
            "..##...###",
            ".##...####",
            "##....###.",
            "##....###.",
            ".##...####",
            "..##...###",
            "...###..##",
            ".....####.",
            ".......###",
            "..........",
            "..........",
            "..........",
            "..........",
        )
    ),
}

#: The page's start: the heart, Naor and Shamir's six patterns, the sheets of
#: the paper's year, sheet 2 beside sheet 1 with four subpixels between them.
START_PICTURE = "heart"
START_SCHEME = "six"
START_SEED = 1994
START_DX = SIZE * SUB + 4
START_DY = 0
#: A subpixel at the exhibit, mm, and where the reader stands, m.
START_SUBPIXEL_MM = 2.0
START_DISTANCE_M = 1.0
#: How far sheet 2 may lie from sheet 1, subpixels each way: beside it and more.
MOST_SHIFT = 2 * SIZE * SUB
#: A run of sheets the page counts, the most it counts, and the test's level.
RUN_SHEETS = 1000
MOST_SHEETS = 10_000
LEVEL = 0.05
#: A normal eye's resolution, a minute of arc, in radians.
ACUITY_RAD = math.pi / (180 * 60)

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: The error function's series: ±1 from here on, and where it stops.
_REACH = 6.0
_SERIES_STOP = 1e-17
_SQRT_PI = math.sqrt(math.pi)


@dataclass(frozen=True)
class Shares:
    """The two sheets: each pixel's pattern, row by row."""

    first: tuple[int, ...]
    second: tuple[int, ...]


def _picture(name: str) -> None:
    if name not in PICTURES:
        raise ValueError(f"the pictures are {', '.join(PICTURES)}")


def _scheme(scheme: str) -> None:
    if scheme not in SCHEMES:
        raise ValueError(f"the schemes are {', '.join(SCHEMES)}")


def _seeded(seed: int) -> None:
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _shift(dx: int, dy: int) -> None:
    for d in (dx, dy):
        if isinstance(d, bool) or not isinstance(d, int) or not -MOST_SHIFT <= d <= MOST_SHIFT:
            raise ValueError(f"sheet 2 lies whole subpixels from sheet 1, at most {MOST_SHIFT} each way")


def _sheet(sheet: Sequence[int]) -> None:
    if len(sheet) != SIZE * SIZE or any(isinstance(k, bool) or k not in range(len(PATTERNS)) for k in sheet):
        raise ValueError(f"a sheet is {SIZE * SIZE} patterns, each 0 to {len(PATTERNS) - 1}")


def uniforms(seed: int, count: int) -> tuple[float, ...]:
    """``count`` draws in ``[0, 1)`` from Mulberry32 started at ``seed``: 32-bit
    integer steps, so a browser's ``Math.imul`` and ``>>>`` give the same
    numbers bit for bit."""
    _seeded(seed)
    if not 0 <= count <= SIZE * SIZE:
        raise ValueError("too many draws for one sheet")
    state = seed
    out = []
    for _ in range(count):
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        out.append(((t ^ (t >> 14)) & _MASK) / 4294967296)
    return tuple(out)


def picture(name: str) -> tuple[bool, ...]:
    """The picture's pixels, row by row, ``True`` black."""
    _picture(name)
    return tuple(ch == "#" for row in PICTURES[name] for ch in row)


def shares(name: str, seed: int, scheme: str) -> Shares:
    """The two sheets for the picture ``name``: sheet 1's pattern for pixel
    ``i`` is the scheme's ``⌊u_i·n⌋``-th, whatever the picture; sheet 2's the
    same on a white pixel, its complement on a black one."""
    _scheme(scheme)
    dark = picture(name)
    choices = SCHEMES[scheme]
    first = tuple(choices[math.floor(u * len(choices))] for u in uniforms(seed, SIZE * SIZE))
    return Shares(first=first, second=tuple(k ^ 1 if black else k for k, black in zip(first, dark, strict=True)))


def subpixels(sheet: Sequence[int]) -> tuple[int, ...]:
    """The sheet's ``2·SIZE`` rows of ``2·SIZE`` subpixels, row by row, 1 black."""
    _sheet(sheet)
    side = SIZE * SUB
    out = [0] * (side * side)
    for i, k in enumerate(sheet):
        r, c = divmod(i, SIZE)
        tl, tr, bl, br = PATTERNS[k]
        top, left = SUB * r * side, SUB * c
        out[top + left], out[top + left + 1] = tl, tr
        out[top + side + left], out[top + side + left + 1] = bl, br
    return tuple(out)


def stacked(first: Sequence[int], second: Sequence[int], dx: int, dy: int) -> tuple[int, ...]:
    """Over sheet 1's subpixels, sheet 2 lying ``dx`` to the right and ``dy``
    down: 1 where either is black (a black dot stays black whatever lies over
    it), sheet 1's own where sheet 2 does not reach."""
    _shift(dx, dy)
    a, b = subpixels(first), subpixels(second)
    side = SIZE * SUB
    out = list(a)
    for r in range(max(0, dy), min(side, side + dy)):
        for c in range(max(0, dx), min(side, side + dx)):
            out[r * side + c] |= b[(r - dy) * side + c - dx]
    return tuple(out)


def covered(dx: int, dy: int) -> tuple[bool, ...]:
    """Which of sheet 1's pixels sheet 2 covers whole, row by row."""
    _shift(dx, dy)
    side = SIZE * SUB
    rows = range(max(0, dy), min(side, side + dy))
    cols = range(max(0, dx), min(side, side + dx))
    return tuple(
        SUB * r in rows and SUB * r + 1 in rows and SUB * c in cols and SUB * c + 1 in cols
        for r in range(SIZE)
        for c in range(SIZE)
    )


def _means(values: Sequence[float], dark: Sequence[bool], keep: Sequence[bool]) -> tuple[float | None, float | None]:
    """The mean of ``values`` over the kept white pixels and over the kept black ones."""
    light = [v for v, d, k in zip(values, dark, keep, strict=True) if k and not d]
    black = [v for v, d, k in zip(values, dark, keep, strict=True) if k and d]
    return (sum(light) / len(light) if light else None, sum(black) / len(black) if black else None)


def darkness(name: str, s: Shares, dx: int, dy: int) -> tuple[float | None, float | None]:
    """What the two sheets show: the share of black subpixels on the picture's
    white pixels and on its black ones, over the pixels sheet 2 covers whole;
    ``None`` where it covers none of a colour."""
    grid = stacked(s.first, s.second, dx, dy)
    side = SIZE * SUB
    per_pixel = []
    for i in range(SIZE * SIZE):
        r, c = divmod(i, SIZE)
        top, left = SUB * r * side, SUB * c
        black = grid[top + left] + grid[top + left + 1] + grid[top + side + left] + grid[top + side + left + 1]
        per_pixel.append(black / (SUB * SUB))
    return _means(per_pixel, picture(name), covered(dx, dy))


def _chance_black(scheme: str, black_pixel: bool | None, at: int) -> float:
    """The chance that subpixel ``at`` (0 to 3) of a pixel's pattern is black:
    on sheet 1 (``black_pixel`` None) or on sheet 2 over a pixel of that colour."""
    choices = SCHEMES[scheme]
    return sum(PATTERNS[k ^ 1 if black_pixel else k][at] for k in choices) / len(choices)


def expected_darkness(name: str, scheme: str, dx: int, dy: int) -> tuple[float | None, float | None]:
    """What the sheets show on average over sheet 1's choices: for every pixel
    sheet 2 covers whole, each subpixel's chance of being black in the stack,
    summed exactly; the mean over the white pixels and over the black ones."""
    _scheme(scheme)
    _shift(dx, dy)
    dark = picture(name)
    choices = SCHEMES[scheme]
    keep = covered(dx, dy)
    per_pixel = []
    for i in range(SIZE * SIZE):
        if not keep[i]:
            per_pixel.append(0.0)
            continue
        r, c = divmod(i, SIZE)
        total = 0.0
        for at in range(SUB * SUB):
            # The subpixel of sheet 2 above this one: in which pixel, and where in it.
            row, col = SUB * r + at // SUB - dy, SUB * c + at % SUB - dx
            j = (row // SUB) * SIZE + col // SUB
            under = (row % SUB) * SUB + col % SUB
            if j == i:
                # Its own pixel: the two patterns are one choice.
                total += sum(PATTERNS[k][at] | PATTERNS[k ^ 1 if dark[i] else k][under] for k in choices) / len(choices)
            else:
                # Another pixel's: drawn apart, so the chances multiply.
                p, q = _chance_black(scheme, None, at), _chance_black(scheme, dark[j], under)
                total += 1 - (1 - p) * (1 - q)
        per_pixel.append(total / (SUB * SUB))
    return _means(per_pixel, dark, keep)


def counts(name: str, sheet: Sequence[int]) -> tuple[tuple[int, ...], tuple[int, ...]]:
    """How often each of the six patterns lies on the picture's white pixels,
    and how often on its black ones."""
    _sheet(sheet)
    dark = picture(name)
    light = [0] * len(PATTERNS)
    black = [0] * len(PATTERNS)
    for k, d in zip(sheet, dark, strict=True):
        (black if d else light)[k] += 1
    return tuple(light), tuple(black)


def chi_square(table: Sequence[Sequence[int]]) -> tuple[float, int]:
    """Pearson's ``χ² = Σ (O − E)²/E``, ``E`` the row's total times the
    column's over all, for a table of counts, and its ``(r − 1)(c − 1)``
    degrees of freedom; rows and columns with nothing in them left out, so a
    pattern a scheme never draws adds no degree."""
    rows = [list(row) for row in table if sum(row) > 0]
    if not rows:
        return 0.0, 0
    width = len(rows[0])
    if any(len(row) != width or min(row) < 0 for row in rows):
        raise ValueError("a table of counts has rows of one length, none below naught")
    cols = [j for j in range(width) if sum(row[j] for row in rows) > 0]
    total = sum(sum(row) for row in rows)
    chi = 0.0
    for row in rows:
        for j in cols:
            expected = sum(row) * sum(r[j] for r in rows) / total
            chi += (row[j] - expected) ** 2 / expected
    return chi, (len(rows) - 1) * (len(cols) - 1)


def erf(x: float) -> float:
    """The error function, ``(2/√π)·e^{−x²}·Σ 2ⁿx^{2n+1}/(1·3·…·(2n+1))``: a
    series of positive terms; ±1 from 6 on. The module's own, so the browser,
    which has none, runs the same sums."""
    if x >= _REACH:
        return 1.0
    if x <= -_REACH:
        return -1.0
    term = x
    total = x
    n = 0
    while abs(term) > _SERIES_STOP * abs(total):
        n += 1
        term *= 2 * x * x / (2 * n + 1)
        total += term
    return 2 / _SQRT_PI * math.exp(-x * x) * total


def p_value(chi: float, dof: int) -> float:
    """The chance of a ``χ²`` at least this large from pure chance, ``k``
    degrees of freedom: ``Q(k/2, χ²/2)``; ``erfc(√y) + e^{−y}·Σ y^{j−1/2}/Γ(j+1/2)``
    for odd ``k``, ``e^{−y}·Σ y^j/j!`` for even; 1 with no degree at all."""
    if isinstance(dof, bool) or not isinstance(dof, int) or not 0 <= dof <= 100:
        raise ValueError("a test has 0 to 100 whole degrees of freedom")
    if not (math.isfinite(chi) and chi >= 0):
        raise ValueError("χ² is naught or more")
    if dof == 0:
        return 1.0
    y = chi / 2
    if dof % 2 == 0:
        term, total = 1.0, 1.0
        for j in range(1, dof // 2):
            term *= y / j
            total += term
        return min(1.0, math.exp(-y) * total)
    term, total = 2 * math.sqrt(y) / _SQRT_PI, 0.0
    for j in range(1, (dof - 1) // 2 + 1):
        total += term
        term *= y / (j + 0.5)
    return min(1.0, 1 - erf(math.sqrt(y)) + math.exp(-y) * total)


def merge_m(subpixel_mm: float) -> float:
    """``D = S/(2·tan(V/2))``: from how far a subpixel ``S`` across is under a
    minute of arc, and the eye sees each pixel's grey."""
    if not (math.isfinite(subpixel_mm) and 0.1 <= subpixel_mm <= 10):
        raise ValueError("a subpixel is 0.1 to 10 mm across")
    return subpixel_mm / 1000 / (2 * math.tan(ACUITY_RAD / 2))


@dataclass(frozen=True)
class SheetTest:
    """One sheet's patterns counted on the white and the black pixels, tested."""

    light: tuple[int, ...]
    dark: tuple[int, ...]
    chi: float
    dof: int
    p: float


def sheet_test(name: str, sheet: Sequence[int]) -> SheetTest:
    """Pearson's test of one sheet: do its patterns depend on the picture?"""
    light, dark = counts(name, sheet)
    chi, dof = chi_square((light, dark))
    return SheetTest(light=light, dark=dark, chi=chi, dof=dof, p=p_value(chi, dof))


@dataclass(frozen=True)
class Run:
    """Pearson's test over many pairs of sheets, from seeds in a row."""

    sheets: int
    #: The share of sheets the test flags at the 5 % level, sheet 1's and sheet 2's.
    flagged_first: float
    flagged_second: float
    #: The mean ``χ²`` of sheet 1 and of sheet 2, and the first pair's degrees.
    mean_first: float
    mean_second: float
    dof_first: int
    dof_second: int


def run(name: str, seed: int, scheme: str, sheets: int) -> Run:
    """``sheets`` pairs of sheets for the picture, from ``seed``, ``seed + 1``,
    … (past 2³² round to naught), each sheet tested alone."""
    _seeded(seed)
    if isinstance(sheets, bool) or not isinstance(sheets, int) or not 1 <= sheets <= MOST_SHEETS:
        raise ValueError(f"a run is 1 to {MOST_SHEETS} pairs of sheets")
    flagged = [0, 0]
    sums = [0.0, 0.0]
    dofs = [0, 0]
    for n in range(sheets):
        s = shares(name, (seed + n) & _MASK, scheme)
        for side, sheet in enumerate((s.first, s.second)):
            t = sheet_test(name, sheet)
            flagged[side] += t.p <= LEVEL
            sums[side] += t.chi
            if n == 0:
                dofs[side] = t.dof
    return Run(
        sheets=sheets,
        flagged_first=flagged[0] / sheets,
        flagged_second=flagged[1] / sheets,
        mean_first=sums[0] / sheets,
        mean_second=sums[1] / sheets,
        dof_first=dofs[0],
        dof_second=dofs[1],
    )


@dataclass(frozen=True)
class SharesFigures:
    #: Pixels sheet 2 covers whole, and the picture's black pixels.
    covered: int
    black_pixels: int
    #: The share of black subpixels on the white and on the black pixels, on
    #: these sheets and on average; None where none of a colour is covered.
    light: float | None
    dark: float | None
    expected_light: float | None
    expected_dark: float | None
    #: From how far the subpixels merge, and whether the reader stands farther.
    merge_m: float
    merged: bool
    #: How many first sheets the scheme can draw, as a power of ten.
    sheets_log10: float
    #: Each sheet tested alone.
    first: SheetTest
    second: SheetTest


def figures(
    name: str, seed: int, scheme: str, dx: int, dy: int, subpixel_mm: float, distance_m: float
) -> SharesFigures:
    """The page's numbers: the picture, the sheets of ``seed``, sheet 2 shifted
    by ``dx``, ``dy`` subpixels, a subpixel ``subpixel_mm`` across seen from
    ``distance_m``."""
    if not (math.isfinite(distance_m) and 0.1 <= distance_m <= 100):
        raise ValueError("the reader stands 0.1 to 100 m away")
    s = shares(name, seed, scheme)
    light, dark = darkness(name, s, dx, dy)
    expected_light, expected_dark = expected_darkness(name, scheme, dx, dy)
    merge = merge_m(subpixel_mm)
    return SharesFigures(
        covered=sum(covered(dx, dy)),
        black_pixels=sum(picture(name)),
        light=light,
        dark=dark,
        expected_light=expected_light,
        expected_dark=expected_dark,
        merge_m=merge,
        merged=distance_m >= merge,
        sheets_log10=SIZE * SIZE * math.log10(len(SCHEMES[scheme])),
        first=sheet_test(name, s.first),
        second=sheet_test(name, s.second),
    )
