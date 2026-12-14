"""The slanting mortar lines: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math
from collections.abc import Callable

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import cafe_wall as e

pytestmark = pytest.mark.unit

PAGE = e.Wall()


def _kernel_over(x0: float, x1: float, y0: float, y1: float, step: float) -> float:
    """The difference of the two normalised Gaussians, ``e^{−r²/2σ²}/(2πσ²)``,
    summed over a rectangle at the middles of cells about ``step`` wide: the
    kernel is smooth, so the sum closes in on the integral as ``step²``."""
    nx, ny = max(1, round((x1 - x0) / step)), max(1, round((y1 - y0) / step))
    hx, hy = (x1 - x0) / nx, (y1 - y0) / ny

    def gauss(r2: float, s: float) -> float:
        return math.exp(-r2 / (2 * s * s)) / (2 * math.pi * s * s)

    total = 0.0
    for i in range(nx):
        dx = x0 + (i + 0.5) * hx
        for j in range(ny):
            dy = y0 + (j + 0.5) * hy
            r2 = dx * dx + dy * dy
            total += gauss(r2, e.CENTRE_SIGMA) - gauss(r2, e.SURROUND_SIGMA)
    return total * hx * hy


def _dog_by_sum(wall: e.Wall, x: float, y: float, step: float, reach: float = 0.3) -> float:
    """The filtered picture by brute force: each tile and mortar line within
    ``reach`` of ``(x, y)`` by its luminance times the kernel summed over it;
    no error function anywhere."""
    total = 0.0
    for k in range(-3, 3):
        for (a, b), lum, parts in (
            (e.row_span(wall, k), None, True),
            (e.mortar_span(wall, k), wall.grey, False),
        ):
            y0, y1 = max(a, y - reach) - y, min(b, y + reach) - y
            if y0 >= y1:
                continue
            if not parts:
                total += lum * _kernel_over(-reach, reach, y0, y1, step)
                continue
            offset = e.row_offset(wall, k)
            for n in range(math.floor(x - reach - offset) - 1, math.ceil(x + reach - offset) + 1):
                x0, x1 = max(offset + n, x - reach) - x, min(offset + n + 1, x + reach) - x
                if x0 < x1:
                    tile = e.DARK if n % 2 == 0 else e.LIGHT
                    total += tile * _kernel_over(x0, x1, y0, y1, step)
    return total


def test_the_error_function_s_series_meets_the_standard_library_s_to_the_last_digits():
    for k in range(-700, 701):
        x = k / 100
        assert e.erf(x) == pytest.approx(math.erf(x), abs=2e-15)
    assert e.erf(e.REACH) == 1.0 and e.erf(-e.REACH) == -1.0


def test_a_gaussian_puts_its_share_on_a_stretch_and_all_of_it_on_the_whole_line():
    assert e.blur(-1e3, 1e3, 0.3, 0.02) == 1.0
    assert e.blur(0.0, 10.0, 0.0, 0.02) == pytest.approx(0.5, abs=1e-15)
    # One spread either side: 68.27 %.
    assert e.blur(-0.02, 0.02, 0.0, 0.02) == pytest.approx(0.682689492, abs=1e-9)


def test_the_filtered_picture_is_the_difference_of_gaussians_summed_cell_by_cell():
    # At the mortar's middle, on its edge, in a tile beside it, and at a corner.
    # The sums at two cell sizes, their error falling as the square: Richardson's
    # (4·fine − coarse)/3 leaves some 10⁻⁷.
    for x, y in ((0.75, 0.0), (0.2, 0.02), (1.3, -0.05), (1.0, 0.025), (0.5, -0.021)):
        fine, coarse = _dog_by_sum(PAGE, x, y, step=0.002), _dog_by_sum(PAGE, x, y, step=0.004)
        assert e.filtered(PAGE, x, y) == pytest.approx((4 * fine - coarse) / 3, abs=2e-6), (x, y)


def test_an_even_patch_gives_naught_and_the_filter_is_linear_in_the_mortar_s_grey():
    black = e.Wall(grey=e.DARK)
    assert abs(e.filtered(black, e.middle(black), 0.0)) < 1e-14
    xs, ys = e.band(PAGE)
    tiles, mortar = e.parts(PAGE, xs[::40], ys[::4])
    for grey in (0.0, 0.3, 1.0):
        wall = e.Wall(grey=grey)
        for j, y in enumerate(ys[::4]):
            for i, x in enumerate(xs[::40]):
                assert e.filtered(wall, x, y) == pytest.approx(tiles[j][i] + grey * mortar[j], abs=1e-15)


def test_white_and_black_swapped_turn_the_filtered_picture_over_and_keep_the_tilt():
    # Black and white swapped and the grey taken from white: the wall moved by a tile.
    for grey in (0.1, 0.3, 0.45):
        wall, other = e.Wall(grey=grey), e.Wall(grey=1 - grey)
        for x, y in ((0.3, 0.01), (1.1, -0.015), (0.75, 0.0)):
            assert e.filtered(other, x + 1, y) == pytest.approx(-e.filtered(wall, x, y), abs=1e-14)
        assert e.tilt_deg(other) == pytest.approx(e.tilt_deg(wall), abs=1e-12)


def test_the_tilt_reads_an_even_lean_as_the_long_axis_of_a_piece_one_tile_long():
    # Bright and dark halves of the period, leaning evenly by dx across the
    # mortar: the tilt is (6w/π)·sin a·(sin a − a·cos a)/a³, a = π·dx/2, about dx·w.
    w = 0.04
    wall = e.Wall(mortar=w)
    xs, ys = e.band(wall)
    for dx in (0.05, 0.2, 0.5):
        k = dx / w

        def lean(x: float, y: float, k: float = k) -> float:
            return math.cos(math.pi * (x - e.middle(wall) - k * y))

        shown = [[lean(x, y) for x in xs] for y in ys]
        s = e.lean_sums(xs, ys, shown, e.middle(wall))
        got = 3 * math.pi * (s.d_re * s.c_im - s.d_im * s.c_re) / (2 * w) ** 2
        a = math.pi * dx / 2
        exact = 6 * w / math.pi * math.sin(a) * (math.sin(a) - a * math.cos(a)) / a**3
        assert got == pytest.approx(exact, rel=2e-3), dx
        if dx <= 0.05:
            assert got == pytest.approx(dx * w, rel=0.01)


def test_the_page_s_wall_and_its_figures():
    assert (PAGE.offset, PAGE.grey, PAGE.mortar) == (0.5, 0.5, 0.04)
    shown = e.figures(PAGE)
    # The framed line rises 1.09°, the next falls as much: wedges of 2.19°.
    assert round(shown.tilt_deg, 2) == 1.09
    assert round(shown.wedge_deg, 2) == 2.19
    assert e.tilt_deg(e.Wall(offset=2 - PAGE.offset)) == pytest.approx(-shown.tilt_deg, abs=1e-12)
    # The mortar, 4 % of a tile, is 5.2′ on Gregory and Heard's wall.
    assert round(shown.mortar_arcmin, 1) == 5.2
    # The filter in the middle of the line between two black tiles: 0.107.
    assert round(e.filtered(PAGE, e.middle(PAGE), 0.0), 3) == 0.107


def test_black_or_white_mortar_leaves_not_a_hundredth_of_the_tilt():
    for grey in (e.DARK, e.LIGHT):
        tilt = e.tilt_deg(e.Wall(grey=grey))
        assert round(tilt, 3) == 0.008
        assert abs(tilt) / e.tilt_deg(PAGE) < 0.01
    greys, tilts = e.tilt_path_deg(PAGE.offset, PAGE.mortar)
    assert len(greys) == e.GREY_STEPS + 1 and greys[0] == 0 and greys[-1] == 1
    # The most at mid-grey, the curve the same both sides of it.
    assert max(tilts) == tilts[e.GREY_STEPS // 2] == pytest.approx(e.tilt_deg(PAGE), abs=1e-12)
    for k in range(e.GREY_STEPS + 1):
        assert tilts[k] == pytest.approx(tilts[e.GREY_STEPS - k], abs=1e-12)
    assert tilts[e.GREY_STEPS // 2] / tilts[0] > 100


def test_stripes_and_the_chessboard_have_no_tilt_and_between_them_it_never_turns():
    for offset in (0.0, 1.0, 2.0):
        assert abs(e.tilt_deg(e.Wall(offset=offset))) < 1e-12
    offsets, tilts = e.offset_path_deg(PAGE.grey, PAGE.mortar)
    assert len(offsets) == e.OFFSET_STEPS + 1 and offsets[0] == 0 and offsets[-1] == 1
    assert all(t > 0 for t in tilts[1:-1])
    # The most at a little over half a tile: 1.11° at 0.55.
    assert offsets[tilts.index(max(tilts))] == pytest.approx(0.55)
    assert round(max(tilts), 2) == 1.11
    # Pushed on by a tile (half a cycle), the wedges turn round.
    for offset in (0.25, 0.5, 0.75):
        assert e.tilt_deg(e.Wall(offset=offset + 1)) < 0 < e.tilt_deg(e.Wall(offset=offset))


def test_wide_mortar_turns_the_tilt_round_beyond_5_7_percent_of_a_tile():
    widths, tilts = e.width_path_deg(PAGE.offset, PAGE.grey)
    assert len(widths) == e.WIDTH_STEPS + 1
    assert widths[0] == e.MORTAR_MIN and widths[-1] == pytest.approx(e.MORTAR_MAX)
    turns = [i for i in range(1, len(tilts)) if tilts[i - 1] > 0 >= tilts[i]]
    assert turns == [11] and round(100 * widths[10], 1) == 5.5 and round(100 * widths[11], 1) == 6.0
    lo, hi = 0.05, 0.06
    for _ in range(30):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if e.tilt_deg(e.Wall(mortar=mid)) > 0 else (lo, mid)
    # 5.7 % of a tile (5.68), 7.3′ on Gregory and Heard's wall: 4.26 mm of 7.5 cm, from 2 m.
    assert round(100 * lo, 1) == 5.7 and round(100 * lo, 2) == 5.68
    assert round(e.arcmin(lo), 1) == 7.3
    assert round(1000 * lo * e.GH_TILE_M, 2) == 4.26
    assert all(t < 0 for t in tilts[11:])
    # At 10 % of a tile, −2.69°.
    assert round(e.tilt_deg(e.Wall(mortar=0.1)), 2) == -2.69


def test_the_grid_and_the_close_view():
    xs, ys = e.band(PAGE)
    assert (len(xs), len(ys)) == (e.ALONG + 1, e.ACROSS + 1) == (201, 17)
    assert xs[0] == pytest.approx(e.middle(PAGE) - 1) and xs[-1] == pytest.approx(e.middle(PAGE) + 1)
    assert ys[0] == -PAGE.mortar / 2 and ys[-1] == pytest.approx(PAGE.mortar / 2)
    zx, zy, shown = e.zoom(PAGE)
    assert (len(zx), len(zy), len(shown), len(shown[0])) == (e.ZOOM_ALONG, e.ZOOM_UP, e.ZOOM_UP, e.ZOOM_ALONG)
    assert zy[0] > 0 > zy[-1] and zx[0] > 0 and zx[-1] < e.PERIOD
    assert shown[7][9] == pytest.approx(e.filtered(PAGE, zx[9], zy[7]), abs=1e-15)
    # The constants the page's words name.
    assert (e.CENTRE_SIGMA, e.SURROUND_RATIO, e.EVEN, e.REACH) == (0.02, 1.6, 1e-9, 6.0)
    assert e.erf(6.0) == 1.0 and math.erfc(6.0) < 2.2e-17


@pytest.mark.parametrize(
    ("make", "words"),
    [
        (lambda: e.Wall(offset=-0.1), "0 to 2 tiles"),
        (lambda: e.Wall(offset=2.5), "0 to 2 tiles"),
        (lambda: e.Wall(grey=1.2), "between black and white"),
        (lambda: e.Wall(mortar=0.001), "0.005 to 0.15"),
        (lambda: e.Wall(mortar=0.2), "0.005 to 0.15"),
    ],
)
def test_the_engine_refuses_what_is_no_such_wall(make: Callable[[], object], words: str):
    with pytest.raises(ValueError, match=words):
        make()


def test_its_checks_hold():
    for result in checks.results("tiles"):
        assert result.deviation <= result.tolerance, result.key


def test_the_checks_words_numbers():
    by_key = {r.key: r for r in checks.results("tiles")}
    assert abs(by_key["uniform"].measured) < 1e-14
    # What of the outer bell reaches a quarter of a tile: under 10⁻¹⁴.
    assert 0.5 * math.erfc(0.25 / (e.SURROUND_SIGMA * math.sqrt(2))) < 1e-14
    assert 0.25 / e.CENTRE_SIGMA == 12.5
    assert round(by_key["filter"].expected, 3) == 0.107
    a, b = (0.04 / (2 * math.sqrt(2) * s) for s in (e.CENTRE_SIGMA, e.SURROUND_SIGMA))
    assert (round(a, 4), round(b, 4), round(math.erf(a), 4), round(math.erf(b), 4)) == (0.7071, 0.4419, 0.6827, 0.4680)
    assert round(by_key["grey"].measured, 4) == 0.0075
    assert by_key["stripes"].measured < 1e-12
    assert by_key["wide"].expected == 10 and round(by_key["wide"].measured, 1) == 7.3
