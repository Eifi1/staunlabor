"""The sparkling grid (the page ``hermann``): grey spots at the crossings of a
white grid on black, except at the crossing one looks at; with white discs on
the crossings, black dots flash in them as the eyes move.

The exhibit is a grid of black squares parted by white lines (Hermann 1870).
Seen at a glance, faint grey spots sit at the crossings; the one the eye rests
on stays clear. Put white discs on grey crossings (the scintillating grid,
Schrauf, Lingelbach & Wist 1997) and black dots flash in the discs with every
jump of the eye. Make the lines a little wavy and both go (Geier, Bernáth,
Hudák & Séra 2008).

**The model** (Baumgartner's account, in today's form): a ganglion cell of the
eye answers to the light in a small centre less the light in the surround
about it, a difference of two Gaussians of equal weight (:data:`SURROUND_RATIO`
times as wide), so an even patch gives naught. At a crossing the surround sees
white in four arms, on a line in two: more of it is held back, and the crossing
looks darker. The grid is black squares (luminance 0) on white (1), and its
white is the union of two sets of stripes, one across and one up; a Gaussian
is a product of one along and one up, so its share on the black is the product
of its shares on the gaps either way, and the filtered picture is exact in
closed form (:func:`plain`): ``F(x, y) = a_s(x)·a_s(y) − a_c(x)·a_c(y)``, ``a``
the share of a one-dimensional Gaussian off the lines (:func:`on_lines`), sums
of error functions.

**The field's size** grows with the distance from where one looks
(:func:`centre_deg`): Spillmann's perceptive-field centres, 4–5′ across in the
fovea, 1.7° at 15° out and 3.4° at 60°, joined by straight lines; the centre is
where the difference of Gaussians changes sign (:data:`CENTRE_PER_SIGMA`). At
the crossing one looks at the centre is far narrower than the lines, all white
as far as it reaches, and the spot is gone; the darkening is strongest where
the centre is about as wide as a line, as Spillmann's rule asks.

**Discs and wavy lines** are no longer stripes, and have no such closed form:
there the page lays one period of the grid on a raster of :data:`RASTER` cells
a side, each cell's luminance its share of white from how far its middle lies
from each edge (:func:`luminance`), and filters the raster exactly, cell by
cell, the Gaussians wrapped round the period (:func:`weights`). On the straight
grid the raster agrees with the closed form to a few thousandths.

**What it leaves out**, and the page says: the wavy grid, where the filter keeps
its spots and people see none (Geier et al.), so the straightness of the lines
matters and the filter knows nothing of it; the flashing in the discs, which
needs the eye's jumps (Schrauf et al.), while the filter, still, makes each
disc bright; the cortex's cells, tuned to lines; that the surround's share and
its size against the centre's vary from cell to cell; and, where the centre is
much wider than the lines, the model's brighter crossings, of which the sources
read here say nothing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: Spillmann's perceptive-field centres: their diameter, degrees, at an
#: eccentricity, degrees. 4–5′ in the fovea (the middle, 4.5′), 1.7° at 15°
#: and 3.4° at 60°; joined by straight lines between.
FIELD_CENTRES = ((0.0, 4.5 / 60), (15.0, 1.7), (60.0, 3.4))
#: The surround's spread over the centre's: Spillmann's whole foveal field,
#: 18′ across, over its centre's 4.5′.
SURROUND_RATIO = 4.0
#: A centre's diameter over its spread, where a difference of two Gaussians of
#: equal weight changes sign: ``r²/2·(1/σ_c² − 1/σ_s²) = ln(σ_s²/σ_c²)``, so
#: ``2r = 4kσ_c·√(ln k/(k² − 1))`` for ``σ_s = kσ_c``; 4.864 for ``k = 4``.
CENTRE_PER_SIGMA = 4 * SURROUND_RATIO * math.sqrt(math.log(SURROUND_RATIO) / (SURROUND_RATIO**2 - 1))
#: Beyond this (times √2 spreads) an edge is all or nothing: erf(6) is 1 to
#: 2·10⁻¹⁷, so a line that far away adds exactly naught.
REACH = 6.0
#: The squares' side and the lines' width, degrees of visual angle; a line no
#: wider than a square.
SQUARE_MIN = 0.5
SQUARE_MAX = 4.0
LINE_MIN = 0.05
LINE_MAX = 1.0
#: How far from where one looks the field is read, degrees.
ECCENTRICITY_MAX = 20.0
#: The scintillating grid: discs this many times as wide as a line, white, on
#: lines of this luminance (grey, as Schrauf and colleagues' "medium grey
#: bars"); the squares black.
DISC_RATIO = 1.6
DISC_LINES = 0.25
#: The wavy lines: a sine of one period from crossing to crossing, this high
#: over the period; the crossings stay where they are, at right angles.
WAVE = 0.08
#: Cells a side of the raster over one period (discs, wavy lines).
RASTER = 128
#: Points a side of the filtered picture over one period.
PICTURE = 64
#: Points of the profile along a line through crossings, two periods.
PROFILE = 81
#: The darkening against the eccentricity, naught to the most, in so many steps.
ECCENTRICITY_STEPS = 40

_SQRT2 = math.sqrt(2)
_SQRT_PI = math.sqrt(math.pi)
_SERIES_STOP = 1e-17


@dataclass(frozen=True)
class Grid:
    #: A black square's side, degrees.
    square_deg: float = 1.5
    #: A white line's width, degrees.
    line_deg: float = 0.3
    #: How far from where one looks the field is read, degrees.
    eccentricity_deg: float = 2.0
    #: White discs on grey lines' crossings: the scintillating grid.
    discs: bool = False
    #: Wavy lines instead of straight ones.
    wavy: bool = False

    def __post_init__(self) -> None:
        if not SQUARE_MIN <= self.square_deg <= SQUARE_MAX:
            raise ValueError("a square is 0.5° to 4° across")
        if not LINE_MIN <= self.line_deg <= LINE_MAX:
            raise ValueError("a line is 0.05° to 1° wide")
        if self.line_deg > self.square_deg:
            raise ValueError("a line is no wider than a square")
        if not 0 <= self.eccentricity_deg <= ECCENTRICITY_MAX:
            raise ValueError("the field is read 0° to 20° from where one looks")


def erf(x: float) -> float:
    """The error function, ``(2/√π)·e^{−x²}·Σ 2ⁿx^{2n+1}/(1·3·…·(2n+1))``: a
    series of positive terms, so nothing cancels; ±1 from :data:`REACH` on.
    The engine's own, so the browser, which has none, runs the same sums."""
    if x >= REACH:
        return 1.0
    if x <= -REACH:
        return -1.0
    term = x
    total = x
    n = 0
    while abs(term) > _SERIES_STOP * abs(total):
        n += 1
        term *= 2 * x * x / (2 * n + 1)
        total += term
    return 2 / _SQRT_PI * math.exp(-x * x) * total


def period(grid: Grid) -> float:
    """From one line's middle to the next, degrees."""
    return grid.square_deg + grid.line_deg


def centre_deg(eccentricity_deg: float) -> float:
    """The field's centre across, degrees, at an eccentricity: Spillmann's
    figures, straight lines between them."""
    for (e0, d0), (e1, d1) in pairwise(FIELD_CENTRES):
        if eccentricity_deg <= e1:
            return d0 + (d1 - d0) * (eccentricity_deg - e0) / (e1 - e0)
    raise ValueError("no field size known beyond 60°")


def spreads(eccentricity_deg: float) -> tuple[float, float]:
    """The centre's and the surround's spread, degrees."""
    centre = centre_deg(eccentricity_deg) / CENTRE_PER_SIGMA
    return centre, SURROUND_RATIO * centre


def on_lines(grid: Grid, x: float, sigma: float) -> float:
    """The share of a Gaussian of spread ``σ`` about ``x`` that falls on the
    lines one way, each ``½(erf((c + w/2 − x)/(√2σ)) − erf((c − w/2 − x)/(√2σ)))``
    for a line's middle ``c``."""
    p, half = period(grid), grid.line_deg / 2
    r = sigma * _SQRT2
    reach = REACH * r
    total = 0.0
    for i in range(math.floor((x - reach - half) / p), math.ceil((x + reach + half) / p) + 1):
        c = i * p
        total += 0.5 * (erf((c + half - x) / r) - erf((c - half - x) / r))
    return total


def plain(grid: Grid, x: float, y: float) -> float:
    """The straight white grid filtered at ``(x, y)``, a crossing at the
    origin: the surround's share on the black less the centre's, each the
    product of its shares off the lines across and up."""
    centre, surround = spreads(grid.eccentricity_deg)
    off_s = (1 - on_lines(grid, x, surround)) * (1 - on_lines(grid, y, surround))
    off_c = (1 - on_lines(grid, x, centre)) * (1 - on_lines(grid, y, centre))
    return off_s - off_c


def amplitude(grid: Grid) -> float:
    """How far a wavy line swings to either side, degrees; naught if straight."""
    return WAVE * period(grid) if grid.wavy else 0.0


def _wrap(d: float, p: float) -> float:
    """``d`` brought to within half a period of naught."""
    return d - p * math.floor(d / p + 0.5)


def _ramp(d: float, width: float) -> float:
    """A cell's share inside an edge its middle lies ``d`` outside of, the
    cell ``width`` across the edge: half at the edge, all and none beyond."""
    return min(1.0, max(0.0, 0.5 - d / width))


def _line_share(off: float, slope: float, half: float, h: float) -> float:
    """A cell's share on a line whose middle runs ``off`` away along one axis
    at ``slope`` against the other: the distance across it, ``|off|/√(1 + s²)``,
    against the half width, over the cell's own extent across it."""
    norm = math.sqrt(1 + slope * slope)
    return _ramp(abs(off) / norm - half, h * (1 + abs(slope)) / norm)


def luminance(grid: Grid, x: float, y: float, h: float) -> float:
    """The luminance of a raster cell ``h`` a side about ``(x, y)``, a crossing
    at the origin: its share on the lines (the up line's middle at ``x =
    −A·sin(κy)``, the across line's at ``y = A·sin(κx)``, ``κ = 2π/p``), white,
    or with discs grey under a white disc."""
    p, half, a = period(grid), grid.line_deg / 2, amplitude(grid)
    k = 2 * math.pi / p
    up = _line_share(_wrap(x + a * math.sin(k * y), p), -a * k * math.cos(k * y), half, h)
    across = _line_share(_wrap(y - a * math.sin(k * x), p), a * k * math.cos(k * x), half, h)
    lines = 1 - (1 - up) * (1 - across)
    if not grid.discs:
        return lines
    dx, dy = _wrap(x, p), _wrap(y, p)
    disc = _ramp(math.sqrt(dx * dx + dy * dy) - DISC_RATIO * half, h)
    return disc + DISC_LINES * lines * (1 - disc)


def raster(grid: Grid) -> list[list[float]]:
    """One period of the grid, :data:`RASTER` cells a side from ``(−p/2,
    −p/2)``: ``cells[j][i]`` the luminance of the cell ``i`` along, ``j`` up."""
    p = period(grid)
    h = p / RASTER
    middles = [-p / 2 + (i + 0.5) * h for i in range(RASTER)]
    return [[luminance(grid, x, y, h) for x in middles] for y in middles]


def weights(p: float, x: float, sigma: float) -> list[float]:
    """A Gaussian of spread ``σ`` about ``x`` laid on the raster's cells one
    way, wrapped round the period: each cell's share, the grid repeating."""
    h = p / RASTER
    r = sigma * _SQRT2
    reach = REACH * r
    first = math.floor((x - reach + p / 2) / h)
    last = math.ceil((x + reach + p / 2) / h)
    out = [0.0] * RASTER
    below = erf((-p / 2 + first * h - x) / r)
    for m in range(first, last):
        above = erf((-p / 2 + (m + 1) * h - x) / r)
        out[m % RASTER] += 0.5 * (above - below)
        below = above
    return out


def _along(row: list[float], wx: list[float]) -> float:
    """``Σ_i wx_i·row[i]``, term by term in order (no ``sum``, which since
    Python 3.12 compensates its rounding and the browser's loop would not)."""
    total = 0.0
    for i, w in enumerate(wx):
        if w != 0:
            total += w * row[i]
    return total


def _gathered(cells: list[list[float]], wx: list[float], wy: list[float]) -> float:
    """``Σ_j wy_j·Σ_i wx_i·cells[j][i]``: the raster under one Gaussian."""
    total = 0.0
    for j, row in enumerate(cells):
        if wy[j] != 0:
            total += wy[j] * _along(row, wx)
    return total


def rastered(grid: Grid, cells: list[list[float]], x: float, y: float) -> float:
    """The raster filtered at ``(x, y)``: the centre's Gaussian on it less the
    surround's."""
    p = period(grid)
    centre, surround = spreads(grid.eccentricity_deg)
    seen = _gathered(cells, weights(p, x, centre), weights(p, y, centre))
    return seen - _gathered(cells, weights(p, x, surround), weights(p, y, surround))


def exact(grid: Grid) -> bool:
    """Whether the grid has the closed form: straight lines, no discs."""
    return not (grid.discs or grid.wavy)


def filtered(grid: Grid, x: float, y: float) -> float:
    """The grid filtered at ``(x, y)``, a crossing at the origin."""
    return plain(grid, x, y) if exact(grid) else rastered(grid, raster(grid), x, y)


@dataclass(frozen=True)
class HermannFigures:
    #: The field's centre across, degrees.
    centre_deg: float
    #: The filtered picture on a line, halfway between two crossings.
    line: float
    #: The filtered picture at a crossing.
    crossing: float
    #: How much darker the crossing is than the line: ``line − crossing``.
    darkening: float


def _readings(grid: Grid, cells: list[list[float]] | None) -> tuple[float, float]:
    """The filtered picture on a line, halfway between crossings, and at a crossing."""
    p = period(grid)
    if cells is None:
        return plain(grid, 0.0, p / 2), plain(grid, 0.0, 0.0)
    return rastered(grid, cells, 0.0, p / 2), rastered(grid, cells, 0.0, 0.0)


def figures(grid: Grid) -> HermannFigures:
    line, crossing = _readings(grid, None if exact(grid) else raster(grid))
    return HermannFigures(
        centre_deg=centre_deg(grid.eccentricity_deg), line=line, crossing=crossing, darkening=line - crossing
    )


def picture(grid: Grid) -> list[list[float]]:
    """The filtered picture over one period, :data:`PICTURE` points a side on
    cell middles from ``(−p/2, −p/2)``, rows up: what the page tiles."""
    p = period(grid)
    places = [-p / 2 + (i + 0.5) * p / PICTURE for i in range(PICTURE)]
    centre, surround = spreads(grid.eccentricity_deg)
    if exact(grid):
        off_c = [1 - on_lines(grid, x, centre) for x in places]
        off_s = [1 - on_lines(grid, x, surround) for x in places]
        return [[off_s[a] * off_s[b] - off_c[a] * off_c[b] for a in range(PICTURE)] for b in range(PICTURE)]
    cells = raster(grid)
    blurred = []
    for sigma in (centre, surround):
        ws = [weights(p, x, sigma) for x in places]
        # The raster blurred along each row first, then up each column.
        rows = [[_along(row, wx) for wx in ws] for row in cells]
        columns = [[rows[j][a] for j in range(RASTER)] for a in range(PICTURE)]
        blurred.append([[_along(columns[a], wy) for a in range(PICTURE)] for wy in ws])
    return [[blurred[0][b][a] - blurred[1][b][a] for a in range(PICTURE)] for b in range(PICTURE)]


def profile(grid: Grid) -> tuple[list[float], list[float]]:
    """The filtered picture along a line through crossings, from one crossing
    over two periods (``−p`` to ``p``) in :data:`PROFILE` points, along the
    across line's middle (wavy, it swings with it)."""
    p, a = period(grid), amplitude(grid)
    k = 2 * math.pi / p
    xs = [-p + 2 * p * i / (PROFILE - 1) for i in range(PROFILE)]
    if exact(grid):
        return xs, [plain(grid, x, 0.0) for x in xs]
    cells = raster(grid)
    return xs, [rastered(grid, cells, x, a * math.sin(k * x)) for x in xs]


def eccentricity_path(grid: Grid) -> tuple[list[float], list[float]]:
    """The darkening at a crossing against the eccentricity, naught to
    :data:`ECCENTRICITY_MAX` in :data:`ECCENTRICITY_STEPS` steps: the raster,
    if any, laid once."""
    cells = None if exact(grid) else raster(grid)
    eccentricities = [ECCENTRICITY_MAX * k / ECCENTRICITY_STEPS for k in range(ECCENTRICITY_STEPS + 1)]
    darkenings = []
    for e in eccentricities:
        line, crossing = _readings(Grid(grid.square_deg, grid.line_deg, e, grid.discs, grid.wavy), cells)
        darkenings.append(line - crossing)
    return eccentricities, darkenings
