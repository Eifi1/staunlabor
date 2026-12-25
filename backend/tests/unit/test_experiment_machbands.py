"""The stripes nobody drew: the picture's light, one subtraction against a summed
surround, Kingdom's nine filters, the bands both predict, and every figure the page says."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import machbands as checks
from staunlabor.domain.experiments import mach_bands as e

START = e.Picture()
EDGE = e.Picture(ramp=0.0)


def _summed(p: e.Picture, place: float) -> float:
    """The mean light about a place by brute force: a bell curve in strips."""
    n, wide = 20000, 9 * p.reach
    total = weights = 0.0
    for i in range(n):
        d = -wide + (i + 0.5) * 2 * wide / n
        w = math.exp(-d * d / (2 * p.reach**2))
        weights += w
        total += w * e.light_at(p.ramp, place + d)
    return total / weights


@pytest.mark.parametrize("picture", [START, EDGE, e.Picture(0.05, 0.5, 0.04), e.Picture(0.6, 0.1, 0.005)])
def test_the_surround_is_the_bell_weighted_mean_of_the_light(picture):
    for place in (0.2, 0.41, 0.5, 0.52, 0.6, 0.63):
        assert e.mean_about(picture, place) == pytest.approx(_summed(picture, place), abs=2e-4)


def test_the_picture_is_even_left_and_right_of_the_ramp():
    assert [e.light_at(0.2, x) for x in (0, 0.2, 0.39)] == [0.1] * 3
    assert [e.light_at(0.2, x) for x in (0.61, 0.8, 1)] == [0.7] * 3
    assert e.light_at(0.2, 0.5) == pytest.approx(0.4)
    assert [e.light_at(0, x) for x in (0.499, 0.5, 0.501)] == [0.1, pytest.approx(0.4), 0.7]
    assert (e.level_of(0.1), e.level_of(0.7), e.level_of(0), e.level_of(1)) == (89, 218, 0, 255)
    # 129 steps of grey up the ramp.
    assert e.level_of(e.HIGH) - e.level_of(e.LOW) == 129


def test_an_even_area_reads_as_itself():
    for picture in (START, EDGE, e.Picture(0.2, 0.5, 0.04)):
        assert e.reading(picture, 0) == pytest.approx(0.1, abs=1e-9)
        assert e.reading(picture, 1) == pytest.approx(0.7, abs=1e-9)
    # With nothing taken off, the light itself, and no band.
    none = replace(START, share=0.0)
    assert all(e.reading(none, x) == e.light_at(0.2, x) for x in (0.3, 0.45, 0.6))
    assert e.band_subtraction(none) == 0


def test_the_subtraction_is_highest_at_the_ramps_end_and_lowest_at_its_foot():
    for picture in (START, e.Picture(0.05, 0.5, 0.04), e.Picture(0.6, 0.2, 0.02)):
        rows = e.profile(picture)
        top = max(rows, key=lambda row: row[2])
        foot = min(rows, key=lambda row: row[2])
        assert top[0] == pytest.approx(0.5 + picture.ramp / 2, abs=1 / e.PLACES)
        assert foot[0] == pytest.approx(0.5 - picture.ramp / 2, abs=1 / e.PLACES)
        # The two are mirror images.
        assert top[2] - 0.4 == pytest.approx(0.4 - foot[2])


def test_both_calculations_draw_a_band_at_the_start():
    f = e.figures(START, 0.6)
    assert (f.level, e.figures(START, 0.9).level) == (218, 218)
    assert f.light == pytest.approx(0.7)
    assert f.subtraction == pytest.approx(0.715, abs=5e-4)
    assert f.band_subtraction == pytest.approx(0.026, abs=5e-4)
    assert f.band_evened == pytest.approx(0.059, abs=5e-4)


def test_at_a_hard_edge_they_part():
    f = e.figures(EDGE, 0.5)
    assert f.band_subtraction == pytest.approx(0.214, abs=5e-4)
    assert f.band_evened == pytest.approx(0.013, abs=5e-4)
    # The subtraction's band is some eight times the one at the start, the nine filters' about a fifth.
    assert f.band_subtraction / e.band_subtraction(START) == pytest.approx(8.35, abs=0.05)
    assert f.band_evened / e.band_evened(0.2) == pytest.approx(0.21, abs=0.01)


def test_the_chart_rises_to_the_hard_edge_for_one_and_falls_for_the_other():
    rows = e.by_ramp(START)
    assert (rows[0][0], rows[-1][0], len(rows)) == (0, 0.6, 61)
    assert all(a[1] > b[1] for a, b in pairwise(rows))
    best = max(rows, key=lambda row: row[2])
    assert best[0] == pytest.approx(0.14)
    assert best[2] == pytest.approx(0.060, abs=5e-4)
    assert all(a[2] < b[2] for a, b in pairwise(rows[:15]))
    # The lines cross where the ramp is a little under a tenth of the picture wide.
    crossing = next(row[0] for row in rows if row[2] > row[1])
    assert crossing == pytest.approx(0.09)
    # For every setting of the sliders the subtraction is strongest at the hard edge.
    for share in (0.1, 0.5):
        for reach in (0.005, 0.04):
            bands = [e.band_subtraction(e.Picture(w / 100, share, reach)) for w in range(61)]
            assert max(bands) == bands[0]


def test_every_filter_answers_a_hard_edge_alike_and_a_ramp_the_less_the_narrower_it_is():
    assert len(e.WIDTHS) == 9
    assert e.WIDTHS[-1] == pytest.approx(1.79, abs=0.005)
    for width in e.WIDTHS:
        assert e.answer(0.0, width, 0.5 + width) == pytest.approx(math.exp(-0.5))
    assert e.gains(0.0) == pytest.approx([1.0] * 9)
    for ramp in (0.01, 0.2, 0.6):
        weights = e.gains(ramp)
        assert all(a >= b - 1e-12 for a, b in pairwise(weights))
    assert e.gains(0.2)[0] == pytest.approx(1.43, abs=0.005)
    assert e.gains(0.2)[-1] == pytest.approx(0.83, abs=0.005)


def test_the_gains_rest_on_the_greatest_answers():
    for ramp in (0.01, 0.2, 0.6):
        peaks = [max(e.answer(ramp, w, 0.5 + i * w / 2000 + ramp / 2) for i in range(2001)) for w in e.WIDTHS]
        mean = sum(peaks) / 9
        assert e.gains(ramp) == pytest.approx([1.5 / (1 + 0.5 * a / mean) for a in peaks], rel=1e-6)


def test_without_evening_the_nine_filters_draw_the_ramp_nearly_as_it_is():
    plain = (1.0,) * 9
    at_top = e.evened(0.2, plain, 0.6)
    beyond = e.evened(0.2, plain, 0.7)
    even = e.gains(0.2)
    # The even area sags by half a per cent of the rise in a tenth of the picture; evened out the end stands out by 5.
    assert (at_top - beyond) / 0.6 == pytest.approx(0.005, abs=0.001)
    assert (e.evened(0.2, even, 0.6) - e.evened(0.2, even, 0.7)) / 0.6 == pytest.approx(0.054, abs=0.001)


def test_the_curves_stay_on_the_drawing():
    for ramp in (0.0, 0.01, 0.05, 0.2, 0.6):
        for reach in (e.REACH_MIN, e.REACH_MAX):
            for _, _, simple, nine in e.profile(e.Picture(ramp, e.SHARE_MAX, reach)):
                assert -0.21 < simple < 1.01
                assert 0.09 < nine < 0.71


def test_the_staircase_of_greys_as_geier_and_hudak_counted_it():
    assert (e.STAIR_SEEN, e.STAIR_OBSERVERS, e.STAIR_SEEN_AGAINST) == (14, 23, 0)


def test_what_does_not_exist_is_refused():
    for change in ({"ramp": -0.1}, {"ramp": 0.61}, {"share": 0.51}, {"share": -0.1}, {"reach": 0.004}, {"reach": 0.05}):
        with pytest.raises(ValueError):
            replace(START, **change)
    with pytest.raises(ValueError):
        e.figures(START, 1.1)
    with pytest.raises(ValueError):
        e.level_of(1.2)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_checks_say_what_the_page_says():
    by_key = {case.key: case.measured() for case in checks.CASES}
    assert by_key["two_spreads"] == pytest.approx(8.4, abs=0.05)
    assert by_key["hard"] == pytest.approx(50, abs=1e-4)
    assert by_key["filter"] == pytest.approx(0.28, abs=0.005)


def test_a_wide_ramps_overshoot_is_the_short_formula_the_page_gives():
    for reach in (0.01, 0.03):
        for ramp in (3 * reach, 0.2):
            short = 0.3 / 0.7 * reach / (math.sqrt(2 * math.pi) * ramp)
            assert e.band_subtraction(e.Picture(ramp, 0.3, reach)) == pytest.approx(short, rel=0.01)


def test_the_middle_of_the_ramp_reads_as_the_middle_light():
    # Every filter answers naught there, and as much of the surround is darker as lighter.
    for ramp in (0.0, 0.2, 0.6):
        f = e.figures(e.Picture(ramp=ramp), 0.5)
        assert (f.light, f.subtraction, f.evened) == pytest.approx((0.4, 0.4, 0.4))


def test_the_checks_own_steps_give_the_figures_their_texts_name():
    assert pytest.approx(217.8, abs=0.05) == 255 * (1.055 * 0.7 ** (1 / 2.4) - 0.055)
    lacking = (1 - 0.9545) / 2 + (1 - math.exp(-2)) / (2 * math.sqrt(2 * math.pi))
    assert lacking == pytest.approx(0.195, abs=5e-4)
