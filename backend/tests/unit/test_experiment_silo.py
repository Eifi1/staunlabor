"""More grain, but no more pressure below (``grain_silo.py``): Janssen's law against its own balance, what hangs on the
wall, the steel it takes, Janssen's weighings, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.silo import CASES
from staunlabor.domain.experiments.grain_silo import (
    BOX_CONSTANT,
    BOX_RUN,
    G0,
    MOST_HEIGHT_M,
    Silo,
    box_floor_kg,
    figures,
    floor_pa,
    held_share,
    reach_m,
)
from tests.unit.written_files import words_of

PAGE = Silo()
#: What Janssen's paper gives beside the run: his friction, the largest cells, the constants of his other runs.
FRICTION = (0.302, 0.346)
LARGEST_T, LARGEST_M = 250, 25
CONSTANTS = (0.211, 0.235, 0.203, 0.227)


def by_layers(silo: Silo, layers: int = 200_000) -> float:
    """The floor's pressure, layer by layer: each adds its weight and loses what the wall rubs off, at its middle."""
    step = silo.height_m / layers
    p = 0.0
    for _ in range(layers):
        slope = 800 * G0 - 4 * silo.friction * silo.side / silo.diameter_m * p
        p += (800 * G0 - 4 * silo.friction * silo.side / silo.diameter_m * (p + slope * step / 2)) * step
    return p


@pytest.mark.parametrize("silo", [PAGE, Silo(1.0, 12.0, 0.6, 0.8), Silo(12.0, 40.0, 0.1, 0.3), Silo(friction=0.0)])
def test_the_pressure_is_the_balance_of_every_layer_added_up(silo):
    assert floor_pa(silo, silo.height_m) == pytest.approx(by_layers(silo), rel=1e-8)


def test_floor_and_wall_share_the_whole_weight_at_every_setting():
    for silo in (PAGE, replace(PAGE, diameter_m=0.2), replace(PAGE, friction=0.6), replace(PAGE, height_m=0.1)):
        f = figures(silo)
        assert f.floor_t + f.wall_t == pytest.approx(f.grain_t, rel=1e-12)
        assert f.rim_n_m * math.pi * silo.diameter_m == pytest.approx(1000 * f.wall_t * G0, rel=1e-12)
        # The page's formula for the load on the rim.
        felt = reach_m(silo) * held_share(silo, silo.height_m)
        assert f.rim_n_m == pytest.approx(800 * G0 * silo.diameter_m / 4 * (silo.height_m - felt), rel=1e-9)


def test_a_wall_without_friction_makes_the_wheat_press_as_a_liquid_on_the_floor():
    f = figures(replace(PAGE, friction=0.0))
    assert (f.reach_m, f.ninety_m, f.wall_t, f.buckle_mm, f.floor_share) == (None, None, 0.0, 0.0, 1.0)
    assert f.floor_pa == pytest.approx(0.8 * f.water_pa)
    assert f.floor_t == pytest.approx(f.grain_t)
    assert f.side_pa / figures(PAGE).side_pa == pytest.approx(5.06, abs=0.005), "about five times as hard"


def test_an_empty_silo_presses_on_nothing():
    f = figures(replace(PAGE, height_m=0.0))
    assert (f.floor_pa, f.side_pa, f.water_pa, f.grain_t, f.wall_t, f.buckle_mm) == (0, 0, 0, 0, 0, 0)
    assert f.floor_share == 1


def test_the_silo_at_the_start_is_as_the_page_tells_it():
    f = figures(PAGE)
    # Janssen's largest cells: up to around 250 t, the corn around 25 m high.
    assert f.grain_t == pytest.approx(LARGEST_T, rel=0.01)
    assert PAGE.height_m == LARGEST_M
    assert (round(f.grain_t), round(f.floor_t, 1), round(f.wall_t)) == (251, 49.7, 202)
    assert f.floor_share == pytest.approx(0.2, abs=0.005)
    assert f.reach_m == pytest.approx(5, abs=0.03)
    assert f.ninety_m == pytest.approx(11.5, abs=0.05)
    limit = 800 * G0 * f.reach_m
    assert limit / 1000 == pytest.approx(39, abs=0.05)
    assert floor_pa(PAGE, f.ninety_m) == pytest.approx(0.9 * limit)
    # The question's answer: at the foot hardly more than half-way up, and water ten times that.
    assert round(f.side_pa / 1000) == 26
    assert round(figures(replace(PAGE, height_m=12.5)).side_pa / 1000) == 24
    assert round(f.water_pa / 1000) == 245
    assert f.water_pa / f.side_pa == pytest.approx(9.4, abs=0.05)
    tonne_n = 1000 * G0
    assert tonne_n == pytest.approx(10_000, rel=0.02), "10 kPa are about a tonne on a square metre"


def test_the_wall_holds_63_then_99_per_cent_of_a_new_layer():
    assert [round(100 * held_share(PAGE, x)) for x in (1, 5, 25)] == [18, 63, 99]


def test_the_width_sets_the_greatest_pressure():
    wide = figures(replace(PAGE, diameter_m=8.0))
    assert wide.reach_m == pytest.approx(2 * figures(PAGE).reach_m)
    assert round(100 * wide.floor_share) == 37
    highest = figures(replace(PAGE, height_m=MOST_HEIGHT_M))
    assert highest.floor_pa < 1.01 * figures(PAGE).floor_pa


def test_steel_buckles_long_before_it_bursts():
    f = figures(PAGE)
    assert f.rim_n_m / 1000 == pytest.approx(157, abs=0.5)
    assert f.rim_n_m / G0 / 1000 == pytest.approx(16, abs=0.05)
    assert (round(f.burst_mm, 2), round(f.buckle_mm, 1), round(f.water_burst_mm, 1)) == (0.22, 1.6, 2.1)
    assert f.buckle_mm / f.burst_mm == pytest.approx(7.3, abs=0.05), "seven times"
    # Both thicknesses put back into their formulas give the stress they were solved for.
    along = f.rim_n_m / (f.buckle_mm / 1000)
    assert along == pytest.approx(200e9 * (f.buckle_mm / 1000) / (math.sqrt(3 * (1 - 0.3**2)) * 2.0))
    assert along < 235e6, "the steel buckles before it yields"
    assert f.side_pa * 2.0 / (f.burst_mm / 1000) == pytest.approx(235e6)


def test_how_much_sooner_steel_buckles_hangs_on_the_friction():
    walls = [figures(replace(PAGE, friction=f)) for f in (0.2, 0.3, 0.4)]
    assert [round(w.buckle_mm / w.burst_mm, 1) for w in walls] == [4.7, 7.3, 10.0]


def test_janssens_weighings_lie_within_four_per_cent_of_his_formula():
    run = dict(BOX_RUN)
    assert (run[192.0], run[384.0], run[106.8]) == (60, 63, 50)
    for corn, floor in BOX_RUN:
        assert box_floor_kg(corn) == pytest.approx(floor, rel=0.04)
    # The square box and a round silo as wide share one law.
    round_one = Silo(0.4, 384 / (800 * 0.16), 0.302, BOX_CONSTANT / 0.302)
    assert figures(round_one).floor_share == pytest.approx(box_floor_kg(384) / 384)


def test_the_page_starts_with_his_rounded_constant_and_nearly_his_friction():
    assert PAGE.friction * PAGE.side == pytest.approx(0.2, rel=0.01)
    assert PAGE.friction == pytest.approx(FRICTION[0], abs=0.005)
    # He reckoned the pressure sideways as 0.68, 0.675, "or rounded" 0.7.
    assert round(PAGE.side, 1) == 0.7
    assert (min(CONSTANTS), max(CONSTANTS)) == (0.203, 0.235)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"diameter_m": 0.1}, "0.2 to 12 m wide"),
        ({"height_m": math.nan}, "0 to 40 m high"),
        ({"height_m": 41}, "0 to 40 m high"),
        ({"friction": -0.1}, "0 to 0.6"),
        ({"side": 0.9}, "0.3 to 0.8"),
    ],
)
def test_a_silo_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_box_with_less_than_no_corn_is_refused():
    with pytest.raises(ValueError, match="no less than no corn"):
        box_floor_kg(-1)


@pytest.mark.parametrize("case", CASES, ids=lambda c: c.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_figures_in_the_texts():
    values = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert [round(v) for v in (values["midway"][0], values["bigger"][0])] == [47, 21]
    assert values["bigger"][1] / values["bigger"][0] == pytest.approx(1.10, abs=0.005)
    assert values["four"][1] == pytest.approx(3.46, abs=0.005)
    assert values["buckles"][1] == pytest.approx(1.61, abs=0.005)
    settings = {case.key: case.setting for case in CASES}
    assert [round(settings[k]["height_m"], 2) for k in ("midway", "bigger")] == [0.83, 3.09]
    assert round(settings["three"]["friction"], 2) == 0.27


@pytest.mark.parametrize(
    ("language", "comma"),
    [("de-CH", False), ("en", False), ("es", True), ("fr", True), ("it", True), ("hu", True), ("zh", False)],
)
def test_the_texts_state_these_figures_in_every_language(language, comma):
    words = words_of(language)["experiments"]["silo"]

    def stated(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text, f"{language}: {number}"

    stated(words["sweet"]["trick"], "63", "99", "26", "24", "245")
    stated(words["sweet"]["price"], "251", "202", "0.22", "1.6")
    stated(words["model"]["numbers"], "49.7", "251", "11.5", "90", "39", "0.3", "0.67")
    stated(words["model"]["wide"], "37")
    stated(words["model"]["hangs"], "157", "16")
    stated(words["model"]["steel_numbers"], "0.22", "1.6", "2.1")
    stated(words["model"]["janssen"], "192", "60", "384", "63", "4")
    stated(words["play"]["friction_hint"], "0.302", "0.346")
