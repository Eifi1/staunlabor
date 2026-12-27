"""The chimney with the spiral: the engine against the sources and the words of the page ``chimneyspiral``.

Asserted here is every figure the page states: the chimney of 18 m, 50 cm and 80 kg a metre, its 1.35 swings a second and the
3.39 m/s (12 km/h) that suit them; the range of the lock, 3.19 to 3.62 m/s; 20, 37 and 44 mm from rest; what 30 and 50 % of a
spiral leave of the push and of the sway; the shares of the tenths; the wind standard's 60, 47 and 17 mm; how far the
formula and the time loop differ; and the checks held to their words. The bend's weights are integrated here, and the one
wake of the model is held to a chimney whose every height has a wake of its own.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import chimneyspiral as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import vortex_lock_in as engine
from staunlabor.domain.experiments.vortex_lock_in import CALM, Setup, advance, figures, reach_mm

pytestmark = pytest.mark.unit

PAGE = Setup()
F = figures(PAGE)
CRITICAL = replace(PAGE, wind_m_s=F.critical_m_s)


def _integral(power: int, top: float) -> float:
    """``∫₀^top x^power dx`` by the midpoint rule."""
    n = 2000
    return sum(((k + 0.5) * top / n) ** power for k in range(n)) * top / n


def _norm_mm(alpha: float, whole: bool) -> float:
    """EN 1991-1-4 (E.7): St = 0.18, K = 0.13, c_lat = 0.7; with strakes c_lat·α, and K_W = 1 (EN 1993-3-2, B.2)."""
    swing = 0.0
    for _ in range(100):
        length = min(12.0, max(6.0, 4.8 + 12 * swing)) / 36
        share = 1.0 if whole else min(0.6, 3 * length * (1 - length + length**2 / 3))
        swing = 1 / 0.18**2 / 10.24 * 0.13 * share * 0.7 * alpha
    return 500 * swing


def test_the_page_s_chimney_swings_1_35_times_a_second_and_12_km_h_suit_it():
    assert (PAGE.wind_m_s, PAGE.spiral_pct, PAGE.decrement, PAGE.height_m) == (3.4, 0.0, 0.02, 18.0)
    assert (engine.DIAMETER_M, engine.WALL_M, engine.MASS_KG_M) == (0.5, 0.005, 80.0)
    assert math.pi * 0.5 * 0.005 * 7850 == pytest.approx(61.7, abs=0.05)
    assert F.own_hz == pytest.approx(1.355, abs=0.0005) and f"{F.own_hz:.2f}" == "1.35"
    assert F.critical_m_s == pytest.approx(3.39, abs=0.005)
    assert 3.6 * F.critical_m_s == pytest.approx(12.2, abs=0.05)
    assert F.vortex_hz == pytest.approx(0.2 * 3.4 / 0.5)
    # The wake's braking is told as 0.8, and the winds stay in the oscillator's range of Reynolds numbers.
    assert engine.DRAG / (4 * math.pi * engine.STROUHAL) == pytest.approx(0.8, abs=0.005)
    assert 4.5 * 0.5 / 1.5e-5 <= 150_000 * 1.001


def test_a_decrement_of_0_02_makes_each_swing_2_percent_smaller():
    assert 1 - math.exp(-0.02) == pytest.approx(0.02, abs=0.0003)


def test_a_taller_chimney_swings_slower_and_meets_a_weaker_wind():
    low, high = figures(replace(PAGE, height_m=16.0)), figures(replace(PAGE, height_m=25.0))
    assert low.critical_m_s == pytest.approx(4.29, abs=0.005) and high.critical_m_s == pytest.approx(1.76, abs=0.005)


def test_the_vortices_lock_in_from_3_19_to_3_62_and_nowhere_behind_half_a_chimney_of_spiral():
    assert (
        F.locked and F.lowest_m_s == pytest.approx(3.19, abs=0.005) and F.highest_m_s == pytest.approx(3.62, abs=0.005)
    )
    assert not figures(replace(PAGE, wind_m_s=3.18)).locked and not figures(replace(PAGE, wind_m_s=3.63)).locked
    part = figures(replace(PAGE, spiral_pct=30.0))
    assert part.locked and 0.11 < part.highest_m_s - part.lowest_m_s < 0.12
    half = figures(replace(CRITICAL, spiral_pct=50.0))
    assert not half.locked and half.highest_m_s - half.lowest_m_s < engine.LEAST_BAND_M_S


def test_locked_the_two_keep_the_chimney_s_beat_not_the_vortices():
    f = figures(replace(PAGE, wind_m_s=3.55))
    assert abs(f.beat_hz - f.own_hz) < 0.1 * abs(f.vortex_hz - f.own_hz)
    free = figures(replace(PAGE, wind_m_s=3.8))
    assert abs(free.beat_hz - free.vortex_hz) < 0.1 * abs(free.vortex_hz - free.own_hz)


def test_from_rest_the_top_sways_20_mm_after_20_s_37_after_a_minute_44_in_the_end():
    state, at = CALM, 0.0
    for seconds, mm in ((20.0, 20), (60.0, 37), (300.0, 44)):
        state = advance(PAGE, state, seconds - at)
        at = seconds
        assert round(reach_mm(PAGE, state)) == mm
    # The formula within 1 %.
    assert reach_mm(PAGE, state) == pytest.approx(F.sway_mm, rel=0.01)
    # The spiral put on in full swing: down to 12 mm.
    spiral = replace(PAGE, spiral_pct=30.0)
    assert reach_mm(spiral, advance(spiral, state, 300.0)) == pytest.approx(12, abs=0.5)


def test_30_percent_of_spiral_leave_34_of_the_push_and_12_of_44_mm_half_a_spiral_12_5_and_4_mm():
    third, half = figures(replace(PAGE, spiral_pct=30.0)), figures(replace(PAGE, spiral_pct=50.0))
    assert round(100 * third.push) == 34 and half.push == pytest.approx(0.125)
    assert [round(f.sway_mm) for f in (F, third, half)] == [44, 12, 4]
    # The sway falls by more than the push does.
    assert third.sway_mm / F.sway_mm < third.push and half.sway_mm / F.sway_mm < half.push


def test_the_spiral_counts_at_the_top_66_percent_from_three_tenths_and_0_1_from_the_lowest():
    for covered in (0.0, 10.0, 30.0, 50.0):
        bare = 1 - covered / 100
        assert engine.push_share(covered) == pytest.approx(_integral(2, bare) / _integral(2, 1.0), rel=1e-5)
    assert round(100 * (1 - engine.push_share(30.0))) == 66
    assert 100 * _integral(2, 0.1) / _integral(2, 1.0) == pytest.approx(0.1, rel=1e-5)
    # At the foot 30 % of spiral would leave 97 %.
    assert 1 - _integral(2, 0.3) / _integral(2, 1.0) == pytest.approx(0.973, abs=1e-4)


def test_the_bend_s_two_weights_are_its_integrals():
    assert pytest.approx(_integral(2, 1.0) / _integral(4, 1.0), rel=1e-5) == engine.BEND_PUSH
    for covered in (0.0, 30.0, 50.0):
        bare = 1 - covered / 100
        pull = engine._coupling(replace(PAGE, spiral_pct=covered)) / engine.COUPLING
        assert pull == pytest.approx(_integral(4, bare) / _integral(2, bare), rel=1e-5)


def test_one_wake_for_the_whole_chimney_is_within_2_percent_of_a_wake_at_every_height():
    """At the critical wind all beats are one: at each height ``(q/2)² = 1 + A/ε·y₀·Φ/q``, and all push the one swing."""
    drag = engine._drag(CRITICAL, 1.0)
    even = engine._mass_number(CRITICAL) / engine.BEND_PUSH
    n, top = 200, 0.05
    for _ in range(100):
        push = 0.0
        for k in range(n):
            bend = ((k + 0.5) / n) ** 2
            lift = 2.0
            for _ in range(30):
                lift = 2 * math.sqrt(1 + engine.COUPLING / engine.GROWTH * top * bend / lift)
            push += bend * lift / n
        top = (top + even * push / _integral(4, 1.0) / drag) / 2
    assert figures(CRITICAL).sway_mm == pytest.approx(500 * top, rel=0.02)


def test_at_the_edge_two_swings_are_possible_and_the_beginning_decides():
    edge = replace(PAGE, wind_m_s=3.6)
    f = figures(edge)
    assert f.locked and f.other_mm is not None and f.sway_mm > 30 and f.other_mm < 6
    wide = advance(edge, advance(PAGE, CALM, 300.0), 200.0)
    assert reach_mm(edge, wide) > 30
    assert reach_mm(edge, advance(edge, CALM, 200.0)) < 6


def test_the_time_loop_s_edges_lie_up_to_0_05_m_s_higher_than_the_formula_s():
    settled = advance(PAGE, CALM, 200.0)
    state, wind = settled, 3.6
    while wind < 3.8:
        setup = replace(PAGE, wind_m_s=wind + 0.01)
        state = advance(setup, state, 120.0)
        if reach_mm(setup, state) < 10:
            break
        wind += 0.01
    assert 0.03 < wind - F.highest_m_s < 0.06
    state, wind = settled, 3.26
    while wind > 3.0:
        setup = replace(PAGE, wind_m_s=wind - 0.01)
        state = advance(setup, state, 120.0)
        if reach_mm(setup, state) < 10:
            break
        wind -= 0.01
    assert 0.0 < wind - F.lowest_m_s < 0.05


def test_far_from_its_beat_the_chimney_hardly_moves_and_no_setting_leaves_the_drawing():
    assert figures(replace(PAGE, wind_m_s=2.5)).sway_mm < 0.5
    most = figures(replace(PAGE, wind_m_s=3.5, decrement=0.012))
    assert 60 < most.sway_mm < 70
    swept = [
        figures(Setup(1 + k / 10, share, damping, height))
        for k in range(36)
        for share in (0.0, 20.0, 50.0)
        for damping in (0.012, 0.03, 0.1)
        for height in (16.0, 18.0, 25.0)
    ]
    assert max(f.sway_mm for f in swept) < 70
    # "A few millimetres": the smaller of two swings, and only where the vortices lock in.
    assert all(f.locked and f.other_mm < 7 for f in swept if f.other_mm is not None)


def test_the_wind_standard_expects_60_mm_and_47_and_17_with_a_spiral():
    assert _norm_mm(1.0, whole=False) == pytest.approx(60, abs=0.5)
    assert _norm_mm(0.7**3, whole=True) == pytest.approx(47, abs=0.5)
    assert _norm_mm(0.5**3, whole=True) == pytest.approx(17, abs=0.5)


def test_the_scruton_number_falls_below_8_for_a_chimney_without_insulation():
    assert F.scruton == pytest.approx(10.24)
    assert figures(replace(PAGE, decrement=0.012)).scruton < 8


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"wind_m_s": 0.9}, "wind_m_s"),
        ({"spiral_pct": 51.0}, "spiral_pct"),
        ({"decrement": 0.0}, "decrement"),
        ({"height_m": math.nan}, "height_m"),
    ],
)
def test_a_setting_beyond_the_sliders_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_time_only_runs_on():
    with pytest.raises(ValueError, match="time only runs on"):
        advance(PAGE, CALM, -1.0)
    assert advance(PAGE, CALM, 0.0) == CALM


def test_the_checks_stand_and_say_what_they_show():
    found = {r.key: r for r in results("chimneyspiral")}
    assert list(found) == ["critical", "scruton", "spiral", "upper_half", "standard", "from_rest"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert {key for key, r in found.items() if r.derived} == {"upper_half", "from_rest"}
    assert {c.key: c for c in checks.CASES}["standard"].tolerance == 0.3
    assert found["standard"].expected == pytest.approx(59.59, abs=0.01)
    assert found["standard"].measured == pytest.approx(43.58, abs=0.01)
    assert found["from_rest"].expected == pytest.approx(43.58, abs=0.01)
    assert found["upper_half"].measured == pytest.approx(0.875)
