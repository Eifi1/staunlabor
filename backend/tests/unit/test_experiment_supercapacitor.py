"""Full in seconds, empty in minutes: every figure the page's words state, the closed form against small steps, and the
settings' ends."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import supercapacitor as e
from staunlabor.domain.experiments import supercapacitor_figures, supercapacitor_moment

#: Maxwell's data sheet: the cycles it projects from full to half the voltage at 25 °C, after which 80 % of the capacitance is
#: left and the resistance has doubled; the continuous currents for 15 and 40 K of warming, A.
MAXWELL_CYCLES = 1_000_000
MAXWELL_LEFT, MAXWELL_OHM_TIMES = 0.8, 2.0
MAXWELL_STEADY_A = (170.0, 280.0)
#: Molicel's curves for the P28A: after so many cycles so much of the capacity is left, read off the drawing.
MOLICEL_CYCLES = 500
MOLICEL_LEFT = (0.79, 0.84)
#: From the charge to the ions, nm (Wikipedia, "Supercapacitor"), and the year of Shanghai's first bus lines ("Capacitor
#: electric vehicle").
GAP_NM = (0.3, 0.8)
SHANGHAI_BUSES = 2006

POWERS = (10.0, 60.0, 100.0, 158.0, 159.0, 323.0, 1000.0, 1042.0, 1043.0, 2000.0)


def _fill(power_w: float = 1000.0) -> e.SupercapacitorFigures:
    return supercapacitor_figures(e.Setup("fill", power_w))


def _drain(power_w: float) -> e.SupercapacitorFigures:
    return supercapacitor_figures(e.Setup("drain", power_w))


def test_the_battery_holds_34_times_as_much_as_a_capacitor_of_nearly_its_weight() -> None:
    shown = _fill()
    assert f"{shown.cap_holds_wh:.1f}" == "3.0"
    assert shown.battery_holds_wh == pytest.approx(103)
    assert f"{shown.battery_holds_wh / shown.cap_holds_wh:.0f}" == "34"
    # Molicel's cell weighs 46 g, Maxwell's 475 g.
    assert e.CELLS * 46 == 460


def test_the_upper_half_of_the_voltage_holds_three_quarters_of_the_energy() -> None:
    shown = _fill()
    assert shown.cap_usable_wh / shown.cap_holds_wh == pytest.approx(3 / 4)
    assert f"{shown.cap_usable_wh:.1f}" == "2.3"
    assert f"{shown.battery_holds_wh / shown.cap_usable_wh:.0f}" == "45"


def test_at_1000_w_the_one_is_full_after_nine_seconds_the_other_after_twenty_minutes() -> None:
    shown = _fill()
    assert f"{shown.cap_s:.1f}" == "9.2"
    assert shown.battery_s == pytest.approx(20 * 60)
    assert f"{shown.battery_w:.0f}" == f"{shown.battery_most_w:.0f}" == "323"
    assert f"{shown.battery_wh / shown.cap_wh:.0f}" == "45"


def test_100_w_run_81_seconds_on_the_one_and_61_minutes_on_the_other() -> None:
    shown = _drain(100)
    assert f"{shown.cap_s:.0f}" == "81"
    assert shown.battery_s and f"{shown.battery_s / 60:.0f}" == "61"
    assert f"{shown.battery_wh / shown.cap_wh:.0f}" == "45"


def test_1000_w_empty_the_one_in_seven_seconds_the_other_in_five_minutes() -> None:
    shown = _drain(1000)
    assert f"{shown.cap_s:.1f}" == "7.0"
    assert shown.battery_s and f"{shown.battery_s / 60:.1f}" == "5.1"
    assert f"{shown.battery_wh / shown.cap_wh:.0f}" == "43"


def test_more_than_1042_w_the_battery_does_not_give() -> None:
    assert math.floor(_drain(10).battery_most_w) == 1042
    assert _drain(1042).battery_s is not None
    for power in (1043.0, 2000.0):
        shown = _drain(power)
        assert shown.battery_s is None and shown.battery_wh == shown.battery_w == 0
        # It rests: still full, at the voltage it has without a current.
        rest = supercapacitor_moment(e.Setup("drain", power), 1000)
        assert rest.battery_level == 1 and rest.battery_v == pytest.approx(10.3 / 2.8)
    assert f"{_drain(2000).cap_s:.1f}" == "3.0"


def test_the_full_capacitor_could_give_nearly_eight_kilowatts() -> None:
    assert f"{_fill().matched_w / 1000:.1f}" == "7.9"
    # The page's most is far below it, so the terminals always get down to half the voltage.
    assert math.sqrt(e.CAP_OHM * e.MOST_W) < e.EMPTY * e.CAP_V


def test_within_27_seconds_the_battery_takes_in_what_the_capacitor_can_give() -> None:
    # At its greatest current; what stays in it is charge times its own voltage, without the loss.
    stored_w = e.CELLS * e.CELL_IN_A * e.CELL_WH / e.CELL_AH
    seconds = _fill().cap_usable_wh * 3600 / stored_w
    assert 26.5 < seconds < 27


def test_each_electrode_needs_eight_football_pitches_of_surface() -> None:
    # Two equal electrodes in a row: each has twice the cell's capacitance. 10 µF/cm² lie in the 5 to 20 of Simon and
    # Burke (2008); a pitch of 105 m by 68 m.
    area = 2 * e.FARAD / 10e-6 / 1e4
    assert area == pytest.approx(60_000)
    assert 8.2 < area / (105 * 68) < 8.6


def test_the_layer_s_width_and_surface_give_the_capacitance_with_a_liquid_s_permittivity() -> None:
    # C = ε·A/d with the page's 60 000 m²: the liquid weakens the field a few times over, less than free water's eighty.
    needed = [2 * e.FARAD * gap * 1e-9 / 60_000 / 8.8541878128e-12 for gap in GAP_NM]
    assert 1 < needed[0] < needed[1] < 80


def test_the_capacitor_outlasts_the_battery_cell_and_runs_here_above_its_steady_current() -> None:
    assert MAXWELL_CYCLES == 2000 * MOLICEL_CYCLES
    assert MOLICEL_LEFT[0] < MAXWELL_LEFT < MOLICEL_LEFT[1] and MAXWELL_OHM_TIMES == 2
    # Emptied at 1000 W, at the end at half the voltage; at the slider's end twice that.
    amps = 1000 / supercapacitor_moment(e.Setup("drain", 1000), 60).cap_v
    assert f"{amps:.0f}" == "741" and amps > MAXWELL_STEADY_A[1] > MAXWELL_STEADY_A[0]
    assert f"{e.MOST_W / (e.EMPTY * e.CAP_V):.0f}" == "1481"
    assert SHANGHAI_BUSES == 2006


def test_the_battery_s_data_sheet_is_slower_than_the_model() -> None:
    # 2.8 Ah at 2.8 A: an hour here, 1.5 hours in the data sheet.
    assert e.CELL_AH / 2.8 == 1 < 1.5


def test_full_is_99_per_cent_of_the_energy() -> None:
    assert f"{100 * e.FULL**2:.0f}" == "99"
    for power in POWERS:
        end = supercapacitor_moment(e.Setup("fill", power), _fill(power).cap_s)
        assert f"{100 * end.cap_level:.0f}" == "99"
        assert 2.68 < end.cap_v <= 2.7


@pytest.mark.parametrize("power", POWERS)
@pytest.mark.parametrize("task", ["fill", "drain"])
def test_the_closed_form_is_the_current_summed_in_small_steps(task: str, power: float) -> None:
    setup = e.Setup("fill" if task == "fill" else "drain", power)
    sign = 1 if task == "fill" else -1
    shown = supercapacitor_figures(setup)
    volt, n = 1.35 if task == "fill" else 2.7, 4000
    h = shown.cap_s * 0.6 / n

    def pace(inner: float) -> float:
        amps = sign * (math.sqrt(inner * inner + sign * 4 * 0.00023 * power) - inner) / (2 * 0.00023)
        # The charger holds 2.7 V once they are reached.
        return sign * (amps if sign < 0 else min(amps, (2.7 - inner) / 0.00023)) / 3000

    for _ in range(n):
        half = volt + h / 2 * pace(volt)
        volt += h * pace(half)
    terminals = volt + sign * abs(pace(volt)) * 3000 * 0.00023
    assert supercapacitor_moment(setup, shown.cap_s * 0.6).cap_v == pytest.approx(terminals, rel=1e-6)


def test_the_capacitor_is_always_done_first_and_stops_at_half_the_voltage() -> None:
    for power in range(10, 2001):
        for shown in (_fill(power), _drain(power)):
            assert shown.battery_s is None or shown.battery_s > 10 * shown.cap_s
        assert supercapacitor_moment(e.Setup("drain", power), _drain(power).cap_s).cap_v == pytest.approx(1.35)


def test_what_goes_in_covers_what_is_stored_and_what_comes_out_is_less() -> None:
    for power in POWERS:
        stored = (e.FARAD * (e.FULL * e.CAP_V) ** 2 / 2 - e.FARAD * 1.35**2 / 2) / 3600
        assert _fill(power).cap_wh > stored
        assert _drain(power).cap_wh < _drain(power).cap_usable_wh
        # The chart runs from 1 to 200 Wh.
        assert _drain(power).cap_wh > 1 and _drain(power).battery_wh < 200


def test_each_stands_still_once_it_is_done() -> None:
    for task in ("fill", "drain"):
        setup = e.Setup("fill" if task == "fill" else "drain", 1000)
        shown = supercapacitor_figures(setup)
        assert shown.battery_s
        assert supercapacitor_moment(setup, shown.battery_s) == supercapacitor_moment(setup, 3 * shown.battery_s)


def test_what_makes_no_sense_is_refused() -> None:
    for power in (9.9, 2001.0, math.nan):
        with pytest.raises(ValueError, match="10 to 2000 W"):
            e.Setup(power_w=power)
    with pytest.raises(ValueError, match="filled or drained"):
        e.Setup(task="rest")  # type: ignore[arg-type]
    for seconds in (-1.0, math.nan):
        with pytest.raises(ValueError, match="naught or more"):
            supercapacitor_moment(e.Setup(), seconds)


def test_every_check_case_holds() -> None:
    found = {r.key: r for r in results("supercapacitor")}
    assert list(found) == ["energy", "usable", "matched", "battery", "summed", "charging"]
    for r in found.values():
        assert abs(r.deviation) <= r.tolerance, r.key
    assert f"{found['energy'].expected:.2f}" == "3.04"
    assert f"{found['usable'].expected:.2f}" == "2.28"
    assert f"{found['summed'].expected:.1f}" == "7.0"
