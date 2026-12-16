"""The sparkling grid: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math
from collections.abc import Callable

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import hermann_grid as e

pytestmark = pytest.mark.unit

PAGE = e.Grid()


def _kernel(r2: float, eccentricity_deg: float) -> float:
    """The difference of the two normalised Gaussians, ``e^{−r²/2σ²}/(2πσ²)``."""
    total = 0.0
    for sign, s in zip((1, -1), e.spreads(eccentricity_deg), strict=True):
        total += sign * math.exp(-r2 / (2 * s * s)) / (2 * math.pi * s * s)
    return total


def _white_by_sum(grid: e.Grid, x: float, y: float, step: float, reach: float) -> float:
    """The filtered picture by brute force: the kernel summed at the middles of
    cells ``step`` wide over every white cell within ``reach``, the cells' edges
    on the lines' edges (``step`` divides the half width and the period); no
    error function anywhere."""
    p, half = e.period(grid), grid.line_deg / 2
    n = round(reach / step)
    total = 0.0
    for i in range(-n, n):
        u = x + (i + 0.5) * step
        on_up = abs(u - p * round(u / p)) < half
        for j in range(-n, n):
            v = y + (j + 0.5) * step
            if on_up or abs(v - p * round(v / p)) < half:
                total += _kernel((u - x) ** 2 + (v - y) ** 2, grid.eccentricity_deg)
    return total * step * step


def _darkening(**grid: float | bool) -> float:
    return e.figures(e.Grid(**grid)).darkening  # type: ignore[arg-type]


def test_the_error_function_s_series_meets_the_standard_library_s_to_the_last_digits():
    for k in range(-700, 701):
        x = k / 100
        assert e.erf(x) == pytest.approx(math.erf(x), abs=2e-15)
    assert e.erf(e.REACH) == 1.0 and e.erf(-e.REACH) == -1.0 and e.erf(0.0) == 0.0
    assert math.erfc(e.REACH) < 2.2e-17


def test_the_field_grows_from_spillmann_s_fovea_to_his_figures_further_out():
    assert e.centre_deg(0.0) * 60 == pytest.approx(4.5, abs=1e-12)
    assert e.centre_deg(15.0) == pytest.approx(1.7, abs=1e-12)
    assert e.centre_deg(60.0) == pytest.approx(3.4, abs=1e-12)
    assert e.centre_deg(2.0) * 60 == pytest.approx(17.5, abs=1e-12)
    assert e.centre_deg(20.0) == pytest.approx(1.7 + 1.7 * 5 / 45, abs=1e-12)
    centre, surround = e.spreads(2.0)
    assert surround / centre == 4.0
    # The centre's edge is where the difference of Gaussians changes sign.
    radius = e.centre_deg(2.0) / 2
    assert abs(_kernel(radius * radius, 2.0)) < 1e-12 * _kernel(0.0, 2.0)
    assert _kernel((0.99 * radius) ** 2, 2.0) > 0 > _kernel((1.01 * radius) ** 2, 2.0)
    assert round(e.CENTRE_PER_SIGMA, 3) == 4.864 and round(e.CENTRE_PER_SIGMA, 2) == 4.86
    # The page's words: the discs 1.6 lines across on lines a quarter of white,
    # the waves 8 % of a period, the raster 128 cells a side.
    assert (e.DISC_RATIO, e.DISC_LINES, e.WAVE, e.RASTER) == (1.6, 0.25, 0.08, 128)
    with pytest.raises(ValueError, match="beyond 60"):
        e.centre_deg(61.0)


def test_the_closed_form_is_the_difference_of_gaussians_summed_cell_by_cell():
    # At the crossing, on the line, at the square's corner and inside it: the
    # sums at two cell sizes, their error falling as the square (the integrand
    # is smooth on every cell): Richardson's (4·fine − coarse)/3.
    for x, y in ((0.0, 0.0), (0.0, 0.9), (0.15, 0.15), (0.6, 0.45)):
        coarse = _white_by_sum(PAGE, x, y, 0.03, 2.4)
        fine = _white_by_sum(PAGE, x, y, 0.015, 2.4)
        assert (4 * fine - coarse) / 3 == pytest.approx(e.plain(PAGE, x, y), abs=2e-5)


def test_an_even_patch_gives_naught_and_the_crossing_one_looks_at_stays_clear_on_wide_lines():
    big = e.Grid(square_deg=4.0, line_deg=0.3, eccentricity_deg=2.0)
    assert e.filtered(big, e.period(big) / 2, e.period(big) / 2) == 0.0
    gaze = e.figures(e.Grid(square_deg=1.5, line_deg=1.0, eccentricity_deg=0.0))
    assert abs(gaze.line) < 1e-14 and abs(gaze.crossing) < 1e-14


def test_a_lone_crossing_is_darker_than_its_line_by_the_product_worked_by_hand():
    lone = e.Grid(square_deg=4.0, line_deg=0.3, eccentricity_deg=2.0)
    centre, surround = e.spreads(2.0)
    b_c, b_s = (math.erf(0.3 / (2 * math.sqrt(2) * s)) for s in (centre, surround))
    shown = e.figures(lone)
    assert shown.line == pytest.approx(b_c - b_s, abs=1e-14)
    assert shown.crossing == pytest.approx((1 - b_s) ** 2 - (1 - b_c) ** 2, abs=1e-14)
    assert shown.darkening == pytest.approx((b_c - b_s) * (b_c + b_s - 1), abs=1e-14)
    assert (round(b_c, 4), round(b_s, 4)) == (0.9876, 0.4683) and round(b_c + b_s - 1, 3) == 0.456
    assert (round(shown.line, 3), round(shown.darkening, 3)) == (0.519, 0.237)
    # Four arms against two: the surround's share on the white grows by a
    # quarter, the centre's by hardly a hundredth.
    assert (2 * b_c - b_c**2) - b_c < 0.02 < 0.2 < (2 * b_s - b_s**2) - b_s


def test_the_page_s_grid_and_its_figures():
    shown = e.figures(PAGE)
    assert round(shown.centre_deg * 60, 1) == 17.5
    assert (round(shown.line, 3), round(shown.crossing, 3), round(shown.darkening, 3)) == (0.518, 0.283, 0.236)
    gaze = e.figures(e.Grid(eccentricity_deg=0.0))
    assert round(gaze.darkening, 3) == 0.015


def test_the_darkening_peaks_where_the_centre_matches_the_line_and_turns_round_further_out():
    eccentricities, darkenings = e.eccentricity_path(PAGE)
    assert len(eccentricities) == e.ECCENTRICITY_STEPS + 1 and eccentricities[-1] == e.ECCENTRICITY_MAX
    most = max(range(len(darkenings)), key=lambda k: darkenings[k])
    assert (eccentricities[most], round(darkenings[most], 3)) == (1.5, 0.245)
    assert darkenings[0] == pytest.approx(e.figures(e.Grid(eccentricity_deg=0.0)).darkening, abs=1e-15)
    lo, hi = 4.0, 4.5
    for _ in range(40):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if _darkening(eccentricity_deg=mid) > 0 else (lo, mid)
    assert round(lo, 2) == 4.25
    assert round(e.centre_deg(lo), 2) == 0.54 and round(e.centre_deg(lo) / PAGE.line_deg, 1) == 1.8
    least = min(range(len(darkenings)), key=lambda k: darkenings[k])
    assert (eccentricities[least], round(darkenings[least], 3)) == (10.0, -0.246)


def test_a_lone_crossing_darkens_most_for_a_line_1_2_times_the_centre():
    def best(eccentricity: float, lo: float, hi: float) -> float:
        golden = (math.sqrt(5) - 1) / 2
        for _ in range(60):
            a, b = hi - golden * (hi - lo), lo + golden * (hi - lo)
            darker_a = _darkening(square_deg=4.0, line_deg=a, eccentricity_deg=eccentricity)
            if darker_a > _darkening(square_deg=4.0, line_deg=b, eccentricity_deg=eccentricity):
                hi = b
            else:
                lo = a
        return (lo + hi) / 2

    fovea = best(0.0, 0.05, 0.3)
    assert round(fovea * 60, 1) == 5.4
    assert round(fovea / e.centre_deg(0.0), 2) == 1.20
    # The ratio is the filter's own: the same 2° out.
    assert best(2.0, 0.1, 1.0) / e.centre_deg(2.0) == pytest.approx(fovea / e.centre_deg(0.0), abs=1e-6)


def test_the_raster_covers_straight_lines_exactly_and_filters_as_the_closed_form_to_a_thousandth():
    cells = e.raster(PAGE)
    h = e.period(PAGE) / e.RASTER
    area = sum(sum(row) for row in cells) * h * h
    assert area == pytest.approx(2 * e.period(PAGE) * PAGE.line_deg - PAGE.line_deg**2, abs=1e-12)
    p = e.period(PAGE)
    for x, y in ((0.0, 0.0), (0.0, p / 2), (0.4, 0.0), (0.6, 0.5)):
        assert e.rastered(PAGE, cells, x, y) == pytest.approx(e.plain(PAGE, x, y), abs=1e-3)
    # A Gaussian laid on the raster, wrapped round the period, puts all of itself on it.
    for sigma in e.spreads(0.0) + e.spreads(20.0):
        assert sum(e.weights(p, 0.3, sigma)) == pytest.approx(1.0, abs=1e-14)


def test_wavy_lines_keep_the_filter_s_spots_within_a_hundredth():
    wavy = e.figures(e.Grid(wavy=True))
    assert round(wavy.darkening, 3) == 0.237
    assert wavy.darkening / e.figures(PAGE).darkening == pytest.approx(1.0, abs=0.01)
    cells = e.raster(PAGE)
    straight = e.rastered(PAGE, cells, 0.0, e.period(PAGE) / 2) - e.rastered(PAGE, cells, 0.0, 0.0)
    assert wavy.darkening / straight == pytest.approx(1.0, abs=0.01)
    # The waves leave the crossings where they were: the lines' middles pass through them.
    p, a = e.period(PAGE), e.amplitude(e.Grid(wavy=True))
    assert a == pytest.approx(0.08 * p) and abs(a * math.sin(2 * math.pi)) < 1e-15


def test_white_discs_read_brighter_than_their_grey_lines_no_dark_dot():
    discs = e.figures(e.Grid(discs=True))
    assert (round(discs.line, 3), round(discs.crossing, 3), round(discs.darkening, 3)) == (0.127, 0.524, -0.396)
    eccentricities, darkenings = e.eccentricity_path(e.Grid(discs=True))
    assert all(d < 0 for x, d in zip(eccentricities, darkenings, strict=True) if x >= 1.0)
    for eccentricity in (1.0, 2.0, 8.0, 20.0):
        assert _darkening(discs=True, wavy=True, eccentricity_deg=eccentricity) < 0


def test_the_picture_and_the_profile():
    shown = e.picture(PAGE)
    assert len(shown) == len(shown[0]) == e.PICTURE
    # One period of a filter of null sum: its mean is naught; and the grid's mirrors.
    assert abs(sum(sum(row) for row in shown)) / e.PICTURE**2 < 1e-15
    assert all(shown[b][a] == shown[a][b] for a in range(e.PICTURE) for b in range(e.PICTURE))
    assert all(
        shown[b][a] == pytest.approx(shown[b][e.PICTURE - 1 - a], abs=1e-15)
        for a in range(e.PICTURE)
        for b in range(e.PICTURE)
    )
    xs, values = e.profile(PAGE)
    assert len(xs) == e.PROFILE and xs[0] == -e.period(PAGE) and xs[-1] == pytest.approx(e.period(PAGE))
    figures = e.figures(PAGE)
    middle = (e.PROFILE - 1) // 2
    for at in (0, middle, e.PROFILE - 1):
        assert values[at] == pytest.approx(figures.crossing, abs=1e-14) == min(values)
    for at in (middle // 2, 3 * middle // 2):
        assert values[at] == pytest.approx(figures.line, abs=1e-14) == max(values)
    wavy = e.Grid(wavy=True)
    raster_picture = e.picture(wavy)
    assert abs(sum(sum(row) for row in raster_picture)) / e.PICTURE**2 < 1e-12
    _, wavy_values = e.profile(wavy)
    assert wavy_values[middle] == pytest.approx(e.figures(wavy).crossing, abs=1e-14)


@pytest.mark.parametrize(
    ("make", "words"),
    [
        (lambda: e.Grid(square_deg=0.4), "0.5° to 4°"),
        (lambda: e.Grid(square_deg=4.5), "0.5° to 4°"),
        (lambda: e.Grid(line_deg=0.01), "0.05° to 1°"),
        (lambda: e.Grid(line_deg=1.2), "0.05° to 1°"),
        (lambda: e.Grid(square_deg=0.6, line_deg=0.8), "no wider than a square"),
        (lambda: e.Grid(eccentricity_deg=-1.0), "0° to 20°"),
        (lambda: e.Grid(eccentricity_deg=25.0), "0° to 20°"),
    ],
)
def test_the_engine_refuses_what_is_no_such_grid(make: Callable[[], object], words: str):
    with pytest.raises(ValueError, match=words):
        make()


def test_its_checks_hold():
    for result in checks.results("hermann"):
        assert result.deviation <= result.tolerance, result.key


def test_the_checks_words_numbers():
    by_key = {r.key: r for r in checks.results("hermann")}
    assert by_key["gaze"].measured < 1e-14
    # The black 0.5° from the crossing's middle: 8 surround spreads at the fovea.
    assert round(0.5 / e.spreads(0.0)[1], 1) == 8.1 and round(e.spreads(0.0)[1], 3) == 0.062
    assert round(by_key["line"].expected, 3) == 0.519
    centre, surround = e.spreads(2.0)
    args = [0.3 / (2 * math.sqrt(2) * s) for s in (centre, surround)]
    assert [round(a, 4) for a in args] == [1.7689, 0.4422]
    assert (round(centre, 4), round(surround, 4)) == (0.06, 0.2399)
    assert round(by_key["crossing"].expected, 3) == 0.237
    assert by_key["fovea"].expected == 4.5 and round(by_key["fovea"].measured, 2) == 5.42
    assert round(by_key["wavy"].measured, 3) == 1.006
