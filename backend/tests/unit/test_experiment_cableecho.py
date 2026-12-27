"""The cable's echo against the physics its page states: the start's 12 µs for 1025 m, 1190 m in a telephone cable; the
echoes' signs and heights; the table's cable from its inductance and capacitance; the waves at the fault and the end; a long
step's voltage against the plain resistances; the wrong speed and both ends; the blind spot; the refusals; the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cable_echo as engine

pytestmark = pytest.mark.unit

PAGE = engine.Line()


def test_the_echo_of_the_page_s_break_is_back_after_12_microseconds():
    f = engine.figures(PAGE)
    assert (PAGE.kind, PAGE.place_m, PAGE.length_m, PAGE.factor) == ("open", 1025.0, 3000.0, 0.57)
    assert f"{f.speed_m_us:.0f}" == "171" and f"{f.echo_us:.1f}" == "12.0"
    assert f"{100 * f.echo:.0f}" == "49" and f.end_echo == 0
    # 171 m in a microsecond: half of that, 85 m, of distance for each microsecond of echo.
    assert f"{f.speed_m_us / 2:.0f}" == "85"
    # The same twelve microseconds in a telephone cable with polyethylene, two thirds of light's speed.
    assert f"{0.66 * engine.C_M_S * 12e-6 / 2:.0f}" == "1187"


def test_the_cable_s_speed_and_wave_resistance_follow_from_its_inductance_and_capacitance():
    """NEETRAC's table 5: 193 nH/m (printed as mH/m) and 178 pF/m."""
    inductance, capacitance = 193e-9, 178e-12
    assert f"{1 / math.sqrt(inductance * capacitance) / engine.C_M_S:.2f}" == "0.57"
    assert f"{math.sqrt(inductance / capacitance):.0f}" == "33" and engine.Z0_OHM == 33.0


def test_a_break_echoes_upright_a_short_upside_down_and_a_sound_cable_only_from_its_end():
    f = {kind: engine.figures(replace(PAGE, kind=kind)) for kind in engine.KINDS}
    assert f["open"].reflected == 1 and f["short"].reflected == -1 and f["sound"].reflected == 0
    assert f["open"].echo == -f["short"].echo
    # R = Z0: a third back, upright from a joint and upside down from a leak, two thirds go on.
    assert f["joint"].reflected == pytest.approx(1 / 3) and f["leak"].reflected == pytest.approx(-1 / 3)
    sound = f["sound"]
    assert sound.echo_us == sound.end_us and sound.near_m == pytest.approx(3000) and sound.both_m is None
    assert f"{sound.end_us:.0f}" == "35" and f"{100 * sound.echo:.0f}" == "13"
    assert f["joint"].end_echo == pytest.approx(4 / 9 * sound.echo)
    # A small fault hides: a joint of 1 Ω sends 1.5 % back, a leak of 1000 Ω 1.6 %.
    assert f"{100 * engine.reflected(replace(PAGE, kind='joint', ohm=1.0)):.1f}" == "1.5"
    assert f"{100 * engine.reflected(replace(PAGE, kind='leak', ohm=1000.0)):.1f}" == "-1.6"


def test_a_break_s_echo_is_never_lost_and_a_poor_joint_s_can_be():
    """The page calls an echo lost below a thousandth of the pulse."""
    worst = replace(PAGE, length_m=5000.0, place_m=4990.0, loss_db_km=5.0)
    assert 0.003 < engine.figures(worst).echo < 0.004
    assert engine.figures(replace(worst, kind="joint", ohm=1.0)).echo < 0.001
    f = engine.figures(replace(PAGE, kind="leak"))
    assert f.far_echo == pytest.approx(f.reflected * 10 ** (-3 * 2 * 1.975 / 20))
    assert engine.figures(replace(PAGE, kind="sound")).far_echo == engine.figures(replace(PAGE, kind="sound")).echo


def test_a_big_resistance_is_a_break_and_a_small_one_across_the_cable_a_short():
    assert engine.reflected(replace(PAGE, kind="joint", ohm=1000.0)) > 0.93
    assert engine.reflected(replace(PAGE, kind="leak", ohm=1.0)) < -0.94


def test_the_voltage_doubles_at_the_break_and_vanishes_at_the_short():
    clean = replace(PAGE, loss_db_km=0.0)
    peak = 1025 / engine.figures(PAGE).speed_m_us + 0.25
    assert engine.voltage(clean, 1025.0, peak) == pytest.approx(2)
    for t in (peak - 0.1, peak, peak + 0.1):
        assert engine.voltage(replace(clean, kind="short"), 1025.0, t) == pytest.approx(0, abs=1e-12)
    # Nothing beyond either, ever.
    assert engine.voltage(clean, 1500.0, 1500 / engine.figures(PAGE).speed_m_us + 0.25) == 0


def test_the_device_sees_the_pulse_go_out_and_the_echoes_come_back_at_their_heights():
    for kind in engine.KINDS:
        line = replace(PAGE, kind=kind)
        f = engine.figures(line)
        assert engine.voltage(line, 0.0, 0.25) == pytest.approx(1)
        assert engine.voltage(line, 0.0, f.echo_us + 0.25) == pytest.approx(f.echo)
        assert engine.voltage(line, 0.0, f.end_us + 0.25) == pytest.approx(f.end_echo)
        assert engine.voltage(line, 0.0, f.echo_us - 0.01) == 0


@pytest.mark.parametrize("ohm", [5.0, 33.0, 400.0])
def test_all_echoes_of_a_long_push_add_up_to_what_the_bare_resistances_give(ohm: float):
    """Without loss the reflections add up to the steady state. Behind the matched device a joint leaves the cable open,
    1 more; a leak is the resistance ``R`` alone, ``(R − Z₀)/(R + Z₀)`` more."""
    for kind, steady in (("joint", 1.0), ("leak", (ohm - 33) / (ohm + 33))):
        line = engine.Line(kind=kind, ohm=ohm, place_m=100.0, length_m=300.0, loss_db_km=0.0, width_us=0.1)
        v = engine.figures(line).speed_m_us
        total = engine.voltage(line, 0.0, 200 / v + 0.05)
        total += sum(engine.voltage(line, 0.0, (600 + 400 * n) / v + 0.05) for n in range(200))
        assert total == pytest.approx(steady, abs=2e-3)


def test_the_voltage_is_the_same_just_before_and_just_behind_a_leak():
    line = replace(PAGE, kind="leak", loss_db_km=0.0)
    t = 1025 / engine.figures(line).speed_m_us + 0.25
    assert engine.voltage(line, 1025.0, t) == pytest.approx(engine.voltage(line, 1025.001, t), abs=1e-4)
    assert engine.voltage(line, 1025.0, t) == pytest.approx(2 / 3)


def test_a_speed_set_wrong_misplaces_the_break_and_both_ends_put_it_right():
    f = engine.figures(replace(PAGE, set_factor=0.6))
    assert f"{f.near_m:.0f}" == "1079" and f"{f.near_m - PAGE.place_m:.0f}" == "54"
    assert f"{f.far_m:.0f}" == "2079" and f"{f.near_m + f.far_m:.0f}" == "3158"
    assert f.both_m == pytest.approx(1025)
    for set_factor in (0.4, 0.57, 0.9):
        assert engine.figures(replace(PAGE, set_factor=set_factor)).both_m == pytest.approx(1025)
    # One per cent in the speed is one per cent in the place: 10 m on a kilometre.
    off = engine.figures(replace(PAGE, place_m=1000.0, set_factor=0.57 * 1.01))
    assert f"{off.near_m - 1000:.0f}" == "10"


def test_the_blind_spot_is_half_the_pulse_s_length():
    assert f"{engine.figures(PAGE).blind_m:.0f}" == "43"
    assert f"{engine.figures(replace(PAGE, width_us=2.0)).blind_m:.0f}" == "171"
    assert f"{engine.figures(replace(PAGE, width_us=0.1)).blind_m:.1f}" == "8.5"
    # An echo from within it begins while the pulse is still going out.
    near = replace(PAGE, place_m=40.0)
    assert engine.figures(near).echo_us < near.width_us
    # So does a sound cable's open end at the sliders' ends: 200 m, 0.9 and 2 µs.
    short = engine.figures(replace(PAGE, kind="sound", length_m=200.0, place_m=100.0, factor=0.9, width_us=2.0))
    assert f"{short.echo_us:.1f} {short.blind_m:.0f}" == "1.5 270"


def test_the_loss_is_the_one_calculated_for_a_pulse_of_100_ns():
    assert f"{0.9 / 0.3048:.1f}" == "3.0" and PAGE.loss_db_km == 3.0


def test_the_engine_refuses_what_no_cable_can_be():
    with pytest.raises(ValueError, match="broken, shorted"):
        engine.Line(kind="cut")
    with pytest.raises(ValueError, match="place_m"):
        engine.Line(place_m=math.nan)
    with pytest.raises(ValueError, match="factor"):
        engine.Line(factor=1.2)
    with pytest.raises(ValueError, match="before the far end"):
        engine.Line(place_m=2995.0)


def test_the_six_checks_hold():
    found = results("cableecho")
    assert [r.key for r in found] == ["reading", "corrected", "time", "joint", "half", "blind"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["time", "joint"]
    by = {r.key: r for r in found}
    assert f"{by['reading'].expected:.1f}" == "624.8" and f"{by['corrected'].expected:.1f}" == "609.6"
    assert f"{by['time'].expected:.2f}" == "12.00" and f"{by['blind'].measured:.0f}" == "127"
    assert f"{2 * float(by['half'].setting['place_m']):.0f}" == "2042"
    assert f"{1.025 * 0.6:.3f}" == "0.615" and f"{5000 * 0.3048:.0f}" == "1524"
