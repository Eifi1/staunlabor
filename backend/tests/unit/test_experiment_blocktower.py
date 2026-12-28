"""The crane that stores power: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import blocktower as checks
from staunlabor.domain.experiments import gravity_battery as engine

PAGE = engine.Setup()
#: The operator of Nant de Drance on its upper lake (as ``checks/reservoir.py`` quotes it): 25 million m³, 20 million kWh.
LAKE_T, LAKE_KWH = 25e6, 20e6
#: The store at Rudong: 25 MW, 100 MWh (Renewable Energy World, 8 May 2024).
RUDONG_KWH = 100_000


def test_a_block_of_35_tonnes_at_100_metres():
    assert (PAGE.blocks, PAGE.block_t, PAGE.lift_m, PAGE.homes, PAGE.hour) == (20, 35.0, 100.0, 100, 0.0)
    f = engine.figures(PAGE)
    assert f"{f.taken_kwh:.1f} {f.held_kwh:.2f} {f.back_kwh:.2f}" == "10.1 9.53 7.58"
    assert f.held_kwh == pytest.approx(35_000 * 9.80665 * 100 / 3.6e6, rel=1e-12)
    # Two hot baths, of 130 litres from 15 to 38 °C.
    assert f"{f.baths:.1f}" == "2.2"
    assert f.back_kwh / f.baths == pytest.approx(130 * 4184 * (38 - 15) / 3.6e6, rel=1e-12)


def test_what_the_test_tower_measured():
    """Energy Vault: 4.124 kWh taken, 3.906 held, 3.106 given back."""
    f = engine.figures(PAGE)
    assert f"{engine.UP:.3f} {engine.DOWN:.3f}" == "0.947 0.795"
    assert f.back_kwh / f.taken_kwh == pytest.approx(3.106 / 4.124, rel=1e-12)
    # Just over 75 %, as the company says: 75.3 %. About three quarters.
    assert f"{100 * f.back_kwh / f.taken_kwh:.1f}" == "75.3"
    assert f"{100 * (engine.figures(replace(PAGE, lift_m=42.0)).held_kwh / 3.906 - 1):.1f}" == "2.5"


def test_a_village_of_100_households_needs_33_blocks_for_a_night():
    f = engine.figures(PAGE)
    assert f"{engine.HOME_KW:.2f}" == "0.25" and pytest.approx(2190) == engine.HOME_KW * 8760
    assert engine.NIGHT_H == 10 and f.night_kwh == pytest.approx(250, rel=1e-12)
    assert f.needed == 33 and 33 * 35 == 1155
    assert f"{60 * f.block_h:.0f}" == "18"
    # Battery cells for the same: 1.7 t.
    assert f"{f.night_kwh / engine.CELL_WH_KG:.1f}" == "1.7"


def test_the_blocks_needed_are_just_enough():
    for setup in (PAGE, replace(PAGE, homes=37, block_t=12.0), replace(PAGE, lift_m=61.0, homes=280)):
        needed = engine.figures(setup).needed
        assert 1 < needed <= 200
        assert engine.figures(replace(setup, blocks=needed, hour=10.0)).lit
        assert not engine.figures(replace(setup, blocks=needed - 1, hour=10.0)).lit


def test_the_night_counted_through_in_small_steps():
    """The village takes its power second by second from the block that is sinking; that must agree with the clock's answer."""
    setup = replace(PAGE, homes=130, block_t=20.0)
    f = engine.figures(setup)
    left, down, second = f.back_kwh, 0, 0
    while down < setup.blocks:
        second += 1
        left -= f.village_kw / 3600
        if left <= 0:
            left, down = left + f.back_kwh, down + 1
        if second == 5000:
            at = engine.figures(replace(setup, hour=second / 3600))
            assert (at.down, at.sunk) == (down, pytest.approx(1 - left / f.back_kwh, abs=1e-6))
    assert second / 3600 == pytest.approx(f.lasts_h, abs=1 / 3600)


def test_the_page_s_night_hour_by_hour():
    def at(hour: float, blocks: int = 20):
        return engine.figures(replace(PAGE, hour=hour, blocks=blocks))

    assert (at(0).down, at(0).sunk, at(0).lit) == (0, 0.0, True)
    assert (at(3.7).down, at(3.7).lit) == (12, True)
    assert (at(3.0).down, at(8.0).down, at(8.0).lit) == (9, 20, False)
    assert f"{at(8).lasts_h:.1f}" == "6.1"
    assert (at(10, 33).down, at(10, 33).lit) == (32, True)


def test_a_battery_cell_would_have_to_go_up_53_kilometres():
    f = engine.figures(PAGE)
    assert pytest.approx(144) == engine.CELL_WH_KG
    assert f"{f.cell_km:.0f}" == "53"
    # Six times Mount Everest, 8849 m.
    assert f"{f.cell_km / 8.849:.0f}" == "6"
    # Cells that hold more meet the line higher still: from 160 Wh/kg on (Wikipedia, "Lithium-ion battery", standard cells).
    assert engine.CELL_WH_KG < 160
    # At that height a kilogram holds what the cell does.
    assert f.held_wh_kg / PAGE.lift_m * 1000 * f.cell_km == pytest.approx(engine.CELL_WH_KG, rel=1e-12)


def test_the_lake_and_the_store_at_rudong_in_the_page_s_blocks():
    f = engine.figures(PAGE)
    assert round(LAKE_T / 35, -5) == 700_000
    assert LAKE_KWH / f.night_kwh == pytest.approx(80_000)
    assert round(RUDONG_KWH / f.back_kwh, -3) == 13_000
    # "A good three times as much as in the block at 100 m, still less than 1 Wh": the lake's head is 323 m.
    lake = engine.figures(replace(PAGE, lift_m=323.0)).held_wh_kg
    assert f"{lake / f.held_wh_kg:.1f} {lake:.2f} {f.held_wh_kg:.2f}" == "3.2 0.88 0.27"


def test_a_tower_stacked_from_its_blocks_raises_them_by_half_its_height_on_average():
    layers = 30
    assert sum(range(layers)) / layers / layers == pytest.approx(0.5, abs=0.02)


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    digits = (4, 3, 0, 3, 3, 0)
    spelt = [f"{c.measured():.{d}f}" for c, d in zip(checks.CASES, digits, strict=True)]
    assert spelt == ["0.9997", "4.004", "1907", "3.475", "52.862", "33"]
    assert [c.expected() for c in checks.CASES[:4]] == [1.0, 3.906, 1900.0, 3.5]
    assert 144 * 3600 == 518_400 and f"{518_400 / 9.80665:.0f}" == "52862"
    f = engine.figures(PAGE)
    assert f"{f.held_kwh:.3f} {f.back_kwh:.3f} {250 / f.back_kwh:.2f}" == "9.534 7.582 32.97"


def test_the_figures_taken_from_the_sources_stand_in_the_text_as_they_have_them():
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/blocktower"
    text = json.loads((root / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["blocktower"]
    said = {
        # Energy Vault's investor presentation, June 2022, slide 20.
        ("model", "tower"): ("Dezember 2020", "35 t", "42 m", "4.124 kWh", "3.906 kWh", "3.106 kWh", "75 %"),
        ("play", "block_t_hint"): ("35 t",),
        ("play", "lift_m_hint"): ("42 m",),
        ("play", "homes_hint"): ("2190 kWh", "0.25 kW"),
        ("model", "numbers"): ("9.53 kWh", "3.6 Millionen", "367 m"),
        ("sweet", "answer"): ("33 solche", "1155 t", "144 Wh", "250 kWh", "1.7 t"),
        ("sweet", "caption"): ("144 Wh", "53 km"),
        ("sweet", "lake"): ("323 m", "100 m", "1 Wh", "25 Millionen", "20 Millionen", "700 000", "80 000"),
        ("sweet", "real"): ("100 000 kWh", "13 000"),
        ("computed", "assumed"): ("130 Liter", "15 auf 38 °C"),
    }
    for (part, key), figures in said.items():
        words = text[part][key].replace("\u00a0", " ")
        for figure in figures:
            assert figure in words, (part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"blocks": 0},
        {"blocks": 201},
        {"blocks": 1.5},
        {"block_t": 0.5},
        {"lift_m": 4.0},
        {"lift_m": math.nan},
        {"homes": 0},
        {"homes": 301},
        {"hour": -0.1},
        {"hour": 10.1},
    ],
)
def test_what_is_no_tower_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
