"""The arm that reckons backwards (the page ``robotarm``): the figures its texts state, backwards against forwards all over the table,
the rims, the status line's cases, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import robotarm as checks
from staunlabor.domain.experiments import robot_kinematics as engine
from staunlabor.domain.experiments.robot_kinematics import Setup, figures

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/robotarm"
PAGE = Setup()
ARM = Setup(who="arm")


def _bend_at(distance_cm: float) -> float:
    """The start arm's elbow with the cup so far away, degrees."""
    return figures(replace(ARM, x_cm=0.0, y_cm=distance_cm, side="right")).pose.elbow_deg


def test_the_page_starts_with_the_visitors_hand_beside_the_cup() -> None:
    shown = figures(PAGE)
    assert (PAGE.upper_cm, PAGE.fore_cm, PAGE.x_cm, PAGE.y_cm) == (40, 30, 30, 40)
    assert (shown.inner_cm, shown.outer_cm, shown.distance_cm, shown.place) == (10, 70, 50, "inside")
    assert round(shown.miss_cm, 1) == 43.8


def test_the_start_cup_has_two_answers_one_with_a_right_angle_at_both_joints() -> None:
    shown = figures(ARM)
    assert (shown.left.shoulder_deg, shown.left.elbow_deg) == (pytest.approx(90), pytest.approx(-90))
    assert round(shown.right.shoulder_deg, 1) == 16.3
    assert shown.right.elbow_deg == pytest.approx(90)
    # Up 40 and then 30 to the right: anyone can check it.
    assert (shown.elbow_x_cm, shown.elbow_y_cm) == (pytest.approx(0, abs=1e-9), pytest.approx(40))


@pytest.mark.parametrize("side", engine.SIDES)
@pytest.mark.parametrize("links", [(40, 30), (30, 40), (45, 45), (20, 45)])
def test_backwards_and_then_forwards_leads_to_the_cup(side: engine.Side, links: tuple[float, float]) -> None:
    met = 0
    for x in range(-90, 91, 15):
        for y in range(-90, 91, 10):
            shown = figures(Setup(*links, x, y, "arm", side))
            # Out of reach the hand stops at the rim, and what is missing is the gap.
            assert shown.miss_cm == pytest.approx(shown.gap_cm, abs=1e-6)
            assert (shown.gap_cm > 0) == (shown.place in ("far", "near"))
            assert -180 < shown.pose.shoulder_deg <= 180
            met += shown.place == "inside"
    assert met > 20


def test_the_two_answers_are_mirror_images_about_the_way_to_the_cup() -> None:
    for x, y in ((30, 40), (-25, 31), (12, -40)):
        shown = figures(replace(ARM, x_cm=x, y_cm=y))
        assert shown.left.elbow_deg == pytest.approx(-shown.right.elbow_deg)
        mirrored = math.radians(shown.left.shoulder_deg + shown.right.shoulder_deg - 2 * math.degrees(math.atan2(y, x)))
        assert math.cos(mirrored) == pytest.approx(1)


def test_the_last_centimetre_costs_the_elbow_eight_times_the_turn_of_one_in_the_middle() -> None:
    assert _bend_at(70) == 0
    assert round(_bend_at(69), 1) == 19.6
    assert round(_bend_at(50) - _bend_at(51), 1) == 2.4
    assert round(_bend_at(69) / (_bend_at(50) - _bend_at(51))) == 8
    # The last millimetre alone: 6.2 degrees.
    assert round(_bend_at(69.9), 1) == 6.2


def test_the_rate_is_the_slope_of_the_elbows_angle_and_grows_without_limit_towards_both_rims() -> None:
    for distance in (11, 25, 50, 69):
        slope = (_bend_at(distance - 1e-4) - _bend_at(distance + 1e-4)) / 2e-4
        rate = figures(replace(ARM, x_cm=0.0, y_cm=float(distance))).turn_deg_cm
        assert rate == pytest.approx(slope, rel=1e-6)
    rates = [figures(replace(ARM, x_cm=0.0, y_cm=70 - gap)).turn_deg_cm or 0 for gap in (1, 0.01, 0.0001)]
    assert rates[1] == pytest.approx(10 * rates[0], rel=0.05)
    assert rates[2] == pytest.approx(10 * rates[1], rel=0.05)
    assert (figures(replace(ARM, x_cm=0.0, y_cm=10.001)).turn_deg_cm or 0) > 40
    # The tile on the page's start: 2.4 degrees a centimetre.
    assert round(figures(PAGE).turn_deg_cm or 0, 1) == 2.4
    # The formula itself gives radians, and the page says by what to multiply.
    assert round(math.degrees(1), 1) == 57.3
    assert round(50 / (40 * 30) * 57.3, 1) == 2.4
    for code, told in (("de-CH", "57.3"), ("en", "57.3"), ("fr", "57,3"), ("zh", "57.3")):
        words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))
        assert told in words["experiments"]["robotarm"]["model"]["rate"]


def test_a_cup_up_to_two_centimetres_outside_the_ring_can_be_held() -> None:
    shown = figures(Setup(40, 30, 0, 71, "you", "left", 90, 0))
    assert (shown.place, round(shown.miss_cm, 1), round(shown.gap_cm, 1)) == ("far", 1.0, 1.0)


@pytest.mark.parametrize(
    ("links", "cup", "place", "elbow"),
    [
        ((40, 30), (42, 56), "stretched", 0),
        ((40, 30), (0, 70), "stretched", 0),
        ((40, 30), (-6, 8), "folded", 180),
        ((30, 40), (0, -10), "folded", 180),
        ((40, 30), (0, 71), "far", 0),
        ((40, 30), (0, 0), "near", 180),
        ((30, 40), (5, 0), "near", 180),
        ((35, 35), (0, 0), "centre", 180),
    ],
)
def test_on_the_rims_and_beyond_there_is_one_pose(
    links: tuple[float, float], cup: tuple[float, float], place: str, elbow: float
) -> None:
    shown = figures(Setup(*links, *cup, "arm"))
    assert (shown.place, shown.turn_deg_cm) == (place, None)
    assert shown.left == shown.right
    assert shown.pose.elbow_deg == elbow
    assert shown.miss_cm == pytest.approx(shown.gap_cm, abs=1e-9)


def test_links_of_the_same_length_reach_everything_but_the_far_side_of_the_outer_rim() -> None:
    shown = figures(Setup(35, 35, 0.5, 0, "arm"))
    assert (shown.inner_cm, shown.place) == (0, "inside")
    assert shown.miss_cm == pytest.approx(0, abs=1e-9)


def test_the_smallest_gap_the_sliders_can_set_still_shows_in_three_decimals() -> None:
    # Steps of half a centimetre: a square over the rim's by a quarter, at the longest reach of 90 cm.
    assert round(math.sqrt(90**2 + 0.25) - 90, 3) == 0.001


def test_the_sixteen_answers_of_a_six_jointed_arm_are_the_quoted_articles() -> None:
    # Not a figure of this model: the page names it with its source.
    ring = next(case for case in checks.CASES if case.key == "ring")
    assert any("six revolute joints) yields 16 different IK solutions" in source.quote for source in ring.sources)


@pytest.mark.parametrize(
    "change",
    [
        {"who": "cup"},
        {"side": "up"},
        {"upper_cm": 19},
        {"fore_cm": 46},
        {"x_cm": 91},
        {"y_cm": math.nan},
        {"shoulder_deg": 181},
        {"elbow_deg": -181},
    ],
)
def test_what_the_engine_refuses(change: dict[str, object]) -> None:
    with pytest.raises(ValueError, match=r"must be|is one of"):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_check_cases_hold() -> None:
    checked = {r.key: r for r in results("robotarm")}
    assert list(checked) == [case.key for case in checks.CASES]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    expected = {"forward": 52.588, "elbow": -90, "shoulder": 45, "ring": 10, "last": 19.596, "rate": 3.223}
    for key, value in expected.items():
        assert checked[key].expected == pytest.approx(value, abs=1e-3)
