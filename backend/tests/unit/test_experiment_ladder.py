"""The leaning ladder: its balance found a second way, its limits, and every figure the page's prose states."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import ladder as checks
from staunlabor.domain.experiments import leaning_ladder as e

PAGE = e.Setup()
FOUR = replace(PAGE, angle_deg=math.degrees(math.atan(4)))


def _stands(s: e.Setup, place: float) -> bool:
    """The balance searched blindly: is there a push and a rub of the wall that both frictions allow?"""
    weight = (s.climber_kg + s.ladder_kg) * e.G0
    turning = (s.climber_kg * place + s.ladder_kg / 2) * e.G0
    angle = math.radians(s.angle_deg)
    for k in range(-400, 401):
        rub = k / 400 * s.wall_friction
        push = turning * math.cos(angle) / (math.sin(angle) + rub * math.cos(angle) or math.nan)
        # The wall cannot pull: a negative push is no balance.
        if 0 <= push <= s.friction * (weight - rub * push) * (1 + 1e-12):
            return True
    return False


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize("wall", [0.0, 0.5, 1.2])
@pytest.mark.parametrize("angle", [45.0, 65.0, 80.0])
@pytest.mark.parametrize("place", [0.0, 0.3, 0.5, 1.0])
def test_the_friction_needed_is_the_least_with_which_any_balance_exists(wall, angle, place):
    s = replace(PAGE, wall_friction=wall, angle_deg=angle)
    need = e.needed(s, place)
    lowest, highest = e.FRICTION
    if need * 1.0001 >= lowest:
        assert _stands(replace(s, friction=need * 1.0001), place)
    if need * 0.9999 >= lowest:
        assert not _stands(replace(s, friction=min(highest, need * 0.9999)), place)


@pytest.mark.parametrize("wall", [0.0, 0.7])
def test_at_the_furthest_place_the_feet_need_all_the_friction(wall):
    s = replace(PAGE, wall_friction=wall)
    place = e.furthest(s)
    assert place is not None and 0.5 < place < 1
    assert e.needed(s, place) == pytest.approx(s.friction, rel=1e-12)


def test_the_page_starts_with_a_ladder_that_slips_two_thirds_up():
    got = e.figures(PAGE, 0)
    assert got.furthest == pytest.approx(0.672, abs=5e-4)  # 67 %
    assert got.furthest * e.LENGTH_M == pytest.approx(3.36, abs=5e-3)
    assert got.empty == pytest.approx(0.233, abs=5e-4)
    assert got.needed == pytest.approx(0.039, abs=5e-4)
    assert e.needed(PAGE, 1) == pytest.approx(0.427, abs=6e-4)
    assert got.steepness == pytest.approx(2.14, abs=5e-3)
    assert got.top_deg == pytest.approx(71.9, abs=0.05)
    assert got.holds and not e.figures(PAGE, 0.68).holds


def test_at_60_degrees_the_empty_ladder_stands_and_the_climber_gets_just_past_the_middle():
    flat = replace(PAGE, angle_deg=60.0)
    assert e.figures(flat, 0).empty == pytest.approx(0.289, abs=5e-4)
    assert e.furthest(flat) == pytest.approx(0.52, abs=5e-3)


@pytest.mark.parametrize("climber", [10.0, 40.0, 75.0, 150.0])
@pytest.mark.parametrize("wall", [0.0, 0.6])
def test_at_the_middle_every_climber_leaves_the_need_as_the_empty_ladders(climber, wall):
    s = replace(PAGE, climber_kg=climber, wall_friction=wall)
    empty = e.figures(s, 0).empty
    assert e.needed(s, 0.5) == pytest.approx(empty, rel=1e-12)
    assert e.needed(s, 0.49) < empty < e.needed(s, 0.51)


def test_a_heavier_climber_gets_hardly_less_far():
    assert e.furthest(replace(PAGE, climber_kg=40.0)) == pytest.approx(0.70, abs=5e-3)
    assert e.furthest(replace(PAGE, climber_kg=110.0)) == pytest.approx(0.66, abs=5e-3)


def test_one_out_for_four_up_needs_less_than_a_quarter_whoever_climbs_however_high():
    assert FOUR.angle_deg == pytest.approx(76.0, abs=0.05)
    assert e.needed(FOUR, 1) == pytest.approx(0.229, abs=5e-4)
    assert e.needed(replace(FOUR, climber_kg=150.0, ladder_kg=5.0), 1) < 0.25
    assert e.furthest(replace(FOUR, friction=0.25)) == 1.0


def test_a_flatter_ladder_needs_three_quarters_more():
    more = e.needed(PAGE, 0.5) / e.needed(replace(PAGE, angle_deg=75.0), 0.5) - 1
    assert more == pytest.approx(0.74, abs=5e-3)


def test_a_rough_wall_helps_a_little():
    assert e.furthest(replace(PAGE, wall_friction=0.5)) == pytest.approx(0.73, abs=5e-3)


def test_wood_on_wood_by_the_textbooks_table_holds_to_the_top():
    # OpenStax, University Physics 1, table 6.1: wood on wood, static, 0.5.
    assert e.furthest(replace(PAGE, friction=0.5)) == 1.0


def test_a_ladder_that_falls_alone_can_stand_under_someone_low_down():
    s = replace(PAGE, friction=0.2)
    assert e.figures(s, 0).empty > s.friction
    assert 0 < e.furthest(s) < 0.5


def test_a_ladder_can_slip_under_a_climber_on_its_feet():
    s = replace(PAGE, friction=0.05, angle_deg=45.0)
    assert e.furthest(s) is None
    # Without a climber there is no place to get to.
    assert e.furthest(replace(s, climber_kg=0.0)) is None
    assert e.furthest(replace(PAGE, climber_kg=0.0)) == 1.0


def test_the_flattest_angle_for_the_top_is_where_the_top_just_holds():
    for wall in (0.0, 0.5):
        s = replace(PAGE, wall_friction=wall)
        at = replace(s, angle_deg=e.top_angle(s))
        assert e.needed(at, 1) == pytest.approx(s.friction, rel=1e-12)


@pytest.mark.parametrize(
    "bad",
    [
        {"angle_deg": 44.0},
        {"angle_deg": math.nan},
        {"friction": 0.0},
        {"wall_friction": 1.3},
        {"climber_kg": 151.0},
        {"ladder_kg": 4.0},
    ],
)
def test_a_setting_out_of_bounds_is_refused(bad):
    with pytest.raises(ValueError):
        e.Setup(**bad)


@pytest.mark.parametrize("place", [-0.1, 1.1, math.nan])
def test_a_place_off_the_ladder_is_refused(place):
    with pytest.raises(ValueError):
        e.figures(PAGE, place)
