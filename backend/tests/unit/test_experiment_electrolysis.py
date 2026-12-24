"""The engine of water taken apart against the chemistry its page states.

Every figure in the page's catalogue sentences is asserted here: half an ampere, 50 mL of
hydrogen and 25 mL of oxygen in 13.4 minutes, 3.7 mL a minute, from 401 coulombs, 2.5·10²¹
electrons and 37 mg of water, which as gas is some 2000 times as large; 24.06 litres a mole
at 20 °C, 15 % more at 40 than at 0 °C; two to one at every current, voltage and room; 1.23
and 1.48 V; 32.7, 39.4 and 50.5 kWh for a kilogram, 78 % of the last in the hydrogen, 12 % at
a school apparatus's 12 V; Nicholson and Carlisle's 72 and 142 grains, 1.97 to one, 9.2 mL
in thirteen hours, 1.6 mA; the water vapour's 2 %; the run against its law stepped; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import electrolysis_advance, electrolysis_figures, water_electrolysis

pytestmark = pytest.mark.unit

Cell = water_electrolysis.Cell
Run = water_electrolysis.Run
PAGE = Cell()

#: What the page quotes from others. The U.S. Department of Energy's table of 2022 for
#: liquid alkaline electrolysis: volts a cell, kWh a kilogram for the stack and for the
#: whole plant (read 2026-12-23).
DOE_VOLTS, DOE_STACK, DOE_PLANT = 1.9, 51.0, 55.0
#: Le Blanc's decomposition voltage of most acids and bases (German Wikipedia,
#: "Zersetzungsspannung": "Zersetzungswerte von ca. 1,65 V").
LE_BLANC_V = 1.65
#: The Philosophical Magazine 7 (1800) 341: grains of water the two gases pushed aside,
#: after thirteen hours; and the grain, grams.
OXYGEN_GRAINS, HYDROGEN_GRAINS, NICHOLSON_H = 72, 142, 13
GRAIN_G = 0.06479891
#: The saturation pressure of water at 20 °C (Wikipedia, "Vapour pressure of water"), kPa.
VAPOUR_KPA = 2.3388
#: Wikipedia, "Electrical resistivity and conductivity", S/m: sea water (35 g/kg, 20 °C), ultrapure water.
SEA_S_M, PURE_S_M = 4.8, 5.49e-6


def test_pure_water_conducts_about_a_million_times_worse_than_the_sea():
    assert 0.85e6 < SEA_S_M / PURE_S_M < 1.15e6
    locale = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/en.json"
    said = json.loads(locale.read_text(encoding="utf-8"))["experiments"]["electrolysis"]["model"]["salt"]
    assert "about a million times worse than seawater" in said


def test_half_an_ampere_fills_the_hydrogen_s_tube_in_13_4_minutes():
    assert PAGE.current_a == 0.5 and PAGE.volts == 1.9 and PAGE.room_c == 20.0
    full = electrolysis_advance(PAGE, Run(), 3600)
    assert f"{full.clock_s / 60:.1f}" == "13.4" and f"{full.charge_c:.0f}" == "401"
    f = electrolysis_figures(PAGE, full.charge_c)
    assert f.full and f.splits
    assert f.hydrogen_ml == pytest.approx(50.0, rel=1e-12) and f.oxygen_ml == pytest.approx(25.0, rel=1e-12)
    assert f"{f.electrons / 1e21:.1f}" == "2.5"
    assert f"{f.hydrogen_ml_min:.1f}" == "3.7"
    assert f.fill_s == pytest.approx(full.clock_s, rel=1e-12)


def test_37_mg_of_water_become_a_gas_some_2000_times_as_large():
    f = electrolysis_figures(PAGE, water_electrolysis.full_c(20.0))
    assert f"{f.water_mg:.0f}" == "37"
    # A milligram of water is a thousandth of a millilitre.
    assert 1950 < (f.hydrogen_ml + f.oxygen_ml) / (f.water_mg / 1000) < 2050


def test_the_mass_of_the_two_gases_is_the_water_s():
    n_h2 = water_electrolysis.moles(300.0, 2)
    n_o2 = water_electrolysis.moles(300.0, 4)
    gases_mg = (n_h2 * 2.01588 + n_o2 * 31.9988) * 1000
    assert electrolysis_figures(PAGE, 300.0).water_mg == pytest.approx(gases_mg, rel=1e-5)


def test_two_to_one_whatever_the_current_the_voltage_and_the_room():
    for cell in (PAGE, Cell(current_a=0.01), Cell(current_a=2.0), Cell(volts=1.3), Cell(volts=12.0), Cell(room_c=40.0)):
        run = electrolysis_advance(cell, Run(), 30.0)
        f = electrolysis_figures(cell, run.charge_c)
        assert f.hydrogen_ml > 0
        assert f.hydrogen_ml == pytest.approx(2 * f.oxygen_ml, rel=1e-14)


def test_twice_the_current_twice_the_gas_and_half_the_time():
    one, two = electrolysis_figures(PAGE, 0.0), electrolysis_figures(Cell(current_a=1.0), 0.0)
    assert two.hydrogen_ml_min == pytest.approx(2 * one.hydrogen_ml_min, rel=1e-14)
    assert one.fill_s is not None and two.fill_s is not None
    assert two.fill_s == pytest.approx(one.fill_s / 2, rel=1e-14)


def test_a_mole_takes_24_06_litres_at_20_c_and_15_percent_more_at_40_than_at_0():
    assert f"{water_electrolysis.molar_l(20.0):.2f}" == "24.06"
    assert water_electrolysis.molar_l(0.0) == pytest.approx(22.413969545014, rel=1e-12)
    ratio = water_electrolysis.molar_l(40.0) / water_electrolysis.molar_l(0.0)
    assert f"{100 * (ratio - 1):.0f}" == "15"


def test_below_1_23_v_nothing_comes_apart_and_only_the_clock_runs():
    assert f"{water_electrolysis.LEAST_V:.3f}" == "1.229" and f"{water_electrolysis.LEAST_V:.2f}" == "1.23"
    assert f"{water_electrolysis.THERMO_V:.2f}" == "1.48"
    low = Cell(volts=1.22)
    assert not water_electrolysis.splits(water_electrolysis.LEAST_V)
    run = electrolysis_advance(low, Run(10.0, 5.0), 600)
    assert run == Run(610.0, 5.0)
    f = electrolysis_figures(low, 0.0)
    assert not f.splits and f.hydrogen_ml == 0 and f.hydrogen_ml_min == 0
    assert f.fill_s is None and f.kwh_per_kg is None and f.stored is None
    assert LE_BLANC_V > water_electrolysis.LEAST_V


def test_a_kilogram_takes_at_least_32_7_kwh_and_50_5_at_1_9_v():
    assert f"{water_electrolysis.kwh_per_kg(water_electrolysis.LEAST_V):.1f}" == "32.7"
    assert f"{water_electrolysis.kwh_per_kg(water_electrolysis.THERMO_V):.1f}" == "39.4"
    f = electrolysis_figures(PAGE, 0.0)
    assert f.kwh_per_kg is not None and f.stored is not None
    assert f"{f.kwh_per_kg:.1f}" == "50.5" and f"{100 * f.stored:.0f}" == "78"
    # The department's stack at the same voltage, and the whole plant, which takes more.
    assert PAGE.volts == DOE_VOLTS and f.kwh_per_kg < DOE_STACK < DOE_PLANT
    school = electrolysis_figures(Cell(volts=12.0), 0.0)
    assert school.stored is not None and f"{100 * school.stored:.0f}" == "12"
    cool = electrolysis_figures(Cell(volts=1.35), 0.0)
    assert cool.stored is not None and cool.stored > 1


def test_the_two_readings_of_1800_are_1_97_to_one():
    assert f"{HYDROGEN_GRAINS / OXYGEN_GRAINS:.2f}" == "1.97"
    hydrogen_ml = HYDROGEN_GRAINS * GRAIN_G
    assert f"{hydrogen_ml:.1f}" == "9.2" and f"{OXYGEN_GRAINS * GRAIN_G:.1f}" == "4.7"
    charge = hydrogen_ml / 1000 / water_electrolysis.molar_l(20.0) * 2 * water_electrolysis.FARADAY_C_MOL
    assert f"{charge / (NICHOLSON_H * 3600) * 1000:.1f}" == "1.6"
    # The page's current makes as much in two and a half minutes.
    assert 2.4 < charge / PAGE.current_a / 60 < 2.5


def test_the_water_vapour_would_add_two_percent_over_both_wires():
    share = 1 / (1 - VAPOUR_KPA * 1000 / water_electrolysis.ATMOSPHERE_PA) - 1
    assert f"{100 * share:.0f}" == "2"


def test_the_run_is_its_law_stepped_through_a_change_of_current():
    charge, seconds = 0.0, 0.0
    for current, spell in ((0.5, 100), (2.0, 50), (0.05, 200)):
        for _ in range(spell * 10):
            charge += current * 0.1
            seconds += 0.1
    run = Run()
    for current, spell in ((0.5, 100), (2.0, 50), (0.05, 200)):
        run = electrolysis_advance(Cell(current_a=current), run, spell)
    assert run.charge_c == pytest.approx(charge, rel=1e-9) and run.clock_s == pytest.approx(seconds, rel=1e-9)


def test_the_run_stops_where_the_tube_is_full_or_the_day_is_over():
    full = water_electrolysis.full_c(20.0)
    assert electrolysis_advance(PAGE, Run(5.0, full), 100) == Run(5.0, full)
    # Warmer, the same charge no longer fits: the rest has bubbled out.
    warm = Cell(room_c=40.0)
    assert electrolysis_advance(warm, Run(5.0, full), 0).charge_c == water_electrolysis.full_c(40.0) < full
    slow = electrolysis_advance(Cell(current_a=0.001), Run(), 1e6)
    assert slow.clock_s == 86_400.0 and slow.charge_c == pytest.approx(86.4)
    assert electrolysis_advance(Cell(volts=0.0), Run(), 1e6).clock_s == 86_400.0


def test_it_refuses_what_is_no_cell():
    for bad in (0.0, 11.0, math.nan):
        with pytest.raises(ValueError, match="1 mA to 10 A"):
            Cell(current_a=bad)
    with pytest.raises(ValueError, match="naught to 20 V"):
        Cell(volts=-1.0)
    with pytest.raises(ValueError, match="0 to 50"):
        Cell(room_c=60.0)
    with pytest.raises(ValueError, match="not back"):
        electrolysis_advance(PAGE, Run(), -1.0)
    with pytest.raises(ValueError, match="a charge is"):
        water_electrolysis.moles(-1.0, 2)
    with pytest.raises(ValueError, match="two electrons"):
        water_electrolysis.moles(1.0, 3)
    with pytest.raises(ValueError, match="absolute zero"):
        water_electrolysis.molar_l(-300.0)
    with pytest.raises(ValueError, match="a voltage is"):
        water_electrolysis.kwh_per_kg(-1.0)


def test_the_six_checks_hold():
    found = results("electrolysis")
    assert [r.key for r in found] == ["faraday", "grains", "least", "whole", "industry", "share"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("electrolysis")}
    assert f"{found['faraday'].measured:.2f}" == "38.03"
    assert f"{found['grains'].expected:.3f}" == "1.972" and found["grains"].measured == pytest.approx(2.0)
    nicholson = electrolysis_figures(PAGE, float(found["grains"].setting["charge_c"]))
    assert f"{nicholson.hydrogen_ml:.2f}" == "9.20"
    assert f"{100 * (1 / OXYGEN_GRAINS + 1 / HYDROGEN_GRAINS):.1f}" == "2.1"
    assert f"{found['least'].measured:.4f}" == "1.2294"
    assert found["least"].setting["volts"] == 1.22
    assert f"{found['whole'].measured:.2f}" == "39.35"
    assert f"{found['industry'].measured:.1f}" == "50.5" and found["industry"].expected == 51.0
    assert f"{100 * found['share'].expected:.1f}" == "77.9" and f"{100 * found['share'].measured:.1f}" == "78.0"
    for r in found.values():
        assert r.setting["current_a"] == 0.5
