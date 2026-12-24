"""The energy in food (``food_energy.py``): every figure the page and its texts state."""

from __future__ import annotations

from dataclasses import replace

import pytest

from staunlabor.domain.checks import foodenergy as checks
from staunlabor.domain.experiments import food_energy as engine
from staunlabor.domain.experiments.constants import G

PAGE = engine.Setup()
BAR = engine.figures(PAGE)
CLIMB = engine.figures(replace(PAGE, way="climb"))


def of(food: str, **change: float | str) -> engine.EnergyFigures:
    return engine.figures(replace(PAGE, food=food, **change))


def test_a_bar_of_milk_chocolate_holds_2238_kilojoules_nearly_what_the_table_says():
    assert BAR.energy_kj == pytest.approx(2238, abs=0.5)
    assert BAR.energy_kcal == pytest.approx(535, abs=0.5)
    assert BAR.table_kj == 2240
    assert BAR.fat_share == pytest.approx(0.49, abs=0.005)
    chocolate = engine.FOODS["chocolate"]
    assert [round(share) for share in (chocolate.fat, chocolate.carbohydrate, chocolate.protein)] == [30, 59, 8]


def test_the_bar_lifts_a_tonne_228_metres_if_nothing_is_lost():
    assert BAR.height_m == pytest.approx(228, abs=0.5)
    assert BAR.lifted_kj == BAR.energy_kj
    assert BAR.heat_kj == 0
    assert BAR.climb_h is None
    assert BAR.climb_with_rest_m is None


def test_muscles_make_a_quarter_of_it_work_and_climb_815_metres_with_70_kilograms():
    assert CLIMB.height_m == pytest.approx(815, abs=0.5)
    assert CLIMB.lifted_kj == pytest.approx(559, abs=0.5)
    assert CLIMB.heat_kj == pytest.approx(1678, abs=0.5)
    assert CLIMB.lifted_kj + CLIMB.heat_kj == pytest.approx(CLIMB.energy_kj)


def test_the_climb_takes_two_hours_and_the_resting_body_eats_with_it():
    assert CLIMB.climb_h == pytest.approx(2.1, abs=0.05)
    assert CLIMB.climb_with_rest_m == pytest.approx(643, abs=0.5)
    # Counted out step by step: 300 W for the muscles and 80 W beside them, 75 W of it work.
    seconds = CLIMB.energy_kj * 1000 / (75 / 0.25 + 80)
    assert CLIMB.climb_with_rest_m == pytest.approx(75 * seconds / (70 * G))


def test_a_banana_and_a_cucumber_lift_the_car_far_less_and_butter_further():
    assert of("banana").height_m == pytest.approx(43, abs=0.5)
    assert of("cucumber").height_m == pytest.approx(8, abs=0.5)
    assert of("butter").height_m == pytest.approx(308, abs=0.5)


def test_the_general_factors_fit_chocolate_and_butter_and_are_too_high_for_fruit():
    for food in ("chocolate", "butter"):
        shown = of(food)
        assert shown.energy_kj == pytest.approx(shown.table_kj, rel=0.01)
    banana, cucumber = of("banana"), of("cucumber")
    assert banana.energy_kj == pytest.approx(419, abs=0.5)
    assert banana.table_kj == 371
    assert banana.energy_kj / banana.table_kj - 1 == pytest.approx(0.13, abs=0.005)
    assert cucumber.energy_kj / cucumber.table_kj - 1 == pytest.approx(0.18, abs=0.005)


def test_a_dried_gram_of_banana_burns_as_a_dried_gram_of_cucumber():
    assert BAR.sample_kj == pytest.approx(23.4, abs=0.05)
    assert BAR.rise_k == pytest.approx(2.8, abs=0.05)
    assert of("butter").rise_k == pytest.approx(4.5, abs=0.05)
    assert of("banana").sample_kj == pytest.approx(16.9, abs=0.05)
    assert of("cucumber").sample_kj == pytest.approx(16.9, abs=0.05)
    assert engine.FOODS["cucumber"].water == pytest.approx(95, abs=0.5)
    assert engine.FOODS["banana"].water == pytest.approx(75, abs=0.5)


def test_burnt_the_chocolate_gives_a_little_more_than_the_general_factors_count():
    burnt = BAR.sample_kj * (100 - engine.FOODS["chocolate"].water)
    assert burnt == pytest.approx(2307, abs=0.5)
    assert BAR.energy_kj < burnt
    # No yield of the body's: the factors are averages, and for this carbohydrate they count more than burning gives.
    chocolate = engine.FOODS["chocolate"]
    starch = chocolate.carbohydrate - chocolate.sugars
    burnt_carbohydrate = engine.BURNT_SUGAR_KJ_G * chocolate.sugars + engine.BURNT_STARCH_KJ_G * starch
    assert engine.CARBOHYDRATE_KJ_G * chocolate.carbohydrate > burnt_carbohydrate


def test_the_same_energy_elsewhere():
    assert BAR.rest_h == pytest.approx(7.8, abs=0.05)
    assert BAR.bath_k == pytest.approx(3.6, abs=0.05)
    assert BAR.petrol_g == pytest.approx(48, abs=0.5)
    assert BAR.battery_kg == pytest.approx(2.6, abs=0.05)


def test_a_degree_in_a_litre_of_water_is_427_metres_of_height():
    metres = engine.WATER_KJ_KG_K * 1000 / G
    assert metres == pytest.approx(427, abs=0.5)


def test_a_gram_of_petrol_holds_twice_a_gram_of_chocolate_and_a_battery_a_twenty_sixth():
    chocolate = BAR.energy_kj / PAGE.grams
    assert chocolate == pytest.approx(22.4, abs=0.05)
    assert engine.PETROL_KJ_G / chocolate == pytest.approx(2.1, abs=0.05)
    assert chocolate / engine.BATTERY_KJ_G == pytest.approx(26, abs=0.5)
    fat_to_sugar = engine.FAT_KJ_G / engine.CARBOHYDRATE_KJ_G
    assert fat_to_sugar == pytest.approx(2.2, abs=0.05)


def test_the_heights_stay_on_the_drawings_scale():
    heights = [
        of(food, way=way, grams=grams, car_kg=car, person_kg=person, efficiency=share).height_m
        for food in engine.FOODS
        for way in engine.WAYS
        for grams in engine.GRAMS
        for car in engine.CAR_KG
        for person in engine.PERSON_KG
        for share in engine.EFFICIENCY
    ]
    assert min(heights) > 0.3
    assert max(heights) < 5000


def test_twice_the_car_goes_half_as_high():
    assert of("chocolate", car_kg=2000.0).height_m == pytest.approx(114, abs=0.5)
    assert of("chocolate", car_kg=2000.0, grams=200.0).height_m == pytest.approx(BAR.height_m)


def test_muscles_make_work_of_18_to_26_per_cent():
    assert engine.EFFICIENCY == (0.18, 0.26)
    assert PAGE.efficiency == 0.25


def test_what_the_page_cannot_set_is_refused():
    for change in ({"food": "stone"}, {"way": "fly"}):
        with pytest.raises(ValueError, match="is one of"):
            replace(PAGE, **change)
    for change in (
        {"grams": 9.0},
        {"car_kg": 2001.0},
        {"person_kg": 39.0},
        {"efficiency": 0.5},
        {"grams": float("nan")},
    ):
        with pytest.raises(ValueError, match=" to "):
            replace(PAGE, **change)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_checks_values_as_their_words_state_them():
    values = {case.key: case.expected() for case in checks.CASES}
    assert values["car"] == pytest.approx(228.2, abs=0.05)
    assert values["bomb"] == pytest.approx(2.80, abs=0.005)
    assert values["rest"] == pytest.approx(7.77, abs=0.005)
    assert values["bath"] == pytest.approx(3.57, abs=0.005)
