"""The gas thermometer against its sources, and every figure the page states."""

from __future__ import annotations

import math
import statistics
from dataclasses import replace

import pytest

from staunlabor.domain.checks import gasthermometer as checks
from staunlabor.domain.experiments import gas_thermometer as e

PAGE = e.Setup()
EXACT = replace(PAGE, error_mbar=0.0)


def _zero(gas: str, fill_bar: float) -> float:
    return -1 / e.coefficient(gas, fill_bar)


def _all(fill_bar: float, setup: e.Setup = PAGE) -> tuple[e.Flask, ...]:
    return e.flasks(replace(setup, hydrogen_bar=fill_bar, nitrogen_bar=fill_bar, dioxide_bar=fill_bar))


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_a_check_holds_within_its_tolerance(case: checks.Case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_without_errors_the_line_through_the_readings_is_the_gas_s_own() -> None:
    for flask in e.flasks(EXACT):
        assert flask.read_zero_c == pytest.approx(flask.line_zero_c, abs=1e-9)
        assert flask.spread_c == 0
        assert flask.slope == pytest.approx(flask.fill_bar * e.coefficient(flask.gas, flask.fill_bar))


def test_the_page_s_three_lines_end_within_two_and_a_half_degrees_of_the_same_place() -> None:
    zeros = {f.gas: round(f.line_zero_c, 1) for f in e.flasks(PAGE)}
    assert zeros == {"hydrogen": -273.0, "nitrogen": -272.4, "dioxide": -271.0}


def test_chappuis_coefficients_give_his_three_zeros_at_1000_mm() -> None:
    fill = e.MEASURED_MM * e.MMHG_BAR
    assert round(fill, 2) == 1.33
    assert [round(_zero(gas, fill), 1) for gas in e.GASES] == [-273.0, -272.1, -268.4]
    for gas in e.GASES:
        assert e.coefficient(gas, fill) == pytest.approx(e.MEASURED[gas], rel=1e-12)


def test_the_thinner_the_gas_the_nearer_its_zero_to_the_ideal_one() -> None:
    assert _zero("dioxide", 0.0) == pytest.approx(e.ZERO_C)
    assert [round(_zero("dioxide", bar), 1) for bar in (5.0, 1.0, 0.5)] == [-256.0, -269.5, -271.3]
    assert [round(_zero("nitrogen", bar), 1) for bar in (5.0, 0.5)] == [-269.4, -272.8]
    assert [round(_zero("hydrogen", bar), 1) for bar in (5.0, 0.5)] == [-272.7, -273.1]


def test_the_limit_the_rule_puts_in_is_the_one_measured_on_nitrogen() -> None:
    assert all(_zero(gas, 0.0) == pytest.approx(-273.15) for gas in e.GASES)
    # Chappuis and Harker, as Burgess and Le Chatelier (p. 24) have it.
    assert round(-1 / 0.0036617, 1) == -273.1 and f"{1 / 0.0036617:.2f}" == "273.10"


def test_the_thinner_the_gas_the_worse_a_home_gauge_finds_its_zero() -> None:
    assert [round(_all(bar)[1].spread_c, 1) for bar in (0.5, 1.0, 5.0)] == [10.6, 5.3, 1.0]
    # Dense carbon dioxide: sure to a degree, and 17 beside.
    dense = _all(5.0)[2]
    assert round(dense.spread_c, 1) == 0.9
    assert round(dense.line_zero_c - e.ZERO_C) == 17


def test_the_page_s_own_readings_scatter_by_three_to_nine_degrees() -> None:
    flasks = e.flasks(PAGE)
    assert [round(f.spread_c, 1) for f in flasks] == [3.5, 5.3, 8.7]
    assert [round(f.read_zero_c) for f in flasks] == [-279, -273, -268]
    # Six readings from 0 to 100 °C, all on the gauge.
    assert [round(t) for t, _ in flasks[1].readings] == [0, 20, 40, 60, 80, 100]


def test_a_narrow_span_of_baths_more_than_doubles_the_scatter() -> None:
    narrow = e.flasks(replace(PAGE, hot_c=40.0))[1].spread_c
    assert round(narrow, 1) == 11.9
    assert 2.2 < narrow / e.flasks(PAGE)[1].spread_c < 2.3


def test_many_home_measurements_scatter_as_the_formula_says() -> None:
    zeros = [e.flasks(replace(PAGE, seed=seed))[1].read_zero_c for seed in range(1, 1000)]
    assert statistics.stdev(zeros) == pytest.approx(5.3, abs=0.2)
    within = sum(abs(z - _zero("nitrogen", 1.0)) < 5.33 for z in zeros) / len(zeros)
    assert 0.64 < within < 0.72


def test_no_luck_on_the_sliders_turns_a_line_over() -> None:
    worst = replace(PAGE, hot_c=40.0, error_mbar=10.0)
    assert all(f.slope > 0 for seed in range(1, 1000) for f in _all(0.5, replace(worst, seed=seed)))


def test_regnault_and_the_page_s_rule() -> None:
    zeros = [(gas, round(mm * e.MMHG_BAR, 1), round(-1 / beta, 1)) for gas, mm, beta in e.REGNAULT]
    assert zeros[-1] == ("dioxide", 4.8, -259.1)
    assert round(_zero("dioxide", 3589 * e.MMHG_BAR), 1) == -256.7
    assert zeros[1] == ("nitrogen", 1.0, -272.6)
    # 1.6 degrees below the page's rule. The book prints 271.2.
    assert round(_zero("dioxide", 760 * e.MMHG_BAR) + 1 / 3688e-6, 1) == 1.6
    assert zeros[2] == ("dioxide", 1.0, -271.1)


def test_a_degree_takes_a_273rd_of_the_pressure_at_the_ice() -> None:
    now, then = e.moment(EXACT, 0.0), e.moment(EXACT, 1.0)
    assert 1 / (then.pressure_bar - now.pressure_bar) == pytest.approx(272.4, abs=0.05)
    assert round(e.moment(EXACT, 100.0).pressure_bar, 2) == 1.37


def test_the_molecules_slow_down_with_the_root_of_the_temperature() -> None:
    speeds = {gas: e.moment(replace(PAGE, gas=gas), 0.0).speed_m_s for gas in e.GASES}
    assert {gas: round(v) for gas, v in speeds.items()} == {"hydrogen": 1838, "nitrogen": 493, "dioxide": 393}
    # A quarter of 273 K, half the speed.
    assert e.moment(PAGE, 273.15 / 4 - 273.15).speed_m_s == pytest.approx(speeds["nitrogen"] / 2)
    assert round(e.moment(PAGE, -273.0).speed_m_s) == 12


def test_every_outcome_is_reached() -> None:
    def outcomes(gas: str) -> list[str]:
        return [e.moment(replace(PAGE, gas=gas), t).outcome for t in (20.0, -50.0, -200.0, -273.0)]

    assert outcomes("nitrogen") == ["measured", "extended", "condensed", "nothing"]
    assert outcomes("dioxide") == ["measured", "extended", "condensed", "nothing"]
    # Hydrogen's line ends below −273 °C at the page's filling, and before it at 5 bar.
    assert outcomes("hydrogen") == ["measured", "extended", "extended", "condensed"]
    assert e.moment(replace(PAGE, gas="hydrogen", hydrogen_bar=5.0), -273.0).outcome == "nothing"
    assert e.moment(replace(PAGE, hot_c=40.0), 41.0).outcome == "extended"
    assert e.moment(PAGE, -273.0).pressure_bar == 0


def test_the_coldest_made_is_less_than_a_billionth_of_a_degree_above_the_zero() -> None:
    picokelvin = 38  # Wikipedia, "Absolute zero": Bremen, 2021.
    assert picokelvin * 1e-12 < 1e-9


def test_chappuis_line_is_hardly_bent() -> None:
    # Carbon dioxide: 3733.5 from 0 to 20 °C against 3726.2 from 0 to 100, in the same table.
    assert round(100 * (3733.5 / 3726.2 - 1), 1) == 0.2


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"gas": "helium"}, "hydrogen, nitrogen, dioxide"),
        ({"nitrogen_bar": 0.4}, "0.5 to 5"),
        ({"hot_c": 101.0}, "40 to 100"),
        ({"error_mbar": math.nan}, "0 to 10"),
        ({"seed": 0}, "1 to 999"),
        ({"seed": 1.5}, "1 to 999"),
    ],
)
def test_it_refuses_what_it_cannot_reckon(change: dict[str, float | str], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_temperature_off_the_scale() -> None:
    for look in (-274.0, 101.0, math.nan):
        with pytest.raises(ValueError, match="-273 to 100"):
            e.moment(PAGE, look)
