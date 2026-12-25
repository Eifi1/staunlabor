"""The echo from moving blood against the physics its page states: the start's 2338 Hz, by the two shifts reckoned one after the
other; the beat between 21 and 72 cm/s; nothing straight across; the peak read backwards at 45°, sampled pulse by pulse; the
depth; what five degrees cost; the refusals; the checks.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import doppler_ultrasound as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()


def _exact(setup: engine.Setup) -> float:
    """The two shifts one after the other: the blood as a moving listener, then as a moving source (OpenStax, 17.8)."""
    towards = setup.peak_cm_s / 100 * math.cos(math.radians(setup.angle_deg))
    met = setup.mhz * 1e6 * (1540 + towards) / 1540
    return met * 1540 / (1540 - towards) - setup.mhz * 1e6


def test_the_page_s_echo_is_2338_hertz_higher_at_the_peak_and_682_at_the_slowest():
    f = engine.figures(PAGE)
    assert (PAGE.peak_cm_s, PAGE.angle_deg, PAGE.mhz, PAGE.pulses_khz) == (72.0, 60.0, 5.0, 6.0)
    assert f"{f.shift_hz:.0f}" == "2338" and f"{5_000_000 + f.shift_hz:.0f}" == "5002338"
    assert f.read_hz == f.shift_hz and f.read_cm_s == pytest.approx(72)
    assert f"{engine.shift_hz(PAGE, engine.speed_cm_s(PAGE, 0.0)):.0f}" == "682"
    assert engine.SOUND_M_S == 1540


def test_the_formula_is_off_the_exact_one_by_at_most_013_per_cent():
    worst = 0.0
    for peak in (10.0, 72.0, 200.0):
        for angle in (0.0, 30.0, 60.0, 120.0, 180.0):
            setup = replace(PAGE, peak_cm_s=peak, angle_deg=angle)
            exact = _exact(setup)
            worst = max(worst, abs(engine.figures(setup).shift_hz / exact - 1))
    assert f"{100 * worst:.2f}" == "0.13"


def test_mixing_the_echo_with_the_tone_sent_out_swells_as_often_as_the_two_differ():
    """sin a + sin b = 2·sin((a + b)/2)·cos((a − b)/2): its loudness, the cosine squared, comes 2338 times a second."""
    shift = engine.figures(PAGE).shift_hz
    loud = [math.cos(math.pi * shift * i / 200_000) ** 2 for i in range(200_001)]
    peaks = sum(1 for a, b, c in zip(loud, loud[1:], loud[2:], strict=False) if a < b >= c)
    assert abs(peaks - 2338) <= 1


def test_the_beat_runs_from_21_up_to_72_centimetres_a_second_in_012_seconds_and_back():
    speeds = [engine.speed_cm_s(PAGE, i / 1000) for i in range(1000)]
    assert speeds[0] == pytest.approx(21) and max(speeds) == speeds[120] == pytest.approx(72)
    assert min(speeds) == speeds[0] and f"{speeds[-1]:.0f}" == "21"
    assert engine.speed_cm_s(PAGE, 1.12) == pytest.approx(72) and engine.BEAT_S == 1.0
    assert f"{100 * engine.SLOWEST_CM_S / engine.FASTEST_CM_S:.0f}" == "29"


def test_across_the_flow_there_is_nothing_to_read_and_beyond_it_the_echo_is_lower():
    side = engine.figures(replace(PAGE, angle_deg=90.0))
    assert abs(side.shift_hz) < 1e-9
    assert side.read_cm_s is None and side.limit_cm_s is None and side.off_percent is None
    away = engine.figures(replace(PAGE, angle_deg=120.0))
    assert away.shift_hz == pytest.approx(-engine.figures(PAGE).shift_hz) and away.read_cm_s == pytest.approx(72)
    # Slow blood almost across: below the bottom of hearing.
    slow = engine.Setup(peak_cm_s=10.0, angle_deg=89.0, mhz=2.0)
    assert 0 < engine.figures(slow).shift_hz < engine.AUDIBLE_HZ


def test_at_45_degrees_the_peak_is_read_backwards_and_the_slow_part_right():
    tilted = replace(PAGE, angle_deg=45.0)
    f = engine.figures(tilted)
    assert f.limit_hz == 3000
    assert f"{f.shift_hz:.0f}" == "3306" and f"{f.read_hz:.0f}" == "-2694"
    assert f.read_cm_s is not None and f"{f.read_cm_s:.0f}" == "-59"
    slow = engine.shift_hz(tilted, engine.speed_cm_s(tilted, 0.5))
    assert engine.read_hz(tilted, slow) == slow


@pytest.mark.parametrize("angle", [0.0, 45.0, 60.0, 110.0, 180.0])
@pytest.mark.parametrize("peak", [20.0, 72.0, 190.0])
def test_one_look_a_pulse_cannot_tell_the_read_shift_from_the_real_one(angle: float, peak: float):
    setup = replace(PAGE, angle_deg=angle, peak_cm_s=peak)
    f = engine.figures(setup)
    for pulse in range(20):
        real = cmath.exp(2j * math.pi * f.shift_hz * pulse / 6000)
        read = cmath.exp(2j * math.pi * f.read_hz * pulse / 6000)
        assert abs(real - read) < 1e-9
    assert -f.limit_hz <= f.read_hz <= f.limit_hz


def test_blood_up_to_the_limit_is_read_right_and_just_above_it_wrong():
    f = engine.figures(PAGE)
    assert f.limit_cm_s is not None and f"{f.limit_cm_s:.1f}" == "92.4"
    for angle in (60.0, 120.0):
        at_limit = engine.figures(engine.Setup(peak_cm_s=30.8, angle_deg=angle, pulses_khz=2.0))
        assert abs(at_limit.shift_hz) == pytest.approx(1000) and at_limit.read_hz == at_limit.shift_hz
    under, over = (engine.figures(replace(PAGE, peak_cm_s=f.limit_cm_s * k)) for k in (0.999, 1.001))
    assert under.read_hz == under.shift_hz and over.read_hz < 0 < over.shift_hz


def test_straight_on_a_lower_tone_reads_what_more_pulses_do_not():
    straight = replace(PAGE, angle_deg=0.0, pulses_khz=8.0)
    at_5, at_4 = engine.figures(straight), engine.figures(replace(straight, mhz=4.0))
    assert at_5.read_hz != at_5.shift_hz
    assert at_4.read_hz == at_4.shift_hz and at_4.read_cm_s == pytest.approx(72)


def test_more_pulses_reach_less_deep():
    assert f"{engine.figures(PAGE).depth_cm:.1f}" == "12.8"
    assert f"{engine.figures(replace(PAGE, pulses_khz=8.0)).depth_cm:.1f}" == "9.6"


def test_five_degrees_cost_6_18_and_99_per_cent_at_30_60_and_80():
    off = {angle: engine.off_percent(angle) for angle in (0.0, 30.0, 60.0, 80.0, 84.0, 85.0, 100.0, 120.0)}
    assert [f"{off[a]:.0f}" for a in (30.0, 60.0, 80.0)] == ["6", "18", "99"]
    assert off[85.0] is None and off[84.0] is not None
    assert off[100.0] == pytest.approx(off[80.0]) and off[120.0] == pytest.approx(off[60.0])


def test_the_engine_refuses_what_no_probe_does():
    for change in ({"peak_cm_s": 300.0}, {"angle_deg": -1.0}, {"mhz": math.nan}, {"pulses_khz": 9.0}):
        with pytest.raises(ValueError, match=next(iter(change))):
            replace(PAGE, **change)


def test_the_six_checks_hold():
    found = results("bloodflow")
    assert [r.key for r in found] == ["echo", "across", "twice", "backwards", "depth", "angle"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["backwards", "depth", "angle"]
    by = {r.key: r for r in found}
    assert f"{by['echo'].measured:.0f}" == "649" and by["backwards"].expected == -2400
    assert by["depth"].expected == pytest.approx(9.625) and 1e6 / 8000 == 125
    assert f"{1 + by['angle'].expected / 100:.3f}" == "1.183"
    assert engine.shift_hz(PAGE, float(by["backwards"].setting["peak_cm_s"])) == pytest.approx(3600)
