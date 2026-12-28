"""The crane's electromagnet: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import electromagnet as checks
from staunlabor.domain.experiments import electromagnet_figures
from staunlabor.domain.experiments import lifting_magnet as engine

PAGE = engine.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/electromagnet"
#: Yueyang Shengang's table of its MW5 magnets (liftingmagnet.en.made-in-china.com, "MW5-160L/1-75"): across, mm; power cold, kW; what
#: it lifts, kg: a steel ball, and steel scrap with the winding cold.
MAKER = {"across_mm": 1650, "power_kw": 12.2, "ball_kg": 12500, "scrap_kg": 1300}
#: Wikipedia, "Electromagnet": "the maximum possible strength of the magnetic field is around 1.6 to 2 teslas".
CORE_STEEL_T = (1.6, 2.0)


def at(**change: float) -> engine.ElectromagnetFigures:
    return electromagnet_figures(replace(PAGE, **change))


def tonnes(**change: float) -> str:
    return f"{at(**change).pull_kg / 1000:.1f}"


def kg_a_square_centimetre(field_t: float) -> float:
    return field_t**2 / (2 * engine.MU0) / engine.G0 / 1e4


def test_the_page_starts_with_a_car_that_holds():
    f = at()
    assert (PAGE.current_a, PAGE.turns, PAGE.gap_mm, PAGE.car_kg) == (30.0, 500.0, 20.0, 1200.0)
    assert f.holds and f"{f.pull_kg:.0f} {f.field_t:.2f} {f.heat_w:.0f}" == "2217 0.47 304"
    assert f"{f.fall_s:.2f}" == "0.78" and engine.LIFT_M == 3.0


def test_the_field_solves_the_loop_and_the_steels_curve_at_every_setting():
    for current in (0.5, 7.0, 30.0, 60.0):
        for turns in (100.0, 500.0, 1000.0):
            for gap in (0.0, 0.5, 5.0, 20.0, 40.0):
                f = at(current_a=current, turns=turns, gap_mm=gap)
                strength = f.iron_a / engine.IRON_M
                assert strength / (engine.ALPHA + engine.BETA * strength) == pytest.approx(f.field_t, rel=1e-9)
                assert f.field_t * 2 * gap / 1000 / engine.MU0 == pytest.approx(f.gap_a, rel=1e-12)
                assert f.iron_a + f.gap_a == pytest.approx(current * turns, rel=1e-9)
                assert 0 < f.field_t < 1 / engine.BETA


def test_no_current_no_pull():
    for gap in (0.0, 20.0):
        f = at(current_a=0.0, gap_mm=gap)
        assert f.pull_n == f.field_t == f.heat_w == f.iron_a == 0
        assert not f.holds


def test_the_air_takes_nearly_all_of_the_drive():
    f = at()
    assert f"{100 * f.gap_a / f.mmf_a:.0f}" == "99"
    assert (tonnes(), tonnes(gap_mm=0.0), f"{at(gap_mm=40.0).pull_kg / 1000:.2f}") == ("2.2", "27.6", "0.56")
    assert not at(gap_mm=40.0).holds


def test_twice_the_current_pays_only_until_the_iron_is_full():
    assert (tonnes(), tonnes(current_a=60.0)) == ("2.2", "8.8")
    flat = at(gap_mm=0.0, current_a=60.0).pull_n / at(gap_mm=0.0).pull_n
    assert f"{100 * (flat - 1):.1f}" == "2.8"
    # "Almost saturated at 30 A already".
    assert at(gap_mm=0.0).field_t > 0.97 / engine.BETA


def test_the_iron_sets_the_limit():
    assert f"{1 / engine.BETA:.2f}" == "1.69"
    assert f"{at().limit_kg / 1000:.1f}" == "29.1"
    assert f"{kg_a_square_centimetre(1 / engine.BETA):.1f}" == "11.6"
    assert f"{kg_a_square_centimetre(CORE_STEEL_T[1]):.0f}" == "16"
    assert at(current_a=60.0, turns=1000.0, gap_mm=0.0).pull_kg < at().limit_kg
    # Twice the area, twice the load: the limit is that pull times both poles.
    face_cm2 = math.pi * 20**2
    assert at().limit_kg == pytest.approx(2 * face_cm2 * kg_a_square_centimetre(1 / engine.BETA), rel=1e-12)


def test_the_heat_asks_only_for_turns_times_current():
    assert f"{at().heat_w:.0f} {at(current_a=60.0).heat_w:.0f}" == "304 1216"
    assert at(current_a=60.0).heat_w == pytest.approx(4 * at().heat_w)
    assert at(current_a=15.0, turns=1000.0).heat_w == pytest.approx(at().heat_w)


def test_the_least_current_is_where_the_car_just_holds():
    for change in ({}, {"gap_mm": 0.0}, {"gap_mm": 40.0, "turns": 1000.0}, {"car_kg": 3000.0}):
        least = at(**change).least_a
        assert at(**{**change, "current_a": least * 1.0001}).holds
        assert not at(**{**change, "current_a": least * 0.9999}).holds


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    spelt = {c.key: c.measured() for c in checks.CASES}
    assert f"{spelt['gap']:.1f} {spelt['pressure']:.0f} {4 * 101.325:.0f}" == "795.8 398 405"
    assert (
        f"{spelt['steel']:.3f} {spelt['doubled']:.1f} {spelt['heat']:.0f} {spelt['least']:.2f}" == "1.372 2.8 304 11.77"
    )
    assert f"{at().least_a:.2f}" == "22.05"
    assert f"{at(gap_mm=0.0).field_t:.4f} {at(gap_mm=0.0, current_a=60.0).field_t:.4f}" == "1.6448 1.6674"
    assert (15_000 / engine.IRON_M, 30_000 / engine.IRON_M) == (12_500, 25_000)
    copper, length = 0.6 * 0.04 / 500, 500 * 2 * math.pi * 0.3
    assert f"{copper * 1e6:.0f} {length / 500:.3f} {length:.0f} {1.72e-8 * length / copper:.3f}" == "48 1.885 942 0.338"
    assert f"{math.sqrt(1200 * engine.G0 * engine.MU0 / (math.pi * 0.04)):.3f}" == "0.343"


def test_the_measures_and_the_sources_figures_stand_in_every_language():
    said = {
        ("model", "real"): ("1.65 m", "12.2 kW", "12.5 t", "1.3 t"),
        ("model", "gap"): ("99 %", "20 mm", "27.6 t", "2.2 t", "40 mm", "0.56 t"),
        ("model", "steel"): ("1010", "1.69 T"),
        ("computed", "left_out"): ("1.69 T",),
        ("computed", "body"): ("40 cm", "80 cm", "20 cm", "1.2 m", "60 %"),
        ("sweet", "answer"): ("2.2 t", "8.8 t", "30 A", "60 A", "2.8 %"),
        ("sweet", "pressure"): ("11.6 kg", "1.6", "2 T", "16 kg"),
        ("sweet", "beyond"): ("29.1 t",),
        ("sweet", "heat_reads"): ("30 A", "304 W", "60 A", "1216 W"),
        ("play", "caption"): ("3 m", "0.78 s"),
    }
    assert (MAKER["across_mm"] / 1000, MAKER["power_kw"]) == (1.65, 12.2)
    assert (MAKER["ball_kg"] / 1000, MAKER["scrap_kg"] / 1000) == (12.5, 1.3)
    assert (2 * engine.CORE_M, 2 * engine.COIL_M, engine.COIL_HIGH_M, engine.IRON_M, engine.FILL) == (
        0.4,
        0.8,
        0.2,
        1.2,
        0.6,
    )
    files = sorted(LOCALES.glob("*.json"))
    assert len(files) == 7
    for path in files:
        text = json.loads(path.read_text(encoding="utf-8"))["experiments"]["electromagnet"]
        for (part, key), figures in said.items():
            words = text[part][key].replace("\u00a0", " ").replace(",", ".")
            for figure in figures:
                assert figure in words or figure.replace(" %", "%") in words, (path.name, part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"current_a": -1.0},
        {"current_a": 61.0},
        {"current_a": math.nan},
        {"turns": 99.0},
        {"turns": 1001.0},
        {"gap_mm": -0.1},
        {"gap_mm": 41.0},
        {"car_kg": 499.0},
        {"car_kg": 3001.0},
    ],
)
def test_what_is_no_such_magnet_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
