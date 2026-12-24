"""Stopping in a tenth of a second: the engine, its checks and every figure the page's prose states."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.airbag import CASES
from staunlabor.domain.experiments import crash_crumple as engine
from staunlabor.domain.experiments.crash_crumple import Crash, figures, moment

#: How much the test car's door openings differed at most afterwards, m (NHTSA M20255204, data sheet 12).
TEST_DOORS_M = 0.003
PAGE = Crash()
CRASHES = [
    PAGE,
    Crash(hold="bag"),
    Crash(hold="none"),
    Crash(slack_m=0.05),
    Crash(crumple_m=0.05, slack_m=0.1),
    Crash(crumple_m=0.05, hold="none"),
    Crash(120.0, 1.0, 0.1, "bag"),
    Crash(crumple_m=0.305, hold="none"),
]


def test_the_page_starts_at_16_g_over_60_centimetres_where_the_car_has_22() -> None:
    f = figures(PAGE)
    assert f.car_g == pytest.approx(21.9, abs=0.05)
    assert f.person_g == pytest.approx(16.4, abs=0.05)
    assert f.way_m == pytest.approx(0.45 + 0.15)
    assert (1000 * f.car_s, 1000 * f.person_s) == pytest.approx((65, 86), abs=0.5)
    assert f.fall_m == pytest.approx(9.8, abs=0.05)
    assert f.caught_kmh == 0 == f.caught_s


def test_the_airbag_makes_70_centimetres_a_tenth_of_a_second_and_14_g() -> None:
    f = figures(Crash(hold="bag"))
    assert f.way_m == pytest.approx(0.70)
    assert f.person_g == pytest.approx(14.1, abs=0.05)
    assert 1000 * f.person_s == pytest.approx(101, abs=0.5)


def test_a_stiff_front_and_twice_the_crumple_way() -> None:
    assert figures(Crash(crumple_m=0.05)).car_g == pytest.approx(197, abs=0.5)
    assert figures(Crash(crumple_m=0.9)).car_g == pytest.approx(figures(PAGE).car_g / 2)


def test_five_centimetres_of_slack_cost_25_of_60_and_ten_make_belt_and_airbag_alike() -> None:
    f = figures(Crash(slack_m=0.05))
    assert f.way_m == pytest.approx(0.35)
    assert f.person_g == pytest.approx(28, abs=0.5)
    # What the dummy flies unbraked.
    assert 50 / 3.6 * f.caught_s == pytest.approx(0.30)
    belt, bag = figures(Crash(slack_m=0.1)), figures(Crash(slack_m=0.1, hold="bag"))
    assert belt.person_g == pytest.approx(bag.person_g) == pytest.approx(35.7, abs=0.05)
    assert belt.free_m + belt.give_m == pytest.approx(0.25) == bag.free_m + bag.give_m


def test_without_a_belt_the_crumple_way_is_nearly_wasted() -> None:
    f = figures(Crash(hold="none"))
    assert f.person_g == pytest.approx(131, abs=0.5)
    assert (1000 * f.caught_s, 1000 * f.car_s) == pytest.approx((53, 65), abs=0.5)
    assert f.caught_kmh == pytest.approx(41, abs=0.5)
    assert f.way_m == pytest.approx(0.075, abs=5e-4)
    assert figures(Crash(crumple_m=0.05, hold="none")).person_g == pytest.approx(161, abs=0.5)
    # A long front still helps him: at the slider's end less than half of what the shortest gives.
    longest = figures(Crash(crumple_m=0.80, hold="none")).person_g
    assert longest == pytest.approx(73.8, abs=0.05) and longest < 161 / 2
    # The free way is five times the pad: six times as hard as the car.
    assert f.free_m / f.give_m == pytest.approx(5)
    assert f.person_g / f.car_g == pytest.approx(6)


def test_the_ways_in_the_car_are_the_ones_the_page_names() -> None:
    assert (engine.BELT_GIVE_M, engine.BAG_REACH_M, engine.ROOM_M) == (0.15, 0.25, 0.305)
    assert pytest.approx(0.06, abs=0.0015) == engine.PAD_M
    assert pytest.approx(0.2 * 0.3048, abs=1e-4) == engine.PAD_M
    assert pytest.approx(engine.BAG_REACH_M) == engine.BELT_GIVE_M + engine.SLACK_MOST
    assert engine.BAG_REACH_M < engine.ROOM_M


def test_the_real_dummy_was_slowed_far_harder_than_the_models() -> None:
    assert (engine.TEST_KMH, engine.TEST_CRUMPLE_M) == (56.66, 0.447)
    # The front gave by 44.7 cm, the cabin by 3 mm at most: less than a hundredth of it.
    assert 1000 * TEST_DOORS_M == 3 and engine.TEST_CRUMPLE_M / 100 > TEST_DOORS_M
    f = figures(Crash(engine.TEST_KMH, engine.TEST_CRUMPLE_M, 0.0, "bag"))
    assert f.person_g == pytest.approx(18.1, abs=0.05)
    assert pytest.approx(46.5, abs=0.05) == engine.TEST_CHEST_G > 2.5 * f.person_g
    # It peaked while the model's dummy is still being slowed.
    assert pytest.approx(0.0715) == engine.TEST_CHEST_S < f.person_s


def test_the_airbags_times_and_the_risks_are_the_sources() -> None:
    assert (engine.BAG_LIT_S, engine.BAG_FULL_S) == (0.015, 0.05)
    assert figures(Crash(hold="none")).caught_s == pytest.approx(engine.BAG_FULL_S, abs=0.005)
    assert engine.RISK_LESS == {"both": 61, "belt": 50, "bag": 34}


@pytest.mark.parametrize("c", CRASHES)
def test_the_motion_loses_all_speed_and_ends_where_the_figures_say(c: Crash) -> None:
    f = figures(c)
    end = moment(c, f.person_s + 1)
    assert end.car_m == pytest.approx(c.crumple_m)
    assert end.person_m - end.car_m == pytest.approx(f.free_m + f.give_m)
    assert (end.car_kmh, end.person_kmh, end.car_g, end.person_g) == pytest.approx((0, 0, 0, 0), abs=1e-6)
    # Way and deceleration are the speed's integral and slope, and the way never exceeds what there is.
    steps = 4000
    dt = f.person_s / steps
    shots = [moment(c, k * dt) for k in range(steps + 1)]
    mid = [moment(c, (k + 0.5) * dt) for k in range(steps)]
    assert sum(m.person_kmh / 3.6 * dt for m in mid) == pytest.approx(shots[-1].person_m, rel=1e-3)
    assert sum(m.person_g * engine.G0 * dt for m in mid) == pytest.approx(c.kmh / 3.6, rel=1e-2)
    assert all(b.person_m >= a.person_m - 1e-9 and b.person_kmh <= a.person_kmh + 1e-9 for a, b in pairwise(shots))
    assert all(m.person_m - m.car_m <= f.free_m + f.give_m + 1e-9 for m in shots)
    # The hardest braking anywhere is the figure's.
    assert max(m.person_g for m in shots) == pytest.approx(f.person_g)


def test_the_three_formulas_meet_where_they_change_over() -> None:
    # p = √(ds) − d for the unbelted dummy, and d = s.
    s = (engine.ROOM_M + engine.PAD_M) ** 2 / engine.ROOM_M
    for at in (s, engine.ROOM_M):
        below, above = (figures(Crash(crumple_m=at + e, hold="none")) for e in (-1e-7, 1e-7))
        assert below.way_m == pytest.approx(above.way_m, rel=1e-4)
        assert below.person_s == pytest.approx(above.person_s, rel=1e-3)


def test_slack_never_helps_and_neither_does_a_stiffer_front() -> None:
    for hold in ("belt", "bag"):
        for crumple in (0.05, 0.2, 0.45, 1.0):
            hard = [figures(Crash(50.0, crumple, k / 100, hold)).person_g for k in range(11)]
            assert all(b >= a for a, b in pairwise(hard)), (hold, crumple)
    for hold in engine.HOLDS:
        by_way = [figures(Crash(50.0, k / 100, 0.0, hold)).person_g for k in range(5, 101)]
        assert all(b <= a for a, b in pairwise(by_way)), hold


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"kmh": 5.0}, "10 to 130"),
        ({"crumple_m": 0.0}, "0.02 to 1.5"),
        ({"slack_m": math.nan}, "naught to 0.1"),
        ({"hold": "hands"}, "the hold is"),
    ],
)
def test_the_engine_refuses_what_it_does_not_model(change: dict[str, float | str], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="time runs on"):
        moment(PAGE, -1.0)


def test_the_checks_hold_and_say_what_the_page_says() -> None:
    worked = {c.key: c.expected() for c in CASES}
    assert worked == {
        "foot": 30.0,
        "stretch": 20.0,
        "unbelted": 150.0,
        "fall": 10.0,
        "slack": 0.35,
        "early": pytest.approx(131.1, abs=0.05),
    }
    for c in CASES:
        assert c.measured() == pytest.approx(c.expected(), rel=c.tolerance), c.key
    measured = {c.key: c.measured() for c in CASES}
    assert measured["foot"] == pytest.approx(30.09, abs=0.005)
    assert measured["stretch"] == pytest.approx(20.16, abs=0.005)
    assert measured["unbelted"] == pytest.approx(150.3, abs=0.05)
    assert measured["fall"] == pytest.approx(9.84, abs=0.005)
    f = figures(Crash(hold="none"))
    assert f.caught_kmh == pytest.approx(41.16, abs=0.005)
    assert f.person_g - f.car_g == pytest.approx(109.3, abs=0.05)
