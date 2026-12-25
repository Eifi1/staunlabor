"""The blow in the water pipe against the physics its page states: 20 bar in 5 ms, 3 bar in a blink; the wave's speed and round in
copper and plastic; the momentum the surge takes; Joukowsky's square wave and Michaud's rule out of the steps; the gap against
the water's energy; the refusals; the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import water_hammer as engine

pytestmark = pytest.mark.unit

PAGE = engine.Pipe()


def _figures(**change: float | str) -> engine.HammerFigures:
    pipe = replace(PAGE, **change)
    return engine.figures(pipe, engine.simulate(pipe))


def _at_tap(pipe: engine.Pipe) -> tuple[float, list[float]]:
    run = engine.simulate(pipe)
    return run.step_ms, [bar[-1] for bar in run.bar]


def test_a_valve_shut_in_5_ms_adds_20_bar_in_the_page_s_pipe():
    f = _figures()
    assert (PAGE.material, PAGE.length_m, PAGE.bore_mm, PAGE.wall_mm) == ("copper", 10.0, 13.0, 1.0)
    assert (PAGE.speed_m_s, PAGE.close_ms, PAGE.main_bar) == (1.5, 5.0, 3.0)
    assert f"{f.surge_bar:.1f}" == "20.0" and f"{f.wave_m_s:.0f}" == "1334" and f"{f.round_ms:.1f}" == "15.0"
    # 265 N, the weight of 27 kg.
    assert f"{f.force_n:.0f}" == "265" and f"{f.force_n / 9.81:.0f}" == "27"
    # 1.5 m/s is an easy walk: 5.4 km/h.
    assert f"{1.5 * 3.6:.1f}" == "5.4"


def test_a_blink_is_already_too_slow_and_the_wall_no_longer_counts():
    blink, soft = _figures(close_ms=100.0), _figures(close_ms=100.0, material="pe")
    assert f"{blink.surge_bar:.1f}" == "3.0" and f"{blink.force_n:.0f}" == "40"
    assert soft.surge_bar == pytest.approx(blink.surge_bar)
    # Twice as slow, half the surge; twice as long a pipe, twice the surge.
    assert _figures(close_ms=200.0).surge_bar == pytest.approx(blink.surge_bar / 2)
    assert _figures(close_ms=100.0, length_m=20.0).surge_bar == pytest.approx(2 * blink.surge_bar)
    # Shut fast, the length does not count.
    assert _figures(length_m=20.0).surge_bar == pytest.approx(_figures().surge_bar)


def test_the_wave_runs_slower_in_a_soft_wall_and_the_surge_is_smaller():
    f = {material: _figures(material=material) for material in engine.MODULUS_PA}
    assert f"{f['pvc'].wave_m_s:.0f}" == "457" and f"{f['pe'].wave_m_s:.0f}" == "237"
    assert f"{f['pe'].surge_bar:.1f}" == "3.6" and f"{f['pe'].round_ms:.0f}" == "84"
    assert f["steel"].wave_m_s > f["copper"].wave_m_s
    # In free water.
    assert f"{math.sqrt(engine.K_PA / engine.RHO):.0f}" == "1485"


def test_the_stiffnesses_the_page_names():
    assert engine.K_PA == 2.2e9
    assert engine.MODULUS_PA == {"copper": 120e9, "steel": 200e9, "pvc": 3e9, "pe": 0.75e9}


def test_the_polyethylene_s_stiffness_is_the_one_of_the_pipe_at_adelaide():
    """Bergant and others (2008): 231 m/s in polyethylene and 1319 m/s in copper, 22 by 1.6 mm."""
    pipe = engine.Pipe("pe", 37.2, 22.0, 1.6, 0.2, 9.0, 3.0)
    assert engine.figures(pipe, engine.simulate(pipe)).wave_m_s == pytest.approx(231, rel=0.002)
    assert _figures(bore_mm=22.0, wall_mm=1.6).wave_m_s == pytest.approx(1319, rel=0.007)


def test_the_round_is_the_reflection_time_of_the_makers_brochure():
    """KSB: 2L/a; 8000 m at 1000 m/s take 16 s."""
    f = _figures()
    assert f.round_ms == pytest.approx(2 * 10 / f.wave_m_s * 1000)


def test_shut_at_once_the_pressure_at_the_tap_is_a_square_wave_as_long_as_the_water_holds():
    pipe = replace(PAGE, speed_m_s=0.2, close_ms=1.0)
    step, tap = _at_tap(pipe)
    surge = engine.surge_bar(pipe)
    assert surge < pipe.main_bar - engine.VAPOUR_BAR
    rounds = 2 * engine.REACHES
    assert step * rounds == pytest.approx(_figures().round_ms)
    for k in range(10):
        sign = 1 if k % 2 == 0 else -1
        assert tap[k * rounds + rounds // 2] == pytest.approx(3 + sign * surge)


def test_the_momentum_of_the_water_is_what_the_push_at_the_tap_takes_away():
    """In half a round the whole column is stopped: force times time is mass times speed."""
    f = _figures()
    area = math.pi * 0.0065**2
    assert f.force_n * f.round_ms / 2000 == pytest.approx(engine.RHO * area * 10 * 1.5)


@pytest.mark.parametrize("close_ms", [20.0, 37.0, 100.0, 500.0])
def test_a_slow_tap_s_highest_pressure_is_the_formula_s(close_ms: float):
    f = _figures(close_ms=close_ms, speed_m_s=0.3)
    assert f.highest_bar - 3 == pytest.approx(2 * 998 * 10 * 0.3 / (close_ms / 1000) / 1e5)
    assert f.highest_bar - 3 == pytest.approx(f.surge_bar)


def test_the_water_tears_from_the_tap_and_comes_back():
    f, (step, tap) = _figures(), _at_tap(PAGE)
    # Down to vapour after the first round and up again within the run.
    down = next(k for k, bar in enumerate(tap) if bar == engine.VAPOUR_BAR)
    up = next(k for k, bar in enumerate(tap) if k > down and bar > 10)
    assert 15 < down * step < 20 and 60 < up * step < 90
    # The later spike is higher than the first blow, 23 bar with the main's 3.
    assert f"{f.highest_bar:.0f}" == "31" and f"{3 + f.surge_bar:.0f}" == "23"
    # A gap of some millimetres, less than the energy of all the water could open against 4 bar.
    most = engine.RHO * 10 * 1.5**2 / 2 / (3.99e5) * 1000
    assert 5 < f.gap_mm < most
    # Shut in a blink, no gap.
    assert _figures(close_ms=100.0).gap_mm == 0


def test_no_pressure_falls_below_the_vapour_s_anywhere_in_the_pipe():
    for pipe in (PAGE, replace(PAGE, speed_m_s=3.0, main_bar=1.0), replace(PAGE, material="pvc")):
        assert min(min(bar) for bar in engine.simulate(pipe).bar) >= engine.VAPOUR_BAR - 1e-9


def test_the_run_starts_with_running_water_and_lasts_twelve_rounds_after_the_tap_is_shut():
    run = engine.simulate(PAGE)
    assert run.bar[0] == [3.0] * 33 and run.flow[0] == [1.5] * 33
    assert f"{(len(run.bar) - 1) * run.step_ms:.0f}" == "185"
    # Behind the front the water stands, before it it still runs.
    k = int(6 / run.step_ms)
    assert run.flow[k][31] == pytest.approx(0, abs=1e-9) and run.flow[k][2] == pytest.approx(1.5)
    assert engine.ROUNDS == 12


def test_the_engine_refuses_what_no_pipe_can_be():
    with pytest.raises(ValueError, match="copper, steel"):
        engine.Pipe(material="lead")
    with pytest.raises(ValueError, match="close_ms is"):
        engine.Pipe(close_ms=0.0)
    with pytest.raises(ValueError, match="speed_m_s"):
        engine.Pipe(speed_m_s=math.nan)


def test_the_six_checks_hold():
    found = results("waterhammer")
    assert [r.key for r in found] == ["speed", "surge", "plastic", "slow", "bench", "torn"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)
    by = {r.key: r for r in found}
    assert f"{by['slow'].expected:.2f}" == "2.99" and f"{by['bench'].expected:.2f}" == "5.77"
    assert f"{by['torn'].expected:.1f}" == "10.1" and f"{by['torn'].measured:.1f}" == "10.8"
    metre = engine.RHO * 9.81 / 1e5
    assert f"{by['bench'].measured / metre:.1f}" == "59.0" and f"{by['torn'].measured / metre:.0f}" == "110"
    # The two flows at Adelaide as speeds, and the pressures of the tanks.
    assert f"{float(by['bench'].setting['speed_m_s']):.1f}" == "0.2"
    assert f"{float(by['torn'].setting['speed_m_s']):.1f}" == "0.3"
