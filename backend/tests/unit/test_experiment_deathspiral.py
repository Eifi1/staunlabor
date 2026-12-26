"""The page ``deathspiral``: one circle for two skaters (``pair_spin.py``). Every figure its prose states is held here."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pair_spin as engine

PAGE = engine.Setup()
FREE = replace(PAGE, offset_m=0.0)
CORNERS = [
    engine.Setup(*corner)
    for corner in itertools.product(
        engine.HE_KG, engine.SHE_KG, engine.APART_M, engine.OFFSET_M, engine.TURN_RAD_S, engine.CLOSER
    )
]


def test_the_page_s_pair_turns_in_1_65_s_and_the_arms_hold_822_newtons():
    f = engine.figures(PAGE)
    assert f"{f.turn_s:.2f} {f.arm_n:.0f} {f.arm_kg:.0f}" == "1.65 822 84"
    assert f"{f.she_m:.2f} {f.he_m:.2f} {f.centre_m:.2f}" == "1.14 0.06 0.40"
    assert f"{f.speed_m_s:.1f}" == "4.3"


def test_the_ice_supplies_751_newtons_a_bit_less_than_his_weight():
    f = engine.figures(PAGE)
    assert f"{f.ice_n:.0f} {f.he_n:.0f} {100 * f.ice_share:.0f}" == "751 71 96"
    assert f"{PAGE.he_kg * engine.G0:.0f}" == "785"


def test_a_partner_further_out_moves_the_centre_and_the_ice_holds_more_if_he_stays_where_he_is():
    page = engine.figures(PAGE)
    # With the common centre kept at 0.40 m the distance does not matter; with him kept in his place it does.
    assert engine.figures(replace(PAGE, apart_m=1.5)).ice_n == pytest.approx(page.ice_n)
    further = replace(PAGE, apart_m=1.5, offset_m=1.5 * 50 / 130 - page.he_m)
    held = engine.figures(further)
    assert held.he_m == pytest.approx(page.he_m)
    assert held.centre_m > page.centre_m and held.ice_n > 1.2 * page.ice_n


def test_about_the_common_centre_the_two_hold_each_other_and_the_ice_nothing():
    f = engine.figures(FREE)
    assert f.ice_n == 0.0
    assert f.he_n == pytest.approx(f.arm_n)
    assert f"{f.arm_n:.0f} {f.she_m:.2f} {f.he_m:.2f} {f.lean_deg:.0f}" == "533 0.74 0.46 47"


def test_the_load_on_her_is_twice_her_weight_and_leans_by_59_degrees():
    f = engine.figures(PAGE)
    assert f"{f.load:.2f} {f.lean_deg:.0f}" == "1.95 59"


def test_a_fifth_closer_they_turn_half_as_fast_again_and_the_arms_hold_nearly_twice_as_much():
    f, close = engine.figures(PAGE), engine.figures(replace(PAGE, closer=0.8))
    assert f"{close.turn_rad_s / f.turn_rad_s:.2f} {close.arm_n / f.arm_n:.2f}" == "1.56 1.95"
    assert f"{close.arm_n:.0f} {close.turn_s:.2f} {close.work_j:.0f}" == "1605 1.06 264"


@pytest.mark.parametrize("setup", CORNERS)
def test_arms_and_ice_give_each_of_the_two_just_what_his_circle_needs(setup):
    """Newton for each, from the places alone; along the line, away from the axis on her side positive."""
    f = engine.figures(setup)
    assert f.she_m + f.he_m == pytest.approx(setup.apart_m * setup.closer)
    assert setup.she_kg * f.she_m - setup.he_kg * f.he_m == pytest.approx(
        (setup.she_kg + setup.he_kg) * f.centre_m, abs=1e-9
    )
    # On her only the arms, inwards; on him the arms towards her and the ice away from her.
    assert -f.arm_n == pytest.approx(-setup.she_kg * f.turn_rad_s**2 * f.she_m)
    assert f.arm_n - f.ice_n == pytest.approx(setup.he_kg * f.turn_rad_s**2 * f.he_m, abs=1e-6)
    assert f.he_n == pytest.approx(f.arm_n - f.ice_n, abs=1e-6)


@pytest.mark.parametrize("setup", CORNERS)
def test_pulling_in_keeps_the_angular_momentum_and_costs_the_energy_gained(setup):
    before, after = engine.figures(replace(setup, closer=1.0)), engine.figures(setup)

    def inertia(f):
        return setup.she_kg * f.she_m**2 + setup.he_kg * f.he_m**2

    assert inertia(after) * after.turn_rad_s == pytest.approx(inertia(before) * before.turn_rad_s)
    gained = inertia(after) * after.turn_rad_s**2 / 2 - inertia(before) * before.turn_rad_s**2 / 2
    assert after.work_j == pytest.approx(gained, abs=1e-6)
    assert before.work_j == 0.0


def test_the_work_is_the_arms_pull_along_the_way_in():
    """The arms shorten ``d·s``; the ice's toe stands still. The pull goes as ``1/s³``, summed over small steps."""
    steps = 2000
    total = 0.0
    for i in range(steps):
        s = 0.8 + 0.2 * (i + 0.5) / steps
        f = engine.figures(replace(FREE, closer=s))
        total += f.arm_n * FREE.apart_m * 0.2 / steps
    assert total == pytest.approx(engine.figures(replace(FREE, closer=0.8)).work_j, rel=1e-6)


def test_he_is_on_the_axis_or_on_her_side_when_the_common_centre_lies_far_out():
    assert engine.figures(replace(PAGE, offset_m=0.46)).he_m == pytest.approx(0.0015, abs=1e-4)
    far = engine.figures(replace(PAGE, offset_m=0.8))
    assert far.he_n < 0 < far.arm_n < far.ice_n


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"he_kg": 49.0}, "50 to 100 kg"),
        ({"she_kg": 81.0}, "40 to 80 kg"),
        ({"apart_m": 1.0}, "1.1 to 1.8 m"),
        ({"offset_m": -0.1}, "0 to 0.8 m"),
        ({"turn_rad_s": math.nan}, "1 to 5 rad/s"),
        ({"closer": 0.6}, "0.7 to 1"),
    ],
)
def test_a_setup_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("deathspiral")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"equal": "277.93", "twins": "2.50", "ice": "750.00", "centre": "0.46", "tilt": "59.18", "closer": "1605.41"}
    assert {key: f"{checked[key].expected:.2f}" for key in said} == said
    assert f"{checked['ice'].measured:.2f}" == "750.88"
