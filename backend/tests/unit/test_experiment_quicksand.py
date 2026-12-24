"""The quicksand's engine against what its page states.

Every figure of the page's sentences is asserted here: three fifths of quartz grains in water weigh 1990 kg/m³, twice
a person; the water must push with 0.99; the man stops at 1.03 m of 1.74 m, just below the navel, the woman at 1.00 m;
half the body is under; 72 kg on top take the man under; in plain water nothing is left over. Then the balance of
weight and buoyancy, the refusals and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import quicksand_buoyancy as quicksand
from staunlabor.domain.experiments import quicksand_figures

pytestmark = pytest.mark.unit

START = quicksand.Setup()
#: The speed the researchers' estimate of the force on a foot is for (National Geographic, 2005), cm/s.
FOOT_CM_S = 1.0


def test_three_fifths_of_quartz_in_water_weigh_twice_as_much_as_a_person():
    f = quicksand_figures(START)
    assert START.solids == 0.6 and START.grain_kg_m3 == 2650.0 and START.body_kg_m3 == 1000.0
    assert f"{f.density:.0f}" == "1990"
    assert f"{f.density / START.body_kg_m3:.1f}" == "2.0"
    # A litre: 0.6 L of grains and 0.4 L of water.
    assert f"{0.6 * 2.65:.2f}" == "1.59" and f"{0.6 * 2.65 + 0.4:.2f}" == "1.99"


def test_the_water_must_push_with_0_99_before_the_ground_gives_way():
    f = quicksand_figures(START)
    assert f"{f.critical_gradient:.2f}" == "0.99"
    assert f.quick and f.contact == 0.0
    firm = quicksand_figures(replace(START, gradient=0.5))
    assert not firm.quick and firm.share == 0.0 and firm.depth_m == 0.0 and firm.part is None and not firm.under
    assert f"{100 * firm.contact:.0f}" == "49"
    # Still water leaves the grains their whole weight under water, the critical push none of it.
    assert quicksand_figures(replace(START, gradient=0.0)).contact == 1.0
    assert quicksand_figures(replace(START, gradient=f.critical_gradient)).quick


def test_a_few_grains_carry_nobody_but_in_the_model():
    thin = quicksand_figures(replace(START, solids=0.05, gradient=0.0))
    assert thin.thin and not thin.quick
    assert not quicksand_figures(replace(START, solids=0.4, gradient=0.0)).thin
    # Afloat or plain water, nothing is said to carry.
    assert not quicksand_figures(replace(START, solids=0.05)).thin
    assert not quicksand_figures(replace(START, solids=0.0, gradient=0.0)).thin


def test_the_foot_s_estimate_is_for_a_centimetre_a_second():
    assert f"{FOOT_CM_S:.0f}" == "1"


def test_the_man_stops_at_1_03_m_just_below_the_navel_and_the_woman_at_1_00_m():
    man, woman = quicksand_figures(START), quicksand_figures(replace(START, who="woman"))
    assert f"{man.depth_m:.2f}" == "1.03" and f"{100 * man.share:.0f}" == "50"
    assert f"{woman.depth_m:.2f}" == "1.00" and f"{100 * woman.share:.0f}" == "50"
    assert man.part == woman.part == "lower_trunk"
    him, her = quicksand.PEOPLE["man"], quicksand.PEOPLE["woman"]
    assert f"{him.height_m:.2f}" == "1.74" and him.mass_kg == 73.0
    assert f"{her.height_m:.1f}" == "1.7" and her.mass_kg == 61.9
    navel = him.height_m - sum(him.lengths_m[3:])
    assert 0 < navel - man.depth_m < 0.01


def test_the_legs_hold_two_fifths_of_the_body_so_the_half_ends_above_the_hip():
    legs = sum(share for _, share in quicksand.parts("man")[:3])
    assert f"{100 * legs:.0f}" == "40"
    assert legs < 0.5 < legs + quicksand.parts("man")[3][1]


@pytest.mark.parametrize("who", ["man", "woman"])
def test_the_parts_add_up_to_the_person(who: str):
    assert sum(length for length, _ in quicksand.parts(who)) == pytest.approx(quicksand.PEOPLE[who].height_m)
    assert sum(share for _, share in quicksand.parts(who)) == pytest.approx(1.0)
    assert sum(quicksand.PEOPLE[who].shares) == pytest.approx(100, abs=0.02)
    assert all(length > 0 for length, _ in quicksand.parts(who))


def test_where_one_stops_the_mixture_displaced_weighs_as_much_as_person_and_load():
    for change in ({}, {"who": "woman"}, {"load_kg": 20.0}, {"solids": 0.5}, {"body_kg_m3": 1050.0}):
        s = replace(START, **change)
        f = quicksand_figures(s)
        lift = quicksand.buoyancy_n(s.who, s.body_kg_m3, f.density, f.depth_m)
        assert lift == pytest.approx(f.weight_n, rel=1e-12), change
        # Deeper there is more lift than weight, higher there is less.
        assert quicksand.buoyancy_n(s.who, s.body_kg_m3, f.density, f.depth_m + 0.05) > f.weight_n
        assert quicksand.buoyancy_n(s.who, s.body_kg_m3, f.density, f.depth_m - 0.05) < f.weight_n


def test_it_takes_72_kg_on_top_to_press_the_man_under():
    f = quicksand_figures(START)
    assert f"{f.most_load_kg:.0f}" == "72"
    assert f"{f.weight_n:.0f}" == "716"
    assert not quicksand_figures(replace(START, load_kg=72.0)).under
    under = quicksand_figures(replace(START, load_kg=73.0))
    assert under.under and under.share == 1.0 and under.depth_m == pytest.approx(1.741)
    # 20 kg on the shoulders: 1.21 m, above the navel.
    pack = quicksand_figures(replace(START, load_kg=20.0))
    assert f"{pack.depth_m:.2f}" == "1.21" and pack.part == "middle_trunk"


def test_in_plain_water_nothing_is_left_over():
    f = quicksand_figures(replace(START, solids=0.0))
    assert f.density == 1000.0 and f.share == 1.0 and f.under and f.most_load_kg == 0.0
    assert f.critical_gradient == 0.0 and f.quick and f.contact == 0.0
    light = quicksand_figures(replace(START, solids=0.0, body_kg_m3=980.0))
    assert not light.under and light.part == "head"


def test_a_heavier_mixture_carries_one_higher():
    depths = [quicksand_figures(replace(START, solids=c)).depth_m for c in (0.1, 0.3, 0.45, 0.6, 0.65)]
    assert depths == sorted(depths, reverse=True)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"solids": 0.7}, "grains' share"),
        ({"solids": math.nan}, "grains' share"),
        ({"grain_kg_m3": 1000.0}, "grains' density"),
        ({"gradient": -0.1}, "push of the water"),
        ({"body_kg_m3": 500.0}, "body's density"),
        ({"load_kg": 121.0}, "the load"),
        ({"who": "horse"}, "the table's"),
    ],
)
def test_what_no_beach_can_be_is_refused(change: dict[str, object], words: str):
    with pytest.raises(ValueError, match=words):
        quicksand_figures(replace(START, **change))


def test_the_six_checks_hold():
    found = results("quicksand")
    assert [r.key for r in found] == ["density", "critical", "half", "water", "waist", "load"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("quicksand")}
    assert f"{found['density'].expected:.0f}" == "1990"
    assert found["critical"].expected == 0.624 and f"{1.6 * 0.39:.3f}" == "0.624"
    assert found["half"].expected == 0.5 and f"{100 * float(found['half'].setting['solids']):.1f}" == "60.6"
    assert found["water"].expected == 0.99
    assert f"{found['waist'].expected:.3f}" == "1.032"
    assert f"{found['load'].expected:.2f}" == "72.27" and f"{73 * 1.99:.2f}" == "145.27"


def test_the_waist_s_step_is_worked_with_the_words_figures():
    lengths, shares = zip(*quicksand.parts("man"), strict=True)
    under = 1000 / 1990
    assert f"{100 * sum(shares[:3]):.1f}" == "39.7" and f"{sum(lengths[:3]):.3f}" == "0.895"
    assert f"{100 * under:.2f}" == "50.25" and f"{100 * (under - sum(shares[:3])):.1f}" == "10.5"
    assert f"{100 * shares[3]:.1f}" == "11.2" and f"{lengths[3]:.3f}" == "0.146"
    assert f"{lengths[3] * (under - sum(shares[:3])) / shares[3]:.3f}" == "0.137"
