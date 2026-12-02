"""Moiré: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import moire as m

pytestmark = pytest.mark.unit

MM = 1e-3
EXHIBIT = m.Moire()
#: Sheets across what the page reaches, all with broad bands: turned either
#: way, of two spacings, slid off the middle.
SHEETS = (
    EXHIBIT,
    m.Moire(angle_deg=-7.5, x_m=0.3 * MM, y_m=-0.2 * MM),
    m.Moire(top_period_m=1.05 * MM, angle_deg=0.0),
    m.Moire(top_period_m=1.10 * MM, angle_deg=10.0),
    m.Moire(period_m=0.9 * MM, top_period_m=1.0 * MM, angle_deg=-3.0, x_m=-2 * MM, y_m=1.5 * MM),
)
#: The eye a step back: the light blurred over a millimetre (a Gaussian's σ),
#: some lines but much less than a band, out to four σ.
BLUR_M = 1 * MM
BLUR_REACH = 4


def _gauss_share(lo: float, hi: float, x0: float) -> float:
    """The Gaussian's weight on [lo, hi], centred on ``x0``."""
    s = BLUR_M * math.sqrt(2)
    return 0.5 * (math.erf((hi - x0) / s) - math.erf((lo - x0) / s))


def _row_through(sheets: m.Moire, y: float, x0: float) -> float:
    """Along the row at ``y``, the Gaussian's weight on where light falls
    through a gap of each sheet: each sheet's gaps along the row are
    intervals, the bottom one's at ``(n + ¼)·a₁ … (n + ¾)·a₁``, the top one's
    where its line count ``u₂`` is a whole number and a quarter to three
    quarters, and their overlaps are integrated exactly."""
    lo, hi = x0 - BLUR_REACH * BLUR_M, x0 + BLUR_REACH * BLUR_M
    edge = m.LINE_SHARE / 2
    a1, a2 = sheets.period_m, sheets.top_period_m
    c, s = math.cos(math.radians(sheets.angle_deg)), math.sin(math.radians(sheets.angle_deg))

    def x_at(u: float) -> float:
        return sheets.x_m + (u * a2 - (y - sheets.y_m) * s) / c

    def count(x: float) -> float:
        return ((x - sheets.x_m) * c + (y - sheets.y_m) * s) / a2

    under = [((n + edge) * a1, (n + 1 - edge) * a1) for n in range(math.floor(lo / a1) - 1, math.ceil(hi / a1) + 1)]
    over = [(x_at(n + edge), x_at(n + 1 - edge)) for n in range(math.floor(count(lo)) - 1, math.ceil(count(hi)) + 1)]
    total = 0.0
    for a, b in under:
        for p, q in over:
            left, right = max(a, p, lo), min(b, q, hi)
            if right > left:
                total += _gauss_share(left, right, x0)
    return total


def _lines_blurred(sheets: m.Moire, x0: float, y0: float) -> float:
    """The light through both sheets' lines blurred by the Gaussian: exact
    along each row, rows every 0.02 mm."""
    step = 0.02 * MM
    n = round(BLUR_REACH * BLUR_M / step)
    weights = [math.exp(-((j * step) ** 2) / (2 * BLUR_M**2)) for j in range(-n, n + 1)]
    rows = [_row_through(sheets, y0 + j * step, x0) for j in range(-n, n + 1)]
    inside = _gauss_share(x0 - BLUR_REACH * BLUR_M, x0 + BLUR_REACH * BLUR_M, x0)
    return sum(w * r for w, r in zip(weights, rows, strict=True)) / (sum(weights) * inside)


def _seen_blurred(sheets: m.Moire, x0: float, y0: float) -> float:
    """The formula's light seen from afar blurred by the same Gaussian. It
    changes only along G, so the blur is one along G, every 2 µm."""
    gx, gy = m.gradient(sheets)
    g = math.hypot(gx, gy)
    step = 0.002 * MM
    n = round(BLUR_REACH * BLUR_M / step)
    total = weight = 0.0
    for i in range(-n, n + 1):
        t = i * step
        w = math.exp(-(t * t) / (2 * BLUR_M**2))
        total += w * m.seen(sheets, x0 + t * gx / g, y0 + t * gy / g)
        weight += w
    return total / weight


@pytest.mark.parametrize("sheets", SHEETS)
def test_the_light_seen_from_afar_is_the_light_through_the_lines_blurred_as_an_eye_a_step_back_blurs_it(
    sheets: m.Moire,
):
    # The blur wipes out the lines (at a millimetre's σ a line spacing's
    # wave keeps e^(−2π²) of itself), and what is left of the lines is the
    # formula's light, blurred alike: within a thousandth of the light box's.
    # What is left over is the moirés of higher order, a few 10⁻⁴.
    for x, y in ((0.0, 0.0), (3 * MM, 2 * MM), (-5.7 * MM, 0.4 * MM)):
        assert _lines_blurred(sheets, x, y) == pytest.approx(_seen_blurred(sheets, x, y), abs=1e-3), (x, y)


def test_the_light_through_the_lines_is_one_in_both_gaps_and_none_on_a_line_of_either():
    sheets = m.Moire(angle_deg=0.0)
    assert m.light(sheets, 0.5 * MM, 3 * MM) == 1.0
    assert m.light(sheets, 0.1 * MM, 3 * MM) == 0.0
    # The top sheet slid by half a line: its lines lie on the bottom one's gaps.
    slid = m.Moire(angle_deg=0.0, x_m=0.5 * MM)
    assert m.light(slid, 0.5 * MM, 0.0) == 0.0 and m.light(slid, 0.0, 0.0) == 0.0


def test_parallel_sheets_alike_let_through_the_overlap_of_their_gaps_however_far_one_is_slid():
    for slid in (0.0, 0.1, 0.25, 0.4, 0.5, 0.73, 1.0):
        sheets = m.Moire(angle_deg=0.0, x_m=slid * MM)
        # One line across, finely: the gaps' overlap, half a line less the slide.
        through = sum(m.light(sheets, (k + 0.5) * MM / 4000, 0.0) for k in range(4000)) / 4000
        expected = 0.5 - abs(slid - round(slid))
        assert through == pytest.approx(expected, abs=1e-3), slid
        assert m.seen(sheets, 0.0, 0.0) == pytest.approx(expected, abs=1e-12)
        assert m.seen(sheets, 7.3 * MM, -4 * MM) == pytest.approx(expected, abs=1e-12)
        assert m.spacing_m(sheets) is None and m.dark_bands_m(sheets, 0.022) == []


@pytest.mark.parametrize("sheets", SHEETS)
def test_the_dark_bands_lie_where_the_light_is_none_as_far_apart_as_the_general_formula_says(sheets: m.Moire):
    a1, a2, theta = sheets.period_m, sheets.top_period_m, math.radians(sheets.angle_deg)
    general = a1 * a2 / math.sqrt(a1 * a1 + a2 * a2 - 2 * a1 * a2 * math.cos(theta))
    assert m.spacing_m(sheets) == pytest.approx(general, rel=1e-12)
    gx, gy = m.gradient(sheets)
    g = math.hypot(gx, gy)
    bands = m.dark_bands_m(sheets, 0.022)
    assert bands and all(abs(p) <= 0.022 for p in bands)
    for p in bands:
        # On the band, and along it either way: dark.
        for along in (-15 * MM, 0.0, 9 * MM):
            x = p * gx / g - along * gy / g
            y = p * gy / g + along * gx / g
            assert m.seen(sheets, x, y) == pytest.approx(0.0, abs=1e-9)
    assert [b - a for a, b in itertools.pairwise(bands)] == pytest.approx([general] * (len(bands) - 1))


def test_the_bands_of_sheets_alike_run_at_half_the_turn_from_across_the_lines():
    for deg in (0.5, 1.0, 5.0, 12.0, 20.0, -4.0):
        shown = m.figures(m.Moire(angle_deg=deg))
        assert shown.bands_deg == pytest.approx(90 - abs(deg) / 2, abs=1e-9), deg
        assert shown.spacing_m == pytest.approx(MM / (2 * math.sin(math.radians(abs(deg)) / 2)), rel=1e-12)
    # Parallel sheets of two spacings: the bands run along the lines.
    assert m.figures(m.Moire(top_period_m=1.05 * MM, angle_deg=0.0)).bands_deg == 0.0


def test_the_exhibit_s_bands_are_11_5_mm_apart_at_87_5_degrees_and_run_11_5_times_as_far_as_the_sheet():
    shown = m.figures(EXHIBIT)
    assert round(shown.spacing_m / MM, 1) == 11.5
    assert round(shown.spacing_m / MM, 3) == 11.463
    assert shown.bands_deg == pytest.approx(87.5)
    assert round(shown.speedup, 1) == 11.5 and shown.broad
    # Slid by one line, 1 mm, across its lines: every band one band on, the
    # same bands where they were.
    before = m.dark_bands_m(EXHIBIT, 0.05)
    theta = math.radians(EXHIBIT.angle_deg)
    slid = m.Moire(x_m=MM * math.cos(theta), y_m=MM * math.sin(theta))
    assert m.dark_bands_m(slid, 0.05) == pytest.approx(before, abs=1e-12)
    assert m.shift(slid, 2 * MM, 3 * MM) == pytest.approx(m.shift(EXHIBIT, 2 * MM, 3 * MM) + 1)
    # By a hair, a hundredth of a millimetre: 0.115 mm, against the bands.
    hair = m.Moire(x_m=0.01 * MM * math.cos(theta), y_m=0.01 * MM * math.sin(theta))
    moved = [b - a for a, b in zip(before, m.dark_bands_m(hair, 0.05), strict=False)]
    assert moved == pytest.approx([-0.01 * MM * shown.speedup] * len(moved), rel=1e-9)


def test_a_degree_more_closes_the_bands_from_11_5_to_9_6_mm_and_at_1_degree_they_are_57_3_mm_apart():
    assert round(m.spacing_m(m.Moire(angle_deg=6.0)) / MM, 1) == 9.6
    assert round(m.spacing_m(m.Moire(angle_deg=1.0)) / MM, 1) == 57.3


def test_turned_by_20_degrees_the_bands_are_less_than_three_lines_wide_and_not_broad():
    shown = m.figures(m.Moire(angle_deg=20.0))
    assert round(shown.spacing_m / MM, 1) == 2.9
    assert shown.lines_per_band < m.BROAD == 3.0 and not shown.broad
    # The broad bands end a little past 19°: three lines, 2·asin(1/6).
    edge = math.degrees(2 * math.asin(1 / 6))
    assert m.figures(m.Moire(angle_deg=edge - 1e-6)).broad and not m.figures(m.Moire(angle_deg=edge + 1e-6)).broad


def test_parallel_sheets_of_1_and_1_05_mm_make_bands_21_mm_apart_that_run_20_times_as_far_the_other_way():
    sheets = m.Moire(top_period_m=1.05 * MM, angle_deg=0.0)
    shown = m.figures(sheets)
    assert shown.spacing_m == pytest.approx(21 * MM)
    assert shown.speedup == pytest.approx(20.0)
    # The 21st line of the first meets the 20th of the second: δ whole again.
    assert m.shift(sheets, 21 * MM, 0.0) == pytest.approx(1.0)
    before = m.dark_bands_m(sheets, 0.05)
    after = m.dark_bands_m(m.Moire(top_period_m=1.05 * MM, angle_deg=0.0, x_m=0.01 * MM), 0.05)
    assert [b - a for a, b in zip(before, after, strict=False)] == pytest.approx([-0.2 * MM] * len(before))


def test_1000_and_800_lines_a_metre_beat_into_200_bands_a_metre_5_mm_apart():
    sheets = m.Moire(top_period_m=1.25 * MM, angle_deg=0.0)
    lines_a_metre = (1 / sheets.period_m, 1 / sheets.top_period_m)
    assert lines_a_metre == pytest.approx((1000.0, 800.0))
    assert 1 / m.spacing_m(sheets) == pytest.approx(abs(lines_a_metre[0] - lines_a_metre[1])) == 200.0
    assert m.spacing_m(sheets) == pytest.approx(5 * MM)
    assert m.figures(sheets).broad


def test_two_spacings_turned_by_10_degrees_give_bands_5_279_mm_apart_at_56_4_degrees_to_the_lines():
    shown = m.figures(m.Moire(top_period_m=1.10 * MM, angle_deg=10.0))
    assert round(shown.spacing_m / MM, 3) == 5.279
    assert round(shown.bands_deg, 1) == 56.4


def test_the_nearest_whole_number_takes_a_half_up():
    assert [m.nearest(v) for v in (-1.5, -0.5, -0.49, 0.0, 0.5, 1.5, 2.4999)] == [-1, 0, 0, 0, 1, 2, 2]


def test_the_light_seen_is_half_in_a_pale_band_and_none_in_a_dark_one():
    assert m.seen(EXHIBIT, 0.0, 0.0) == 0.5
    gx, gy = m.gradient(EXHIBIT)
    g = math.hypot(gx, gy)
    p = m.dark_bands_m(EXHIBIT, 0.01)[0]
    assert m.seen(EXHIBIT, p * gx / g, p * gy / g) == pytest.approx(0.0, abs=1e-12)
    assert m.LINE_SHARE == 0.5


def test_the_engine_refuses_what_no_pair_of_sheets_is():
    for bad in (
        {"period_m": 0.05 * MM},
        {"top_period_m": 11 * MM},
        {"angle_deg": 91.0},
        {"angle_deg": -90.5},
        {"x_m": 1.5},
        {"y_m": -2.0},
    ):
        with pytest.raises(ValueError):
            m.Moire(**bad)  # type: ignore[arg-type]


def test_the_five_check_cases_hold_with_the_numbers_their_words_give():
    found = checks.results("moire")
    assert [r.key for r in found] == ["rotated", "parallel", "speedup", "inclined", "beat"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in found}
    assert round(by_key["rotated"].expected, 3) == 11.463
    assert by_key["rotated"].setting == {"period_m": MM, "top_period_m": MM, "angle_deg": 5.0, "x_m": 0.0, "y_m": 0.0}
    # 20 + 1 mm: p²/δp + p.
    assert by_key["parallel"].expected == pytest.approx(21.0)
    assert by_key["speedup"].expected == pytest.approx(-20.0)
    assert round(by_key["inclined"].expected, 3) == 5.279
    assert by_key["beat"].expected == pytest.approx(200.0) and by_key["beat"].derived
    assert not any(by_key[k].derived for k in ("rotated", "parallel", "speedup", "inclined"))
