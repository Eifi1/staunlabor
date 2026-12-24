"""The fuel cell's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the 83 % and the 1.20 V at
60 °C; the measured cell, 0.61 V, 3.7 W and 41 % at 6 A, 53 % at 1 A, its most power of 5.7 W
at 14.7 A and 0.39 V with a quarter of the energy; the three losses there; the twelve
readings within 24 mV; what a better catalyst, a thinner skin and more air bring; twenty
cells in a row; the kilogram's kilowatt-hours against what electrolysis puts in; both ways
from the power station to the wheel; the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fuel_cell as f
from staunlabor.domain.experiments import water_electrolysis

pytestmark = pytest.mark.unit

PAGE = f.Setup()


def at(current_a: float, **changes: float) -> f.FuelcellFigures:
    return f.figures(replace(PAGE, current_a=current_a, **changes))


def test_of_286_kilojoules_a_mole_237_can_become_current_83_percent():
    assert f"{water_electrolysis.HEAT_J_MOL / 1000:.0f}" == "286"
    assert f"{water_electrolysis.FREE_J_MOL / 1000:.0f}" == "237"
    assert f"{(water_electrolysis.HEAT_J_MOL - water_electrolysis.FREE_J_MOL) / 1000:.0f}" == "49"
    assert f"{100 * f.BEST_SHARE:.0f}" == "83"
    assert f"{f.LEAST_V:.2f}" == "1.23" and f"{f.THERMO_V:.2f}" == "1.48"
    assert f"{f.ideal_v():.2f}" == "1.20" and f.CELL_C == 60.0


def test_at_six_amperes_the_cell_gives_0_61_volts_and_41_percent():
    shown = at(6.0)
    assert shown == f.figures(PAGE)
    assert f"{shown.volts:.2f}" == "0.61" and f"{shown.power_w:.1f}" == "3.7" and f"{shown.heat_w:.1f}" == "5.2"
    assert f"{100 * shown.share:.0f}" == "41"
    # Of a mole's 286 kJ: 118 as current, 168 as heat.
    whole = 286
    assert f"{whole * shown.share:.0f}" == "118" and f"{whole * (1 - shown.share):.0f}" == "168"
    # The losses and the voltage fill the ideal voltage: the reaction takes most.
    assert shown.volts + shown.reaction_v + shown.skin_v + shown.supply_v == pytest.approx(shown.ideal_v, rel=1e-12)
    assert [f"{v:.2f}" for v in (shown.reaction_v, shown.skin_v, shown.supply_v)] == ["0.46", "0.12", "0.01"]
    # An hour: 0.23 g of hydrogen, 2.0 g of water, nine times as much.
    assert f"{shown.hydrogen_g_h:.2f}" == "0.23" and f"{shown.water_g_h:.1f}" == "2.0"
    assert f"{shown.water_g_h / shown.hydrogen_g_h:.0f}" == "9"
    assert f"{water_electrolysis.HYDROGEN_G_MOL:.0f}" == "2"


def test_less_current_is_thriftier_and_the_most_power_wastes_three_quarters():
    assert f"{100 * at(1.0).share:.0f}" == "53" and f"{at(1.0).power_w:.1f}" == "0.8"
    peak = at(PAGE.current_a)
    assert f"{peak.peak_a:.1f}" == "14.7" and f"{peak.peak_v:.2f}" == "0.39" and f"{peak.peak_w:.1f}" == "5.7"
    assert f"{100 * at(peak.peak_a).share:.0f}" == "26"
    # The one peak: no current on a fine grid gives more.
    grid = [f.LEAST_A + k * (peak.most_a - f.LEAST_A) / 5000 for k in range(5001)]
    powers = [f.volts(PAGE, i) * i for i in grid]
    assert max(powers) <= peak.peak_w * (1 + 1e-12)
    assert max(powers) == pytest.approx(peak.peak_w, rel=1e-6)
    top = powers.index(max(powers))
    assert powers[: top + 1] == sorted(powers[: top + 1]) and powers[top:] == sorted(powers[top:], reverse=True)


def test_the_curve_passes_the_twelve_readings_within_24_millivolts():
    assert f.MEASURED[0] == (0.97, 0.0) and len(f.MEASURED[1:]) == 12
    misses = [abs(f.volts(PAGE, current) - volts) for volts, current in f.MEASURED[1:]]
    assert 0.023 < max(misses) < 0.024
    # Her program takes 1.2 V at rest and 333 K; the page's own 1.1998 V is the same to a millivolt.
    assert f.ideal_v() == pytest.approx(1.2, abs=1e-3)
    assert f"{1000 * f.EXCHANGE_A:.3f}" == "0.022" and f.ALPHA == 0.778
    assert f.AREA_CM2 == 25.0 and f"{f.SKIN_MOHM:.1f}" == "19.8" and f.SUPPLY_A == 18.0


def test_a_better_catalyst_a_thinner_skin_and_more_air_each_lift_the_curve():
    page = at(6.0)
    better, poorer = at(6.0, catalyst=100.0), at(6.0, catalyst=0.01)
    # A hundred times as good a catalyst saves 0.17 V at every current.
    saved = 0.17
    assert better.volts - page.volts == pytest.approx(saved, abs=0.005)
    assert page.volts - poorer.volts == pytest.approx(better.volts - page.volts, rel=1e-9)
    assert at(12.0, catalyst=100.0).volts - at(12.0).volts == pytest.approx(better.volts - page.volts, rel=1e-9)
    assert f"{100 * better.share:.0f}" == "53"
    assert f"{at(6.0, skin_mohm=5.0).peak_w:.1f}" == "9.8"
    assert at(6.0, supply_a=40.0).most_a > page.most_a


def test_the_current_ends_where_the_supply_or_the_voltage_does():
    page = at(100.0)
    assert page.current_a == page.most_a == pytest.approx(0.999 * 18.0, rel=1e-12)
    assert f"{page.volts:.2f}" == "0.24"
    # Behind a thick skin the voltage is gone first: a short circuit, all of it heat.
    short = at(100.0, skin_mohm=60.0)
    assert f"{short.current_a:.1f}" == "11.6" and short.volts == 0.0
    assert short.heat_w == pytest.approx(f.THERMO_V * short.current_a, rel=1e-9)


def test_twenty_cells_in_a_row_give_twelve_volts():
    stack = at(6.0, cells=20)
    assert f"{stack.stack_v:.1f}" == "12.3" and f"{stack.power_w:.0f}" == "74"
    assert stack.share == at(6.0).share
    assert stack.water_g_h == pytest.approx(20 * at(6.0).water_g_h, rel=1e-12)


def test_a_kilogram_of_hydrogen_gives_back_a_third_of_what_it_cost():
    assert f"{at(6.0).kwh_per_kg:.1f}" == "16.3"
    assert f"{water_electrolysis.kwh_per_kg(1.9):.1f}" == "50.5"
    assert f"{100 * at(6.0).kwh_per_kg / water_electrolysis.kwh_per_kg(1.9):.0f}" == "32"
    assert at(6.0).kwh_per_kg / water_electrolysis.kwh_per_kg(1.9) == pytest.approx(at(6.0).volts / 1.9, rel=1e-12)


def test_36_percent_reach_the_wheel_through_hydrogen_and_78_through_a_battery():
    hydrogen, battery = f.way(f.HYDROGEN_WAY), f.way(f.BATTERY_WAY)
    assert hydrogen[0] == battery[0] == 1.0 and len(hydrogen) == len(battery) == 6
    assert f"{100 * hydrogen[-1]:.0f}" == "36" and f"{100 * battery[-1]:.0f}" == "78"
    assert f"{battery[-1] / hydrogen[-1]:.1f}" == "2.2"
    assert [round(100 * share) for _, share in f.HYDROGEN_WAY] == [79, 89, 56, 95, 95]


def test_the_engine_refuses_what_no_cell_can_be():
    for current in (0.0, 101.0, math.nan):
        with pytest.raises(ValueError, match="25 mA to 100 A"):
            f.Setup(current_a=current)
    with pytest.raises(ValueError, match="catalyst"):
        f.Setup(catalyst=0.0)
    with pytest.raises(ValueError, match="milliohms"):
        f.Setup(skin_mohm=0.5)
    with pytest.raises(ValueError, match="supply"):
        f.Setup(supply_a=1.0)
    for cells in (0, 401, 1.5, True):
        with pytest.raises(ValueError, match="whole cells"):
            f.Setup(cells=cells)  # type: ignore[arg-type]
    # The ends of every slider at once still give a cell with a peak below its most current.
    for ends in ((0.001, 200.0, 2.0), (1000.0, 1.0, 100.0), (1000.0, 200.0, 100.0), (0.001, 1.0, 2.0)):
        shown = f.figures(f.Setup(100.0, *ends))
        assert f.LEAST_A < shown.peak_a < shown.most_a and shown.volts >= 0


def test_the_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("fuelcell")}
    assert list(found) == ["ideal", "rule", "six_tenths", "four_tenths", "peak", "wheel"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert not r.derived and r.setting["cells"] == 1.0
    assert f"{found['ideal'].measured:.3f}" == "0.830"
    assert f"{found['rule'].expected:.3f}" == "0.414"
    assert f"{found['six_tenths'].measured:.3f}" == "0.612" and found["six_tenths"].setting["current_a"] == 6.04
    assert f"{found['four_tenths'].measured:.3f}" == "0.387" and found["four_tenths"].setting["current_a"] == 14.78
    assert f"{found['peak'].expected:.2f}" == "5.75" and f"{found['peak'].measured:.2f}" == "5.73"
    assert f"{found['wheel'].measured:.1f}" == "2.2" and found["wheel"].expected == 2.5
