"""Twice as fast, four times as far: the engine, its checks and every figure the page's prose states."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.brakes import CASES
from staunlabor.domain.experiments import braking_distance as engine
from staunlabor.domain.experiments.braking_distance import Cars, figures

#: How often some antilocks release and apply the brake, a second (English Wikipedia, "Anti-lock braking system").
ANTILOCK_PER_S = 15
PAGE = Cars()


def test_where_the_car_from_fifty_stands_the_one_from_sixty_still_does_fifty() -> None:
    f = figures(PAGE)
    assert (f.slow.reaction_m, f.slow.braking_m, f.slow.stop_m) == pytest.approx((27.8, 9.8, 37.6), abs=0.05)
    assert (f.fast.reaction_m, f.fast.braking_m, f.fast.stop_m) == pytest.approx((33.3, 14.2, 47.5), abs=0.05)
    assert f.further_m == pytest.approx(9.9, abs=0.05)
    assert f.rest_kmh == pytest.approx(50.1, abs=0.05)
    assert not f.unbraked
    assert f.deceleration == pytest.approx(9.8, abs=0.05)
    assert f.fast.reaction_m - f.slow.reaction_m == pytest.approx(5.6, abs=0.05)
    assert f.braking_ratio == pytest.approx(1.44)


def test_the_squares_of_the_trick() -> None:
    assert (60**2, 50**2, 60**2 - 50**2) == (3600, 2500, 1100)
    assert figures(PAGE).floor_kmh == pytest.approx(33.2, abs=0.05)
    assert figures(PAGE).floor_kmh ** 2 == pytest.approx(1100)
    # The 5.6 m the faster car runs on unbraked are worth another 1412.
    unbraked = 2 * figures(PAGE).deceleration * (10 / 3.6 * 2) * 3.6**2
    assert unbraked == pytest.approx(1412, abs=0.5)
    assert 1100 + unbraked == pytest.approx(figures(PAGE).rest_kmh ** 2)
    assert math.sqrt(1100 + 1412) == pytest.approx(50, abs=0.5)


def test_one_second_of_reaction_leaves_42_and_none_33_on_every_road() -> None:
    assert figures(replace(PAGE, reaction_s=1.0)).rest_kmh == pytest.approx(42.5, abs=0.05)
    for road in engine.ROADS:
        for brakes in engine.BRAKES:
            f = figures(Cars(reaction_s=0.0, road=road, brakes=brakes))
            assert f.rest_kmh == pytest.approx(f.floor_kmh)


def test_the_speed_left_follows_the_pages_formula() -> None:
    for c in (PAGE, Cars(road="wet"), Cars(80, 30, 0.7, "snow", "locked"), Cars(road="ice")):
        f = figures(c)
        a, v1, v2 = f.deceleration, c.slow_kmh / 3.6, f.fast_kmh / 3.6
        assert f.rest_kmh / 3.6 == pytest.approx(math.sqrt(v2**2 - v1**2 + 2 * a * c.reaction_s * (v2 - v1)))
        assert not f.unbraked


def test_where_thirty_stands_fifty_has_not_begun_to_brake() -> None:
    f = figures(Cars(slow_kmh=30.0, more_kmh=20.0))
    assert f.slow.stop_m == pytest.approx(20.2, abs=0.05) and f.slow.stop_m < f.fast.reaction_m
    assert f.unbraked and f.rest_kmh == 50


def test_twice_the_speed_is_four_times_the_braking_way_and_two_and_a_half_the_stopping_way() -> None:
    f = figures(Cars(more_kmh=50.0))
    assert f.fast.braking_m == pytest.approx(39.3, abs=0.05)
    assert f.fast.braking_m == pytest.approx(4 * f.slow.braking_m)
    assert f.fast.stop_m == pytest.approx(94.9, abs=0.05)
    assert f.fast.stop_m / f.slow.stop_m == pytest.approx(2.5, abs=0.05)


def test_a_slippery_road_leaves_less_speed_there_but_needs_far_more_way() -> None:
    braking = {road: figures(Cars(road=road)).slow.braking_m for road in engine.ROADS}
    assert braking == {
        "dry": pytest.approx(9.8, abs=0.05),
        "wet": pytest.approx(12.0, abs=0.05),
        "snow": pytest.approx(32.8, abs=0.05),
        "ice": pytest.approx(98.4, abs=0.05),
    }
    rest = {road: figures(Cars(road=road)).rest_kmh for road in engine.ROADS}
    assert rest["ice"] == pytest.approx(35.2, abs=0.05)
    assert rest["dry"] > rest["wet"] > rest["snow"] > rest["ice"] > 33


def test_the_council_reckons_the_wet_road_a_little_worse_and_a_grip_of_0_7_takes_14_metres() -> None:
    v = 50 / 3.6
    assert v**2 / (2 * 0.75 * engine.G0) == pytest.approx(13.1, abs=0.05)
    assert v**2 / (2 * 0.7 * engine.G0) == pytest.approx(14, abs=0.1)


def test_the_best_slip_is_the_curves_top_and_a_locked_wheel_holds_less() -> None:
    best = {"dry": 18, "wet": 9, "snow": 31, "ice": 39}
    top = {"dry": 1.0, "wet": 0.82, "snow": 0.3, "ice": 0.1}
    for road, percent in best.items():
        slip = engine.best_slip(road)
        assert 100 * slip == pytest.approx(percent, abs=0.5)
        assert engine.grip(road, slip) == pytest.approx(top[road])
        assert all(engine.grip(road, k / 1000) <= top[road] * (1 + 1e-12) for k in range(1001))
        assert engine.grip(road, 0) == 0
    held = {road: engine.grip(road, 1.0) for road in best}
    assert held["dry"] == pytest.approx(0.91, abs=0.005) and held["wet"] == pytest.approx(0.64, abs=0.005)
    longer = {
        r: figures(Cars(road=r, brakes="locked")).slow.braking_m / figures(Cars(road=r)).slow.braking_m for r in best
    }
    assert 100 * (longer["dry"] - 1) == pytest.approx(9, abs=0.5)
    assert 100 * (longer["wet"] - 1) == pytest.approx(29, abs=0.5)
    # The model's antilock never needs more way than locked wheels; a real one may.
    assert all(ratio > 1 for ratio in longer.values())
    # What the source gives for real tyres: the most deceleration at 8 to 25 % of slip.
    assert all(8 <= best[road] <= 25 for road in ("dry", "wet"))
    assert all(best[road] > 25 for road in ("snow", "ice"))


def test_a_real_antilock_has_worked_many_times_before_the_car_stands() -> None:
    f = figures(PAGE)
    assert ANTILOCK_PER_S == 15 and ANTILOCK_PER_S * (f.slow.stop_s - PAGE.reaction_s) > 20


@pytest.mark.parametrize("c", [PAGE, Cars(road="ice", reaction_s=0.0), Cars(120, 50, 0.4, "wet", "locked")])
def test_the_cars_ways_and_speeds_agree_and_end_standing(c: Cars) -> None:
    f = figures(c)
    for kmh, stop in ((c.slow_kmh, f.slow), (f.fast_kmh, f.fast)):
        assert engine.way_m(c, kmh, stop.stop_s) == pytest.approx(stop.stop_m)
        assert engine.way_m(c, kmh, stop.stop_s + 60) == pytest.approx(stop.stop_m)
        assert engine.speed_at_kmh(c, kmh, stop.stop_m + 1) == 0
        middle = (c.reaction_s + stop.stop_s) / 2
        step = 1e-4
        slope = (engine.way_m(c, kmh, middle + step) - engine.way_m(c, kmh, middle - step)) / (2 * step)
        assert engine.speed_at_kmh(c, kmh, engine.way_m(c, kmh, middle)) == pytest.approx(slope * 3.6, rel=1e-6)
    assert engine.way_m(c, 50.0, c.reaction_s) == pytest.approx(50 / 3.6 * c.reaction_s)


def test_equal_cars_stand_side_by_side() -> None:
    f = figures(Cars(more_kmh=0.0))
    assert f.further_m == 0 == f.floor_kmh
    assert f.rest_kmh == pytest.approx(0, abs=1e-5)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"slow_kmh": 5.0}, "10 to 200"),
        ({"more_kmh": -1.0}, "naught to 100"),
        ({"reaction_s": math.nan}, "naught to 5"),
        ({"road": "sand"}, "the road is"),
        ({"brakes": "none"}, "the brakes are"),
    ],
)
def test_the_engine_refuses_what_it_does_not_model(change: dict[str, float | str], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_engine_refuses_broken_slips_places_and_times() -> None:
    with pytest.raises(ValueError, match="the road is"):
        engine.grip("sand", 0.1)
    with pytest.raises(ValueError, match="the road is"):
        engine.best_slip("sand")
    with pytest.raises(ValueError, match="the slip is"):
        engine.grip("dry", 1.1)
    with pytest.raises(ValueError, match="a place"):
        engine.speed_at_kmh(PAGE, 50.0, -1.0)
    with pytest.raises(ValueError, match="time runs on"):
        engine.way_m(PAGE, 50.0, math.inf)


def test_the_checks_hold_and_say_what_the_page_says() -> None:
    worked = {c.key: c.expected() for c in CASES}
    assert worked == {
        "fifty": 37.6,
        "sixty": 14.2,
        "hundred": 39.3,
        "thirty": 50.0,
        "ice": pytest.approx(33.166, abs=5e-4),
        "locked": pytest.approx(0.6372, abs=5e-5),
    }
    for c in CASES:
        assert c.measured() == pytest.approx(c.expected(), rel=c.tolerance), c.key
    measured = {c.key: c.measured() for c in CASES}
    assert (measured["fifty"], measured["sixty"], measured["hundred"]) == pytest.approx(
        (37.613, 14.163, 39.341), abs=5e-4
    )
