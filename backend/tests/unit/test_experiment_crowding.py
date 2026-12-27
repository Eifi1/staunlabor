"""The engine of the letter lost among its neighbours against the figures its page states.

Every figure in the page's sentences is asserted here: the start (8° from the cross, letters of 1°, neighbours 2.5° off)
crowded in line and free with the neighbours above and below, 4° and 2.2° needed; free again from 5° on inwards; the letter alone
large enough out to 22°; five letters at one look at a half, nine at 0.24, for any size of print; the visitor's test from
0.16 to 0.79 of the way to the cross, its letters large enough from 1° on; the factor's twofold spread and the 12 % the rule leaves out at 2°.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import crowding as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crowding_figures, crowding_span, crowding_trial_ratio, peripheral_vision
from staunlabor.domain.experiments import visual_crowding as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
UPRIGHT = replace(PAGE, neighbours="across")


def test_the_page_starts_with_a_letter_that_is_read_alone_and_lost_among_its_neighbours():
    assert (PAGE.angle_deg, PAGE.spacing_deg, PAGE.letter_deg, PAGE.neighbours, PAGE.factor) == (8, 2.5, 1, "line", 0.5)
    f = crowding_figures(PAGE)
    assert PAGE.letter_deg > f.least_deg and not f.free
    assert (f.needed_deg, f.line_deg) == (4.0, 4.0)
    assert f.across_deg == pytest.approx(2.2)
    assert f.ratio == pytest.approx(0.3125)


def test_the_same_neighbours_above_and_below_leave_it_free():
    f = crowding_figures(UPRIGHT)
    assert f.free and f.needed_deg == pytest.approx(2.2)
    assert f.free_to_deg == pytest.approx(9.09, abs=0.005)


def test_the_gaze_at_five_degrees_frees_it_and_at_five_point_one_does_not():
    assert crowding_figures(PAGE).free_to_deg == 5.0
    assert crowding_figures(replace(PAGE, angle_deg=5.0)).free
    assert not crowding_figures(replace(PAGE, angle_deg=5.1)).free


def test_the_rule_is_followed_to_ten_degrees_only():
    wide = engine.Setup(angle_deg=8.0, spacing_deg=6.0, factor=0.2)
    assert crowding_figures(wide).free_to_deg == 10.0


def test_larger_letters_do_not_help_and_more_space_does():
    for height in (0.5, 1.0, 1.5):
        assert not crowding_figures(replace(PAGE, letter_deg=height)).free
    assert crowding_figures(replace(PAGE, spacing_deg=4.0)).free


def test_size_alone_would_let_the_letter_stand_22_degrees_out():
    f = crowding_figures(PAGE)
    assert f.size_to_deg == pytest.approx(22.0)
    assert peripheral_vision.threshold_arcmin(f.size_to_deg) == pytest.approx(60.0)
    # At 8° a letter needs 25′, 0.42°.
    assert 60 * f.least_deg == pytest.approx(25.0) and round(f.least_deg, 2) == 0.42
    # More than four times as far as among its neighbours.
    assert 4 < f.size_to_deg / f.free_to_deg < 5


def test_every_letter_of_the_page_is_large_enough_alone():
    # 0.5°, the lowest, are 30′, the threshold at 10°, the furthest.
    far = engine.Setup(angle_deg=10.0, spacing_deg=6.0, letter_deg=0.5)
    assert crowding_figures(far).least_deg == pytest.approx(0.5)
    assert crowding_figures(far).size_to_deg == pytest.approx(10.0)
    # A letter of 1.5° would do out to 34°, but the line is known to be straight to 30° only.
    assert crowding_figures(replace(PAGE, letter_deg=1.5)).size_to_deg == 30.0


def test_a_look_takes_in_five_letters_at_a_half_and_nine_at_the_fifty_people_s_value():
    assert [crowding_span(b) for b in (0.5, engine.SURVEY, 0.2, 0.25, 0.7, 0.34)] == [5, 9, 11, 9, 3, 5]


@pytest.mark.parametrize("factor", [0.2, 0.24, 0.3, 0.5, 0.7])
def test_the_span_is_what_counting_letters_in_a_row_of_any_size_gives(factor):
    for spacing in (0.3, 1.0, 4.0):
        free = [k for k in range(-20, 21) if spacing >= factor * abs(k) * spacing - 1e-9]
        assert len(free) == crowding_span(factor)


def test_the_test_s_spacings_go_from_016_to_079_of_the_way_to_the_cross():
    assert [round(crowding_trial_ratio(k), 2) for k in range(-5, 3)] == [0.16, 0.20, 0.25, 0.32, 0.40, 0.50, 0.63, 0.79]
    # A letter as wide as 1.09 times its height, Arial's O, stays clear of its neighbour at the narrowest.
    assert crowding_trial_ratio(-5) > 1.09 * engine.TEST_LETTER


def test_a_row_of_thirteen_holds_what_the_narrowest_own_result_frees():
    assert crowding_span(crowding_trial_ratio(-5)) == 13 and crowding_span(crowding_trial_ratio(2)) == 3


def test_the_test_s_letters_are_large_enough_from_one_degree_on():
    assert peripheral_vision.threshold_arcmin(1.0) < 60 * engine.TEST_LETTER * 1.0
    assert peripheral_vision.threshold_arcmin(0.8) > 60 * engine.TEST_LETTER * 0.8


def test_a_mean_of_steps_is_the_geometric_mean_of_the_ratios():
    steps = [-2, -1, -2, -1]
    mean = crowding_trial_ratio(sum(steps) / 4)
    assert mean == pytest.approx(math.prod(crowding_trial_ratio(k) for k in steps) ** 0.25)
    assert round(mean, 2) == 0.35


def test_the_constant_left_out_costs_12_percent_at_two_degrees():
    # Kurzawski et al.: "at 2 deg or beyond, the fractional error … will be at most 0.24/2 = 12%".
    assert 0.24 / engine.ANGLES_DEG[0] == pytest.approx(0.12)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"neighbours": "round"}, "in line or across"),
        ({"angle_deg": 1.9}, "2 to 10 degrees"),
        ({"angle_deg": math.nan}, "2 to 10 degrees"),
        ({"spacing_deg": 6.1}, "0.7 to 6"),
        ({"letter_deg": 0.4}, "0.5 to 1.5"),
        ({"factor": 0.8}, "0.2 to 0.7"),
        ({"spacing_deg": 1.1}, "would touch"),
        ({"angle_deg": 3.0}, "reach the cross"),
    ],
)
def test_it_refuses_what_the_page_cannot_show(change, message):
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_a_factor_or_a_step_out_of_bounds_is_refused():
    with pytest.raises(ValueError, match=r"0\.1 to 1"):
        crowding_span(0.05)
    with pytest.raises(ValueError, match="-5 to 2"):
        crowding_trial_ratio(3)


def test_every_tenth_of_a_degree_that_should_do_does():
    for tenths in range(5, 16):
        replace(PAGE, letter_deg=tenths / 10, spacing_deg=(tenths + 2) / 10)
    for tenths in range(20, 101):
        angle = tenths / 10
        most = math.floor(8 * tenths / 10 + 1e-9) / 10
        replace(PAGE, angle_deg=angle, spacing_deg=min(6.0, most), letter_deg=0.5)


def test_the_checks_agree_with_their_sources():
    for case in results("crowding"):
        assert case.deviation <= case.tolerance, case.key
    assert [case.key for case in checks.CASES] == ["half", "across", "size", "alone", "gaze", "word"]


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "roughly half the eccentricity" in said["half"] and "1970" in said["half"]
    assert "0.55 tangential:radial" in said["across"]
    # The fifty people's, Bouma's own and the mean of five studies, all three corrected to Bouma's experiment.
    assert "b′ is 0.24 for this study, 0.35 for Bouma (1970), and 0.30 for the geometric mean" in said["word"]
    assert "five representative modern studies, including this one" in said["word"]
    assert "25 choice alternatives, 75% threshold criterion, and linearly symmetric flanker placement" in said["word"]
    assert engine.SURVEY == 0.24 and crowding_span(0.30) == 7
    assert "approximately twofold across observers" in said["word"]
    assert "9 for ‘uncrowded’" in said["word"] and len("uncrowded") == 9
