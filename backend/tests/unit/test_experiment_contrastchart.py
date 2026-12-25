"""The hill everyone sees differently: the chart's stripes and contrast, the angle, the two
hills of Tardif's 96 adults, the mark, and every figure the page says."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import contrastchart as checks
from staunlabor.domain.experiments import contrast_sensitivity as e
from staunlabor.domain.experiments import contrastchart_figures
from tests.unit.written_files import words_of

PAGE = e.Setup()
FAR = replace(PAGE, distance_cm=300.0)

#: What only the page's text names, from Tardif et al. (2021): people and their scatter, adults.
TOP_SD, HEIGHT_SD = 0.82, 135.19
#: The same table, "Campbell-Robson": the height of the top at the first attempt, and its scatter at the third.
FIRST_PEAK, DRAWN_HEIGHT_SD = 550.04, 504.89


def test_every_height_has_one_contrast_from_left_to_right():
    for up, contrast in ((0.0, 1.0), (1 / 3, 0.1), (2 / 3, 0.01), (1.0, 0.001)):
        assert e.contrast_at(up) == pytest.approx(contrast)
        for left in (0.0, 0.5, 0.9):
            row = [e.light_at(left + i / 20000, up) for i in range(2001)]
            low, high = min(row), max(row)
            # Michelson's contrast, as Campbell and Robson define it; the left tenth holds only part of a wave.
            if left:
                assert (high - low) / (high + low) == pytest.approx(contrast, rel=1e-3)
            assert low >= 0.5 - contrast / 2 - 1e-12
            assert high <= 0.5 + contrast / 2 + 1e-12


def test_the_stripes_get_finer_by_six_doublings():
    assert math.log2(e.WAVES[1] / e.WAVES[0]) == 6
    # The distance between two waves is the picture's width over the waves of their place.
    n = 200_000
    light = [e.light_at(i / n, 0.0) - 0.5 for i in range(n + 1)]
    ups = [i / n for i in range(1, n) if light[i - 1] < 0 <= light[i]]
    for a, b in pairwise(ups[3:]):
        middle = 2 * 64 ** ((a + b) / 2)
        assert (b - a) * middle == pytest.approx(1, abs=0.02)
    # Thirty in the whole picture: (128 − 2)/ln 64.
    assert 126 / math.log(64) == pytest.approx(30.3, abs=0.05)
    assert len(ups) == 30


def test_the_greys_are_the_screens():
    assert e.level_at(0.0, 0.5) == pytest.approx(187.5, abs=0.05)
    levels = [e.level_at(i / 5000, 0.0) for i in range(5001)]
    assert min(levels) >= 0
    assert max(levels) <= 255
    # One step of grey about the middle is a contrast of 0.6 %: anything fainter needs the dots.
    step = ((189 / 255 + 0.055) / 1.055) ** 2.4 - ((188 / 255 + 0.055) / 1.055) ** 2.4
    assert step == pytest.approx(0.006, abs=5e-5)
    assert step / (2 * 0.5) == pytest.approx(0.006, abs=5e-5)


def test_twice_as_far_is_twice_as_many_waves_to_a_degree():
    near, far = e.waves_per_degree(PAGE, 0.3), e.waves_per_degree(replace(PAGE, distance_cm=120.0), 0.3)
    assert far == pytest.approx(2 * near)
    wide = replace(PAGE, distance_cm=120.0, width_cm=32.0)
    assert e.waves_per_degree(wide, 0.3) == pytest.approx(near)
    assert e.waves_per_degree(PAGE, 0.0) == pytest.approx(0.13, abs=0.005)
    assert e.waves_per_degree(PAGE, 1.0) == pytest.approx(8.4, abs=0.05)
    for across in (0.0, 0.41, 1.0):
        assert e.place_of(PAGE, e.waves_per_degree(PAGE, across)) == pytest.approx(across, abs=1e-12)


def test_the_two_hills_are_the_papers():
    measured, drawn = e.CURVES["measured"], e.CURVES["drawn"]
    assert (measured.peak, measured.per_deg, measured.octaves, measured.cut) == (294.33, 3.62, 5.13, 0.90)
    assert (drawn.peak, drawn.per_deg, drawn.octaves, drawn.cut) == (722.51, 2.96, 3.19, 1.01)
    for who, curve in e.CURVES.items():
        assert e.sensitivity(who, curve.per_deg) == pytest.approx(curve.peak)
        # β is the width at a tenth of the height, not at half, with the equation as printed.
        assert e.sensitivity(who, curve.per_deg * 2 ** (curve.octaves / 2)) == pytest.approx(curve.peak / 10)
        assert e.sensitivity(who, 0.01) == pytest.approx(curve.peak / 10**curve.cut)
        rates = [0.05 * 1.1**i for i in range(80)]
        heights = [e.sensitivity(who, f) for f in rates]
        top = heights.index(max(heights))
        assert all(a <= b for a, b in pairwise(heights[: top + 1]))
        assert all(a > b for a, b in pairwise(heights[top:]))


def test_the_page_says_how_the_two_differ():
    drawn, measured = (lambda f: e.sensitivity("drawn", f)), (lambda f: e.sensitivity("measured", f))
    assert 1 / measured(3.62) == pytest.approx(0.0034, abs=5e-5)
    assert drawn(2.96) / measured(3.62) == pytest.approx(2.5, abs=0.05)
    assert f"{FIRST_PEAK / e.CURVES['measured'].peak:.1f}" == "1.9"
    # Higher for coarse and middling stripes, lower for fine ones, from 6.5 waves a degree on.
    assert all(drawn(f) > measured(f) for f in (0.1, 0.5, 1.2, 2, 3, 4, 6.4))
    assert all(drawn(f) < measured(f) for f in (6.6, 8, 12, 19))
    # The finest: 59 waves a degree as measured, 19 as drawn; with a further log 2 in the equation, some 590.
    figures = contrastchart_figures(PAGE)
    degree = 600 * math.radians(1)
    assert degree / figures.measured.finest_mm == pytest.approx(59.1, abs=0.05)
    assert degree / figures.drawn.finest_mm == pytest.approx(19.2, abs=0.05)
    assert 3.62 * 2 ** (5.13 / 2 * math.sqrt(math.log10(294.33) / math.log10(2))) == pytest.approx(590, abs=5)
    for who in e.CURVES:
        finest = degree / getattr(figures, who).finest_mm
        assert e.sensitivity(who, finest) == pytest.approx(1)


def test_people_scatter_as_the_page_says():
    assert pytest.approx(2.8) == 3.62 - TOP_SD
    assert pytest.approx(4.4, abs=0.05) == 3.62 + TOP_SD
    assert round(294.33 - HEIGHT_SD, -1) == 160
    assert round(294.33 + HEIGHT_SD, -1) == 430


def test_the_words_say_which_attempt_the_drawn_numbers_are_from():
    words = words_of("en")["experiments"]["contrastchart"]
    assert "1.9 times as high as it was measured one by one at their first attempt" in words["sweet"]["twist"]
    assert "2.5 times at their third" in words["sweet"]["twist"]
    assert "at the third attempt, it is 2.96, 723 and 3.19" in words["model"]["numbers"]
    assert f"by {DRAWN_HEIGHT_SD:.0f}." in words["model"]["numbers"]


def test_the_page_puts_the_numbers_into_plain_words():
    # A degree is about a centimetre from 60 cm; three to four pairs in it are some 3 mm wide.
    assert 60 * math.radians(1) == pytest.approx(1.05, abs=0.005)
    assert 10 / 4 < contrastchart_figures(PAGE).measured.peak_mm < 10 / 3
    # The flat left side: an eighth of the measured top, a tenth of the drawn one.
    assert pytest.approx(8, abs=0.1) == 10**0.90
    assert pytest.approx(10, abs=0.3) == 10**1.01
    # Campbell and Robson's two lights, cd/m² (their figure 4): ten thousand times less.
    assert pytest.approx(10_000) == 500 / 0.05


def test_the_hill_wanders_to_the_left_as_one_steps_back():
    near, far = contrastchart_figures(PAGE), contrastchart_figures(FAR)
    assert near.measured.place == pytest.approx(0.80, abs=0.005)
    assert far.measured.place == pytest.approx(0.41, abs=0.005)
    assert near.drawn.place == pytest.approx(0.75, abs=0.005)
    assert near.measured.peak_mm == pytest.approx(2.9, abs=0.05)
    assert far.measured.peak_mm == pytest.approx(14.5, abs=0.05)
    assert near.measured.finest_mm == pytest.approx(0.18, abs=0.005)
    assert far.measured.finest_mm == pytest.approx(0.89, abs=0.005)
    # Every doubling of the distance takes the hill a sixth of the picture along.
    doubled = contrastchart_figures(replace(PAGE, distance_cm=120.0))
    assert near.measured.place - doubled.measured.place == pytest.approx(1 / 6)
    # At the sliders' ends the top is off the picture, on either side.
    assert contrastchart_figures(e.Setup(20.0, 60.0)).measured.place > 1
    assert contrastchart_figures(e.Setup(600.0, 5.0)).measured.place < 0


def test_the_mark_reads_stripes_and_contrast():
    f = contrastchart_figures(PAGE)
    assert f.per_deg == pytest.approx(1.05, abs=0.005)
    assert f.contrast == pytest.approx(0.0316, abs=5e-5)
    assert f.sensitivity == pytest.approx(31.6, abs=0.05)
    assert f.average == pytest.approx(96, abs=0.05)
    assert f.sensitivity * f.contrast == pytest.approx(1)


def test_the_outline_is_the_hill_and_stays_on_the_picture():
    for who in e.CURVES:
        for setup in (PAGE, FAR, e.Setup(20.0, 60.0), e.Setup(600.0, 5.0)):
            points = e.outline(setup, who)
            assert points[0][0] == 0
            assert all(0 <= up < 0.96 for _, up in points)
            assert all(b[0] - a[0] == pytest.approx(1 / 240) for a, b in pairwise(points))
            place = min(max(getattr(contrastchart_figures(setup), who).place, 0), 1)
            top = 10 ** (3 * max(up for _, up in points))
            assert top == pytest.approx(e.sensitivity(who, e.waves_per_degree(setup, place)), rel=1e-3)
    # Where the finest are too fine the hill ends within the picture.
    assert e.outline(e.Setup(600.0, 5.0), "drawn")[-1][0] < 1


def test_the_chart_runs_over_eight_doublings():
    rows = e.both_hills()
    assert (rows[0][0], rows[-1][0], len(rows)) == (0.25, 64.0, 81)
    for f, drawn, measured in rows[::9]:
        assert (drawn, measured) == (e.sensitivity("drawn", f), e.sensitivity("measured", f))


def test_what_does_not_exist_is_refused():
    changes = [{"distance_cm": 19.0}, {"distance_cm": 601.0}, {"width_cm": 4.0}, {"width_cm": 61.0}]
    changes += [{"across": -0.1}, {"across": 1.1}, {"up": -0.1}, {"up": 1.1}, {"up": math.nan}]
    for change in changes:
        with pytest.raises(ValueError):
            replace(PAGE, **change)
    with pytest.raises(ValueError):
        e.outline(PAGE, "guessed")


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_checks_say_what_the_page_says():
    by_key = {case.key: case for case in checks.CASES}
    assert by_key["finest"].expected() == pytest.approx(0.175, abs=5e-4)
    assert by_key["foot"].measured() == pytest.approx(37.05, abs=0.005)
    assert by_key["tenth"].measured() == pytest.approx(29.4, abs=0.05)
    assert by_key["tenth"].setting["across"] == pytest.approx(0.892, abs=5e-4)
    assert pytest.approx(21.4, abs=0.05) == 3.62 * 2 ** (5.13 / 2)
    assert by_key["peak"].setting["across"] == pytest.approx(e.figures(PAGE).measured.place, abs=5e-4)
