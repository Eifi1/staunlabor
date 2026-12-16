"""The tea leaves' engine against a second computation, and every figure its
page states.

Written again here: the linear Ekman equations the layer's spiral solves (by
differences), continuity from the layer's inflow to its upflow and through the
water above it, the water's turn against the balance that slows it (by
differences) and its angle against a sum, and the generator against galton's.
"""

from __future__ import annotations

import math
from collections.abc import Callable

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import galton, teacup_core_flow, teacup_press
from staunlabor.domain.experiments import tea_leaves as tl

pytestmark = pytest.mark.unit

CUP = tl.Cup()
OMEGA = tl.rate_rad_s(CUP.speed_rpm)
NU = tl.WATER_M2_S
PER_RPM = 60 / (2 * math.pi)


def _run(spin: tl.Spin, seconds: float, tea: tl.Tea | None = None) -> tl.Tea:
    """The flakes a frame at a time, as the page steps them."""
    tea = tea or tl.scatter()
    for _ in range(round(seconds / tl.FRAME_S)):
        tea = tl.advance(CUP, spin, tea, tl.FRAME_S)
    return tea


def test_the_water_is_water_at_20_c_one_square_millimetre_a_second():
    assert round(NU * 1e6, 4) == 1.0034 and round(NU * 1e6, 2) == 1.0
    assert tl.rate_rad_s(30) == pytest.approx(math.pi, rel=1e-15)


def test_at_30_turns_a_minute_the_layer_is_0_57_mm_thick_and_the_spin_down_time_56_s():
    assert round(tl.layer_m(OMEGA) * 1e3, 2) == 0.57 and round(tl.layer_m(OMEGA) * 1e3, 3) == 0.565
    assert round(tl.spin_time_s(CUP.depth_m, OMEGA)) == 56
    # Twice as deep, twice as long; four times as fast, half as long and half as thick.
    assert tl.spin_time_s(0.2, OMEGA) == pytest.approx(2 * tl.spin_time_s(0.1, OMEGA))
    assert tl.spin_time_s(0.1, 4 * OMEGA) == pytest.approx(tl.spin_time_s(0.1, OMEGA) / 2)
    assert tl.layer_m(4 * OMEGA) == pytest.approx(tl.layer_m(OMEGA) / 2)


@pytest.mark.parametrize("zeta", [0.1, 0.5, math.pi / 4, 1.0, 2.0, math.pi, 4.5])
def test_the_spiral_solves_the_linear_ekman_equations(zeta):
    """Davidson & Pothérat's (41), the radial share ``F`` negative inwards:
    ``F″ = 2(1 − G)`` and ``G″ = 2F``."""
    h = 1e-4

    def second(k: int) -> float:
        return (tl.spiral(zeta + h)[k] - 2 * tl.spiral(zeta)[k] + tl.spiral(zeta - h)[k]) / h**2

    f, g = tl.spiral(zeta)
    assert second(0) == pytest.approx(2 * (1 - g), abs=1e-7)
    assert second(1) == pytest.approx(2 * f, abs=1e-7)


def test_at_the_floor_the_water_runs_45_degrees_inwards_and_parallel_again_pi_layers_up():
    assert tl.spiral(0.0) == (-0.0, 0.0)
    out, along = tl.spiral(1e-6)
    assert math.degrees(math.atan2(-out, along)) == pytest.approx(45.0, abs=1e-4)
    out, along = tl.spiral(math.pi)
    assert abs(out) < 1e-16 and along == pytest.approx(1 + math.exp(-math.pi))
    assert round(math.pi * tl.layer_m(OMEGA) * 1e3, 2) == 1.78
    # Higher up it overshoots and swings back: outwards between π and 2π.
    assert tl.spiral(4.0)[0] > 0 and tl.spiral(7.0)[0] < 0


def test_the_inflow_is_fastest_a_quarter_pi_of_the_layer_up_at_0_32_of_the_water_s_speed():
    best = max((k / 10_000 for k in range(1, 30_000)), key=lambda z: -tl.spiral(z)[0])
    assert best == pytest.approx(math.pi / 4, abs=1e-4)
    assert -tl.spiral(math.pi / 4)[0] == pytest.approx(tl.PEAK_INFLOW, rel=1e-15)
    assert round(tl.PEAK_INFLOW, 4) == 0.3224 and round(tl.PEAK_INFLOW, 2) == 0.32
    assert round(math.pi / 4 * tl.layer_m(OMEGA) * 1e3, 2) == 0.44
    # At the rim, stirred at 30 turns a minute: 10 cm/s inwards.
    assert round(tl.figures(CUP, tl.stir(CUP), 0.0).inflow_m_s * 100, 1) == 10.1


def _transport(lag: float, rate: float, r: float) -> float:
    """The layer's flow outwards, summed over its height, per metre of circle, m²/s."""
    delta = tl.layer_m(rate)
    n, top = 20_000, 30 * delta
    h = top / n
    return h * sum(tl.layer_flow(lag, rate, r, (k + 0.5) * h)[0] for k in range(n))


@pytest.mark.parametrize(("lag", "rate"), [(OMEGA, OMEGA), (-OMEGA, OMEGA), (0.4, 2.0)])
def test_the_layer_s_upflow_is_what_its_inflow_leaves_behind(lag, rate):
    """Continuity: ``w = −(1/r)·d(r·M)/dr``, ``M`` the outflow over the layer's height."""
    r, dr = 0.05, 1e-4
    w = -((r + dr) * _transport(lag, rate, r + dr) - (r - dr) * _transport(lag, rate, r - dr)) / (2 * dr) / r
    assert w == pytest.approx(tl.upflow_m_s(lag, rate), rel=1e-6)
    # Half the water's speed over the floor times the layer flows in: Ekman's transport.
    assert -_transport(lag, rate, r) == pytest.approx(lag * r * tl.layer_m(rate) / 2, rel=1e-6)


def test_stirred_the_layer_sends_up_1_78_mm_a_second_a_quarter_less_than_bodewadt_s():
    up = tl.upflow_m_s(OMEGA, OMEGA)
    assert round(up * 1e3, 2) == 1.78 and up == pytest.approx(math.sqrt(NU * OMEGA))
    assert round(1.349 * up * 1e3, 2) == 2.40
    assert round(100 * (1 - 1 / 1.349)) == 26 and round(100 * (1.349 - 1)) == 35
    assert tl.upflow_m_s(OMEGA, 0.0) == 0.0


def test_the_water_above_the_layer_keeps_its_volume_and_stops_at_the_surface():
    lag, rate, depth = OMEGA, OMEGA, CUP.depth_m
    r, z, h = 0.06, 0.04, 1e-5

    def flux(rr: float) -> float:
        return rr * teacup_core_flow(depth, lag, rate, rr, z)[0]

    divergence = (flux(r + h) - flux(r - h)) / (2 * h) / r
    dw = (teacup_core_flow(depth, lag, rate, r, z + h)[1] - teacup_core_flow(depth, lag, rate, r, z - h)[1]) / (2 * h)
    assert divergence + dw == pytest.approx(0.0, abs=1e-12)
    assert teacup_core_flow(depth, lag, rate, r, depth)[1] == 0.0
    assert teacup_core_flow(depth, lag, rate, r, 0.0)[1] == tl.upflow_m_s(lag, rate)
    # Out at the top's rim at half the upflow; spun up, everything the other way.
    assert round(teacup_core_flow(depth, lag, rate, tl.CUP_RADIUS_M, depth)[0] * 1e3, 2) == 0.89
    assert teacup_core_flow(depth, -lag, rate, r, z)[0] < 0 and teacup_core_flow(depth, -lag, rate, r, z)[1] < 0


@pytest.mark.parametrize("t", [0.0, 1.0, 30.0, 120.0])
def test_stirred_water_slows_as_its_upflow_carries_its_turn_out(t):
    """Davidson & Pothérat's balance: ``dω/dt = −ω·w/H``, the upflow ``w = ω·δ``
    taken at the water's own rate."""
    spin, h = tl.stir(CUP), 1e-3
    lo, hi = max(0.0, t - h), t + h
    slope = (tl.water_rate(CUP, spin, hi) - tl.water_rate(CUP, spin, lo)) / (hi - lo)
    w = tl.water_rate(CUP, spin, t)
    assert slope == pytest.approx(-w * tl.upflow_m_s(w, w) / CUP.depth_m, rel=2e-3 if t == 0 else 1e-6)


@pytest.mark.parametrize("start", [0.0, 0.5 * OMEGA, 1.5 * OMEGA])
def test_a_turning_cup_s_water_follows_it_in_greenspan_and_howard_s_time(start):
    """Linear: ``dω/dt = −(ω − Ω_c)·√(ν·Ω_c)/H`` in the turning cup."""
    spin, t, h = tl.turn(CUP, start), 20.0, 1e-3
    slope = (tl.water_rate(CUP, spin, t + h) - tl.water_rate(CUP, spin, t - h)) / (2 * h)
    w = tl.water_rate(CUP, spin, t)
    assert slope == pytest.approx(-(w - OMEGA) * math.sqrt(NU * OMEGA) / CUP.depth_m, rel=1e-6)
    assert tl.water_rate(CUP, spin, 0.0) == pytest.approx(start)


@pytest.mark.parametrize("spin", [tl.stir(CUP), tl.turn(CUP, 0.0), tl.turn(CUP, 1.5 * OMEGA), tl.brake(0.0)])
def test_the_water_turns_by_the_sum_of_its_rate(spin):
    t, n = 90.0, 20_000
    h = t / n
    summed = h * sum(tl.water_rate(CUP, spin, (k + 0.5) * h) for k in range(n))
    assert tl.water_turned_rad(CUP, spin, t) == pytest.approx(summed, rel=1e-8, abs=1e-12)


def test_stirred_water_turns_13_3_times_a_minute_after_56_s_12_8_after_a_minute_and_half_as_fast_after_47_s():
    spin, tau = tl.stir(CUP), tl.spin_time_s(CUP.depth_m, OMEGA)
    assert tl.water_rate(CUP, spin, tau) == pytest.approx(OMEGA * 4 / 9)
    assert round(tl.water_rate(CUP, spin, tau) * PER_RPM, 1) == 13.3
    assert round(tl.water_rate(CUP, spin, 60.0) * PER_RPM, 1) == 12.8
    assert round(CUP.speed_rpm * math.exp(-60.0 / tau), 1) == 10.3
    half = 2 * tau * (math.sqrt(2) - 1)
    assert tl.water_rate(CUP, spin, half) == pytest.approx(OMEGA / 2) and round(half) == 47
    # The exponential would have halved it after 39 s and left a sixtieth after four minutes, not a tenth.
    assert round(tau * math.log(2)) == 39
    assert round(tl.water_rate(CUP, spin, 240.0) / OMEGA, 2) == 0.1


def test_a_spun_cup_s_water_is_63_percent_caught_up_after_56_s():
    spin, tau = tl.turn(CUP, 0.0), tl.spin_time_s(CUP.depth_m, OMEGA)
    assert tl.water_rate(CUP, spin, tau) == pytest.approx(OMEGA * (1 - 1 / math.e))
    assert round(100 * tl.water_rate(CUP, spin, tau) / OMEGA) == 63


def test_the_layer_is_set_by_the_cup_while_it_turns_and_by_the_water_while_it_is_still():
    assert tl.frame_rate(tl.turn(CUP, 0.0), 0.5) == OMEGA
    assert tl.frame_rate(tl.stir(CUP), 0.5) == 0.5
    f = tl.figures(CUP, tl.stir(CUP), 60.0)
    assert f.layer_m == pytest.approx(tl.layer_m(tl.water_rate(CUP, tl.stir(CUP), 60.0)))
    assert round(f.layer_m * 1e3, 2) == 0.87
    assert tl.figures(CUP, tl.brake(0.0), 5.0).layer_m == 0.0


def test_a_flake_slides_with_the_water_at_its_middle_slower_by_its_friction():
    lag, rate, r = OMEGA, OMEGA, 0.05
    out, along = tl.layer_flow(lag, rate, r, tl.FLAKE_LIFT_M)
    fo, fa = tl.flake_velocity(lag, rate, r)
    assert math.hypot(out, along) - math.hypot(fo, fa) == pytest.approx(tl.SLIP_M_S, rel=1e-12)
    assert math.atan2(fo, fa) == pytest.approx(math.atan2(out, along), rel=1e-12)
    # Near the axis the water there is slower than the friction's slip: the flake lies still.
    assert tl.flake_velocity(lag, rate, 0.002) == (0.0, 0.0)
    assert tl.flake_velocity(0.0, rate, r) == (0.0, 0.0)


def test_the_flakes_lie_evenly_from_galton_s_generator():
    tea = tl.scatter()
    assert tl.uniforms(tl.SEED, 10) == galton.uniforms(tl.SEED, 10)
    assert len(tea.r_m) == tl.FLAKES == 48 and max(tea.r_m) <= tl.SCATTER * tl.CUP_RADIUS_M
    assert tea == tl.scatter() and tea.t_s == tea.cup_rad == tea.water_rad == 0.0
    # An even share of the floor's area: half of many flakes lie inside 1/√2 of the reach.
    many = tl.scatter(7, tl.MOST_FLAKES)
    inside = sum(r < tl.SCATTER * tl.CUP_RADIUS_M / math.sqrt(2) for r in many.r_m)
    assert abs(inside - tl.MOST_FLAKES / 2) < 3 * math.sqrt(tl.MOST_FLAKES / 4)


def test_stirred_every_flake_is_within_5_mm_of_the_middle_after_10_s_and_stays():
    tea = _run(tl.stir(CUP), 10.0)
    assert max(tea.r_m) < 0.005 and round(max(tea.r_m) * 1e3, 1) == 4.8
    later = _run(tl.stir(CUP), 50.0, tea)
    assert max(later.r_m) <= max(tea.r_m) and round(max(later.r_m) * 1e3, 1) == 4.0
    # The flakes went round with the water, slower: it turned five times, they less.
    assert round(tea.water_rad / (2 * math.pi), 1) == 4.6


def test_spun_up_every_flake_is_at_the_wall_within_20_s():
    tea = _run(tl.turn(CUP, 0.0), 20.0)
    assert min(tea.r_m) == max(tea.r_m) == tl.CUP_RADIUS_M - tl.FLAKE_HALF_M
    assert tea.cup_rad == pytest.approx(20 * OMEGA)


def test_braked_after_a_spin_the_flakes_come_back_in_and_a_press_starts_the_clock_again():
    spun = _run(tl.turn(CUP, 0.0), 30.0)
    spin, pressed = teacup_press(CUP, "brake", tl.turn(CUP, 0.0), spun)
    assert spin.cup_rad_s == 0.0 and spin.water_rad_s == tl.water_rate(CUP, tl.turn(CUP, 0.0), spun.t_s)
    assert pressed.t_s == 0.0 and pressed.r_m == spun.r_m and pressed.cup_rad == spun.cup_rad
    assert round(spin.water_rad_s * PER_RPM, 1) == 12.4
    braked = _run(spin, 20.0, pressed)
    assert round(max(braked.r_m) * 100, 1) == 2.1 and min(spun.r_m) == tl.CUP_RADIUS_M - tl.FLAKE_HALF_M
    # Turned again, the cup goes from the water as it turns; stirred, the water from the speed set.
    assert teacup_press(CUP, "turn", spin, braked)[0] == tl.turn(CUP, tl.water_rate(CUP, spin, braked.t_s))
    assert teacup_press(CUP, "stir", spin, braked)[0] == tl.stir(CUP)


def test_still_water_moves_no_flake_and_a_frame_in_one_step_is_the_frame():
    tea = tl.scatter()
    assert tl.advance(CUP, tl.brake(0.0), tea, 1.0).r_m == tea.r_m
    spin = tl.stir(CUP)
    once = tl.advance(CUP, spin, tea, 0.5)
    stepped = tea
    for _ in range(30):
        stepped = tl.advance(CUP, spin, stepped, 0.5 / 30)
    assert once.r_m == pytest.approx(stepped.r_m, rel=1e-12) and once.t_s == pytest.approx(0.5)
    assert tl.advance(CUP, spin, tea, 0.0).r_m == tea.r_m


def test_a_flake_from_9_cm_out_reaches_1_cm_after_5_9_s():
    from staunlabor.domain.checks import teacup as teacup_checks

    assert round(teacup_checks._arrival_page(), 1) == 5.9


def test_every_teacup_case_holds_and_the_figures_its_words_name_are_these(
    check_results: Callable[[str], tuple[checks.Result, ...]],
):
    results = {r.key: r for r in check_results("teacup")}
    assert set(results) == {"floor", "parallel", "catch_up", "spin_down", "bodewadt", "arrival"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert results["floor"].expected == 45.0 and round(1e7 * results["floor"].deviation) == 6
    assert round(results["parallel"].expected, 3) == 1.775 and results["parallel"].deviation < 1e-15
    assert round(results["catch_up"].expected, 2) == 56.32 and results["catch_up"].derived
    assert round(results["spin_down"].expected, 2) == 12.77
    assert round(results["bodewadt"].expected, 2) == 2.40 and round(results["bodewadt"].measured, 2) == 1.78
    assert round(100 * results["bodewadt"].deviation) == 26 and results["bodewadt"].tolerance == 0.3
    assert round(results["arrival"].expected, 2) == 5.86 and results["arrival"].deviation < 1e-5
    assert results["arrival"].derived


@pytest.mark.parametrize(
    "call",
    [
        lambda: tl.Cup(speed_rpm=5.0),
        lambda: tl.Cup(speed_rpm=100.0),
        lambda: tl.Cup(depth_m=0.01),
        lambda: tl.Cup(depth_m=0.3),
        lambda: tl.Spin(-1.0, 0.0),
        lambda: tl.Spin(0.0, 20.0),
        lambda: tl.water_rate(CUP, tl.stir(CUP), -1.0),
        lambda: tl.advance(CUP, tl.stir(CUP), tl.scatter(), -0.1),
        lambda: tl.scatter(count=0),
        lambda: tl.scatter(count=tl.MOST_FLAKES + 1),
        lambda: tl.uniforms(-1, 3),
        lambda: tl.uniforms(1, 2 * tl.MOST_FLAKES + 1),
        lambda: teacup_press(CUP, "shake", tl.stir(CUP), tl.scatter()),
    ],
)
def test_the_cup_refuses_what_it_cannot_be(call):
    with pytest.raises(ValueError):
        call()
