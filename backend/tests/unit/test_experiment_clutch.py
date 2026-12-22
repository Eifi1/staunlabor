"""The pendulum with a free disc: its engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's rod
of 1 m and 0.5 kg with a disc of 3 kg and 35 cm radius 50 cm below the pivot,
let go at 20°; its moments of inertia 0.167, 0.184, 0.917 and 1.100 kg·m², the
disc's own 16.7 % of the clamped pendulum's, 1.75 kg·m; 52.4 and 62.9 cm;
1.452 and 1.591 s for a small swing, 1.463 and 1.603 s at 20°, 9.6 % longer;
half a swing apart after 8.4 s, a whole one after 16.8 s, 11.5 free swings
against 10.5; the stepped swing against the exact period; the free disc's mark
straight up all along, the clamped one's turning with the rod; free on a rod
without mass the simple pendulum of 50 cm, 1.430 s (1.419 s for a small one);
the heavy simple pendulum, 0.974 m; the wheel's 1.221; the clutch thrown at
the bottom keeping 83.3 %, 18.24°, either way, 0.173 J of 1.035 J as heat,
the disc spinning on at 13.1 rpm; a throw at a turning point costing nothing;
the energy across many throws; the fastest places, 16.7 and 26.8 cm; the
periods over the disc's place; Estupiñán et al.'s bar, 1.867 s against
1.880 s, 0.05 % between clamped and free; 90° and its 18 %; the refusals; and
the six checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import clutch_figures
from staunlabor.domain.experiments import clutch_pendulum as cp

pytestmark = pytest.mark.unit

PAGE = cp.Rig()


def _turns(r: cp.ClutchRun) -> list[tuple[float, float]]:
    return cp.turns(r.events)


def test_the_page_s_pendulum_is_a_1_m_rod_with_a_3_kg_disc_of_35_cm_50_cm_down():
    assert cp.Rig(1.0, 0.5, 3.0, 0.35, 0.5, "disc", 20.0) == PAGE
    assert cp.START_SIDES == ("free", "clamped") and cp.START_WAIT == "now"
    assert cp.STEP_S == 0.001 and cp.HALVINGS == 40 and cp.SHAPES == {"disc": 0.5, "ring": 1.0}
    f = clutch_figures(PAGE)
    assert f"{f.rod_kg_m2:.3f}" == "0.167" and f"{f.own_kg_m2:.3f}" == "0.184"
    assert f"{f.free_kg_m2:.3f}" == "0.917" and f"{f.clamped_kg_m2:.3f}" == "1.100"
    assert f.weight_kg_m == pytest.approx(1.75, rel=1e-15) and f"{100 * f.own_share:.1f}" == "16.7"
    assert f"{100 * f.free_length_m:.1f}" == "52.4" and f"{100 * f.clamped_length_m:.1f}" == "62.9"


def test_free_it_swings_in_1_463_s_clamped_in_1_603_s_9_6_percent_longer():
    f = clutch_figures(PAGE)
    assert f"{f.free_small_s:.3f}" == "1.452" and f"{f.clamped_small_s:.3f}" == "1.591"
    assert f"{f.free_period_s:.3f}" == "1.463" and f"{f.clamped_period_s:.3f}" == "1.603"
    assert f"{100 * (f.ratio - 1):.1f}" == "9.6"
    assert f.clamped_period_s / f.free_period_s == pytest.approx(f.ratio, rel=1e-12)
    # A whole swing apart when the free one has made one more: 1/(1/T_f − 1/T_k).
    whole = 1 / (1 / f.free_period_s - 1 / f.clamped_period_s)
    assert f"{whole / 2:.1f}" == "8.4" and f"{whole:.1f}" == "16.8"
    assert f"{whole / f.free_period_s:.1f}" == "11.5" and f"{whole / f.clamped_period_s:.1f}" == "10.5"


def test_the_stepped_swing_keeps_the_exact_period_and_its_amplitude():
    for clamped in (False, True):
        r = cp.run(PAGE, clamped, 12.0)
        exact = cp.period_s(PAGE, clamped, 20.0)
        assert all(p == pytest.approx(exact, rel=1e-10) for p in cp.periods(r.events))
        assert all(abs(v) == pytest.approx(20.0, rel=1e-9) for _, v in _turns(r))
        assert cp.energy_j(PAGE, r.end) == pytest.approx(cp.energy_j(PAGE, cp.start(PAGE, clamped)), rel=1e-10)


def test_the_free_disc_s_mark_stays_straight_up_the_clamped_one_turns_with_the_rod():
    free = cp.run(PAGE, False, 3.0)
    assert set(free.disc_deg) == {0.0}
    clamped = cp.run(PAGE, True, 3.0)
    assert all(
        phi == pytest.approx(theta - 20.0, abs=1e-9)
        for phi, theta in zip(clamped.disc_deg, clamped.angle_deg, strict=True)
    )


def test_the_preview_s_moment_8_5_s_in_has_the_two_swinging_against_each_other():
    free, clamped = cp.run(PAGE, False, 8.5), cp.run(PAGE, True, 8.5)
    assert f"{free.angle_deg[-1]:.1f}" == "7.3" and f"{clamped.angle_deg[-1]:.1f}" == "-6.4"
    assert f"{clamped.disc_deg[-1]:.1f}" == "-26.4" and free.disc_deg[-1] == 0.0


def test_free_on_a_rod_without_mass_it_is_the_simple_pendulum_of_the_disc_s_distance():
    point = cp.Rig(rod_kg=0.0)
    f = clutch_figures(point)
    assert f.free_length_m == pytest.approx(0.5, rel=1e-15)
    assert f"{f.free_period_s:.3f}" == "1.430" and f"{f.free_small_s:.3f}" == "1.419"
    assert f.free_small_s == pytest.approx(2 * math.pi * math.sqrt(0.5 / cp.G), rel=1e-15)


def test_free_at_the_end_of_the_heavy_rod_it_is_wikipedia_s_heavy_simple_pendulum():
    heavy = clutch_figures(cp.Rig(at_m=1.0))
    assert heavy.free_length_m == pytest.approx((1 + 0.5 / 9) / (1 + 0.5 / 6), rel=1e-15)
    assert f"{heavy.free_length_m:.3f}" == "0.974"


def test_a_wheel_tied_down_swings_1_221_times_as_long_as_free():
    assert f"{clutch_figures(cp.Rig(rod_kg=0.0, shape='ring')).ratio:.3f}" == "1.221"
    assert clutch_figures(cp.Rig(rod_kg=0.0, shape="ring")).ratio == pytest.approx(math.sqrt(1 + 0.35**2 / 0.5**2))


def test_thrown_at_the_bottom_the_swing_keeps_83_3_percent_either_way():
    f = clutch_figures(PAGE)
    assert f"{100 * f.kept:.1f}" == "83.3" and f"{f.after_deg:.2f}" == "18.24"
    lift = 1.75 * cp.G * (1 - math.cos(math.radians(20)))
    assert f"{lift:.3f}" == "1.035" and f"{lift * (1 - f.kept):.3f}" == "0.173"
    # Clamped as it passes the bottom: the heat is the energy the swing lost.
    clamped = cp.run(PAGE, False, 3.0, (0.0,), "bottom")
    (t, kind, kept), *_ = [e for e in clamped.events if e[1] != "turn"]
    assert kind == "clamp" and kept == pytest.approx(f.kept, rel=1e-9)
    assert t == pytest.approx(cp.period_s(PAGE, False, 20.0) / 4, rel=1e-9)
    assert clamped.end.lost_j == pytest.approx(lift * (1 - f.kept), rel=1e-9)
    assert all(abs(v) == pytest.approx(f.after_deg, rel=1e-9) for _, v in _turns(clamped))
    # Released as it passes the bottom: the disc spins on, and the swing is as small.
    released = cp.run(PAGE, True, 3.0, (0.0,), "bottom")
    assert [e[1] for e in released.events if e[1] != "turn"] == ["release"]
    assert f"{f.spin_rpm:.1f}" == "13.1"
    assert abs(released.end.spin_rad_s) * 60 / (2 * math.pi) == pytest.approx(f.spin_rpm, rel=1e-9)
    assert all(abs(v) == pytest.approx(f.after_deg, rel=1e-9) for _, v in _turns(released))
    assert released.end.lost_j == 0.0
    assert cp.energy_j(PAGE, released.end) == pytest.approx(lift, rel=1e-9)


def test_thrown_at_a_turning_point_it_costs_nothing_and_a_second_request_takes_it_back():
    r = cp.run(PAGE, False, 3.0, (0.1,), "turn")
    kinds = [kind for _, kind, _ in r.events]
    assert kinds[:2] == ["turn", "clamp"] and r.end.clamped and abs(r.end.lost_j) < 1e-15
    assert all(abs(v) == pytest.approx(20.0, rel=1e-9) for _, v in _turns(r))
    taken_back = cp.run(PAGE, False, 3.0, (0.1, 0.2), "bottom")
    assert not taken_back.end.clamped and not taken_back.end.waiting
    assert [kind for _, kind, _ in taken_back.events if kind != "turn"] == []


def test_the_energy_lost_is_the_clutch_s_heat_however_often_it_is_thrown():
    r = cp.run(PAGE, False, 30.0, (0.3, 1.1, 2.0, 2.05, 3.3, 7.7, 9.0), "now")
    start = cp.energy_j(PAGE, cp.start(PAGE, False))
    assert cp.energy_j(PAGE, r.end) + r.end.lost_j == pytest.approx(start, rel=1e-10)
    assert r.end.lost_j > 0 and cp.amplitude_deg(PAGE, r.end) < 20.0
    # Clamping keeps the angular momentum about the pivot.
    s = cp.State(1.0, 0.2, -0.9, 1.0, 2.5, False)
    after = cp.clamp(PAGE, s)
    before_l = cp.free_inertia(PAGE) * s.omega_rad_s + cp.own_inertia(PAGE) * s.spin_rad_s
    assert cp.clamped_inertia(PAGE) * after.omega_rad_s == pytest.approx(before_l, rel=1e-14)
    assert cp.release(PAGE, after).omega_rad_s == after.omega_rad_s


def test_the_disc_makes_the_pendulum_fastest_at_16_7_cm_free_and_26_8_cm_clamped():
    f = clutch_figures(PAGE)
    assert f"{100 * f.fastest_free_m:.1f}" == "16.7" and f"{100 * f.fastest_clamped_m:.1f}" == "26.8"
    for clamped, best in ((False, f.fastest_free_m), (True, f.fastest_clamped_m)):

        def period(d: float, clamped: bool = clamped) -> float:
            return cp.small_period_s(cp.Rig(at_m=d), clamped)

        assert period(best) < period(best - 0.01) and period(best) < period(best + 0.01)
    assert cp.fastest_m(cp.Rig(rod_kg=0.0, radius_m=1.0, at_m=0.5), True) == 1.0 / math.sqrt(2)
    assert cp.fastest_m(cp.Rig(rod_kg=0.0, radius_m=0.1, at_m=0.5), True) == pytest.approx(0.1 / math.sqrt(2))
    assert cp.fastest_m(cp.Rig(rod_m=0.2, at_m=0.1), True) == 0.2


def test_the_nearer_the_pivot_the_more_the_disc_s_own_turning_counts():
    ratios = [clutch_figures(cp.Rig(at_m=d)).ratio for d in (0.05, 0.1, 0.2, 0.5, 1.0)]
    assert ratios == sorted(ratios, reverse=True)
    assert f"{ratios[0]:.2f}" == "1.43" and f"{ratios[-1]:.3f}" == "1.029"


def test_estupinan_s_bar_swings_in_1_867_s_where_they_timed_1_880_s():
    bar = clutch_figures(cp.Rig(rod_kg=1.333, disc_kg=1.611, radius_m=0.05, at_m=0.95, start_deg=5.0))
    assert f"{bar.clamped_period_s:.3f}" == "1.867" and f"{100 * (1 - bar.clamped_period_s / 1.88):.1f}" == "0.7"
    assert f"{100 * (bar.ratio - 1):.2f}" == "0.05"


def test_let_go_at_90_degrees_a_swing_takes_18_percent_longer():
    f = clutch_figures(cp.Rig(start_deg=90.0))
    assert f"{100 * (f.free_period_s / f.free_small_s - 1):.0f}" == "18"
    assert f.free_period_s / f.free_small_s == pytest.approx(f.clamped_period_s / f.clamped_small_s, rel=1e-15)


def test_the_engine_refuses_what_no_exhibit_can_be():
    for bad in (
        {"rod_m": 0.05},
        {"rod_kg": -0.1},
        {"disc_kg": 0.0},
        {"radius_m": 1.5},
        {"at_m": 1.2},
        {"shape": "cone"},
        {"start_deg": 91.0},
        {"start_deg": math.nan},
        {"rod_kg": True},
        {"rod_kg": 0.0, "at_m": 0.0},
    ):
        with pytest.raises(ValueError):
            cp.Rig(**bad)  # type: ignore[arg-type]
    s = cp.start(PAGE, False)
    with pytest.raises(ValueError):
        cp.advance(PAGE, s, 0.002)
    with pytest.raises(ValueError):
        cp.advance(PAGE, s, 0.0)
    with pytest.raises(ValueError):
        cp.request(PAGE, s, "later")
    with pytest.raises(ValueError):
        cp.run(PAGE, False, 301.0)
    with pytest.raises(ValueError):
        cp.run(PAGE, False, 2.0, (0.5, 0.2))
    with pytest.raises(ValueError):
        cp.run(PAGE, False, 2.0, (-0.1,))


def test_the_six_checks_hold():
    found = results("clutch")
    assert [r.key for r in found] == ["point", "heavy", "clamped", "wheel", "bottom", "bar"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["bottom"]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("clutch")}
    assert f"{found['point'].expected:.4f}" == "1.4296"
    assert f"{found['heavy'].expected:.4f}" == "1.9957"
    assert f"{found['clamped'].expected:.4f}" == "1.6032"
    assert f"{found['wheel'].expected:.4f}" == "1.2207"
    assert f"{found['bottom'].expected:.3f}" == "18.238"
    assert f"{found['bar'].expected:.3f}" == "1.880" and f"{found['bar'].measured:.3f}" == "1.867"
    assert f"{100 * found['bar'].deviation:.1f}" == "0.7"
