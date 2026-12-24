"""The engine of sharp seeing beside the gaze against what its page states.

Every figure in the page's catalogue sentences is asserted here: 5′ straight ahead and 2.5′ a degree, double at 2°
and six times at 10°; Anstis's 0.20° at 5° for the model's 0.29°; the page of 63 letters, 3 mm at 40 cm: 25.8′,
8.3° or 5.8 cm, 25 readable, 9 with their neighbours counted (4.9°, 3.4 cm); the thumb's 14 mm, half a per cent of
the page, and 67 % at its edge; the growing page's 42 letters, 18 of them left; the medians of 2026, 12 % off at
most, then 38 and 48 %, and two thirds more in their worst direction; the cones; the trial's step; the refusals; the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fovea_figures
from staunlabor.domain.experiments import peripheral_vision as pv

pytestmark = pytest.mark.unit

PAGE = pv.Setup()


def _anstis(angle: float) -> float:
    """Anstis's regression line, 0.046° a degree less 0.031°, in arc minutes."""
    return 60 * (0.046 * angle - 0.031)


def _height(log_mar: float) -> float:
    """A letter of an acuity in logMAR: five gaps of ``10^logMAR`` arc minutes."""
    return 5 * 10**log_mar


def test_a_letter_needs_five_arc_minutes_ahead_and_half_as_much_more_for_each_degree():
    assert pv.threshold_arcmin(0) == 5
    assert pv.threshold_arcmin(1) - pv.threshold_arcmin(0) == 2.5
    assert pv.threshold_arcmin(2) == 10 and pv.acuity(2) == 0.5
    assert pv.threshold_arcmin(10) == 6 * pv.threshold_arcmin(0)
    assert pv.acuity(4) == pytest.approx(1 / 3) and pv.acuity(6) == 0.25
    assert f"{100 * pv.acuity(1):.0f}" == "67"
    for angle in (0, 1, 7.3, 30):
        assert pv.acuity(angle) * pv.threshold_arcmin(angle) == pytest.approx(5)


def test_anstis_s_own_line_lies_under_the_model_near_the_gaze_and_meets_it_far_out():
    assert f"{pv.threshold_arcmin(5) / 60:.2f}" == "0.29" and f"{_anstis(5) / 60:.2f}" == "0.20"
    # His slope of 0.046° a degree is his "about 2.5 min".
    assert 60 * pv.ANSTIS[0] == pytest.approx(2.76)
    assert _anstis(30) / pv.threshold_arcmin(30) == pytest.approx(1, abs=0.02)
    # Without a foveal value it falls to naught before the gaze.
    assert _anstis(0) < 0


def test_the_chart_draws_anstis_s_line_from_4_to_30_degrees_and_the_six_medians():
    assert ((4, pytest.approx(_anstis(4))), (30, pytest.approx(_anstis(30)))) == pv.ANSTIS_LINE
    drawn = tuple((angle, pytest.approx(_height(log_mar))) for angle, log_mar in pv.MEASURED)
    assert drawn == pv.MEASURED_ARCMIN and len(drawn) == 6


def test_of_63_letters_25_are_large_enough_and_9_stand_free_enough():
    alone, close = fovea_figures(PAGE), fovea_figures(pv.Setup(limit="both"))
    assert (PAGE.letter_mm, PAGE.spacing_mm, PAGE.distance_cm) == (3, 20, 40)
    assert (alone.read, alone.total, close.read) == (25, 63, 9)
    assert f"{alone.letter_arcmin:.1f}" == "25.8"
    assert alone.size_deg is not None and alone.size_mm is not None
    assert f"{alone.size_deg:.1f}" == "8.3" and f"{alone.size_mm / 10:.1f}" == "5.8"
    assert alone.crowd_deg is None and alone.crowd_mm is None
    assert close.crowd_deg is not None and close.crowd_mm is not None
    assert f"{close.crowd_deg:.1f}" == "4.9" and f"{close.crowd_mm / 10:.1f}" == "3.4"
    # Counted by hand: places on a grid of 20 mm no further out than the two circles.
    places = [math.hypot(20 * i, 20 * j) for i in range(-4, 5) for j in range(-3, 4)]
    assert sum(r <= alone.size_mm for r in places) == 25
    assert sum(r <= close.crowd_mm for r in places) == 9


def test_larger_letters_crowd_one_another_more():
    crowded = [fovea_figures(pv.Setup(limit="both", letter_mm=mm)).crowd_deg or 0 for mm in (3, 6, 10)]
    assert crowded == sorted(crowded, reverse=True)
    assert pv.judged(pv.Setup(limit="both", letter_mm=6)).count("small") == 0
    assert fovea_figures(pv.Setup(limit="both", letter_mm=6)).read < 9


def test_the_thumb_s_two_degrees_are_14_mm_and_half_a_per_cent_of_the_page():
    f = fovea_figures(PAGE)
    assert pv.THUMB_DEG == 2
    assert f"{f.thumb_mm:.0f}" == "14" and f"{f.thumb_percent:.1f}" == "0.5"
    assert (2 * pv.HALF_PAGE_MM[0], 2 * pv.HALF_PAGE_MM[1]) == (200, 140)


def test_letters_that_grow_outward_are_all_readable_from_the_middle_only():
    for distance_cm in (35, 40, 100):
        for times in pv.TIMES:
            grown = pv.Setup(page="grown", times=times, distance_cm=distance_cm)
            assert pv.judged(grown) == ["read"] * 42
            for letter in pv.letters(grown):
                angle = pv.angle_deg(math.hypot(letter.x_mm, letter.y_mm), distance_cm)
                height = 60 * pv.angle_deg(letter.height_mm, distance_cm)
                assert height == pytest.approx(times * pv.threshold_arcmin(angle))
    aside = pv.Setup(page="grown", gaze_x_mm=60)
    assert (fovea_figures(aside).read, fovea_figures(aside).total) == (18, 42)
    # What is lost first are the small ones in the middle.
    near = pv.judged(pv.Setup(page="grown", gaze_x_mm=34))
    assert near.count("small") == near[:16].count("small") == 8


def test_no_letter_of_the_growing_page_touches_another_or_leaves_the_page():
    for distance_cm in (35, 60, 100):
        page = pv.letters(pv.Setup(page="grown", times=2.5, distance_cm=distance_cm))
        for i, a in enumerate(page):
            assert abs(a.x_mm) + a.height_mm / 2 < 100 and abs(a.y_mm) + a.height_mm / 2 < 70
            for b in page[:i]:
                assert math.hypot(a.x_mm - b.x_mm, a.y_mm - b.y_mm) > (a.height_mm + b.height_mm) / 2


def test_a_letter_too_small_straight_ahead_is_read_nowhere_and_the_line_ends_at_30_degrees():
    tiny = pv.Setup(letter_mm=1, distance_cm=100)
    assert fovea_figures(tiny).read == 0
    assert fovea_figures(tiny).size_deg is None and fovea_figures(tiny).size_mm is None
    assert pv.size_limit_deg(5) == 0 and pv.size_limit_deg(200) == 30
    # No letter of any page stands further from the gaze than that, and none is judged more than 12 % too high.
    farthest = pv.angle_deg(math.hypot(100 - 5 + 60, 70 - 5 + 40), 35)
    assert farthest < 30 and 1 / math.cos(math.radians(farthest)) - 1 < 0.135
    assert 1 - math.cos(math.radians(farthest)) == pytest.approx(0.12, abs=0.005)


def test_the_medians_of_2026_lie_within_12_per_cent_up_to_10_degrees_and_above_the_line_further_out():
    off = {angle: _height(log_mar) / pv.threshold_arcmin(angle) - 1 for angle, log_mar in pv.MEASURED}
    assert max(abs(off[angle]) for angle in (2.5, 5, 7.5, 10)) < 0.12
    assert f"{100 * off[12.5]:.0f}" == "38" and f"{100 * off[15.0]:.0f}" == "48"
    # The check's words: 32 measured, 30 asked for, 5 per cent apart.
    assert f"{_height(0.8):.0f}" == "32" and pv.threshold_arcmin(10) == 30
    assert f"{100 * off[10.0]:.0f}" == "5"


def test_level_with_the_gaze_both_sides_agree_and_one_vertical_direction_needs_two_thirds_more():
    # Yu et al. 2026, Table 1, the medians at 2.5° to 15° and all eight directions' at 10°.
    left = (0.4, 0.5, 0.7, 0.8, 1.0, 1.1)
    assert tuple(log_mar for _, log_mar in pv.MEASURED) == left
    at_10 = {0: 0.8, 45: 0.9, 90: 0.9, 135: 0.9, 180: 0.8, 225: 0.8, 270: 1.0, 315: 0.9}
    more = {way: _height(log_mar) / pv.threshold_arcmin(10) - 1 for way, log_mar in at_10.items()}
    assert max(more, key=more.__getitem__) == 270 and more[270] == pytest.approx(2 / 3)
    # Clearly more nearer in too: 0.5 instead of 0.4 at 2.5°, in four of the eight.
    assert _height(0.5) / pv.threshold_arcmin(2.5) - 1 > 0.4


def test_the_cones_a_millimetre_out_stand_a_good_three_times_as_far_apart():
    # Curcio et al. 1990: an order of magnitude fewer 1 mm away; Wikipedia, "Peripheral vision": 1 mm = 3.436°.
    assert 3 < math.sqrt(10) < 3.3
    assert f"{pv.threshold_arcmin(3.436) / 5:.1f}" == "2.7"


def test_the_trial_s_step_is_a_tenth_of_a_power_of_ten():
    assert f"{10**0.1:.2f}" == "1.26"


def test_the_engine_refuses_what_the_page_cannot_show():
    refusals = {
        "even or grown": [{"page": "round"}],
        "size or both": [{"limit": "none"}],
        "35 to 100 cm": [{"distance_cm": v} for v in (34.9, 100.1, math.nan)],
        "1 to 10 mm": [{"letter_mm": v} for v in (0.9, 10.1, math.nan)],
        "12 to 40 mm": [{"spacing_mm": v} for v in (11.9, 40.1, math.nan)],
        "1.2 to 2.5 times": [{"times": v} for v in (1.1, 2.6, math.nan)],
        "within 60 mm across": [{"gaze_x_mm": 61}, {"gaze_y_mm": -41}, {"gaze_x_mm": math.nan}],
    }
    for words, changes in refusals.items():
        for change in changes:
            with pytest.raises(ValueError, match=words):
                pv.Setup(**change)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_are_the_figures_their_words_state():
    found = {r.key: r for r in results("fovea")}
    assert list(found) == ["slope", "far", "reach", "crowd", "thumb", "measured"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["reach", "thumb"]
    assert found["far"].expected == 1 / 16
    assert f"{found['reach'].expected:.2f}" == "8.31" and f"{fovea_figures(PAGE).letter_arcmin:.2f}" == "25.78"
    assert f"{found['crowd'].expected:.1f}" == "4.9" and f"{found['thumb'].expected:.0f}" == "14"
