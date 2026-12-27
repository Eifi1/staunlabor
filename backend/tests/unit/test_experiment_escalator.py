"""Stand on the right, walk on the left?: the engine against the counting its page states.

Every figure in the page's prose is asserted here (CLAUDE.md: the prose states only what a test asserts), and the closed forms are held to
crowds boarded one person after another.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    escalator_curve,
    escalator_figures,
    escalator_flow,
    escalator_lanes,
    escalator_moment,
)

PAGE = escalator_flow.Setup()
FIGURES = escalator_figures(PAGE)
SORTED = replace(PAGE, queue="sorted")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/escalator"

#: Transport for London's counts: escalator 5 on the four mornings of 8 to 11 December 2015, an hour each, on the counting sheets released under
#: FOI-2438-1617; their sum in the *Report on Holborn Pilot*, beside week 2's; the most a minute in 2016, standing and with a walking side of 40
#: to 60 %; and the 27.8 % the report reckons.
MORNINGS, REPORTED, WEEK_TWO = (3784, 4263, 4316, 3857), 16_220, 12_745
MOST_STANDING, MOST_WALKING, WALKED, RECKONED = 141, 115, (0.4, 0.6), 0.278


def _text(language: str = "de-CH") -> str:
    return (LOCALES / f"{language}.json").read_text(encoding="utf8").replace("\u00a0", " ")


def test_a_side_carries_what_davis_and_dutta_and_transport_for_london_reckon() -> None:
    london = escalator_figures(replace(PAGE, belt_m_s=43.2 / 60, walk_m_s=36 / 60))
    assert london.stand_min == pytest.approx(54) and london.walk_min == pytest.approx(66)
    assert [FIGURES.stand_min, FIGURES.walk_min, FIGURES.all_min] == pytest.approx([56.25, 62.5, 112.5])
    assert f"{FIGURES.stand_min + 1e-9:.1f}" == "56.3"


def test_with_forty_in_a_hundred_walking_a_fifth_more_get_up_if_all_stand() -> None:
    assert FIGURES.keep_min == pytest.approx(93.75) and FIGURES.left_min == pytest.approx(37.5)
    assert FIGURES.right_min == pytest.approx(FIGURES.stand_min)
    assert FIGURES.all_min / FIGURES.keep_min == pytest.approx(1.2)
    assert FIGURES.keep_s == pytest.approx(192) and FIGURES.all_s == pytest.approx(160)


def test_walking_pays_only_between_a_half_and_five_ninths_and_by_six_in_a_hundred_at_most() -> None:
    assert FIGURES.pays_to is not None and f"{FIGURES.pays_to:.3f}" == "0.556"
    assert f"{FIGURES.best_share:.3f}" == "0.526" and FIGURES.best_min == 118.75
    assert 0.055 < FIGURES.best_min / FIGURES.all_min - 1 < 0.06
    for share, pays in ((0.49, False), (0.51, True), (0.55, True), (0.56, False)):
        assert (escalator_figures(replace(PAGE, share=share)).keep_min > 112.5) is pays
    assert escalator_figures(replace(PAGE, share=0.5)).keep_min == FIGURES.all_min
    assert max(escalator_curve(PAGE)) <= FIGURES.best_min


def test_no_share_pays_where_walkers_fill_their_side_no_better() -> None:
    close = replace(PAGE, stand_steps=1.6)
    assert escalator_figures(close).pays_to is None
    assert max(escalator_curve(close)) < escalator_figures(close).all_min


def test_the_ride_takes_64_seconds_standing_and_38_walking_who_climbs_9_6_metres() -> None:
    assert FIGURES.ride_s == pytest.approx(64) and FIGURES.walk_s == pytest.approx(38.4)
    # Steps climbed, 0.2 m high at 30 degrees along 0.4 m of the slope, in those 38.4 s.
    assert FIGURES.own_m == pytest.approx(9.6) == pytest.approx(0.5 * 38.4 / 2)


def test_from_192_people_standing_is_quicker_on_average_and_from_480_for_the_walkers_too() -> None:
    assert FIGURES.mean_from == pytest.approx(192) and FIGURES.walkers_from == pytest.approx(480)
    for people, mean, walkers in ((190, False, False), (200, True, False), (470, True, False), (490, True, True)):
        f = escalator_figures(replace(PAGE, people=people))
        assert f.walker_s is not None
        assert (f.standing_s < f.mean_s) is mean and (f.standing_s < f.walker_s) is walkers


def test_walkers_with_a_queue_of_their_own_always_lose_by_standing_at_this_share() -> None:
    for people in (10, 300, 1000):
        f = escalator_figures(replace(SORTED, people=people))
        assert f.walkers_from is None and f.walker_s is not None and f.walker_s < f.standing_s
    # Both crowds are gone at the same time, however they queue.
    assert escalator_figures(SORTED).keep_s == FIGURES.keep_s


@pytest.mark.parametrize("queue", ["mixed", "sorted"])
@pytest.mark.parametrize("share", [0.0, 0.2, 0.4, 0.5, 0.53, 0.7, 1.0])
def test_people_boarded_one_by_one_wait_as_long_as_the_formulas_say(queue: str, share: float) -> None:
    s = replace(PAGE, queue=queue, share=share)
    f = escalator_figures(s)
    times: list[list[float]] = []
    for lane in escalator_lanes(s):
        times.append([(k + 0.5) * lane.every_s + lane.ride_s for k in range(lane.people)])
        # Nobody gets on faster than the side can carry them.
        most = f.walk_min if lane.speed_m_s > s.belt_m_s else f.stand_min
        assert lane.people == 0 or lane.every_s >= 60 / most * (1 - 1e-12)
    right, left, one, other = times
    assert len(right) + len(left) == len(one) + len(other) == 300
    if right:
        assert f.stander_s == pytest.approx(sum(right) / len(right))
    if left:
        assert f.walker_s == pytest.approx(sum(left) / len(left))
    assert f.mean_s == pytest.approx(sum(right + left) / 300)
    assert f.standing_s == pytest.approx(sum(one + other) / 300)


def test_everybody_waits_at_first_and_is_up_in_the_end() -> None:
    first, last = escalator_moment(PAGE, 0), escalator_moment(PAGE, 1000)
    assert (first.keep_standing, first.keep_walking, first.keep_up, first.all_waiting, first.all_up) == (
        180,
        120,
        0,
        300,
        0,
    )
    assert (last.keep_standing, last.keep_walking, last.keep_up, last.all_waiting, last.all_up) == (0, 0, 300, 0, 300)
    # When the standing crowd has just gone, a sixth still waits before the walking side.
    then = escalator_moment(PAGE, 160)
    assert then.all_waiting == 0 and then.keep_standing + then.keep_walking == 50


def test_nobody_and_everybody_walking_leave_a_side_empty() -> None:
    none, every = (escalator_figures(replace(PAGE, share=share)) for share in (0.0, 1.0))
    assert none.walker_s is None and none.walkers_from is None and none.keep_min == pytest.approx(FIGURES.stand_min)
    assert every.stander_s is None and every.keep_min == pytest.approx(FIGURES.walk_min)


def test_an_empty_side_has_nobody_on_it_at_any_time() -> None:
    for share, waiting in ((0.0, "keep_walking"), (1.0, "keep_standing")):
        for time_s in (0.0, 50.0, 5000.0):
            assert getattr(escalator_moment(replace(PAGE, share=share), time_s), waiting) == 0


def test_transport_for_londons_numbers_are_told_as_they_are() -> None:
    assert sum(MORNINGS) == REPORTED and round(REPORTED / 240) == 68
    assert round(100 * (REPORTED / WEEK_TWO - 1)) == 27
    own_sum = 56.25 + 0.4 * 62.5
    assert own_sum == 81.25 and f"{112.5 / own_sum - 1:.3f}" == "0.385"
    assert round((112.5 - own_sum) / 112.5, 3) == RECKONED
    curve = [escalator_figures(replace(PAGE, share=share)).keep_min for share in (*WALKED, FIGURES.best_share)]
    assert round(min(curve)) == 94 and round(max(curve)) == 119 and min(curve) < MOST_WALKING < max(curve)
    # The steps a person took up when 141 a minute went up on two sides.
    assert f"{2 * 60 * 0.75 / 0.4 / MOST_STANDING:.1f}" == "1.6"


def test_the_page_says_these_numbers() -> None:
    text = _text()
    said = "56.3|62.5|37.5|93.8|112.5|55.6 %|52.6 %|118.8|64 s|38.4 s|192|480|16 220|68 pro|141|115|9.6 von 24|81.25|38.5 %|27.8 %|94 bis 119|1.6 Stufen"
    for number in said.split("|"):
        assert number in text, number


def test_every_language_says_the_same_numbers() -> None:
    for code, comma in (("en", False), ("zh", False), ("es", True), ("fr", True), ("it", True), ("hu", True)):
        words = json.loads(_text(code))["experiments"]["escalator"]["sweet"]
        for number in ("56.3", "62.5", "37.5", "93.8", "112.5"):
            assert (number.replace(".", ",") if comma else number) in words["numbers"], (code, number)
        for number in ("55.6", "52.6", "118.8"):
            assert (number.replace(".", ",") if comma else number) in words["half"], (code, number)
        assert all(number in words["you"] for number in ("192", "480", "64"))
        assert all(number in words["holborn"] for number in ("2015", "2016", "68", "141", "115", "220"))


@pytest.mark.parametrize(
    "change",
    [
        {"people": 9},
        {"people": 1001},
        {"people": 20.5},
        {"people": True},
        {"share": -0.1},
        {"share": math.nan},
        {"queue": "none"},
        {"rise_m": 9.0},
        {"belt_m_s": 0.8},
        {"walk_m_s": 0.2},
        {"stand_steps": 1.0},
    ],
)
def test_what_is_no_escalator_is_refused(change: dict[str, object]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_a_time_before_the_crowd_came_is_refused() -> None:
    with pytest.raises(ValueError, match="naught or more"):
        escalator_moment(PAGE, -1)


def test_the_checks_hold_and_say_so() -> None:
    found = {result.key: result for result in results("escalator")}
    assert list(found) == ["standing", "walking", "both", "forty", "ride", "walkers"]
    for result in found.values():
        assert result.measured == pytest.approx(result.expected, rel=1e-9), result.key
    assert [round(result.expected, 2) for result in found.values()] == [54, 66, 112.5, 93.75, 64, 480]
