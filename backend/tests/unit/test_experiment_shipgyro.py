"""The yacht's gyro against the physics its page states.

Every figure of the page's sentences is asserted here: the yacht's 40 t, 1.2 m and 3.85 s; waves of 20 cm, 23 m long,
1.6° steep, and their 12.8 kN·m; the locked wheel's 15.6° and the free one's 2.1° with a tip of 28°; the brake loose
and tight; the 34° that would hold the hull still and the 31 cm no brake gets past; the wheel that does harm at its
stops; the maker's 14,000 N·m·s, 797 kg, 60° and the torque at 150° a second; the liner of 1932. The run is held to
an integration of its own, and to the balance of energy; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ship_gyro
from tests.unit.ode import rk4 as reference

pytestmark = pytest.mark.unit

START = ship_gyro.Sea()
LOOSE, TIGHT = replace(START, brake_nms=100.0), replace(START, brake_nms=5_000.0)
#: The yacht once more: its moment of inertia, its righting moment per radian and its damping.
INERTIA = 40_000 * 2.1**2
RIGHTS = 40_000 * 9.80665 * 1.2
DAMPS = 2 * 0.05 * math.sqrt(RIGHTS * INERTIA)


def _deg(sea: ship_gyro.Sea) -> tuple[float, float]:
    found = ship_gyro.settled(sea)
    return math.degrees(found.roll), math.degrees(found.tip)


def test_the_yacht_of_40_t_rolls_there_and_back_in_3_85_s():
    assert (ship_gyro.BOAT_KG, ship_gyro.GM_M, ship_gyro.GYRATION_M, ship_gyro.DAMPING) == (40_000.0, 1.2, 2.1, 0.05)
    f = ship_gyro.figures(START)
    assert f"{f.own_s:.2f}" == "3.85" and START.period_s == 3.85
    assert f"{f.own_s:.4f}" == "3.8463"


def test_a_wave_of_20_cm_is_23_m_long_1_6_degrees_steep_and_pushes_with_12_8_kn_m():
    f = ship_gyro.figures(START)
    assert START.height_m == 0.2
    assert f"{f.wave_length_m:.0f}" == "23"
    assert f"{math.degrees(ship_gyro.slope_rad(START)):.1f}" == "1.6"
    assert f"{f.wave_torque_nm / 1000:.1f}" == "12.8"
    # The wheel's torque upright at 150° a second is nearly three times that.
    assert f"{f.rated_nm / 1000:.1f}" == "36.7"
    # The check's title rounds both, the maker's 36,649 and the page's, alike.
    assert f"{14_000 * 11_780 / 4_500 / 1000:.0f}" == "37" == f"{f.rated_nm / 1000:.0f}"
    assert 2.8 < f.rated_nm / f.wave_torque_nm < 3


def test_locked_the_wheel_lets_the_yacht_roll_15_6_degrees_free_2_1_with_a_tip_of_28():
    assert f"{math.degrees(ship_gyro.figures(START).locked):.1f}" == "15.6"
    roll, tip = _deg(START)
    assert f"{roll:.1f}" == "2.1" and f"{tip:.0f}" == "28"
    # Resonance: ten times the wave's own slope, 1/(2·0.05).
    assert ship_gyro.figures(START).locked == pytest.approx(10 * ship_gyro.slope_rad(START), rel=0.01)
    # A locked frame stays where it is, and the yacht rolls as with a wheel that stands still.
    locked = ship_gyro.advance(START, ship_gyro.locked(START), 5_000, False)
    still = ship_gyro.advance(replace(START, spin_rpm=0.0), ship_gyro.locked(START), 5_000, True)
    assert (locked.tip, locked.tip_rate) == (0.0, 0.0) == (still.tip, still.tip_rate)
    assert locked.roll == pytest.approx(still.roll, rel=1e-12)
    assert _deg(replace(START, spin_rpm=0.0))[0] == pytest.approx(15.573, abs=1e-3)
    # Locked while tipped, it stays tipped.
    tipped = ship_gyro.advance(START, ship_gyro.locked(START), 500, True)
    assert ship_gyro.advance(START, tipped, 500, False).tip == tipped.tip != 0


def test_let_go_it_strikes_its_stops_first_and_after_ten_seconds_the_roll_is_down_to_a_quarter():
    yacht, most, by_then, strikes, at_stop = ship_gyro.locked(START), 0.0, 0.0, 0, False
    for i in range(round(14 / ship_gyro.STEP_S)):
        yacht = ship_gyro.advance(START, yacht, 1, True)
        most = max(most, abs(yacht.tip))
        struck = math.degrees(abs(yacht.tip)) > 59.999
        strikes += struck and not at_stop
        at_stop = struck
        if i * ship_gyro.STEP_S >= 10:
            by_then = max(by_then, abs(yacht.roll))
    assert math.degrees(most) == pytest.approx(60)
    assert 3 <= strikes <= 5  # "a few times"
    assert math.degrees(by_then) < 15.57 / 4


def test_a_loose_brake_leaves_0_3_degrees_a_tight_one_6_7():
    roll, tip = _deg(LOOSE)
    assert LOOSE.brake_nms == ship_gyro.BRAKES_NMS[0] and TIGHT.brake_nms == ship_gyro.BRAKES_NMS[1]
    assert f"{roll:.2f}" == "0.35" and f"{tip:.0f}" == "33"
    roll, tip = _deg(TIGHT)
    assert f"{roll:.1f}" == "6.7" and f"{tip:.0f}" == "19"
    rolls = [_deg(replace(START, brake_nms=b))[0] for b in (100.0, 500.0, 1_000.0, 2_000.0, 5_000.0)]
    assert rolls == sorted(rolls)


def test_34_degrees_of_tip_would_hold_the_hull_still_and_31_cm_is_the_most_60_degrees_can_hold():
    f = ship_gyro.figures(START)
    assert f.needed is not None and f"{math.degrees(f.needed):.0f}" == "34"
    assert f"{100 * f.most_m:.0f}" == "31"
    assert ship_gyro.STOP_DEG == 60.0
    # The momentum laid along the ship and back makes up for the wave's push over half a wave, 2·τ₀/ω.
    omega = 2 * math.pi / START.period_s
    steps = 20_000
    push = sum(f.wave_torque_nm * math.sin((k + 0.5) * math.pi / steps) for k in range(steps)) * math.pi / omega / steps
    assert 2 * f.momentum_nms * math.sin(f.needed) == pytest.approx(push, rel=1e-8)
    assert f"{push / 1000:.1f}" == "15.7" and f"{f.momentum_nms * math.sin(f.needed) / 1000:.1f}" == "7.8"
    at_most = ship_gyro.figures(replace(START, height_m=f.most_m))
    assert at_most.needed == pytest.approx(math.radians(60), rel=1e-12)
    assert ship_gyro.figures(replace(START, height_m=0.4)).needed is None
    assert ship_gyro.figures(replace(START, spin_rpm=0.0)).needed is None
    # 40 cm: 31° locked, 5.3° with the page's brake.
    high = replace(START, height_m=0.4)
    assert f"{math.degrees(ship_gyro.figures(high).locked):.0f}" == "31"
    assert f"{_deg(high)[0]:.1f}" == "5.3"
    assert ship_gyro.settled(replace(high, brake_nms=100.0)).stops


def test_a_loose_wheel_in_longer_waves_strikes_its_stops_and_makes_the_roll_worse():
    """30 cm waves of 5 s: 3.3° locked; 7.4° with the brake at 100, 2.1° at 1000."""
    long = replace(START, height_m=0.3, period_s=5.0)
    assert f"{math.degrees(ship_gyro.figures(long).locked):.1f}" == "3.3"
    loose = replace(long, brake_nms=100.0)
    assert ship_gyro.settled(loose).stops
    assert f"{_deg(loose)[0]:.1f}" == "7.4"
    assert f"{_deg(long)[0]:.1f}" == "2.1" and not ship_gyro.settled(long).stops
    # It is the letting go in the full roll that keeps it striking: raised little by little to the same waves, the
    # same loose wheel never reaches its stops and holds the yacht.
    low = replace(loose, height_m=0.01)
    yacht = ship_gyro.advance(low, ship_gyro.locked(low), 20_000, True)
    for height in (0.05, 0.1, 0.15, 0.2, 0.25, 0.3):
        yacht = ship_gyro.advance(replace(loose, height_m=height), yacht, 4_000, True)
    most = 0.0
    for _ in range(2_000):
        yacht = ship_gyro.advance(loose, yacht, 1, True)
        most = max(most, abs(yacht.roll))
        assert abs(yacht.tip) < math.radians(60)
    assert math.degrees(most) < 1


def test_the_wheel_at_half_speed_holds_half_as_much():
    half = replace(START, spin_rpm=3_800.0)
    assert ship_gyro.figures(half).most_m == pytest.approx(ship_gyro.figures(START).most_m / 2, rel=1e-12)
    assert f"{_deg(half)[0]:.1f}" == "6.3"


def test_the_run_is_the_equations_integrated_another_way():
    """The tests' own Runge–Kutta at a fifth of the step, over 20 s in which no stop is met."""
    sea = ship_gyro.Sea(0.1, 3.4, 1_500.0, 6_000.0)
    k, omega = 14_000 * 6_000 / 7_600, 2 * math.pi / 3.4
    push = RIGHTS * ship_gyro.slope_rad(sea)

    def f(t: float, y: list[float]) -> tuple[float, ...]:
        across = k * math.cos(y[2])
        return (
            y[1],
            (push * math.sin(omega * t) - DAMPS * y[1] - RIGHTS * y[0] - across * y[3]) / INERTIA,
            y[3],
            (across * y[1] - 1_500 * y[3] - 200 * math.sin(y[2])) / 15,
        )

    first = ship_gyro.locked(sea)
    trace = reference(f, (first.roll, first.roll_rate, 0.0, 0.0), 1e-3, 20.0)
    assert max(abs(a) for a in trace.states[2]) < math.radians(60)
    end = ship_gyro.advance(sea, first, 4_000, True)
    assert end.t == pytest.approx(20) and end.phase == pytest.approx(omega * 20)
    assert (end.roll, end.roll_rate, end.tip, end.tip_rate) == pytest.approx([s[-1] for s in trace.states], abs=1e-6)


def test_what_the_wave_puts_in_the_water_and_the_brake_take_out_the_brake_much_the_more():
    yacht = ship_gyro.advance(START, ship_gyro.locked(START), 20_000, True)
    h = ship_gyro.STEP_S
    wave = water = brake = 0.0
    push = ship_gyro.figures(START).wave_torque_nm
    for _ in range(round(5 * START.period_s / h)):
        wave += push * math.sin(yacht.phase) * yacht.roll_rate * h
        water += DAMPS * yacht.roll_rate**2 * h
        brake += START.brake_nms * yacht.tip_rate**2 * h
        yacht = ship_gyro.advance(START, yacht, 1, True)
    assert wave == pytest.approx(water + brake, rel=1e-3)
    assert f"{100 * brake / (water + brake):.0f}" == "86"


def test_the_maker_s_wheel_and_the_liner_s():
    assert (ship_gyro.FULL_NMS, ship_gyro.FULL_RPM, ship_gyro.RATED_DEG_S) == (14_000.0, 7_600.0, 150.0)
    # The whole device weighs 797 kg, two hundredths of the yacht.
    assert f"{100 * 797 / ship_gyro.BOAT_KG:.0f}" == "2"
    # The smaller wheel's torque over its momentum is the rate at which makers state it.
    assert f"{math.degrees(11_780 / 4_500):.0f}" == "150"


def test_the_engine_refuses_what_the_page_cannot_set():
    for change, words in (
        ({"height_m": 0.5}, "0 to 0.4 m"),
        ({"period_s": 2.0}, "2.5 to 8 s"),
        ({"brake_nms": 0.0}, "100 to 5000"),
        ({"spin_rpm": 8_000.0}, "0 to 7600"),
        ({"height_m": math.nan}, "0 to 0.4 m"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(START, **change)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("shipgyro")}
    assert list(found) == ["own_roll", "no_wheel", "small_roll", "small_tip", "torque", "part_speed"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['own_roll'].expected:.3f}" == "3.846"
    assert f"{found['no_wheel'].expected:.2f}" == "15.57"
    assert f"{found['small_roll'].expected:.3f}" == "0.100"
    assert f"{found['small_tip'].expected:.3f}" == "0.942"
    assert f"{found['torque'].expected:.0f}" == "36649"
    assert found["part_speed"].expected == pytest.approx(10_500)
    # Without the wheel the 1 cm wave would make 0.78°.
    assert f"{math.degrees(ship_gyro.figures(replace(START, height_m=0.01)).locked):.2f}" == "0.78"
