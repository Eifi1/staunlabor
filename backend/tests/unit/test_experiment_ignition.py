"""Twelve volts make a spark (``ignition``): every figure the page, its checks and its section in the docs state, from the engine:
the start's coil and its 26.7 kV, how slow a break may be, what more turns give, and the two halves of the voltage against the circuit's
equations stepped through."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import ignition as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import inductive_kick as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
SETUPS = [e.Setup(c, b, n) for c in (0.5, 4.0, 15.0) for b in (1.0, 200.0, 700.0, 10_000.0) for n in (1.0, 80.0, 200.0)]
WIKIPEDIA_KV = (15.0, 30.0)
"""German Wikipedia, "Zündspule": what such a coil makes out of 12 volts."""
PLUG_KV = (12.0, 25.0)
"""English Wikipedia, "Spark plug": what a plug usually needs."""
P65 = {5.0: (37.8, 24.3), 7.0: (69.8, 33.2)}
"""Bosch Motorsport's data sheet of the coil P65: amperes at the break; the spark's energy, mJ, and the voltage, kV."""


def shown(setup: e.Setup) -> e.IgnitionFigures:
    return e.figures(setup)


def test_the_page_s_start():
    f = shown(PAGE)
    assert (PAGE.closed_ms, PAGE.break_us, PAGE.turns, PAGE.gap_mm) == (4.0, 10.0, 80.0, 6.0)
    assert f"{f.amps:.1f}" == "2.8" and f"{f.energy_mj:.0f}" == "38"
    assert f"{f.capacitance_uf:.2f}" == "0.68"
    assert f"{f.primary_v:.0f}" == "333" and f"{f.peak_v / 1000:.1f}" == "26.7"
    assert f"{f.primary_v / e.BATTERY_V:.0f}" == "28"
    assert f.peak_v == pytest.approx(80 * f.primary_v, rel=1e-12)
    assert f.needed_v == 18_000.0 and f"{f.spark_us:.0f}" == "65" and f"{f.reach_mm:.1f}" == "8.9"
    assert f"{f.peak_us:.0f}" == "133" and f"{f.swing_us:.0f}" == "260"
    assert WIKIPEDIA_KV[0] < f.peak_v / 1000 < WIKIPEDIA_KV[1]
    assert PLUG_KV[0] < f.needed_v / 1000 < PLUG_KV[1]
    assert f.closing_v == 960.0


def test_the_coil_s_time_constant_and_its_last_current():
    assert f"{1000 * e.HENRY / e.OHM:.1f}" == "3.1"
    assert f"{e.BATTERY_V / e.OHM:.1f}" == "3.9"
    assert f"{e.grown_a(15.0):.1f}" == "3.8"
    assert f"{shown(replace(PAGE, closed_ms=15.0)).peak_v / 1000:.1f}" == "36.6"


def test_the_two_halves_of_the_voltage_solve_the_circuit_s_equations():
    for s in SETUPS:
        f = shown(s)
        farad, steps = f.capacitance_uf * 1e-6, 20_000
        dt = f.swing_us * 1e-6 / steps
        amps, volts, most = f.amps, 0.0, 0.0
        for k in range(steps):
            through = f.amps * max(0.0, 1 - (k + 0.5) * dt / (s.break_us * 1e-6))
            middle = amps - volts / e.HENRY * dt / 2
            volts += (middle - through) / farad * dt
            amps = middle - volts / e.HENRY * dt / 2
            most = max(most, volts)
            if k % 4999 == 4998:
                assert s.turns * volts == pytest.approx(e.broken_v(s, (k + 1) * dt * 1e6), abs=2e-3 * f.peak_v)
        assert s.turns * most == pytest.approx(f.peak_v, rel=1e-3)


def test_the_peak_is_the_peak_and_the_swing_ends_at_naught():
    for s in SETUPS:
        f = shown(s)
        assert max(e.broken_v(s, f.swing_us * k / 500) for k in range(501)) <= f.peak_v * (1 + 1e-12)
        assert e.broken_v(s, f.peak_us) == f.peak_v
        assert e.broken_v(s, f.swing_us) == pytest.approx(0, abs=1e-9 * f.peak_v)


def test_the_spark_jumps_when_the_voltage_first_reaches_what_the_gap_needs():
    seen = set()
    for s in SETUPS:
        for gap in (1.0, 2.5, 6.0, 12.0, 15.0):
            s = replace(s, gap_mm=gap)
            f = shown(s)
            seen.add(f.spark_us is None)
            if f.spark_us is None:
                assert f.peak_v < f.needed_v and f.reach_mm < gap
            else:
                assert e.broken_v(s, f.spark_us) == pytest.approx(f.needed_v, rel=1e-9)
                assert f.spark_us <= f.peak_us * (1 + 1e-12) and f.reach_mm >= gap
    assert seen == {True, False}


def test_no_haste_beyond_a_few_microseconds_helps():
    best = shown(replace(PAGE, break_us=1.0))
    assert f"{best.peak_v / 1000:.1f}" == "26.7"
    stored = best.capacitance_uf * 1e-6 * best.primary_v**2 / 2 * 1000
    assert stored == pytest.approx(best.energy_mj, rel=2e-5)
    assert f"{shown(replace(PAGE, break_us=100.0)).peak_v / 1000:.0f}" == "25"


def test_a_slow_break_gives_no_spark():
    slow = shown(replace(PAGE, break_us=1000.0))
    assert f"{slow.peak_v / 1000:.1f}" == "4.3" and slow.spark_us is None and f"{slow.reach_mm:.1f}" == "1.4"
    assert f"{slow.primary_v:.0f}" == "54"
    slowest = shown(replace(PAGE, break_us=10_000.0))
    assert f"{slowest.peak_v:.0f}" == "433" and slowest.peak_v < slowest.closing_v
    assert shown(replace(PAGE, break_us=239.0)).spark_us is not None
    assert shown(replace(PAGE, break_us=241.0)).spark_us is None


def test_the_start_s_gap_needs_two_milliseconds_of_filling():
    assert shown(replace(PAGE, closed_ms=2.0)).spark_us is None
    assert shown(replace(PAGE, closed_ms=2.1)).spark_us is not None


def test_closing_the_switch_never_makes_a_spark():
    assert e.filling_v(80.0, 0.0) == 960.0
    assert e.filling_v(e.TURNS[1], 0.0) == 2400.0 < 1000 * e.AIR_KV_MM * e.GAP_MM[0]
    assert e.filling_v(80.0, 4.0) < 960.0 / 3


def test_more_turns_give_less_and_less_more():
    one, eighty, most = (shown(replace(PAGE, turns=n)) for n in (1.0, 80.0, 200.0))
    assert f"{one.peak_v:.0f}" == "585" and one.spark_us is None
    assert f"{most.peak_v / 1000:.1f}" == "31.2" and most.primary_v < eighty.primary_v
    assert one.energy_mj == eighty.energy_mj == most.energy_mj
    # Were the turns without end, all the energy would sit in the secondary's own 72 pF.
    end = math.sqrt(2 * eighty.energy_mj / 1000 / ((e.OWN_PF + e.PLUG_PF) * 1e-12)) / 1000
    assert f"{end:.0f}" == "32" and most.peak_v / 1000 < end


def test_no_setting_reaches_the_widest_gap():
    f = shown(e.Setup(e.CLOSED_MS[1], e.BREAK_US[0], e.TURNS[1], e.GAP_MM[1]))
    assert f.spark_us is None and f"{f.reach_mm:.1f}" == "14.3"


def test_a_four_cylinder_engine_at_6000_turns_a_minute_wants_a_spark_every_5_ms():
    # Four strokes: each cylinder fires every other turn.
    assert 60_000 / 6000 * 2 / 4 == 5.0


def test_the_engine_refuses_what_makes_no_sense():
    for bad in ({"closed_ms": 0.4}, {"break_us": math.nan}, {"break_us": 0.0}, {"turns": 201.0}, {"gap_mm": 0.0}):
        with pytest.raises(ValueError):
            e.Setup(**bad)
    for t in (-1.0, math.nan, math.inf):
        for ask in (e.grown_a, lambda t: e.filling_v(80.0, t), lambda t: e.broken_v(PAGE, t)):
            with pytest.raises(ValueError):
                ask(t)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {c.key: (c.expected(), c.measured(), c.tolerance, c.derived) for c in checks.CASES}
    for expected, measured, tolerance, _ in found.values():
        assert abs(measured - expected) <= tolerance * abs(expected)
    assert [k for k, row in found.items() if row[3]] == ["energy", "slope"]
    assert f"{found['turns'][1]:.1f}" == "62.1"
    assert f"{found['range'][1]:.1f}" == "26.7"
    assert f"{found['dwell'][1]:.1f}" == "6.3"
    assert f"{found['ampere'][1]:.1f}" == "34.0"
    assert f"{found['energy'][1]:.2f}" == "26.67"
    assert f"{found['slope'][1]:.0f}" == "433"


def test_the_racing_coil_s_sheet():
    assert P65[7.0][1] / P65[5.0][1] == pytest.approx(1.4, rel=0.03)
    henry = 0.57 * 2.36e-3 / -math.log(1 - 5 * 0.57 / 12)
    assert f"{1000 * henry:.1f}" == "5.0"
    # Of what the coil holds at 5 A, the spark gets about three fifths.
    assert f"{P65[5.0][0] / (500 * henry * 25):.2f}" == "0.61"


def test_the_checks_are_in_the_catalogue():
    assert [r.key for r in results("ignition")] == ["turns", "range", "dwell", "ampere", "energy", "slope"]
