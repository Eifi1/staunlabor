"""The blind spot: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import blind_spot as e

pytestmark = pytest.mark.unit

PAGE = e.BlindSpot()


def test_the_spot_is_rohrschneider_s_and_wikipedia_s_and_the_card_is_iso_s():
    assert (e.DISC_DEG, e.DISC_BELOW_DEG) == (15.5, 1.5)
    assert (e.SPOT_WIDTH_DEG, e.SPOT_HEIGHT_DEG) == (5.5, 7.5)
    assert (e.CARD_WIDTH_MM, e.CARD_HEIGHT_MM) == (85.60, 53.98)
    assert e.CSS_MM_PER_PX == 25.4 / 96


def test_the_page_s_dot_vanishes_at_28_8_cm_3_6_times_as_far_as_it_stands_beside_the_cross():
    shown = e.figures(PAGE)
    assert (PAGE.separation_mm, PAGE.dot_mm, PAGE.eye) == (80.0, 6.0, "right")
    assert round(shown.vanish_mm / 10, 1) == 28.8
    assert round(shown.vanish_mm / PAGE.separation_mm, 1) == 3.6
    # The trick's words: tan 15.5° is 0.28, the dot 3.6 times as far as it stands aside.
    assert round(math.tan(math.radians(e.DISC_DEG)), 2) == 0.28
    # There the dot's middle is 15.5° to the side, whatever the separation.
    for separation in (10.0, 30.0, 80.0, 150.0, 300.0):
        assert e.angle_deg(separation, e.vanish_distance_mm(separation)) == pytest.approx(15.5, abs=1e-12)


def test_at_the_cross_s_level_the_spot_is_5_0_degrees_wide_not_5_5():
    # 1.5° above its middle the ellipse is 2.75·√(1 − 0.4²) = 2.52° either side.
    assert round(e.chord_half_deg(), 2) == 2.52
    low, high = e.spot_edges_deg()
    assert round(high - low, 1) == 5.0
    assert (round(low, 1), round(high, 1)) == (13.0, 18.0)
    assert low + high == pytest.approx(2 * e.DISC_DEG, abs=1e-12)


def test_the_page_s_6_mm_dot_is_gone_from_25_5_to_33_4_cm():
    shown = e.figures(PAGE)
    assert shown.near_mm is not None and shown.far_mm is not None
    assert (round(shown.near_mm / 10, 1), round(shown.far_mm / 10, 1)) == (25.5, 33.4)
    assert e.covered(PAGE, shown.vanish_mm) == "gone"
    assert e.covered(PAGE, shown.near_mm * 1.001) == "gone"
    assert e.covered(PAGE, shown.near_mm * 0.999) == "partly"
    assert e.covered(PAGE, shown.far_mm * 0.999) == "gone"
    assert e.covered(PAGE, shown.far_mm * 1.001) == "partly"
    # Far from the range the eye sees all of it, either way.
    assert e.covered(PAGE, 150.0) == "seen"
    assert e.covered(PAGE, 500.0) == "seen"


def test_at_28_8_cm_the_spot_covers_2_7_cm_of_the_screen_and_the_dot_is_1_1_degrees_wide():
    shown = e.figures(PAGE)
    assert round(shown.spot_mm / 10, 1) == 2.7
    assert round(shown.dot_deg, 1) == 1.1


def test_a_dot_wider_than_2_7_cm_never_vanishes_whole():
    largest = e.largest_dot_mm(PAGE.separation_mm)
    assert round(largest / 10, 1) == 2.7
    fits = e.BlindSpot(dot_mm=math.floor(largest))
    assert e.range_mm(fits) is not None
    too_wide = e.BlindSpot(dot_mm=math.ceil(largest))
    assert e.range_mm(too_wide) is None
    shown = e.figures(too_wide)
    assert shown.near_mm is None and shown.far_mm is None
    # Straddling the spot from either side, it is only ever partly gone.
    assert {e.covered(too_wide, d) for d in range(150, 500)} == {"seen", "partly"}
    # Where the range closes, near and far meet.
    closing = e.range_mm(e.BlindSpot(dot_mm=largest * (1 - 1e-12)))
    assert closing is not None and closing[0] == pytest.approx(closing[1], rel=1e-9)


def test_rohrschneider_s_spread_of_1_1_degrees_moves_the_distance_from_26_8_to_31_2_cm():
    near = PAGE.separation_mm / math.tan(math.radians(e.DISC_DEG + 1.1))
    far = PAGE.separation_mm / math.tan(math.radians(e.DISC_DEG - 1.1))
    assert (round(near / 10, 1), round(far / 10, 1)) == (26.8, 31.2)


def test_the_spot_scales_with_the_separation():
    small, large = e.figures(e.BlindSpot(separation_mm=40.0, dot_mm=0.0)), e.figures(e.BlindSpot(dot_mm=0.0))
    assert large.vanish_mm == pytest.approx(2 * small.vanish_mm, rel=1e-12)
    assert large.near_mm == pytest.approx(2 * small.near_mm, rel=1e-12)  # type: ignore[operator]
    assert large.far_mm == pytest.approx(2 * small.far_mm, rel=1e-12)  # type: ignore[operator]


def test_the_left_eye_puts_the_dot_left_of_the_cross_and_changes_no_distance():
    assert (e.side("right"), e.side("left")) == (1, -1)
    assert e.figures(e.BlindSpot(eye="left")) == e.figures(PAGE)


def test_css_s_inch_makes_the_card_323_5_by_204_0_pixels_a_quarter_millimetre_each():
    guessed = e.guessed_card_px()
    assert (round(guessed, 1), round(e.card_short_px(guessed), 1)) == (323.5, 204.0)
    assert e.mm_per_px(guessed) == pytest.approx(25.4 / 96, rel=1e-15)
    assert round(e.mm_per_px(guessed), 3) == 0.265


@pytest.mark.parametrize(
    ("kwargs", "message"),
    [
        ({"separation_mm": 9.9}, "10 to 300 mm"),
        ({"separation_mm": 300.1}, "10 to 300 mm"),
        ({"dot_mm": -0.1}, "0 to 60 mm"),
        ({"dot_mm": 60.1}, "0 to 60 mm"),
        ({"separation_mm": 20.0, "dot_mm": 20.0}, "clear of the cross"),
        ({"eye": "both"}, "right or the left"),
    ],
)
def test_the_engine_refuses_a_card_it_cannot_draw(kwargs: dict[str, object], message: str):
    with pytest.raises(ValueError, match=message):
        e.BlindSpot(**kwargs)  # type: ignore[arg-type]


def test_the_eye_is_before_the_screen_and_the_rectangle_has_a_size():
    with pytest.raises(ValueError, match="before the screen"):
        e.angle_deg(10.0, 0.0)
    with pytest.raises(ValueError, match="more than no pixels"):
        e.mm_per_px(0.0)


def test_every_check_case_holds():
    for result in checks.results("blindspot"):
        assert result.deviation <= result.tolerance, result.key
    keys = [case.key for case in checks.cases("blindspot")]
    assert keys == ["position", "distance", "width", "near", "far", "card"]
    # Every case but the disc's position works a step from the sources.
    assert [case.key for case in checks.cases("blindspot") if not case.derived] == ["position"]


def test_the_check_cases_words_state_their_figures():
    found = {result.key: result.expected for result in checks.results("blindspot")}
    assert found["position"] == 15.5
    # 80 mm · 3.606 = 288.5 mm.
    assert round(1 / math.tan(math.radians(15.5)), 3) == 3.606
    assert round(found["distance"], 1) == 288.5
    assert round(found["width"], 2) == 5.04
    # The spot's edges at the cross's level, 15.5° ± 2.52°.
    low, high = e.spot_edges_deg()
    assert (round(low, 2), round(high, 2)) == (12.98, 18.02)
    # The dot's edges, 80 ± 3 mm, and where they meet the spot's.
    assert (PAGE.separation_mm + PAGE.dot_mm / 2, PAGE.separation_mm - PAGE.dot_mm / 2) == (83.0, 77.0)
    assert (round(found["near"], 1), round(found["far"], 1)) == (255.1, 334.1)
    assert round(found["card"], 1) == 204.0
    assert round(checks.cases("blindspot")[-1].setting["card_px"], 1) == 323.5  # type: ignore[arg-type]
