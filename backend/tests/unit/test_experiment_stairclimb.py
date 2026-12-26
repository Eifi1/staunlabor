"""Stairs on chocolate: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: the tower's 190 kJ of work and 893 kJ of food, 40 g of chocolate and ten squares;
twice the pace with twice the power and 8 % less food; the run in eight minutes; Everest's 1.3 kg; the staircase of Teh and Aziz with its
way down; the seven of the eight studies in Halsey's table that give a step's height, between 35 % below and 11 % above the model; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import stairclimb_figures as figures
from staunlabor.domain.experiments.stair_climb import SQUARE_G, SQUARES, Setup

pytestmark = pytest.mark.unit

PAGE = figures(Setup())
FAST = figures(Setup(pace_min=120.0))


def test_the_tower_takes_190_kj_of_work_and_893_kj_of_food():
    assert f"{PAGE.work_kj:.0f} {PAGE.heat_kj:.0f} {PAGE.rest_kj:.0f} {PAGE.food_kj:.0f}" == "189 568 135 893"
    assert f"{PAGE.food_kcal:.0f}" == "213"
    assert PAGE.food_kj == pytest.approx(PAGE.work_kj + PAGE.heat_kj + PAGE.rest_kj, rel=1e-15)
    # The muscles take four times the work, and about a fifth of all the food becomes height.
    assert (PAGE.work_kj + PAGE.heat_kj) / PAGE.work_kj == pytest.approx(4.0)
    assert f"{100 * PAGE.work_kj / PAGE.food_kj:.0f}" == "21"


def test_the_steps_worked_by_hand_are_the_engine_s():
    assert f"{1000 * PAGE.work_kj:.0f}" == "189464" and f"{1000 * (PAGE.work_kj + PAGE.heat_kj):.0f}" == "757858"
    assert f"{1000 * PAGE.rest_kj:.0f} {1000 * PAGE.food_kj:.0f} {PAGE.steps:.1f}" == "135266 893124 1662.7"
    # 1 kcal per kilogram and hour.
    assert f"{4184 / 3600:.2f}" == "1.16"
    assert (PAGE.food_w - 4 * PAGE.work_w) / 70 == pytest.approx(4184 / 3600)


def test_that_is_40_g_of_chocolate_just_under_ten_squares_of_a_bar():
    assert f"{PAGE.chocolate_g:.0f} {PAGE.squares:.1f}" == "40 9.6"
    assert SQUARES == 24 and f"{SQUARE_G:.1f}" == "4.2"
    # A square is good for almost ten storeys of three metres.
    assert f"{PAGE.square_storeys:.1f}" == "9.6"


def test_a_step_a_second_brings_the_tower_in_28_minutes_and_nearly_its_1665_steps():
    assert f"{PAGE.minutes:.0f}" == "28" and PAGE.steps == pytest.approx(1665, rel=0.002)
    assert f"{PAGE.work_w:.0f} {PAGE.food_w:.0f}" == "114 537"
    # Within the 50 to 150 W a fit adult averages over an hour (Wikipedia, "Human power").
    assert 50 < PAGE.work_w < 150


def test_twice_the_pace_takes_twice_the_power_and_eight_per_cent_less_food():
    assert FAST.work_w == pytest.approx(2 * PAGE.work_w) and f"{FAST.work_w:.0f}" == "228"
    assert FAST.work_kj == PAGE.work_kj and FAST.heat_kj == PAGE.heat_kj
    assert f"{FAST.food_kj:.0f} {FAST.chocolate_g:.0f}" == "825 37"
    assert f"{100 * (1 - FAST.food_kj / PAGE.food_kj):.0f}" == "8"
    # All that is saved is half the resting body's share.
    assert PAGE.food_kj - FAST.food_kj == pytest.approx(PAGE.rest_kj / 2)


def test_however_fast_the_muscles_34_g_are_left():
    muscles = PAGE.work_kj + PAGE.heat_kj
    assert f"{muscles:.0f} {muscles / 22.4:.0f}" == "758 34"
    grams = [figures(Setup(pace_min=float(pace))).chocolate_g for pace in range(20, 211)]
    assert all(a > b for a, b in itertools.pairwise(grams)) and grams[-1] > muscles / 22.4
    assert f"{grams[0]:.0f} {grams[-1]:.0f}" == "52 36"


def test_a_runner_who_needs_less_than_eight_minutes_climbs_with_more_than_395_w():
    assert f"{70 * 9.80665 * 276 / 480:.0f}" == "395"
    run = figures(Setup(pace_min=208.0))
    assert divmod(run.minutes * 60, 60)[0] == 7 and f"{run.minutes * 60 - 420:.1f}" == "59.6"
    assert run.minutes < 8 and f"{run.work_w:.0f}" == "395"


def test_a_storey_is_a_tenth_of_a_square_and_everest_1_3_kg():
    storey, everest = figures(Setup(goal="storey")), figures(Setup(goal="everest"))
    assert f"{storey.chocolate_g:.1f} {storey.squares:.1f}" == "0.4 0.1"
    assert (
        f"{everest.chocolate_g / 1000:.1f} {everest.squares / SQUARES:.1f} {everest.minutes / 60:.0f}" == "1.3 12.8 15"
    )


def test_the_measured_staircase_took_19_7_kcal_up_and_nearly_half_of_it_down():
    model = figures(Setup(goal="stairwell", person_kg=61.0, pace_min=95.0, step_cm=15.0))
    assert model.steps == pytest.approx(180) and f"{model.food_kcal:.1f}" == "17.4"
    assert f"{100 * (19.7 / model.food_kcal - 1):.0f}" == "13"
    assert f"{100 * (1 - model.food_kcal / 19.7):.0f}" == "12"
    assert f"{100 * 9.0 / 19.7:.0f}" == "46"


def test_the_seven_studies_that_give_a_step_s_height_lie_between_35_per_cent_below_and_11_above():
    """Halsey and others (2012), table 2: mean mass, kg, steps a minute, step, cm, kcal a minute. One step at a time.

    Gottschall climbed a treadmill of 30 degrees; the table has "n/a" for the height of a step, so the model has nothing to say."""
    table = {
        "O'Connell 1986": (82, 80, 20, 8.9),
        "Butts 1993": (69, 95, 20, 13.0),
        "Bassett 1997": (67, 70, 20, 10.1),
        "Boreham 2002": (56, 88, 17, 7.8),
        "Teh and Aziz 2002": (61, 95, 15, 10.2),
        "Aziz and Teh 2005": (60, 100, 15, 10.4),
        "Gottschall 2010": (70, 109, None, 9.9),
        "Halsey 2012": (64, 90.6, 16, 8.5),
    }
    studies = {name: row for name, row in table.items() if row[2] is not None}
    assert (len(table), len(studies)) == (8, 7)
    shares = {
        name: 100 * (kcal_min * 4184 / 60 / figures(Setup("eiffel", kg, pace, step)).food_w - 1)
        for name, (kg, pace, step, kcal_min) in studies.items()
    }
    assert f"{min(shares.values()):.0f}" == "-35"
    assert f"{max(shares.values()):.0f}" == "11"
    # Without the first the others lie within 15 % of the model.
    assert all(abs(share) < 15 for name, share in shares.items() if name != "O'Connell 1986")


def test_two_steps_at_a_time_took_less_food_for_15_m():
    """Halsey and others (2012), table 1: 8.62 against 7.59 kcal; per minute 8.5 against 9.2."""
    assert f"{100 * (1 - 7.59 / 8.62):.0f}" == "12"


def test_the_drawn_six_seconds_are_not_always_shorter_than_the_climb():
    storey = [60 * figures(Setup(goal="storey", pace_min=pace)).minutes for pace in (60.0, 210.0)]
    assert [f"{seconds:.1f}" for seconds in storey] == ["18.1", "5.2"]


def test_weight_and_the_muscles_share_go_straight_into_the_food():
    heavy = figures(Setup(person_kg=105.0))
    assert heavy.food_kj == pytest.approx(1.5 * PAGE.food_kj)
    poor = figures(Setup(efficiency=0.2))
    assert poor.work_kj + poor.heat_kj == pytest.approx(5 * poor.work_kj) and poor.rest_kj == PAGE.rest_kj


@pytest.mark.parametrize(
    "change",
    [
        {"goal": "moon"},
        {"person_kg": 39.0},
        {"person_kg": 121.0},
        {"pace_min": 19.0},
        {"pace_min": 211.0},
        {"step_cm": 14.0},
        {"step_cm": 21.0},
        {"efficiency": 0.17},
        {"efficiency": 0.27},
        {"pace_min": math.nan},
    ],
)
def test_a_climb_out_of_bounds_is_refused(change):
    with pytest.raises(ValueError):
        Setup(**change)


def test_every_check_case_holds():
    held = {r.key: r for r in results("stairclimb")}
    assert set(held) == {"stairwell", "moving", "work", "chocolate", "run"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['moving'].expected:.0f} {held['moving'].measured:.0f}" == "704 691"
    assert f"{held['work'].expected:.1f} {held['chocolate'].expected:.2f}" == "189.5 39.87"
