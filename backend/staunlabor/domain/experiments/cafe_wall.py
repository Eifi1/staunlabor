"""The café wall (the page ``tiles``): straight, parallel mortar lines between
rows of black and white tiles look slanted, but only while the mortar is grey.

The exhibit is a wall of square tiles, black and white in turn, each row shifted
against the one below it, with thin lines of mortar between the rows. The lines
are straight and parallel; seen from a step back they look slanted, in wedges,
one line rising and the next falling. Make the mortar white or black, or line
the rows up as stripes or as a chessboard, and the lines run straight again.

**The model** (Morgan & Moulden 1986): the eye's first cells answer to a patch
of light minus its surroundings, a band-pass filter, here a difference of two
Gaussians (``K = G_c − G_s``, :data:`CENTRE_SIGMA` and :data:`SURROUND_RATIO`).
Filtered so, a grey mortar line falls apart into short bright and dark pieces,
a "twisted cord" (Fraser's): each piece leans a little, and the line seems to
lean with them. The picture is made of rectangles, and a Gaussian blurs a
rectangle into the product of two error functions, one across and one up
(:func:`blur`), so the filtered picture is exact at every point where it is
read (:func:`parts`); a grid samples it over one period of the mortar, two
tiles long and the mortar's width across (:data:`ALONG`, :data:`ACROSS`).

**The tilt** (:func:`tilt_deg`). On the grid each cell is cut into four
triangles, the filtered picture taken as linear on each, and each triangle cut
again where it changes sign: the bright pieces where it is above naught, the
dark ones where it is below (Marr and Hildreth's zero crossings), a hair from
naught counting as neither (:data:`EVEN`). Each part adds its area at its
centroid, ``+1`` for bright and ``−1`` for dark, turned by ``e^{iκx}`` with
``κ = 2π/(2 tiles)``: ``D = Σ s·A·e^{iκx}`` says where the pieces lie along
the period, ``C = Σ s·A·y·e^{iκx}`` how that place moves from the mortar's
lower edge to its upper one. The tilt is ``θ = 3π·Im(D̄·C)/(2w)²``: for pieces
that lean evenly, shifted by ``Δx`` across the mortar's width ``w``, it is
``Δx·w``, the long axis of a piece one tile long; for pieces that do not lean,
for a mortar all bright or all dark, and for pieces that lean both ways in
turn, it is naught. Positive: the line rises to the right. The row above is at
offset naught, the row below shifted right by the offset; the next line,
between rows shifted the other way, leans the other way (``θ(−s) = −θ(s)``,
the picture mirrored), so the lines form wedges.

What the model gives, and the tests hold: no tilt for black or white mortar
(the mortar all one sign), for stripes (no offset) and for a chessboard (a
tile's offset, each a mirror image of itself), the most for mid-grey mortar,
the same for a grey and its opposite (black and white swapped, the filtered
picture changes sign); and for mortar wider than some 2.7 times the centre's
spread, the tilt turned round (Earle & Maskell 1993).

**What it leaves out.** How strongly people see the tilt: the model gives the
direction and where it vanishes, and the angle is the pieces' lean, not a
measured illusion. The step from the pieces to the line seen, which the
visual system makes over many pieces; Kitaoka and colleagues found that a
round filter did not reliably make twisted cords for their figures, and needed
elongated ones. The eye's optics, its many filter sizes at once, and the
distance: the filter has one size against the tiles (Nematzadeh & Powers'
foveal one, :data:`CENTRE_SIGMA`). The slight tilt people still see with thin
black lines (the Münsterberg figure), which the model loses.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The tiles' luminance, as shares of white: black and white.
DARK = 0.0
LIGHT = 1.0
#: A dark and a light tile: the pattern along a row repeats every two tiles.
PERIOD = 2.0
#: The filter's centre, its Gaussian's spread in tile heights: Nematzadeh &
#: Powers' foveal scale, 4 px for tiles of 200 px.
CENTRE_SIGMA = 0.02
#: The surround's spread over the centre's: Marr and Hildreth's 1.6, at which
#: the difference of Gaussians stands for the Laplacian of a Gaussian.
SURROUND_RATIO = 1.6
SURROUND_SIGMA = CENTRE_SIGMA * SURROUND_RATIO
#: Beyond this many spreads (times √2) an edge is all or nothing: erf(6) is 1
#: to 2·10⁻¹⁷, so a tile that far away adds exactly naught.
REACH = 6.0
#: The offset of the row below, in tiles: up to a whole cycle of two.
OFFSET_MAX = 2.0
#: The mortar's width, in tile heights.
MORTAR_MIN = 0.005
MORTAR_MAX = 0.15
#: The grid over one period of the mortar: cells along it and across it.
ALONG = 200
ACROSS = 16
#: Where the filtered picture is this close to naught, it is neither bright nor
#: dark: a billionth of the black–white contrast, far above the sums' rounding
#: and far below anything an eye could tell.
EVEN = 1e-9
#: The charts of the tilt against the mortar's grey (black to white), against
#: the offset (stripes to chessboard) and against the mortar's width (its
#: least to its most): this many steps each.
GREY_STEPS = 20
OFFSET_STEPS = 20
WIDTH_STEPS = 29
#: The close view of one mortar line: its half height in tile heights, and its
#: grid along (one period) and up.
ZOOM_HALF = 0.125
ZOOM_ALONG = 160
ZOOM_UP = 80
#: The tile height and viewing distance of Gregory & Heard's wall (strips
#: 7.5 cm wide, seen from 2 m), m: to give a mortar's width in minutes of arc.
GH_TILE_M = 0.075
GH_DISTANCE_M = 2.0

_SQRT_PI = math.sqrt(math.pi)
_SERIES_STOP = 1e-17


@dataclass(frozen=True)
class Wall:
    #: How far the row below is shifted to the right of the row above, in tiles.
    offset: float = 0.5
    #: The mortar's luminance: 0 black, 1 white.
    grey: float = 0.5
    #: The mortar's width, in tile heights.
    mortar: float = 0.04

    def __post_init__(self) -> None:
        if not 0 <= self.offset <= OFFSET_MAX:
            raise ValueError("the row below is shifted by 0 to 2 tiles")
        if not DARK <= self.grey <= LIGHT:
            raise ValueError("the mortar is between black and white")
        if not MORTAR_MIN <= self.mortar <= MORTAR_MAX:
            raise ValueError("the mortar is 0.005 to 0.15 of a tile wide")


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


def blur(a: float, b: float, x: float, sigma: float) -> float:
    """The share of a Gaussian of spread ``σ`` about ``x`` that falls on
    ``[a, b]``: ``½·(erf((b − x)/(σ√2)) − erf((a − x)/(σ√2)))``."""
    r = sigma * math.sqrt(2)
    return 0.5 * (erf((b - x) / r) - erf((a - x) / r))


def row_offset(wall: Wall, k: int) -> float:
    """Row ``k`` (0 the row above the mortar read, −1 the one below): the even
    rows unshifted, the odd ones shifted by the offset."""
    return 0.0 if k % 2 == 0 else wall.offset


def row_span(wall: Wall, k: int) -> tuple[float, float]:
    """Row ``k`` from its foot to its top; the mortar read is centred on naught."""
    foot = wall.mortar / 2 + k * (1 + wall.mortar)
    return foot, foot + 1


def mortar_span(wall: Wall, k: int) -> tuple[float, float]:
    """Mortar line ``k``, between rows ``k − 1`` and ``k``."""
    middle = k * (1 + wall.mortar)
    return middle - wall.mortar / 2, middle + wall.mortar / 2


def along(offset: float, x: float, sigma: float) -> float:
    """A row's tiles blurred along it at ``x``: dark from ``offset + 2j`` to
    ``offset + 2j + 1``, light to ``offset + 2j + 2``."""
    first = math.floor((x - offset) / PERIOD) - 1
    total = 0.0
    for j in range(first, first + 3):
        start = offset + PERIOD * j
        total += DARK * blur(start, start + 1, x, sigma) + LIGHT * blur(start + 1, start + 2, x, sigma)
    return total


def _rows_near(wall: Wall, y: float) -> range:
    k = math.floor(y / (1 + wall.mortar))
    return range(k - 2, k + 3)


def mortar_part(wall: Wall, y: float) -> float:
    """The mortar lines filtered at height ``y``, per unit of their grey: they
    run the wall's whole length, so only their blur up counts."""
    total = 0.0
    for k in _rows_near(wall, y):
        a, b = mortar_span(wall, k)
        total += blur(a, b, y, CENTRE_SIGMA) - blur(a, b, y, SURROUND_SIGMA)
    return total


def parts(wall: Wall, xs: list[float], ys: list[float]) -> tuple[list[list[float]], list[float]]:
    """The filtered picture on a grid, in two parts: the tiles' ``T[j][i]`` at
    ``(xs[i], ys[j])``, and the mortar's ``M[j]`` per unit of grey, so the
    picture is ``T + grey·M`` (the filter is linear). Each row's blur along
    and up computed once (a Gaussian is separable)."""
    profiles = {
        offset: [[along(offset, x, sigma) for x in xs] for sigma in (CENTRE_SIGMA, SURROUND_SIGMA)]
        for offset in (0.0, wall.offset)
    }
    tiles: list[list[float]] = []
    for y in ys:
        line = [0.0] * len(xs)
        for k in _rows_near(wall, y):
            a, b = row_span(wall, k)
            up_c, up_s = blur(a, b, y, CENTRE_SIGMA), blur(a, b, y, SURROUND_SIGMA)
            if up_c == 0 and up_s == 0:
                continue
            centre, surround = profiles[row_offset(wall, k)]
            for i in range(len(xs)):
                line[i] += centre[i] * up_c - surround[i] * up_s
        tiles.append(line)
    return tiles, [mortar_part(wall, y) for y in ys]


def filtered(wall: Wall, x: float, y: float) -> float:
    """The filtered picture at one point: the difference of the two Gaussians'
    blurs of the wall's luminance."""
    tiles, mortar = parts(wall, [x], [y])
    return tiles[0][0] + wall.grey * mortar[0]


def middle(wall: Wall) -> float:
    """The middle of the stretch where a dark tile lies above a dark tile, the
    centre of the picture's half-turn symmetry along the mortar read."""
    return (1 + wall.offset) / 2


def band(wall: Wall) -> tuple[list[float], list[float]]:
    """The grid over the mortar read: one period along it, centred on
    :func:`middle`, and its width across, edges included."""
    x0 = middle(wall) - PERIOD / 2
    xs = [x0 + PERIOD * i / ALONG for i in range(ALONG + 1)]
    ys = [-wall.mortar / 2 + wall.mortar * j / ACROSS for j in range(ACROSS + 1)]
    return xs, ys


Point = tuple[float, float]


def _clip(triangle: tuple[Point, Point, Point], values: tuple[float, float, float], sign: int) -> list[Point]:
    """The part of a triangle where ``sign·f ≥ 0``, ``f`` linear between its
    corners' values (Sutherland–Hodgman against the line ``f = 0``)."""
    out: list[Point] = []
    for k in range(3):
        p, q = triangle[k - 1], triangle[k]
        fp, fq = sign * values[k - 1], sign * values[k]
        if fq >= 0:
            if fp < 0:
                t = fp / (fp - fq)
                out.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
            out.append(q)
        elif fp >= 0:
            t = fp / (fp - fq)
            out.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
    return out


def _area_centroid(polygon: list[Point]) -> tuple[float, float, float]:
    """A polygon's area and centroid, by the shoelace sums."""
    area = cx = cy = 0.0
    for k in range(len(polygon)):
        (x0, y0), (x1, y1) = polygon[k - 1], polygon[k]
        cross = x0 * y1 - x1 * y0
        area += cross
        cx += (x0 + x1) * cross
        cy += (y0 + y1) * cross
    area /= 2
    if area <= 0:
        return 0.0, 0.0, 0.0
    return area, cx / (6 * area), cy / (6 * area)


def _even(f: float) -> float:
    return 0.0 if abs(f) <= EVEN else f


@dataclass
class _Sums:
    """``D`` and ``C``, their real and imaginary parts."""

    d_re: float = 0.0
    d_im: float = 0.0
    c_re: float = 0.0
    c_im: float = 0.0

    def add(self, sign: int, polygon: list[Point]) -> None:
        area, x, y = _area_centroid(polygon)
        if area == 0:
            return
        turn = 2 * math.pi / PERIOD * x
        re, im = sign * area * math.cos(turn), sign * area * math.sin(turn)
        self.d_re += re
        self.d_im += im
        self.c_re += re * y
        self.c_im += im * y


def _triangle(sums: _Sums, corners: tuple[Point, Point, Point], values: tuple[float, float, float]) -> None:
    if values[0] == values[1] == values[2] == 0:
        return
    for sign in (1, -1):
        if all(sign * v >= 0 for v in values):
            sums.add(sign, list(corners))
        elif any(sign * v > 0 for v in values):
            sums.add(sign, _clip(corners, values, sign))


def _cell(sums: _Sums, box: tuple[float, float, float, float], f: tuple[float, float, float, float]) -> None:
    """One cell of the grid, ``(x0, y0, x1, y1)`` with its corners' values
    ``(f00, f10, f11, f01)``, cut into four triangles about its middle, whose
    value is the corners' mean: the cut is the same mirrored either way."""
    x0, y0, x1, y1 = box
    centre = ((x0 + x1) / 2, (y0 + y1) / 2)
    fc = _even((f[0] + f[1] + f[2] + f[3]) / 4)
    corners = ((x0, y0), (x1, y0), (x1, y1), (x0, y1))
    for k in range(4):
        _triangle(sums, (corners[k], corners[(k + 1) % 4], centre), (f[k], f[(k + 1) % 4], fc))


def lean_sums(xs: list[float], ys: list[float], picture: list[list[float]], origin: float) -> _Sums:
    """``D`` and ``C`` over the grid, ``x`` from ``origin``: the bright pieces
    counted ``+1``, the dark ones ``−1``, each by its area at its centroid."""
    sums = _Sums()
    for j in range(len(ys) - 1):
        low = [_even(f) for f in picture[j]]
        high = [_even(f) for f in picture[j + 1]]
        for i in range(len(xs) - 1):
            box = (xs[i] - origin, ys[j], xs[i + 1] - origin, ys[j + 1])
            _cell(sums, box, (low[i], low[i + 1], high[i + 1], high[i]))
    return sums


def _tilt(wall: Wall, xs: list[float], ys: list[float], picture: list[list[float]]) -> float:
    s = lean_sums(xs, ys, picture, middle(wall))
    width = PERIOD * wall.mortar
    return math.degrees(3 * math.pi * (s.d_re * s.c_im - s.d_im * s.c_re) / (width * width))


def picture(wall: Wall, xs: list[float], ys: list[float]) -> list[list[float]]:
    """The filtered picture on a grid, the mortar at its grey."""
    tiles, mortar = parts(wall, xs, ys)
    return [[t + wall.grey * mortar[j] for t in line] for j, line in enumerate(tiles)]


def tilt_deg(wall: Wall) -> float:
    """The tilt of the mortar line under the unshifted row, degrees, positive
    rising to the right: ``θ = 3π·Im(D̄·C)/(2w)²``."""
    xs, ys = band(wall)
    return _tilt(wall, xs, ys, picture(wall, xs, ys))


def tilt_path_deg(offset: float, mortar: float) -> tuple[list[float], list[float]]:
    """The tilt against the mortar's grey, black to white in
    :data:`GREY_STEPS` steps, for one offset and width: the tiles filtered
    once, the mortar's part added at each grey."""
    wall = Wall(offset=offset, mortar=mortar)
    xs, ys = band(wall)
    tiles, mortar_line = parts(wall, xs, ys)
    greys = [k / GREY_STEPS for k in range(GREY_STEPS + 1)]
    tilts = []
    for grey in greys:
        shown = [[t + grey * mortar_line[j] for t in line] for j, line in enumerate(tiles)]
        tilts.append(_tilt(Wall(offset=offset, grey=grey, mortar=mortar), xs, ys, shown))
    return greys, tilts


def offset_path_deg(grey: float, mortar: float) -> tuple[list[float], list[float]]:
    """The tilt against the offset, from stripes (naught) to a chessboard (a
    tile) in :data:`OFFSET_STEPS` steps, for one grey and width."""
    offsets = [k / OFFSET_STEPS for k in range(OFFSET_STEPS + 1)]
    return offsets, [tilt_deg(Wall(offset=offset, grey=grey, mortar=mortar)) for offset in offsets]


def width_path_deg(offset: float, grey: float) -> tuple[list[float], list[float]]:
    """The tilt against the mortar's width, from :data:`MORTAR_MIN` to
    :data:`MORTAR_MAX` in :data:`WIDTH_STEPS` steps, for one offset and grey."""
    step = (MORTAR_MAX - MORTAR_MIN) / WIDTH_STEPS
    widths = [MORTAR_MIN + k * step for k in range(WIDTH_STEPS + 1)]
    return widths, [tilt_deg(Wall(offset=offset, grey=grey, mortar=min(w, MORTAR_MAX))) for w in widths]


def zoom(wall: Wall) -> tuple[list[float], list[float], list[list[float]]]:
    """The close view of the mortar read: the filtered picture over one period
    from the dark tile above (``x`` from 0 to 2) and :data:`ZOOM_HALF` up and
    down, on cell middles."""
    xs = [PERIOD * (i + 0.5) / ZOOM_ALONG for i in range(ZOOM_ALONG)]
    ys = [ZOOM_HALF * (1 - 2 * (j + 0.5) / ZOOM_UP) for j in range(ZOOM_UP)]
    return xs, ys, picture(wall, xs, ys)


def arcmin(width: float) -> float:
    """A width in tile heights as seen on Gregory & Heard's wall, minutes of arc."""
    return math.degrees(math.atan(width * GH_TILE_M / GH_DISTANCE_M)) * 60


@dataclass(frozen=True)
class TilesFigures:
    #: The tilt of the mortar line under the unshifted row, degrees, rising to the right.
    tilt_deg: float
    #: The angle between it and the next line, which leans the other way: the wedge.
    wedge_deg: float
    #: The mortar's width on Gregory & Heard's wall, minutes of arc.
    mortar_arcmin: float


def figures(wall: Wall) -> TilesFigures:
    tilt = tilt_deg(wall)
    return TilesFigures(tilt_deg=tilt, wedge_deg=2 * abs(tilt), mortar_arcmin=arcmin(wall.mortar))
