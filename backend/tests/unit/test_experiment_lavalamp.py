"""The lamp in which wax rises and sinks (the page ``lavalamp``): every figure its texts state, water and wax against their sources, the balls'
rounds against another reckoning, the lamps too cool and too hot, the refusals and the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lavalamp_figures as figures
from staunlabor.domain.experiments.lava_lamp import (
    DROP_K,
    DT_S,
    FOOT_C,
    HEAVY_KG_M3,
    HEAVY_PCT,
    HEAVY_W_M_K,
    RADII_M,
    WATER_KG_M3,
    WATER_PA_S,
    WATER_PRANDTL,
    WATER_W_M_K,
    WAX_FALL,
    WAX_KG_M3,
    WAX_W_M_K,
    WAY_M,
    Ball,
    Cycle,
    Setup,
    even_c,
    lag_s,
    step,
    water_at_c,
    water_kg_m3,
    wax_kg_m3,
)

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/lavalamp"
PAGE = Setup()
SMALL, MIDDLE, LARGE = 0, 1, 2


def _round(s: Setup, ball: int) -> Cycle:
    cycle = figures(s).cycles[ball]
    assert cycle is not None
    return cycle


def _minutes(c: Cycle) -> float:
    return (c.warm_s + c.rise_s + c.cool_s + c.sink_s) / 60


def test_water_weighs_what_the_institute_of_standards_says():
    # NIST Chemistry WebBook, 1 atm.
    for temp_c, density in ((30, 995.64945), (40, 992.21635), (50, 988.03505), (60, 983.19582), (70, 977.76463)):
        assert water_kg_m3(temp_c) == pytest.approx(density, abs=0.006)


def test_wax_expands_twice_as_much_as_water_and_pure_wax_always_floats():
    def expands(density) -> float:
        return (density(48.0) - density(50.0)) / 2 / density(49.0)

    ratio = expands(lambda c: wax_kg_m3(PAGE.heavy_pct, c)) / expands(water_kg_m3)
    assert ratio == pytest.approx(2.15, abs=0.05)
    pure = WAX_KG_M3 - WAX_FALL * 313.15
    assert pure == pytest.approx(769, abs=0.5)
    assert wax_kg_m3(0.0, 40.0) == pytest.approx(pure)
    assert pytest.approx(0.6, abs=0.01) == HEAVY_KG_M3 / water_kg_m3(20.0) - 1


def test_the_two_weigh_the_same_at_one_temperature_and_a_degree_makes_half_a_gram():
    even = figures(PAGE).even_c
    assert even == pytest.approx(49.3, abs=0.05)
    assert wax_kg_m3(PAGE.heavy_pct, even) == pytest.approx(water_kg_m3(even), abs=1e-9)
    assert water_kg_m3(even) == pytest.approx(1000, rel=0.012)
    for off in (-1.0, 1.0):
        excess = wax_kg_m3(PAGE.heavy_pct, even + off) - water_kg_m3(even + off)
        assert excess == pytest.approx(-0.5 * off, abs=0.02)


def test_a_tenth_of_a_per_cent_shifts_it_by_more_than_a_degree():
    assert even_c(45.5) - even_c(45.4) == pytest.approx(1.3, abs=0.05)
    assert even_c(46.4) - even_c(45.4) == pytest.approx(14, abs=0.5)
    assert figures(replace(PAGE, heavy_pct=46.4)).state == "lies"


def test_the_rounds_the_page_states():
    small, middle, large = (_round(PAGE, ball) for ball in (SMALL, MIDDLE, LARGE))
    assert [round(_minutes(c), 1) for c in (small, middle, large)] == [3.2, 6.2, 11.8]
    assert (middle.warm_s + middle.cool_s) / _minutes(middle) / 60 == pytest.approx(0.93, abs=0.005)
    assert middle.rise_s == pytest.approx(13, abs=0.5)
    assert (round(middle.leaves_foot_c, 1), round(middle.leaves_top_c, 1)) == (52.6, 45.7)
    assert RADII_M[LARGE] / RADII_M[SMALL] == pytest.approx(2)
    assert _minutes(large) / _minutes(small) == pytest.approx(3.6, abs=0.05)
    assert (WAY_M, DT_S) == (0.2, 1 / 20)


def test_a_ball_leaves_when_it_weighs_as_much_as_the_water_at_its_end():
    middle = _round(PAGE, MIDDLE)
    top_c = PAGE.foot_c - PAGE.drop_k
    assert wax_kg_m3(PAGE.heavy_pct, middle.leaves_foot_c) == pytest.approx(water_kg_m3(PAGE.foot_c), abs=1e-9)
    assert wax_kg_m3(PAGE.heavy_pct, middle.leaves_top_c) == pytest.approx(water_kg_m3(top_c), abs=1e-9)


def test_stepped_as_the_page_steps_it_the_ball_goes_round_in_the_same_time():
    ball, left, was = Ball(0.0, 0.0, PAGE.foot_c - PAGE.drop_k), [], 0.0
    for k in range(20 * 60 * 17):
        ball = step(PAGE, RADII_M[MIDDLE], ball)
        if was == 0.0 and ball.z_m > 0:
            left.append(k * DT_S)
        was = ball.z_m
    assert len(left) == 3
    for one, next_one in itertools.pairwise(left):
        assert next_one - one == pytest.approx(60 * _minutes(_round(PAGE, MIDDLE)), abs=0.5)


def test_on_its_way_up_the_water_beside_it_only_gets_heavier():
    ball = Ball(0.0, 0.0, _round(PAGE, MIDDLE).leaves_foot_c)
    pushes = []
    while ball.z_m < WAY_M:
        ball = step(PAGE, RADII_M[MIDDLE], ball)
        pushes.append(water_kg_m3(water_at_c(PAGE, ball.z_m)) - wax_kg_m3(PAGE.heavy_pct, ball.wax_c))
    assert all(after > before for before, after in itertools.pairwise(pushes))


def test_the_buttons_lamps_too_cool_and_too_hot_do_not_go_round():
    cool, hot = figures(replace(PAGE, foot_c=48.0)), figures(replace(PAGE, foot_c=66.0))
    assert (figures(PAGE).state, cool.state, hot.state) == ("goes", "lies", "floats")
    assert cool.cycles == hot.cycles == (None, None, None)
    for lamp, end in ((replace(PAGE, foot_c=48.0), 0.0), (replace(PAGE, foot_c=66.0), WAY_M)):
        ball = Ball(WAY_M / 2, 0.0, lamp.foot_c - lamp.drop_k / 2)
        for _ in range(20 * 3600):
            ball = step(lamp, RADII_M[MIDDLE], ball)
        assert ball.z_m == end


def test_the_lamp_goes_only_with_the_balance_between_its_two_temperatures():
    for foot in range(48, 69, 4):
        for drop in (0.0, 5.0, 12.0, 20.0):
            for tenths in range(430, 471, 4):
                s = Setup(float(foot), drop, tenths / 10)
                now = figures(s)
                assert (now.state == "goes") == (foot - drop < now.even_c < foot)


def test_a_small_ball_may_turn_round_on_the_way():
    lamp = Setup(51.0, 0.5, 45.5)
    now = figures(lamp)
    assert now.state == "goes"
    assert now.cycles[SMALL] is None
    assert now.cycles[MIDDLE] is not None


def test_a_ball_that_warms_steadily_lags_its_surface_by_a_fifth_of_its_radius():
    # q·R/(5k): the mean of the parabola T_s − q/(2kR)·(R² − r²), shell by shell.
    n = 2000
    shells = [(i + 0.5) / n for i in range(n)]
    mean = sum(3 * x * x * (1 - x * x) / 2 for x in shells) / n
    assert mean == pytest.approx(1 / 5, abs=1e-6)
    # And heat comes faster to a ball that moves.
    assert lag_s(45.4, 0.01, 0.05) < lag_s(45.4, 0.01, 0.0)
    assert math.exp(-1) == pytest.approx(0.37, abs=0.005)


def test_with_water_that_flows_beside_a_resting_ball_the_waits_were_a_good_forty_per_cent_shorter():
    # Churchill's formula for a sphere, the water by 1 to 5 K warmer or cooler than the ball's surface; its expansion 4.6e-4 a kelvin.
    share = PAGE.heavy_pct / 100
    inside = 1 / (5 * ((1 - share) * WAX_W_M_K + share * HEAVY_W_M_K))
    for radius in RADII_M:
        for warmer in (1.0, 5.0):
            grashof = 9.81 * 4.6e-4 * warmer * (2 * radius) ** 3 * (WATER_KG_M3 / WATER_PA_S) ** 2
            rises = 0.589 * (grashof * WATER_PRANDTL) ** 0.25 / (1 + (0.469 / WATER_PRANDTL) ** (9 / 16)) ** (4 / 9)
            still, flows = (2 / (nusselt * WATER_W_M_K) + inside for nusselt in (2.0, 2.0 + rises))
            # A wait is as long as the ball's lag, whatever the temperatures.
            assert 0.40 < 1 - flows / still < 0.47


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"foot_c": 47.9}, "48 to 68"),
        ({"foot_c": math.nan}, "48 to 68"),
        ({"drop_k": 20.1}, "0 to 20"),
        ({"heavy_pct": 42.9}, "43 to 47"),
    ],
)
def test_it_refuses_what_the_sliders_cannot_set(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        Setup(**change)


def test_the_wax_is_liquid_wherever_the_sliders_go():
    assert FOOT_C[0] - DROP_K[1] == 28
    # The balance lies where it is looked for at both ends of the share.
    assert 20 < even_c(HEAVY_PCT[0]) < even_c(HEAVY_PCT[1]) < 80


def test_the_check_cases_hold():
    held = {r.key: r for r in results("lavalamp")}
    assert set(held) == {"works", "water", "heavy", "even", "lighter", "round"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert {key for key, r in held.items() if r.derived} == {"even", "lighter", "round"}
    # The titles' and steps' figures.
    assert (
        f"{held['even'].expected:.2f} {held['lighter'].expected:.1f} {held['round'].expected:.2f}" == "49.28 2.8 6.21"
    )
    assert pytest.approx(982.9, abs=0.05) == 1 / (0.546 / 758.7 + 0.454 / 1524.9)
    assert pytest.approx(49.28, abs=0.006) == 45 + 5 * 2.24 / (2.24 + 0.38)
    assert [round(wax_kg_m3(45.4, c) - water_kg_m3(c), 2) for c in (45, 50)] == [2.24, -0.38]


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_figures_stand_in_every_language(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["lavalamp"]
    comma = code in ("es", "fr", "it", "hu")
    for part, key, stated in (
        ("model", "even", "49.3"),
        ("model", "waits", "6.2 93 13 3.6"),
        ("computed", "stuff", "769 40 60"),
        ("computed", "numbers", "52.6 45.7 3.2 11.8"),
        ("computed", "left_out", "20 45.4 40 28"),
        ("sweet", "recipe", "1.3 14"),
        ("sweet", "over", "52.6 45.7"),
        ("sweet", "real", "2009"),
    ):
        for figure in stated.split():
            assert (figure.replace(".", ",") if comma else figure) in words[part][key], (part, key, figure)
