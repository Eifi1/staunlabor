"""Two on the ice and a rope (``rope_pull.py``): every figure the page's prose states, the
closed form against the equations stepped, the accounts of momentum and energy, the
refusals, and the check cases against their sources."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.tugofwar import CASES
from staunlabor.domain.experiments import rope_pull as engine

START = engine.Setup()
SKATES = replace(START, floor_left="skates", floor_right="skates")
WOOD = replace(START, floor_left="wood", floor_right="wood")


def test_the_pages_two_meet_six_metres_from_the_lighter_and_three_from_the_heavier():
    shown = engine.figures(START)
    assert (START.left_kg, START.right_kg, START.gap_m, START.pull_n) == (40, 80, 9, 40)
    assert (shown.accel_left, shown.accel_right) == (1.0, 0.5)
    assert shown.path_left_m == pytest.approx(6)
    assert shown.path_right_m == pytest.approx(3)
    assert shown.center_m == pytest.approx(6)
    assert shown.meet_s is not None
    assert round(shown.meet_s, 1) == 3.5
    assert (round(shown.speed_left, 2), round(shown.speed_right, 2)) == (3.46, 1.73)


@pytest.mark.parametrize("pull_n", [1.0, 40.0, 160.0, 1100.0])
@pytest.mark.parametrize("hauler", list(engine.HAULERS))
def test_on_smooth_ice_the_spot_is_the_same_whoever_hauls_and_however_hard(hauler: str, pull_n: float):
    shown = engine.figures(replace(START, hauler=hauler, pull_n=pull_n))
    assert shown.meet_m == pytest.approx(6)


def test_four_times_the_pull_only_halves_the_time():
    once, four = engine.figures(START), engine.figures(replace(START, pull_n=160.0))
    assert once.meet_s is not None and four.meet_s is not None
    assert four.meet_s == pytest.approx(once.meet_s / 2)
    assert round(four.meet_s, 1) == 1.7


def test_the_hauler_pays_for_all_and_the_lighter_gets_two_thirds():
    for hauler, paid in (("left", (360, 0)), ("both", (180, 180)), ("right", (0, 360))):
        shown = engine.figures(replace(START, hauler=hauler))
        assert (shown.work_left_j, shown.work_right_j) == pytest.approx(paid)
        assert (shown.energy_left_j, shown.energy_right_j) == pytest.approx((240, 120))
        assert shown.heat_j == 0


def test_skates_shift_the_spot_a_little_towards_the_heavier_and_less_for_a_hard_pull():
    assert engine.FLOORS["skates"] == (0.04, 0.02)
    shown = engine.figures(SKATES)
    assert shown.meet_m is not None
    assert round(shown.meet_m, 1) == 6.5
    assert (round(shown.hold_left_n), round(shown.hold_right_n)) == (16, 31)
    hard = engine.figures(replace(SKATES, pull_n=400.0))
    assert hard.meet_m is not None
    assert round(hard.meet_m, 2) == 6.04
    # Between the two holds only the lighter slides; under both nobody does.
    gentle = engine.figures(replace(SKATES, pull_n=25.0))
    assert (gentle.path_left_m, gentle.accel_right) == (pytest.approx(9), 0)
    assert engine.figures(replace(SKATES, pull_n=15.0)).meet_s is None


def test_on_wood_the_feet_hold_353_and_706_newtons_and_the_lighter_slips_first():
    assert engine.FLOORS["wood"] == (0.9, 0.7)
    shown = engine.figures(WOOD)
    assert (round(shown.hold_left_n), round(shown.hold_right_n), round(shown.slips_n)) == (353, 706, 353)
    assert shown.meet_s is None and shown.meet_m is None
    assert (shown.work_left_j, shown.energy_left_j, shown.path_right_m) == (0, 0, 0)
    pulled = engine.figures(replace(WOOD, pull_n=354.0))
    assert pulled.path_left_m == pytest.approx(9)
    assert pulled.accel_right == 0


def test_forty_kilograms_on_wood_draw_eighty_in_shoes_on_ice():
    assert engine.FLOORS["shoes_ice"] == (0.1, 0.05)
    shown = engine.figures(replace(START, floor_left="wood", floor_right="shoes_ice", pull_n=100.0))
    assert round(shown.hold_right_n) == 78
    assert round(shown.accel_right, 2) == 0.76
    assert round(shown.heat_j / shown.path_right_m, 1) == 39.2
    assert shown.path_right_m == pytest.approx(9)
    assert shown.accel_left == 0
    assert shown.meet_s is not None
    assert round(shown.meet_s, 1) == 4.9


SETUPS = [
    START,
    SKATES,
    replace(START, left_kg=120.0, right_kg=30.0, gap_m=20.0, pull_n=700.0, floor_left="shoes_ice", floor_right="wood"),
    replace(WOOD, pull_n=1000.0, hauler="both"),
]


@pytest.mark.parametrize("s", SETUPS)
def test_the_work_of_the_hands_is_all_found_again(s: engine.Setup):
    shown = engine.figures(s)
    found = shown.energy_left_j + shown.energy_right_j + shown.heat_j
    assert shown.work_left_j + shown.work_right_j == pytest.approx(s.pull_n * s.gap_m)
    assert found == pytest.approx(s.pull_n * s.gap_m)


@pytest.mark.parametrize("s", SETUPS)
def test_the_closed_form_agrees_with_newtons_law_stepped(s: engine.Setup):
    x, v, m = [0.0, s.gap_m], [0.0, 0.0], (s.left_kg, s.right_kg)
    floors = (engine.FLOORS[s.floor_left], engine.FLOORS[s.floor_right])
    dt, t = 1e-4, 0.0
    while x[0] < x[1]:
        for i, toward in ((0, 1), (1, -1)):
            weight = m[i] * engine.G
            if v[i] == 0 and s.pull_n <= floors[i][0] * weight:
                continue
            v[i] += toward * (s.pull_n - floors[i][1] * weight) / m[i] * dt
            x[i] += v[i] * dt
        t += dt
    shown = engine.figures(s)
    assert t == pytest.approx(shown.meet_s, abs=2e-3)
    assert x[0] == pytest.approx(shown.meet_m, abs=1e-2)


def test_the_centre_of_mass_stays_on_smooth_ice_and_moves_with_the_ground():
    for seconds in (0.0, 1.0, 2.5, 99.0):
        assert engine.places(START, seconds)[2] == pytest.approx(6)
    left, right, _ = engine.places(START, 99.0)
    assert left == pytest.approx(right)
    assert engine.places(SKATES, 99.0)[2] == pytest.approx(engine.figures(SKATES).meet_m)
    assert engine.places(WOOD, 5.0) == (0, 9, 6)


def test_what_cannot_be_is_refused():
    for change in (
        {"left_kg": 29.0},
        {"right_kg": 121.0},
        {"left_kg": math.nan},
        {"gap_m": 1.9},
        {"gap_m": 21.0},
        {"pull_n": 0.0},
        {"pull_n": 1101.0},
        {"hauler": "nobody"},
        {"floor_left": "sand"},
        {"floor_right": "sand"},
    ):
        with pytest.raises(ValueError):
            replace(START, **change)
    for seconds in (-1.0, math.inf):
        with pytest.raises(ValueError):
            engine.places(START, seconds)


@pytest.mark.parametrize("case", CASES, ids=lambda c: c.key)
def test_every_check_case_holds_within_its_tolerance(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_values_are_the_ones_the_page_tells():
    values = {case.key: case.measured() for case in CASES}
    assert round(values["meet"], 2) == 4.59
    assert round(values["speeds"], 3) == 0.667
    assert round(values["grip"]) == 706
    assert round(values["shoes"], 2) == 4.87
