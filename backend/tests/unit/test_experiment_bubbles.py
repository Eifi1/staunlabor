"""Bubbles in thick oil: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
KF-96-1,000cs, 970 kg/m³ and 0.97 Pa·s; a 4 mm bubble at 13.1 mm/s and a 6 mm
one at 29.4 mm/s, 2.25 times as fast; a rigid 4 mm sphere at 8.7 mm/s, two
thirds; the air's 1.18 kg/m³ and 18.4 µPa·s, its viscosity over fifty
thousand times smaller than the oil's; the first 130.6 mm up as the second
leaves, 125.6 mm between them, closed at 16.3 mm/s in 7.7 s, 17.7 s after the
first set off, 22.7 cm up, one bubble of 6.5 mm on at 34.9 mm/s, at the surface
after 39.8 s where the first alone took 76.6 s; equal bubbles 126.6 mm apart
from start to top; Re 0.05 and 0.18, We 0.24, 3.7 % wider than tall and 3.8 %
slower with inertia, 28.3 mm/s; τ 0.67 and 1.5 ms, 95 % after 3τ; ten times
the viscosity ten times slower, a 1 mm bubble 34 hours through 100,000 mm²/s;
on the page's sliders Re under 0.2; the refusals; and the checks' figures held
to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bubbles_figures, slow_bubbles

pytestmark = pytest.mark.unit

PAGE = slow_bubbles.Bubbles()
NU = 1000.0


def test_the_page_s_bubbles_are_4_and_6_mm_in_kf96_1000():
    assert PAGE.viscosity_mm2_s == 1000.0 and PAGE.first_m == 0.004 and PAGE.second_m == 0.006
    assert PAGE.delay_s == 10.0 and PAGE.surface == "mobile" and slow_bubbles.COLUMN_M == 1.0
    f = bubbles_figures(PAGE)
    assert f.density_kg_m3 == 970.0 and f"{f.dynamic_pa_s:.2f}" == "0.97"
    # The catalogue's "between 20-21 mN/m", taken at its top.
    assert slow_bubbles.SURFACE_N_M == 0.021
    assert f"{1000 * f.first_m_s:.1f}" == "13.1" and f"{1000 * f.second_m_s:.1f}" == "29.4"
    assert f.ratio == pytest.approx(2.25, rel=1e-12)
    assert f"{f.ratio:.2f}" == "2.25"


def test_the_speed_grows_with_the_square_of_the_size_and_falls_with_the_viscosity():
    u = slow_bubbles.speed_m_s
    for surface in slow_bubbles.SURFACES:
        assert u(NU, 0.004, surface) / u(NU, 0.002, surface) == pytest.approx(4.0, rel=1e-12)
    # Ten times as viscous, ten times as slow (the density changes only the air's share).
    assert u(NU, 0.004, "mobile") / u(10 * NU, 0.004, "mobile") == pytest.approx(10.0, rel=1e-4)
    # A 1 mm bubble through the metre of the thickest oil on the page's slider.
    hours = slow_bubbles.COLUMN_M / u(100_000.0, 0.001, "mobile") / 3600
    assert f"{hours:.0f}" == "34"


def test_a_clean_bubble_rises_half_as_fast_again_as_a_rigid_sphere():
    clean = slow_bubbles.speed_m_s(NU, 0.004, "mobile")
    rigid = bubbles_figures(slow_bubbles.Bubbles(surface="rigid")).first_m_s
    assert f"{1000 * rigid:.1f}" == "8.7"
    assert clean / rigid == pytest.approx(1.5, rel=1e-4)
    # Buoyancy over the drag a unit of speed, 4πμR for the clean bubble, 6πμR for the rigid one.
    r = 0.002
    lift = (970.0 - slow_bubbles.AIR_KG_M3) * slow_bubbles.G * 4 / 3 * math.pi * r**3
    for surface, speed, k in (("mobile", clean, 4), ("rigid", rigid, 6)):
        drag = slow_bubbles.drag_n_s_m(NU, 0.004, surface)
        assert lift / drag == pytest.approx(speed, rel=1e-12)
        assert drag == pytest.approx(k * math.pi * 0.97 * r, rel=1e-4)
    # Without the air at all: g·R²/(3ν).
    assert clean == pytest.approx(slow_bubbles.G * r * r / (3 * NU * 1e-6), rel=2e-3)


def test_the_air_inside_is_1_18_kg_m3_and_18_4_micro_pascal_seconds():
    assert f"{slow_bubbles.AIR_KG_M3:.2f}" == "1.18"
    assert f"{1e6 * slow_bubbles.AIR_PA_S:.1f}" == "18.4"
    assert slow_bubbles.dynamic_pa_s(NU) / slow_bubbles.AIR_PA_S > 50_000
    # The air's weight takes 0.12 % off the oil's push.
    assert f"{100 * slow_bubbles.AIR_KG_M3 / 970.0:.2f}" == "0.12"


def test_the_oil_s_density_is_the_sheet_s_grade_at_or_below():
    rho = slow_bubbles.density_kg_m3
    assert [rho(v) for v in (100.0, 199.0, 200.0, 1000.0, 4999.0, 5000.0, 10_000.0)] == [
        965.0,
        965.0,
        970.0,
        970.0,
        970.0,
        975.0,
        975.0,
    ]
    assert [rho(v) for v in (30_000.0, 100_000.0, 500_000.0, 1_000_000.0)] == [976.0, 977.0, 978.0, 978.0]
    # Given the kinematic viscosity, the density moves the speed by its air's share only.
    light = 2 / 3 * 0.002**2 * slow_bubbles.G * (965.0 - slow_bubbles.AIR_KG_M3) / (965.0 * NU * 1e-6)
    heavy = 2 / 3 * 0.002**2 * slow_bubbles.G * (978.0 - slow_bubbles.AIR_KG_M3) / (978.0 * NU * 1e-6)
    assert abs(heavy / light - 1) < 2e-5


def test_the_second_touches_the_first_after_17_7_s_22_7_cm_up_and_they_rise_on_as_one():
    f = bubbles_figures(PAGE)
    assert f"{1000 * f.first_m_s * PAGE.delay_s:.1f}" == "130.6"
    assert f"{1000 * f.gap_m:.1f}" == "125.6"
    assert f"{1000 * (f.second_m_s - f.first_m_s):.1f}" == "16.3"
    assert f.catch_s is not None and f.catch_m is not None
    assert f"{f.catch_s:.1f}" == "17.7" and f"{f.catch_s - PAGE.delay_s:.1f}" == "7.7"
    assert f"{100 * f.catch_m:.1f}" == "22.7"
    assert f"{1000 * f.merged_m:.1f}" == "6.5" and f"{1000 * f.merged_m_s:.1f}" == "34.9"
    assert f.merged_m**3 == pytest.approx(PAGE.first_m**3 + PAGE.second_m**3, rel=1e-12)
    assert f"{f.end_s:.1f}" == "39.8" and f"{f.first_top_s:.1f}" == "76.6"
    assert f.gap_top_m is None
    # At the touch the centres are the sum of the radii apart; the merged bubble starts at their volumes' centre.
    z1, z2 = f.first_m_s * f.catch_s, f.second_m_s * (f.catch_s - PAGE.delay_s)
    assert z1 - z2 == pytest.approx((PAGE.first_m + PAGE.second_m) / 2, rel=1e-9)
    assert f.catch_m == pytest.approx((4**3 * z1 + 6**3 * z2) / (4**3 + 6**3), rel=1e-12)


def test_the_moments_follow_both_bubbles_up_and_the_merged_one_to_the_surface():
    f = bubbles_figures(PAGE)
    at = slow_bubbles.moment
    start = at(PAGE, 0.0)
    assert start.first_m == 0.0 and start.second_m is None and start.merged_m is None
    before = at(PAGE, 15.0)
    assert before.first_m == pytest.approx(15 * f.first_m_s) and before.second_m == pytest.approx(5 * f.second_m_s)
    assert before.merged_m is None
    assert f.catch_s is not None and f.catch_m is not None
    after = at(PAGE, f.catch_s + 1)
    assert after.first_m is None and after.second_m is None
    assert after.merged_m == pytest.approx(f.catch_m + f.merged_m_s, rel=1e-12)
    gone = at(PAGE, f.end_s + 0.01)
    assert gone == slow_bubbles.Moment(first_m=None, second_m=None, merged_m=None)
    # Without a catch each reaches the surface on its own and is gone there.
    small = slow_bubbles.Bubbles(second_m=0.002)
    g = bubbles_figures(small)
    assert at(small, g.first_top_s + 0.01).first_m is None
    assert at(small, g.first_top_s - 0.01).first_m == pytest.approx(slow_bubbles.COLUMN_M, abs=1e-3)


def test_equal_bubbles_keep_their_distance_126_6_mm_from_start_to_top():
    twins = slow_bubbles.Bubbles(second_m=0.004)
    f = bubbles_figures(twins)
    assert f.catch_s is None and f.catch_m is None and f.ratio == 1.0
    assert f.gap_top_m == pytest.approx(f.gap_m, rel=1e-12)
    assert f"{1000 * f.gap_top_m:.1f}" == "126.6"
    for t in (10.0, 30.0, 60.0):
        m = slow_bubbles.moment(twins, t)
        assert m.first_m is not None and m.second_m is not None
        assert m.first_m - m.second_m == pytest.approx(f.first_m_s * twins.delay_s, rel=1e-12)


def test_a_smaller_second_falls_behind_a_late_one_misses_and_a_touching_one_merges_at_once():
    smaller = bubbles_figures(slow_bubbles.Bubbles(second_m=0.002))
    assert smaller.catch_s is None and smaller.gap_top_m is not None and smaller.gap_top_m > smaller.gap_m
    # Faster, but the first reaches the surface before the gap closes.
    late = slow_bubbles.Bubbles(delay_s=60.0)
    f = bubbles_figures(late)
    assert f.second_m_s > f.first_m_s and f.catch_s is None and f.gap_top_m is not None and f.gap_top_m > 0
    assert f.end_s == pytest.approx(max(f.first_top_s, f.second_top_s), rel=1e-12)
    # Released together, the two touch at the nozzle: one bubble at once.
    together = bubbles_figures(slow_bubbles.Bubbles(delay_s=0.0))
    assert together.gap_m < 0 and together.catch_s == 0.0 and together.catch_m == 0.0


def test_a_little_inertia_flattens_the_6_mm_bubble_3_7_percent_and_slows_it_3_8_percent():
    f = bubbles_figures(PAGE)
    assert f"{f.first_re:.2f}" == "0.05" and f"{f.second_re:.2f}" == "0.18"
    we = slow_bubbles.weber(NU, PAGE.second_m, f.second_m_s)
    assert f"{we:.2f}" == "0.24"
    assert f.second_aspect is not None and f.second_inertia_m_s is not None
    assert f"{100 * (f.second_aspect - 1):.1f}" == "3.7"
    assert f"{100 * (1 - f.second_inertia_m_s / f.second_m_s):.1f}" == "3.8"
    assert f"{1000 * f.second_inertia_m_s:.1f}" == "28.3"
    # The slower speed balances the drag 4πμRu·(1 + Re/8 + We/12) against the same buoyancy.
    u, d = f.second_inertia_m_s, PAGE.second_m
    grown = 1 + slow_bubbles.reynolds(NU, d, u) / 8 + slow_bubbles.weber(NU, d, u) / 12
    assert u * grown == pytest.approx(f.second_m_s, rel=1e-12)
    # The 6 mm bubble's Re lies within Steinberger et al.'s 0.060 to 0.216.
    assert 0.060 < f.second_re < 0.216
    # A rigid surface: no flattening, no Taylor–Acrivos speed.
    rigid = bubbles_figures(slow_bubbles.Bubbles(surface="rigid"))
    assert rigid.first_aspect is None and rigid.second_inertia_m_s is None


def test_on_the_page_s_sliders_the_reynolds_number_stays_under_0_2():
    worst = slow_bubbles.speed_m_s(NU, 0.006, "mobile")
    assert slow_bubbles.reynolds(NU, 0.006, worst) < 0.2
    assert slow_bubbles.weber(NU, 0.006, worst) < 0.25 and slow_bubbles.aspect(NU, 0.006, worst) < 1.04
    for nu in (1000.0, 3000.0, 10_000.0, 100_000.0):
        for d in (0.001, 0.003, 0.006):
            assert slow_bubbles.reynolds(nu, d, slow_bubbles.speed_m_s(nu, d, "mobile")) < 0.2


def test_a_bubble_gets_going_in_0_67_ms_95_percent_after_three_times_that():
    f = bubbles_figures(PAGE)
    assert f"{1000 * f.first_tau_s:.2f}" == "0.67" and f"{1000 * f.second_tau_s:.1f}" == "1.5"
    assert f"{3000 * f.first_tau_s:.1f}" == "2.0"
    assert f.first_tau_s == pytest.approx(0.004**2 / (24 * NU * 1e-6), rel=3e-3)
    assert f"{100 * slow_bubbles.NEARLY:.0f}" == "95" and f"{100 * (1 - math.exp(-1)):.0f}" == "63"
    # du/dt = (u∞ − u)/τ from rest, stepped by Euler's method in a thousand steps a τ: 1 − 1/e after τ.
    tau, top = f.first_tau_s, f.first_m_s
    u, dt = 0.0, f.first_tau_s / 1000
    for _ in range(1000):
        u += dt * (top - u) / tau
    assert u / top == pytest.approx(1 - math.exp(-1), rel=1e-3)


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="100 to 1,000,000"):
        slow_bubbles.Bubbles(viscosity_mm2_s=50.0)
    with pytest.raises(ValueError, match=r"0\.2 to 10 mm"):
        slow_bubbles.Bubbles(first_m=0.02)
    with pytest.raises(ValueError, match=r"0\.2 to 10 mm"):
        slow_bubbles.Bubbles(second_m=math.nan)
    with pytest.raises(ValueError, match="600 s"):
        slow_bubbles.Bubbles(delay_s=-1.0)
    with pytest.raises(ValueError, match="mobile or rigid"):
        slow_bubbles.Bubbles(surface="soapy")
    with pytest.raises(ValueError, match="mobile or rigid"):
        slow_bubbles.speed_m_s(NU, 0.004, "soapy")
    with pytest.raises(ValueError, match="100 to 1,000,000"):
        slow_bubbles.density_kg_m3(math.inf)
    with pytest.raises(ValueError, match="positive length"):
        slow_bubbles.speed_m_s(NU, 0.0, "mobile")
    # Two of the largest merge into one beyond a single bubble's bound, and it still rises.
    largest = slow_bubbles.Bubbles(first_m=0.01, second_m=0.01, delay_s=0.0)
    assert bubbles_figures(largest).merged_m == pytest.approx(0.01 * 2 ** (1 / 3), rel=1e-12)
    with pytest.raises(ValueError, match="naught or more seconds"):
        slow_bubbles.moment(PAGE, -1.0)


def test_the_six_checks_hold():
    found = results("bubbles")
    assert [r.key for r in found] == ["hadamard", "stokes", "relaxation", "acrivos", "catch", "equal"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("bubbles")}
    assert f"{1000 * found['hadamard'].expected:.2f}" == "13.06"
    assert f"{1000 * found['stokes'].expected:.2f}" == "8.71"
    assert f"{1000 * found['relaxation'].expected:.3f}" == "0.667"
    assert f"{100 * found['relaxation'].deviation:.2f}" == "0.24"
    assert f"{1000 * found['acrivos'].expected:.2f}" == "28.26"
    assert f"{1000 * slow_bubbles.speed_m_s(NU, 0.006, 'mobile'):.2f}" == "29.38"
    u = found["acrivos"].expected
    assert (
        f"{slow_bubbles.reynolds(NU, 0.006, u):.2f}" == "0.17" and f"{slow_bubbles.weber(NU, 0.006, u):.2f}" == "0.22"
    )
    assert f"{found['catch'].expected:.2f}" == "17.69" and f"{found['catch'].expected - 10:.2f}" == "7.69"
    assert f"{1000 * found['equal'].expected:.1f}" == "126.6"
    assert found["stokes"].setting["surface"] == "rigid" and found["equal"].setting["second_m"] == 0.004
    for r in found.values():
        assert r.setting["viscosity_mm2_s"] == 1000.0 and r.setting["delay_s"] == 10.0
