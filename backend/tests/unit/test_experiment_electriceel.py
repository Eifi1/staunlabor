"""A battery made of cells (``electric_eel.py``): every figure the page's prose states, the stack's and the circuit's
sums, the best stacking against a search, and the refusals.

What the sources print and the model does not produce (the record, the counted cells, the rays) stands here as they have
it, so that the page's words are held to it.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import electriceel as checks
from staunlabor.domain.experiments import electric_eel as engine
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

PAGE = engine.Eel()
SEA = replace(PAGE, water_us_cm=50_000.0)
#: The page's small fish (Catania 2017): 198 V, 960 Ω, 400 Ω of water, 2400 Ω back over the skin, an arm of 2100 Ω.
SMALL = engine.Eel(1320, 70, 50.9, 100.0, "water", 2400.0, 2100.0)
#: de Santana and others, Nature Communications 10 (2019) 4000, abstract; Wikipedia, "Electric eel".
RECORD_V = 860
COUNTED = 6000
EITHER_SIDE = 35
#: Wikipedia, "Electric ray": plaques in a column, and volts.
RAY_PLATES, RAY_V = (500, 1000), (8, 220)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_artificial_cells_miss_the_two_rules_by_one_and_three_per_cent() -> None:
    by_key = {case.key: case.measured() / case.expected() - 1 for case in checks.CASES}
    assert f"{100 * by_key['series']:.1f}" == "1.2"
    assert f"{100 * by_key['parallel']:.1f}" == "-3.0"


def test_4000_cells_make_600_volts_and_540_ohms() -> None:
    f = engine.figures(PAGE)
    assert (PAGE.cells, PAGE.columns) == (4000, 2 * EITHER_SIDE)
    assert f.open_v == pytest.approx(600.0)
    assert f.inner_ohm == pytest.approx(540.0)
    assert engine.figures(replace(PAGE, cells=COUNTED)).open_v == pytest.approx(900.0)
    assert engine.figures(replace(PAGE, cells=COUNTED)).open_v > RECORD_V


def test_in_fresh_water_255_of_the_600_volts_are_left() -> None:
    f = engine.figures(PAGE)
    assert f.water_ohm == f.outer_ohm == 400.0
    assert f"{f.current_a:.2f}" == "0.64"
    assert round(f.eel_v) == 255
    assert round(f.outside_w) == 163
    assert f.eel_v + f.current_a * f.inner_ohm == pytest.approx(f.open_v)
    assert f.pulse_j == pytest.approx((f.outside_w + f.inside_w) * 0.002)
    assert (f.contact_v, f.target_a, f.target_w) == (0.0, 0.0, 0.0)


def test_in_the_sea_one_watt_is_left_until_the_cells_are_stacked_anew() -> None:
    f = engine.figures(SEA)
    assert 400.0 / f.water_ohm == pytest.approx(500.0)
    assert f"{f.current_a:.1f}" == "1.1"
    assert round(f.outside_w) == 1
    assert (f.best_cells, f.best_columns) == (154, 1818)
    again = engine.figures(replace(SEA, cells=f.best_cells, columns=f.best_columns))
    assert round(again.open_v) == 23
    assert round(again.current_a) == 14
    assert round(again.outside_w) == 167
    assert f.best_cells < RAY_PLATES[0]


def test_the_most_power_does_not_depend_on_the_water() -> None:
    most = PAGE.cells * PAGE.columns * 0.15**2 / (4 * PAGE.cell_ohm)
    assert round(most) == 167
    for water in (100.0, 500.0, 5000.0, 50_000.0):
        assert engine.figures(replace(PAGE, water_us_cm=water)).best_w == pytest.approx(most, rel=1e-4)


@pytest.mark.parametrize("contact", engine.CONTACTS)
@pytest.mark.parametrize("water", [30.0, 100.0, 5000.0, 50_000.0])
@pytest.mark.parametrize("eel", [PAGE, SMALL, engine.Eel(20, 5, 100.0), engine.Eel(9000, 3000, 2.0)])
def test_no_other_row_gives_more_than_the_best(eel, water, contact) -> None:
    e = replace(eel, water_us_cm=water, contact=contact)
    f = engine.figures(e)
    total = e.cells * e.columns
    fewest, most = math.ceil(total / engine.MOST), min(engine.MOST, total)
    assert fewest <= f.best_cells <= most
    searched = max(engine.restacked_w(e, n) for n in range(fewest, most + 1))
    # The root rounded to a whole cell may lie one cell beside the best whole one.
    assert f.best_w == pytest.approx(searched, rel=2e-3)
    assert f.outside_w <= f.best_w * (1 + 2e-3)


def test_the_large_eel_is_close_to_its_best_row_and_the_small_one_less_so() -> None:
    large, small = engine.figures(PAGE), engine.figures(SMALL)
    assert large.best_cells == 3443
    assert round(100 * large.outside_w / large.best_w) == 98
    assert round(100 * small.outside_w / small.best_w) == 83


def test_the_small_eel_is_the_measured_one() -> None:
    f = engine.figures(SMALL)
    assert f.open_v == pytest.approx(198.0)
    assert f.inner_ohm == pytest.approx(960.0, rel=1e-3)
    leap = engine.figures(replace(SMALL, contact="leap"))
    # Catania: 127 V over the way back, 0.0522 A.
    assert leap.contact_v == pytest.approx(127.0, rel=0.01)
    assert leap.current_a == pytest.approx(0.0522, rel=0.01)
    assert leap.outer_ohm == 400.0 + 2400.0
    arm = engine.figures(replace(SMALL, contact="arm"))
    assert f"{1000 * arm.target_a:.1f}" == "42.6"
    # Catania: roughly 3.9 W to the arm.
    assert arm.target_w == pytest.approx(3.9, rel=0.03)


def test_the_large_eel_has_the_2024_paper_s_cells_and_catania_s_resistance_a_cell() -> None:
    # Catania's larger animal: 500 V, so 3333 cells of 0.15 V, and 450 Ω.
    assert round(500 / engine.CELL_V) == 3333
    assert pytest.approx(PAGE.cell_ohm, abs=0.005) == 450 * 70 / 3333
    assert (PAGE.return_ohm, PAGE.target_ohm) == (5000.0, 1000.0)


def test_the_current_splits_between_the_skin_and_the_arm() -> None:
    f = engine.figures(replace(PAGE, contact="arm"))
    assert f.contact_v / PAGE.return_ohm + f.target_a == pytest.approx(f.current_a)
    assert f.eel_v == pytest.approx(f.contact_v + f.current_a * f.water_ohm)


@pytest.mark.parametrize(
    "bad",
    [
        {"cells": 0},
        {"cells": 10_001},
        {"cells": 1.5},
        {"columns": 0},
        {"columns": 10_001},
        {"cell_ohm": 0.9},
        {"cell_ohm": math.nan},
        {"water_us_cm": 9.0},
        {"water_us_cm": 60_001.0},
        {"contact": "air"},
        {"return_ohm": 99.0},
        {"target_ohm": math.inf},
    ],
)
def test_what_is_out_of_bounds_is_refused(bad) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **bad)


@pytest.mark.parametrize("cells", [0.0, 10_001.0, math.nan])
def test_a_row_out_of_bounds_is_refused(cells) -> None:
    with pytest.raises(ValueError):
        engine.restacked_w(PAGE, cells)


def test_the_page_s_words_say_these_figures() -> None:
    words = words_of("en")["experiments"]["electriceel"]
    model, computed = words["model"], words["computed"]
    assert "600 V" in model["stack_numbers"] and "540 Ω" in model["stack_numbers"]
    for figure in (f"{COUNTED} cells", "900 V", f"{RECORD_V} V"):
        assert figure in model["counted"]
    assert "0.64 A" in model["circuit_numbers"] and "255 V" in model["circuit_numbers"]
    for figure in ("163 W", "500 times", "1.1 A", "1 W", "154", "1818", "23 V", "14 A", "167 W"):
        assert figure in model["power_numbers"]
    assert f"{RAY_PLATES[0]} to more than {RAY_PLATES[1]} plates, {RAY_V[0]} to {RAY_V[1]} V" in model["ray"]
    assert "42.6 mA" in computed["leap_numbers"] and "43 mA" in computed["leap_numbers"]
    for figure in ("3443", "98 %", "83 %"):
        assert figure in computed["best_numbers"]
    for figure in (f"{EITHER_SIDE} on each side", "4000 cells", "500 V", "450 Ω"):
        assert figure in computed["assumed"]
    for figure in ("198 V", "960 Ω", "400 Ω"):
        assert figure in computed["water_intro"]
