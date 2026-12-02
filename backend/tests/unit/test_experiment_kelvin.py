"""Kelvin's thunderstorm: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import kelvin as k
from staunlabor.domain.experiments.numerics import rk4

pytestmark = pytest.mark.unit

EXHIBIT = k.Dropper()


def _cans_equations(d: k.Dropper):
    """``C·dV_L/dt = −n·c·V_R``, ``C·dV_R/dt = −n·c·V_L``: the two cans as the
    model writes them, for a stepper that shares nothing with the exact step."""
    rate = d.drops_per_s * d.coupling_f / d.can_f
    return lambda _t, y: (-rate * y[1], -rate * y[0])


def test_the_exhibit_drips_50_drops_a_second_through_a_5_mm_gap_into_cans_of_10_pf():
    assert (EXHIBIT.drops_per_s, EXHIBIT.gap_m) == (50.0, 0.005)
    assert (EXHIBIT.coupling_f, EXHIBIT.can_f) == (0.2e-12, 10e-12)
    assert (EXHIBIT.drop_kg, EXHIBIT.fall_m) == (5e-5, 0.3)
    assert (k.BREAKDOWN_V_M, k.START_V, k.REMAINDER_V) == (3e6, 1.0, 100.0)
    assert k.start() == k.Cans(1.0, 0.0)
    f = k.figures(EXHIBIT)
    # Each pair of drops adds 2 % to the voltage between the cans.
    assert f.per_drop == pytest.approx(0.02, rel=1e-12)
    assert round(f.fall_s, 2) == 0.25


def test_the_voltage_between_the_cans_grows_by_e_every_second_until_15_kv():
    f = k.figures(EXHIBIT)
    assert f.growth_per_s == pytest.approx(1.0, rel=1e-12)
    assert f.e_fold_s == pytest.approx(1.0, rel=1e-12)
    assert round(math.e, 1) == 2.7
    assert f.breakdown_v == pytest.approx(15000.0, rel=1e-12)
    # Each can then stands at ±7.5 kV against its surroundings.
    assert f.breakdown_v / 2 == pytest.approx(7500.0, rel=1e-12)


def test_the_first_spark_jumps_after_9_6_s_and_then_one_every_5_0_s():
    f = k.figures(EXHIBIT)
    assert round(f.first_spark_s, 1) == 9.6
    assert round(f.interval_s, 1) == 5.0
    ran = k.run(EXHIBIT, 30.0)
    assert len(ran.sparks_s) == 5
    assert ran.sparks_s[0] == pytest.approx(f.first_spark_s, rel=1e-12)
    for a, b in zip(ran.sparks_s, ran.sparks_s[1:], strict=False):
        assert b - a == pytest.approx(f.interval_s, rel=1e-12)
    assert all(p == pytest.approx(15000.0, rel=1e-12) for p in ran.peaks_v)


def test_the_exact_step_is_the_two_cans_equations_stepped():
    """Runge–Kutta over the two equations, 1 ms a step, from the stray volt
    to just before the first spark, against the engine's exact step."""
    step = _cans_equations(EXHIBIT)
    y = (k.START_V, 0.0)
    h = 1e-3
    for n in range(1, 9001):
        y = rk4(step, 0.0, y, h)
        if n % 1500 == 0:
            exact = k.advance(EXHIBIT, k.start(), n * h).cans
            assert exact.left_v == pytest.approx(y[0], rel=1e-10)
            assert exact.right_v == pytest.approx(y[1], rel=1e-10)


def test_the_cans_end_up_equal_and_opposite_as_their_common_part_fades():
    cans = k.advance(EXHIBIT, k.start(), 8.0).cans
    assert cans.left_v + cans.right_v == pytest.approx(math.exp(-8.0), rel=1e-9)
    assert cans.left_v == pytest.approx(-cans.right_v, rel=1e-6)
    assert cans.left_v > 0 > cans.right_v
    # A stray volt the other way round charges the cans the other way round.
    other = k.advance(EXHIBIT, k.Cans(-1.0, 0.0), 8.0).cans
    assert other.left_v == pytest.approx(-cans.left_v, rel=1e-12)
    # Even cans stay even: nothing to grow from.
    assert k.advance(EXHIBIT, k.Cans(0.0, 0.0), 30.0) == k.Step(k.Cans(0.0, 0.0), ())
    assert k.to_spark_s(EXHIBIT, k.Cans(0.0, 0.0)) is None
    # Equal voltages on both cans only fade.
    alike = k.advance(EXHIBIT, k.Cans(5.0, 5.0), 2.0).cans
    assert alike.left_v == pytest.approx(5.0 * math.exp(-2.0), rel=1e-12)
    assert alike.left_v == alike.right_v


def test_the_drops_take_their_charge_from_the_other_can_with_the_opposite_sign():
    cans = k.Cans(7500.0, -7500.0)
    q_left, q_right = k.drop_charges_c(EXHIBIT, cans)
    # The left jet's drops, from the right can's ring at −7.5 kV: positive, into the positive can.
    assert q_left == pytest.approx(1.5e-9, rel=1e-12)
    assert q_right == pytest.approx(-1.5e-9, rel=1e-12)
    f = k.figures(EXHIBIT)
    assert f.drop_charge_c == pytest.approx(1.5e-9, rel=1e-12)
    assert round(f.current_a * 1e9) == 75


def test_the_falling_drops_pay_for_every_joule_the_cans_gain():
    """``dE/dt`` by a difference of the cans' energy against the drops' work a second."""
    h = 1e-4
    for t in (0.5, 3.0, 9.0):
        before = k.energy_j(EXHIBIT, k.advance(EXHIBIT, k.start(), t - h).cans)
        after = k.energy_j(EXHIBIT, k.advance(EXHIBIT, k.start(), t + h).cans)
        power = k.drops_power_w(EXHIBIT, k.advance(EXHIBIT, k.start(), t).cans)
        assert (after - before) / (2 * h) == pytest.approx(power, rel=1e-6)
        assert power > 0


def test_a_spark_takes_0_56_mj_and_the_field_takes_7_6_percent_of_a_drop_s_fall():
    f = k.figures(EXHIBIT)
    assert round(f.spark_j * 1000, 2) == 0.56
    # What the cans lose across the spark, the sum kept.
    ran = k.run(EXHIBIT, 10.0)
    at = ran.sparks_s[0]
    before = k.advance(EXHIBIT, k.start(), at - 1e-9).cans
    after = k.advance(EXHIBIT, k.start(), at + 1e-9).cans
    assert k.energy_j(EXHIBIT, before) - k.energy_j(EXHIBIT, after) == pytest.approx(f.spark_j, rel=1e-6)
    assert round(f.field_share * 100, 1) == 7.6
    fall_j = EXHIBIT.drop_kg * 9.80665 * EXHIBIT.fall_m
    assert f.field_share == pytest.approx(1.5e-9 * 7500.0 / fall_j, rel=1e-12)
    # At 54 kV between the cans the field would take a drop's whole fall.
    assert round(f.stall_v / 1000) == 54
    assert k.figures(k.Dropper(gap_m=f.stall_v / k.BREAKDOWN_V_M)).field_share == pytest.approx(1.0, rel=1e-12)


def test_a_wider_gap_waits_little_longer_for_a_spark_four_times_as_strong():
    narrow, wide = k.figures(k.Dropper(gap_m=0.001)), k.figures(k.Dropper(gap_m=0.01))
    assert narrow.breakdown_v == pytest.approx(3000.0, rel=1e-12)
    assert round(narrow.interval_s, 1) == 3.4
    assert wide.breakdown_v == pytest.approx(30000.0, rel=1e-12)
    assert round(wide.interval_s, 1) == 5.7
    assert round(wide.field_share * 100) == 31
    # A gap twice as wide adds ln 2/α, 0.69 s, whatever it was.
    assert round(math.log(2), 2) == 0.69
    for gap in (0.001, 0.0025, 0.005):
        one, two = k.figures(k.Dropper(gap_m=gap)), k.figures(k.Dropper(gap_m=2 * gap))
        assert two.interval_s - one.interval_s == pytest.approx(math.log(2), rel=1e-9)
        assert two.spark_j / one.spark_j == pytest.approx(4.0, rel=1e-3)
    # A spark that left ten times less would add ln 10/α, 2.3 s.
    assert round(math.log(10), 1) == 2.3


def test_twice_the_drops_halve_every_wait():
    f = k.figures(EXHIBIT)
    fast, slow = k.figures(k.Dropper(drops_per_s=100.0)), k.figures(k.Dropper(drops_per_s=10.0))
    assert fast.growth_per_s == pytest.approx(2.0, rel=1e-12)
    assert round(fast.interval_s, 1) == 2.5
    assert round(slow.interval_s) == 25
    assert fast.interval_s == pytest.approx(f.interval_s / 2, rel=1e-12)
    assert fast.first_spark_s == pytest.approx(f.first_spark_s / 2, rel=1e-12)
    assert fast.breakdown_v == f.breakdown_v


def test_drop_by_drop_the_first_spark_comes_1_percent_later_than_the_steady_flow_says():
    """The drops as drops: each pair adds ``c/C`` to the difference at once,
    ``U → U·(1 + c/C)``, ``n`` pairs a second."""
    f = k.figures(EXHIBIT)
    between, pairs = k.START_V, 0
    while between < f.breakdown_v:
        between *= 1 + f.per_drop
        pairs += 1
    late = (pairs / EXHIBIT.drops_per_s) / f.first_spark_s - 1
    assert 0.005 < late < 0.015
    assert round((f.per_drop / math.log1p(f.per_drop) - 1) * 100) == 1


def test_frames_and_one_long_step_agree_and_a_narrowed_gap_sparks_at_once():
    framed = k.run(EXHIBIT, 20.0)
    whole = k.advance(EXHIBIT, k.start(), 20.0)
    assert framed.left_v[-1] == pytest.approx(whole.cans.left_v, rel=1e-10)
    assert framed.sparks_s == pytest.approx([s.at_s for s in whole.sparks], rel=1e-12)
    assert len(framed.times_s) == 1201 and framed.times_s[-1] == pytest.approx(20.0, rel=1e-12)
    # At 12 kV, the gap narrowed from 5 mm to 2 mm: the spark jumps at once, at 12 kV.
    high = k.Cans(6000.0, -6000.0)
    step = k.advance(k.Dropper(gap_m=0.002), high, 0.01)
    assert step.sparks[0].at_s == 0.0
    assert step.sparks[0].peak_v == pytest.approx(12000.0, rel=1e-12)
    assert k.to_spark_s(k.Dropper(gap_m=0.002), high) == 0.0
    # Several sparks in one long step, each at the breakdown voltage.
    many = k.advance(k.Dropper(drops_per_s=1000.0, gap_m=1e-4), k.start(), 1.0)
    assert len(many.sparks) > 3 and all(abs(s.peak_v) == pytest.approx(300.0) for s in many.sparks)


def test_the_time_to_the_next_spark_is_the_exponential_s_wait():
    cans = k.advance(EXHIBIT, k.start(), 4.0).cans
    wait = k.to_spark_s(EXHIBIT, cans)
    assert wait == pytest.approx(k.figures(EXHIBIT).first_spark_s - 4.0, rel=1e-9)
    assert k.advance(EXHIBIT, cans, wait - 1e-6).sparks == ()
    assert len(k.advance(EXHIBIT, cans, wait + 1e-6).sparks) == 1


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    for bad in (
        {"drops_per_s": 0.0},
        {"drops_per_s": 2000.0},
        {"gap_m": 5e-5},
        {"gap_m": 0.2},
        {"can_f": 0.0},
        {"coupling_f": 0.0},
        {"coupling_f": 20e-12},
        {"drop_kg": 0.0},
        {"fall_m": 0.0},
    ):
        with pytest.raises(ValueError):
            k.Dropper(**bad)
    with pytest.raises(ValueError):
        k.advance(EXHIBIT, k.start(), -1.0)
    with pytest.raises(ValueError):
        k.run(EXHIBIT, 1.0, step_s=0.0)
    with pytest.raises(ValueError):
        k.run(EXHIBIT, k.MAX_DURATION_S + 1)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("kelvin")
    assert [r.key for r in results] == ["growth", "fades", "breakdown", "interval", "energy"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The words of the cases.
    assert round(by_key["growth"].measured, 2) == 148.41
    assert round(by_key["fades"].measured, 2) == 49.79
    assert by_key["breakdown"].measured == pytest.approx(24.0, rel=1e-12)
    assert round(by_key["interval"].measured, 3) == 2.559
    assert round(by_key["energy"].measured, 1) == 164.1
    # The 80 drops a second of the interval's case: α = 1.6/s, 6 kV.
    quick = k.figures(k.Dropper(drops_per_s=80.0, gap_m=0.002))
    assert quick.growth_per_s == pytest.approx(1.6, rel=1e-12)
    assert quick.breakdown_v == pytest.approx(6000.0, rel=1e-12)
    # The energy's run ends before the first spark.
    assert k.figures(EXHIBIT).first_spark_s > 9.0
