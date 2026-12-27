"""The bridge on slanting cables: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import cablestay as checks
from staunlabor.domain.experiments import (
    cable_stayed as engine,
)
from staunlabor.domain.experiments import (
    cablestay_figures,
    cablestay_stays,
)

PAGE = engine.Setup()
HARP = replace(PAGE, spread=1.0)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/cablestay"


def _least(spread: float, cables: int = 8) -> float:
    """The pylon's height, as a part of the span, at which the cables take least steel."""
    heights = [h / 1000 for h in range(100, 701)]
    setup = engine.Setup(cables=cables, built=cables, spread=spread)
    return min(heights, key=lambda part: engine.figures(replace(setup, height_m=part * 200)).steel_t)


def test_the_page_starts_with_eight_cables_of_1250_kilonewtons_each():
    assert (PAGE.arm_m, PAGE.height_m, PAGE.cables, PAGE.built, PAGE.spread) == (100.0, 45.0, 8, 8, 0.0)
    side = cablestay_stays(PAGE)
    f = cablestay_figures(PAGE)
    assert f.piece_kn == 1250
    assert f"{side[0].angle_deg:.0f} {side[0].pull_kn:.0f}" == "82 1262"
    assert f"{side[-1].angle_deg:.0f} {side[-1].pull_kn:.0f} {side[-1].push_kn:.0f}" == "26 2889 2604"
    # A good twice the weight.
    assert 2 < side[-1].push_kn / f.piece_kn < 2.1
    assert f"{f.deck_kn / 1000:.1f} {f.pylon_kn / 1000:.0f} {f.steel_t:.1f}" == "11.1 20 38.7"


def test_the_three_forces_at_every_piece_close():
    for setup in (PAGE, HARP, replace(PAGE, spread=0.35)):
        for stay in engine.stays(setup):
            angle = math.radians(stay.angle_deg)
            assert stay.pull_kn * math.sin(angle) == pytest.approx(1250, rel=1e-12)
            assert stay.pull_kn * math.cos(angle) == pytest.approx(stay.push_kn, rel=1e-12)


def test_the_road_weighs_some_2000_tonnes_ten_a_metre():
    assert engine.ROAD_KN_M == 100
    assert f"{engine.ROAD_KN_M / engine.TONNE_KN:.1f}" == "10.2"
    assert engine.figures(PAGE).pylon_kn / engine.TONNE_KN == pytest.approx(2000, rel=0.02)
    assert (engine.STRESS_KPA, engine.STEEL_KN_M3) == (500_000, 80)


def test_the_push_adds_up_to_the_lever_of_one_side_however_many_cables():
    for cables in (3, 8, 12):
        some = replace(PAGE, cables=cables, built=cables)
        assert engine.figures(some).deck_kn == pytest.approx(100 * 100**2 / (2 * 45), rel=1e-12)
        # The harp presses twice as hard at the same height.
        assert engine.figures(replace(some, spread=1.0)).deck_kn == pytest.approx(100 * 100**2 / 45, rel=1e-12)


def test_half_the_height_doubles_the_pressure_and_twice_the_length_makes_it_fourfold():
    deck = engine.figures(PAGE).deck_kn
    assert engine.figures(replace(PAGE, height_m=22.5)).deck_kn == pytest.approx(2 * deck, rel=1e-12)
    assert engine.figures(replace(PAGE, arm_m=200.0)).deck_kn == pytest.approx(4 * deck, rel=1e-12)


def test_the_harps_cables_are_parallel_and_the_fans_meet_at_the_top():
    assert {round(one.angle_deg, 9) for one in engine.stays(HARP)} == {round(math.degrees(math.atan(0.45)), 9)}
    assert {one.up_m for one in engine.stays(PAGE)} == {45.0}


def test_a_bridge_twice_as_large_has_twice_the_pressure_and_four_times_the_steel():
    small, large = engine.figures(PAGE), engine.figures(replace(PAGE, arm_m=200.0, height_m=90.0))
    assert large.deck_kn == pytest.approx(2 * small.deck_kn, rel=1e-12)
    assert large.steel_t == pytest.approx(4 * small.steel_t, rel=1e-12)


def test_the_fan_needs_least_steel_at_29_percent_of_the_span_and_the_harp_at_half():
    assert f"{100 * _least(0.0):.0f} {100 * _least(1.0):.0f}" == "29 50"
    assert f"{100 / math.sqrt(12):.0f}" == "29"


def test_with_road_and_pylon_the_harp_s_best_height_is_43_percent_if_the_road_may_be_pulled_too():
    def best(road: float) -> float:
        """The height, as a part of the span, of least material; ``road``: the share of the pressed road's that is counted."""

        def material(part: float) -> float:
            f = engine.figures(replace(HARP, height_m=part * 200))
            return f.cables_kn_m + road * f.deck_kn_m + f.pylon_kn_m

        return min((h / 1000 for h in range(100, 701)), key=material)

    # Pulled in mid-span as well as pressed, the road takes half; only pressed, as the page draws it, the best stays at half the span.
    assert f"{100 * best(0.5):.0f} {100 * best(1.0):.0f}" == "43 50"


def test_between_fan_and_harp_the_number_of_cables_hardly_changes_the_pressure():
    for spread in (0.25, 0.5, 0.75):
        few, many = (engine.figures(replace(PAGE, cables=n, built=n, spread=spread)).deck_kn for n in (3, 12))
        assert few != pytest.approx(many, rel=1e-3) and few == pytest.approx(many, rel=0.02)


def test_below_29_percent_the_fan_needs_less_steel_and_above_it_the_harp():
    def steel(part: float, spread: float) -> float:
        return engine.figures(replace(PAGE, height_m=200 * part, spread=spread)).steel_t

    assert all(steel(part, 0.0) < steel(part, 1.0) for part in (0.1, 0.2, 0.28))
    assert all(steel(part, 0.0) > steel(part, 1.0) for part in (0.3, 0.4, 0.6))


def test_bridges_are_built_with_pylons_of_20_to_29_percent_of_the_span():
    assert engine.SPAN_TO_HEIGHT == (3.4, 4.9)
    assert [f"{100 / ratio:.0f}" for ratio in reversed(engine.SPAN_TO_HEIGHT)] == ["20", "29"]
    # The Russky Bridge's 4.4, and the page's start.
    assert f"{2 * PAGE.arm_m / PAGE.height_m:.1f}" == "4.4"


def test_as_it_grows_the_road_is_pressed_harder_and_both_sides_weigh_the_same():
    decks = [engine.figures(replace(PAGE, built=k)).deck_kn for k in range(1, 9)]
    assert decks == sorted(decks) and decks[0] == engine.stays(PAGE)[0].push_kn
    assert engine.figures(replace(PAGE, built=3)).pylon_kn == 2 * 3 * 1250


def test_the_pull_and_the_pressure_do_the_same_work():
    # Moved apart from the pylon's foot, all forces' work must vanish: tension's amount is the sum of the pressed ones'.
    for setup in (PAGE, HARP, replace(PAGE, spread=0.6, built=5)):
        f = engine.figures(setup)
        assert f.cables_kn_m == pytest.approx(f.deck_kn_m + f.pylon_kn_m, rel=1e-12)


def test_the_harps_material_follows_the_formula_of_the_check():
    for ratio in (2.0, 4 / math.sqrt(3), 4.4):
        f = engine.figures(replace(HARP, height_m=200 / ratio))
        total = (f.cables_kn_m + f.deck_kn_m / 2 + f.pylon_kn_m) / (100 * 200**2)
        assert total == pytest.approx(3 * ratio / 16 + 1 / ratio, rel=1e-12)
    assert f"{4 / math.sqrt(3):.2f} {math.sqrt(3) / 2:.6f}" == "2.31 0.866025"


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    measured = {case.key: case.measured() for case in checks.CASES}
    assert 55 <= measured["deck"] <= 65 and f"{measured['deck']:.1f}" == "55.6"
    assert f"{measured['angle']:.0f} {measured['lever']:.0f}" == "2500 22500"
    heights = {case.key: case.setting["height_m"] for case in checks.CASES}
    assert f"{heights['angle']:.1f} {heights['best']:.1f} {200 / heights['harp']:.1f}" == "57.7 86.6 4.4"


def test_the_figures_stand_in_the_text_as_they_are_here():
    text = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["cablestay"]
    said = {
        ("model", "pull"): ("1250 kN", "82°", "1262 kN", "26°", "2889 kN"),
        ("model", "push"): ("2604 kN",),
        ("model", "sum"): ("11.1 MN",),
        ("model", "balance"): ("20 MN",),
        ("computed", "intro"): ("100 kN",),
        ("computed", "steel"): ("500 MPa", "80 kN", "38.7 t", "2000 t"),
        ("sweet", "height"): ("29 %", "43 %", "20 bis 29 %"),
        # Fairclough and others (2018): the span and its measure to the pylon.
        ("sweet", "size"): ("1104 m", "4.4-Fache"),
    }
    for (part, key), figures in said.items():
        words = text[part][key].replace("\u00a0", " ")
        for figure in figures:
            assert figure in words, (part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"arm_m": 9.0},
        {"arm_m": math.nan},
        {"height_m": 4.0},
        {"cables": 0},
        {"cables": 41},
        {"built": 0},
        {"built": 9},
        {"built": 2.5},
        {"spread": -0.1},
        {"spread": 1.1},
    ],
)
def test_what_is_no_such_bridge_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
