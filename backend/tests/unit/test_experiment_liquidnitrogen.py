"""One litre becomes seven hundred: the engine against the numbers its page states.

Every figure in the page's sentences is asserted here: when petals and stem are frozen through and as cold as the nitrogen; what a flower boils
away; the litre's gas, cold and warm, and the heat for both; the film against the wall measured in Michigan; the oxygen left in a room; the
sizes of the steps; the refusals; the check cases. The seven texts are searched for what others measured.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import liquidnitrogen_course as course
from staunlabor.domain.experiments import liquidnitrogen_figures as figures
from staunlabor.domain.experiments.leidenfrost import LEIDENFROST_C
from staunlabor.domain.experiments.liquid_nitrogen import (
    BOILING_J_KG,
    BOILS_K,
    CYLINDER,
    DIPPED_M,
    FLOWERS,
    HAZARD_PCT,
    ICE_J_KG_K,
    ICE_STEPS,
    KELVIN,
    LIQUID_KG_M3,
    LITRES,
    PETAL_MM,
    PETALS_G,
    ROOM_C,
    ROOM_GAS_KG_M3,
    ROOM_M3,
    SECONDS,
    SHEET,
    STEM_MM,
    WARMING_J_KG,
    WATER_STEPS,
    NitrogenFigures,
    Setup,
    _bubble_m,
)

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/liquidnitrogen"
#: The University of Michigan's wall, run 2001, Btu/(hr·ft²·°R) at three heights, and a Btu/(hr·ft²·°R) in W/(m²·K).
WALL_BTU, BTU = (23.43, 21.04, 21.85), 5.678263
#: Saint Mary's University's instructions: the boiling "shouldn't take more than 10 seconds"; "ten" as the seven texts have it.
SHOW_S = 10
TEN = {"de-CH": "zehn", "en": "ten", "es": "diez", "fr": "dix", "it": "dieci", "hu": "tíz", "zh": "十"}
#: Wikipedia, "Liquid nitrogen": the tank at Texas A&M: the year, and how far the walls moved, cm.
TANK, MOVED_CM = 2006, (10, 20)


def at(**values: float) -> NitrogenFigures:
    s = Setup(**values)  # type: ignore[arg-type]
    return figures(s, course(s))


@pytest.mark.parametrize("code", TEN)
def test_the_texts_state_what_others_measured(code: str):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    page = json.loads(text)["experiments"]
    words, cases = page["liquidnitrogen"], page["checks"]["cases"]["liquidnitrogen"]

    def has(sentence: str, *numbers: float | str) -> None:
        for number in numbers:
            shown = str(number).replace(".", ",") if code in ("es", "fr", "it", "hu") else str(number)
            assert shown in sentence, (shown, sentence)

    has(words["computed"]["measured"], 1970, round(sum(WALL_BTU) / 3 * BTU), 127, 8.2, 0.4, 11, 69)
    assert TEN[code] in words["computed"]["measured"]
    has(cases["film"]["why"], *(round(h * BTU) for h in WALL_BTU))
    has(words["sweet"]["closed"], TANK, *MOVED_CM)
    has(words["computed"]["danger"], HAZARD_PCT)
    has(words["play"]["low"], HAZARD_PCT)


def test_the_petals_freeze_long_before_the_stem():
    f = at()
    assert round(f.petals_through_s, 1) == 2.5
    assert round(f.stem_through_s) == 21
    assert round(f.petals_done_s, 1) == 8.2
    assert f.petals_done_s < SHOW_S
    # The thickness is assumed, so the text says what a thicker petal takes.
    assert round(at(petal_mm=0.4).petals_done_s) == 11
    assert round(f.stem_done_s) == 69


def test_a_flower_of_ten_grams_boils_43_millilitres_into_30_litres():
    grams = PETALS_G + 1e6 * math.pi / 4 * 0.005**2 * DIPPED_M
    assert round(grams) == 10
    f = at(seconds=90.0)
    assert (round(f.boiled_ml), round(f.gas_l)) == (43, 30)
    assert at().boiled_ml == at().gas_l == 0
    assert at(flowers=3, seconds=90.0).gas_l == pytest.approx(3 * f.gas_l)


def test_the_heat_of_a_kilogram_and_what_it_costs():
    run = course(Setup())
    water, ice, end = run.heat_j_kg[WATER_STEPS], run.heat_j_kg[WATER_STEPS + 1], run.heat_j_kg[-1]
    assert [round(h / 1000) for h in (water, ice - water, end - ice)] == [84, 334, 274]
    # "almost half" of the heat goes at naught degrees.
    assert 0.45 < (ice - water) / end < 0.5
    assert round(end / BOILING_J_KG, 1) == 3.5
    assert [round(c) for _, c in ICE_J_KG_K] == [866, 2097]


def test_a_litre_becomes_seven_hundred_in_two_steps():
    f = at()
    assert (round(f.cold_gas_l), round(f.room_gas_l)) == (175, 692)
    assert 3.9 < f.room_gas_l / f.cold_gas_l < 4
    assert round(10 * f.room_gas_l ** (1 / 3)) == 88
    assert (round(LIQUID_KG_M3), round(ROOM_GAS_KG_M3, 2), round(ROOM_GAS_KG_M3, 3)) == (806, 1.16, 1.165)
    assert (round(BOILING_J_KG / 1000), round(WARMING_J_KG / 1000)) == (199, 227)
    assert 0.5 < f.warming_share == pytest.approx(0.5325, abs=1e-4)


def test_the_flower_is_to_nitrogen_what_a_plate_above_300_degrees_is_to_water():
    warmer = ROOM_C + KELVIN - BOILS_K
    assert 300 < 100 + warmer < 320
    assert 100 + warmer > LEIDENFROST_C
    assert round(BOILS_K - KELVIN) == -196


def test_the_film_agrees_with_the_wall_in_michigan():
    film = next(r for r in results("liquidnitrogen") if r.key == "film")
    assert round(film.expected) == 126
    assert round(film.measured) == 127
    assert (SHEET, CYLINDER) == (0.425, 0.62)
    assert round(1000 * _bubble_m(), 1) == 1.1


def test_thickness_decides_which_freezes_first():
    page = Setup()
    assert (page.petal_mm, page.stem_mm) == (0.3, 5.0)
    assert (page.petal_mm / 2, page.stem_mm / 4) == (0.15, 1.25)
    thick = at(petal_mm=1.0, stem_mm=2.0)
    assert thick.stem_through_s < thick.petals_through_s
    # A petal's time goes with its thickness, a stem's a little faster: its film is poorer the thicker it is.
    assert at(petal_mm=0.6).petals_done_s == pytest.approx(2 * at().petals_done_s)
    assert at(stem_mm=2.5).stem_done_s == pytest.approx(at().stem_done_s / 2**1.25)


def test_the_oxygen_that_is_left():
    assert round(at().oxygen_pct, 1) == 20.5
    assert round(at(room_m3=5.0).oxygen_pct, 1) == 18.2
    assert round(at(room_m3=10.0).oxygen_pct, 1) == 19.5
    assert not at(room_m3=10.0).hazardous
    assert at(room_m3=5.0).hazardous


def test_the_course_runs_down_to_the_nitrogen_and_stays_there():
    run = course(Setup())
    assert WATER_STEPS + 1 + ICE_STEPS == 81 == len(run.temperature_c) - 1
    assert run.temperature_c[0] == ROOM_C
    assert run.temperature_c[-1] == pytest.approx(BOILS_K - KELVIN)
    for values in (run.heat_j_kg, run.petals_s, run.stem_s):
        assert all(a < b for a, b in itertools.pairwise(values))
    # The slowest flower the sliders give is done within the slider's time.
    slowest = at(petal_mm=PETAL_MM[1], stem_mm=STEM_MM[1])
    assert max(slowest.petals_done_s, slowest.stem_done_s) < SECONDS[1]
    f = at(seconds=1.0)
    assert f.stem_c > f.petals_c == pytest.approx(0)
    assert 0 < f.petals_ice < 1
    assert f.stem_ice == 0


def test_the_nitrogen_never_runs_out_under_the_flowers():
    most = at(flowers=FLOWERS[1], stem_mm=STEM_MM[1], seconds=90.0)
    assert most.boiled_ml < 1000 * LITRES[0]


@pytest.mark.parametrize(
    "change",
    [
        {"litres": 0.2},
        {"flowers": 0},
        {"flowers": 1.5},
        {"petal_mm": 1.1},
        {"stem_mm": 1.0},
        {"room_m3": 101.0},
        {"seconds": -1.0},
        {"seconds": math.nan},
    ],
)
def test_the_engine_refuses_what_the_sliders_cannot_give(change: dict[str, float]):
    with pytest.raises(ValueError):
        replace(Setup(), **change)  # type: ignore[arg-type]


def test_the_sliders_ends_are_let_in():
    for end in (0, 1):
        s = Setup(LITRES[end], FLOWERS[end], PETAL_MM[end], STEM_MM[end], ROOM_M3[end], SECONDS[end])
        assert 0 < figures(s, course(s)).oxygen_pct < 21


@pytest.mark.parametrize("result", results("liquidnitrogen"), ids=lambda r: r.key)
def test_the_checks_hold(result):
    assert result.deviation <= result.tolerance
    assert all(source.url.startswith("https://") for source in result.sources)
