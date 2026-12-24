"""The pump without a motor: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: Tacke's rig,
3 m down and 35 m up through 11.9 m of steel pipe 38 mm wide; the wave's
1352 m/s and its 17.6 ms there and back; Joukowsky's 165 m, over 16 bar, the
ceiling at 168.5 m; the water's top speed of 2.17 m/s, the valve shutting at
1.2 m/s after 0.62 s (0.547 s the first time, from rest); the steps of
0.232 m/s, the water lifted at 0.968, 0.504 and 0.040 m/s, three waves in
52.8 ms, the column turned back at 0.192 m/s; 30.2 mL a beat against the rigid
column's 31.0 mL; 0.677 s a beat, 88.6 a minute, 3850 L a day, 36.9 L/min from
the source, 7.25 % of it lifted against the 8.57 % energy allows, 83 %
efficient; the valve that never shuts, the hammer too weak, both valves
shut; the closed form against the equation stepped by hand; the refusals; and
the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hydraulic_ram as h
from staunlabor.domain.experiments import ram_figures
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

PAGE = h.Ram()
#: The valve set lighter: it shuts at 0.6 m/s, and the column still runs forwards as the delivery valve shuts.
LIGHT = h.Ram(closing_m_s=0.6)
#: The tank above the hammer's reach.
HIGH = h.Ram(delivery_m=170.0)
#: The valve set above the water's top speed.
HEAVY = h.Ram(closing_m_s=2.2)
#: Wikipedia's 2 m down and 10 m up, the page's pipe.
WIKIPEDIA = h.Ram(supply_m=2.0, delivery_m=10.0)


def test_the_page_s_ram_is_tacke_s_rig():
    assert (PAGE.supply_m, PAGE.delivery_m, PAGE.length_m, PAGE.diameter_m, PAGE.closing_m_s) == (
        3.0,
        35.0,
        11.9,
        0.038,
        1.2,
    )
    # Verspuy and Tijsseling's steel, wall, water and friction.
    assert (h.STEEL_PA, h.WALL_M, h.BULK_PA, h.WATER_KG_M3, h.FRICTION) == (2.10e11, 0.0035, 2.02e9, 1000.0, 0.04)
    # More than ten times the fall.
    assert PAGE.delivery_m / PAGE.supply_m > 10


def test_the_wave_runs_1352_m_s_there_and_back_in_17_6_ms():
    f = ram_figures(PAGE)
    assert f"{f.wave_m_s:.0f}" == "1352"
    assert f"{f.round_trip_s * 1000:.1f}" == "17.6"
    # Stiffer than the water alone would allow, softer than the steel: the pipe gives.
    assert f.wave_m_s < math.sqrt(h.BULK_PA / h.WATER_KG_M3)


def test_the_hammer_rises_165_m_over_16_bar_the_ceiling_168_5_m():
    f = ram_figures(PAGE)
    assert f"{f.hammer_m:.0f}" == "165" and f.hammer_m == pytest.approx(f.wave_m_s * 1.2 / G, rel=1e-15)
    assert 16e5 < h.WATER_KG_M3 * G * f.hammer_m < 17e5
    assert f"{f.ceiling_m:.1f}" == "168.5"
    # The tank's 35 m are far below it: the delivery valve opens at once.
    assert PAGE.delivery_m < f.hammer_m


def test_the_water_would_top_out_at_2_17_m_s_and_the_valve_shuts_at_1_2_after_0_62_s():
    f = ram_figures(PAGE)
    assert f.beats and f"{f.top_m_s:.2f}" == "2.17"
    assert f.rise_s is not None and f"{f.rise_s:.2f}" == "0.62"
    assert f.first_rise_s is not None and f"{f.first_rise_s:.3f}" == "0.547"
    # From the back flow takes longer than from rest.
    assert f.rise_s > f.first_rise_s
    # At the top speed friction takes the whole fall.
    assert h.FRICTION * PAGE.length_m * f.top_m_s**2 / (2 * PAGE.diameter_m) == pytest.approx(G * 3.0, rel=1e-14)


def test_three_waves_lift_it_at_0_968_0_504_and_0_040_m_s_in_52_8_ms():
    f = ram_figures(PAGE)
    dv = h.step_m_s(PAGE)
    assert f"{dv:.3f}" == "0.232"
    speeds = [PAGE.closing_m_s - (2 * j + 1) * dv for j in range(4)]
    assert [f"{v:.3f}" for v in speeds[:3]] == ["0.968", "0.504", "0.040"] and speeds[3] < 0
    assert f.surges == 3 and f"{f.lift_s * 1000:.1f}" == "52.8"
    # The column turned back: the waste valve opens at once, nothing stands shut.
    assert f"{f.rest_m_s:.3f}" == "-0.192" and not f.shut and f.shut_s == 0.0


def test_a_beat_lifts_30_2_ml_where_the_rigid_column_would_lift_31_0():
    f = ram_figures(PAGE)
    assert f"{f.lifted_l * 1000:.1f}" == "30.2"
    rigid = h.area_m2(PAGE) * PAGE.length_m * PAGE.closing_m_s**2 / (2 * G * (PAGE.delivery_m - PAGE.supply_m))
    assert f"{rigid * 1e6:.1f}" == "31.0"
    # The sum of the steps: each wave's speed for 2L/c.
    dv, trip = h.step_m_s(PAGE), f.round_trip_s
    steps = sum(PAGE.closing_m_s - (2 * j + 1) * dv for j in range(3)) * trip * h.area_m2(PAGE)
    assert f.lifted_l / 1000 == pytest.approx(steps, rel=1e-14)


def test_many_small_steps_lift_what_the_rigid_column_lifts():
    # The tank just above the source: the waves' steps are small and many.
    low = h.Ram(delivery_m=3.5)
    f = ram_figures(low)
    assert f.surges > 50
    rigid = h.area_m2(low) * low.length_m * low.closing_m_s**2 / (2 * G * (low.delivery_m - low.supply_m))
    assert f.lifted_l / 1000 == pytest.approx(rigid, rel=1 / f.surges)


def test_0_677_s_a_beat_88_6_a_minute_3850_litres_a_day():
    f = ram_figures(PAGE)
    assert f.period_s is not None and f.per_minute is not None
    assert f"{f.period_s:.3f}" == "0.677" and f"{f.per_minute:.1f}" == "88.6"
    # A little less than one and a half beats a second.
    assert 1.4 < f.per_minute / 60 < 1.5
    assert f"{f.lifted_l_day:.0f}" == "3850"
    assert f"{f.drawn_l_min:.1f}" == "36.9"
    assert f.period_s == pytest.approx(f.rise_s + f.lift_s + f.shut_s, rel=1e-15)


def test_7_25_percent_of_the_water_is_lifted_of_8_57_energy_allows_83_percent_efficient():
    f = ram_figures(PAGE)
    assert f"{100 * f.share:.2f}" == "7.25"
    assert f"{100 * PAGE.supply_m / PAGE.delivery_m:.2f}" == "8.57"
    assert f.share < PAGE.supply_m / PAGE.delivery_m
    assert f"{100 * f.efficiency:.0f}" == "83"
    # Rankine's efficiency at 100 % would lift exactly the share energy allows.
    lifted, wasted = f.lifted_l, f.wasted_l or 0.0
    assert f.efficiency == pytest.approx(lifted * 32 / (wasted * 3), rel=1e-14)
    share_at_full = PAGE.supply_m / PAGE.delivery_m
    assert share_at_full == pytest.approx(1 / (1 + 32 / 3), rel=1e-15)
    # The tank higher, less lifted; the tank lower, more.
    assert ram_figures(h.Ram(delivery_m=100.0)).share < f.share < ram_figures(h.Ram(delivery_m=20.0)).share
    # Up to a lift of 100 m the efficiency stays between 82 and 84 %; at 150 m it is 62 %.
    lifts = [3.5 + 0.5 * i for i in range(194)]
    assert lifts[-1] == 100.0
    assert {f"{100 * ram_figures(h.Ram(delivery_m=d)).efficiency:.0f}" for d in lifts} == {"82", "83", "84"}
    assert f"{100 * ram_figures(h.Ram(delivery_m=150.0)).efficiency:.0f}" == "62"


def test_the_closed_form_rise_follows_the_equation_stepped_by_hand():
    start = -abs(h.rest_m_s(PAGE))

    def slope(v: float) -> float:
        return G * PAGE.supply_m / PAGE.length_m - h.FRICTION * v * abs(v) / (2 * PAGE.diameter_m)

    # Runge–Kutta for the speed and the way it moves the water, 0.1 ms steps.
    v, moved, dt = start, 0.0, 1e-4
    for _ in range(5000):
        k1 = slope(v)
        k2 = slope(v + dt * k1 / 2)
        k3 = slope(v + dt * k2 / 2)
        k4 = slope(v + dt * k3)
        moved += dt * (6 * v + dt * (k1 + k2 + k3)) / 6
        v += dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6
    now = h.rise(PAGE, start, 0.5)
    assert now.speed_m_s == pytest.approx(v, rel=1e-6)
    assert now.moved_m == pytest.approx(moved, rel=1e-6)
    # From rest it never runs back; from a back flow it passes naught once.
    assert h.rise(PAGE, 0.0, 0.0).speed_m_s == 0.0
    assert h.rise(PAGE, start, 0.01).speed_m_s < 0 < h.rise(PAGE, start, 0.2).speed_m_s
    # At the valve's speed after the rise's time.
    assert h.rise(PAGE, start, h.rise_s(PAGE, start)).speed_m_s == pytest.approx(1.2, rel=1e-12)


def test_the_ram_beat_by_beat():
    f = ram_figures(PAGE)
    first = h.beat(PAGE, 0.0)
    first_s = first.rise_s + first.lift_s + first.shut_s
    assert h.moment(PAGE, 0.0) == h.Moment(h.OPEN, 0.0, 0.0, 0, 0.0, 0.0)
    during = h.moment(PAGE, first.rise_s + 0.001)
    assert during.phase == h.LIFT and during.head_m == 35.0 and during.beats == 1
    assert during.speed_m_s == pytest.approx(0.968, abs=5e-4)
    again = h.moment(PAGE, first_s + 0.01)
    assert again.phase == h.OPEN and again.head_m == 0.0 and again.speed_m_s < 0
    # After ten beats, ten beats' water lifted: the first and nine steady ones.
    assert f.period_s is not None
    ten = h.moment(PAGE, first_s + 9 * f.period_s + 0.001)
    assert ten.beats == 10 and ten.phase == h.OPEN
    assert ten.lifted_m3 == pytest.approx(10 * f.lifted_l / 1000, rel=1e-12)
    into = h.area_m2(PAGE) * h.rise(PAGE, first.next_m_s, 0.001).moved_m
    assert ten.wasted_m3 == pytest.approx(first.wasted_m3 + 9 * (f.wasted_l or 0) / 1000 + into, rel=1e-12)


def test_a_lighter_valve_leaves_both_valves_shut_for_a_round_trip():
    f = ram_figures(LIGHT)
    assert f.surges == 1 and f.shut and f.shut_s == f.round_trip_s
    first = h.beat(LIGHT, 0.0)
    shut = h.moment(LIGHT, first.rise_s + first.lift_s + first.shut_s / 2)
    assert shut.phase == h.SHUT and shut.speed_m_s == 0.0
    assert shut.head_m == pytest.approx(3.0 + f.wave_m_s * f.rest_m_s / G, rel=1e-14)
    assert 3.0 < shut.head_m < 35.0
    # And the next beat starts from the column turned round.
    assert first.next_m_s == -f.rest_m_s


def test_above_168_5_m_the_hammer_opens_nothing():
    f = ram_figures(HIGH)
    assert f.beats and f.surges == 0 and f.lifted_l == 0.0 and f.lifted_l_day == 0.0 and f.efficiency == 0.0
    assert f.share == 0.0 and f.shut
    first = h.beat(HIGH, 0.0)
    knock = h.moment(HIGH, first.rise_s + 0.001)
    assert knock.phase == h.SHUT and knock.head_m == pytest.approx(3.0 + f.hammer_m, rel=1e-14)
    # Just below the ceiling it lifts.
    assert ram_figures(h.Ram(delivery_m=168.0)).surges == 1


def test_a_valve_set_above_the_top_speed_never_shuts():
    f = ram_figures(HEAVY)
    assert not f.beats and f.period_s is None and f.rise_s is None and f.per_minute is None
    assert f.lifted_l == 0.0 and f.wasted_l is None and f.share == 0.0
    assert f.drawn_l_min == pytest.approx(h.area_m2(HEAVY) * f.top_m_s * 60_000, rel=1e-15)
    later = h.moment(HEAVY, 1000.0)
    assert later.phase == h.RUN and later.beats == 0 and later.speed_m_s == pytest.approx(f.top_m_s, rel=1e-12)
    with pytest.raises(ValueError, match="never shuts"):
        h.rise_s(HEAVY, 0.0)


def test_the_preview_s_picture_is_the_second_wave_of_the_first_beat():
    # 2.3 s into the preview at a quarter of real time: 0.575 s of the ram's.
    now = h.moment(PAGE, 2.3 * 0.25)
    assert now.phase == h.LIFT and now.beats == 1 and f"{now.speed_m_s:.3f}" == "0.504"


def test_wikipedia_s_two_to_ten_metres():
    f = ram_figures(WIKIPEDIA)
    assert f"{100 * f.share:.1f}" == "15.7" and f.share < 0.2
    # Within Wikipedia's 60 to 80 %: 12 to 16 % of the water.
    assert 0.12 < f.share < 0.16


def test_the_refusals():
    with pytest.raises(ValueError, match=r"0\.2 to 10 m"):
        h.Ram(supply_m=0.1)
    with pytest.raises(ValueError, match="1 to 500 m"):
        h.Ram(delivery_m=600.0)
    with pytest.raises(ValueError, match="half a metre above the source"):
        h.Ram(supply_m=3.0, delivery_m=3.4)
    with pytest.raises(ValueError, match="1 to 100 m long"):
        h.Ram(length_m=0.5)
    with pytest.raises(ValueError, match="1 to 20 cm wide"):
        h.Ram(diameter_m=0.3)
    with pytest.raises(ValueError, match=r"0\.1 to 4 m/s"):
        h.Ram(closing_m_s=math.nan)
    with pytest.raises(ValueError, match="back flow"):
        h.rise(PAGE, 0.5, 1.0)
    with pytest.raises(ValueError, match="seconds on"):
        h.rise(PAGE, 0.0, -1.0)
    with pytest.raises(ValueError, match="seconds on"):
        h.moment(PAGE, math.inf)


def test_the_six_checks_hold():
    found = results("ram")
    assert [r.key for r in found] == ["hammer", "waves", "rise", "period", "montgolfier", "wikipedia"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, True, True, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("ram")}
    assert f"{found['hammer'].expected:.1f}" == "165.5" and found["hammer"].deviation < 1e-12
    assert f"{found['waves'].expected:.2f}" == "30.17"
    assert f"{found['rise'].expected:.4f}" == "0.6243"
    period = found["period"]
    assert period.expected == 0.70 and f"{period.measured:.3f}" == "0.677"
    assert f"{100 * period.deviation:.1f}" == "3.3" and period.tolerance == 0.1
    # The model's rise is 2 % short of the measured 0.64 s.
    assert f"{100 * (1 - (ram_figures(PAGE).rise_s or 0) / 0.64):.0f}" == "2"
    mont = found["montgolfier"]
    assert f"{mont.expected:.2f}" == "15.23" and f"{mont.measured:.2f}" == "15.32"
    assert f"{100 * mont.deviation:.1f}" == "0.6" and mont.tolerance == 0.05
    pied = 4500 / 13_853
    assert f"{mont.measured / 1000 / (pied / 144):.2f}" == "6.79"
    wiki = found["wikipedia"]
    assert f"{100 * wiki.expected:.0f}" == "14" and f"{100 * wiki.measured:.1f}" == "15.7"
    assert f"{100 * wiki.deviation:.0f}" == "12" and f"{100 * wiki.tolerance:.1f}" == "14.3"
    for r in found.values():
        assert set(r.setting) == {"supply_m", "delivery_m", "length_m", "diameter_m", "closing_m_s"}
