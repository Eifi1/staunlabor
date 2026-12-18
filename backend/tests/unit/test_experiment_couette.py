"""Vortices in the gap: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the cylinders,
8 and 10 cm across, 30 cm of water at 1.00 mm²/s, η = 0.8 and a gap of 1 cm;
Couette's profile at the walls, as a solution of the Navier–Stokes equations
and 1.00 cm/s halfway across; Rayleigh's line at 0.64 times the inner rate and
the radius of 4.42 cm turned against at the same rate; the onset with the
outer cylinder still, Re₁ = 94.73 or 2.27 turns a minute, rings 1.00 cm tall,
30 of them; 3.91 turns with the outer at 2 along, 3.17 with it at 2 against
and rings 0.87 cm tall; 68.19 and 1.05 turns in the wide gap, against Esser &
Grossmann's 70.25, 412.0 and 160 turns in the narrow gap, its Taylor number
1708.3 and its rings 1.008 gaps tall; the onset the least root over every
wavenumber, the shooting converged, the rings' shape, the line in the plane of
the Reynolds numbers above Rayleigh's; the refusals; and the checks' figures
held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import couette_figures, couette_onset, taylor_couette

pytestmark = pytest.mark.unit

PAGE = taylor_couette.Cylinders()
WIDE = taylor_couette.Cylinders(inner_radius_m=0.025)
NARROW = taylor_couette.Cylinders(inner_radius_m=0.0495)


def test_the_page_s_cylinders_are_8_and_10_cm_across_with_30_cm_of_water_and_a_gap_of_1_cm():
    assert (PAGE.inner_radius_m, PAGE.outer_radius_m, PAGE.height_m) == (0.04, 0.05, 0.3)
    assert f"{taylor_couette.radius_ratio(PAGE):.2f}" == "0.80"
    assert f"{taylor_couette.gap_m(PAGE) * 100:.2f}" == "1.00"
    assert f"{PAGE.viscosity_m2_s * 1e6:.2f}" == "1.00"
    assert (taylor_couette.START_INNER_RPM, taylor_couette.START_OUTER_RPM) == (1.5, 0.0)


def test_couette_s_profile_meets_both_walls_solves_the_equations_and_runs_1_00_cm_s_halfway():
    for inner, outer in ((3.0, 1.5), (0.0, 2.0), (3.0, -3.0), (2.27, 0.0)):
        w1, w2 = inner * taylor_couette.RPM, outer * taylor_couette.RPM
        v1 = taylor_couette.speed_m_s(PAGE, inner, outer, 0.04)
        v2 = taylor_couette.speed_m_s(PAGE, inner, outer, 0.05)
        assert v1 == pytest.approx(w1 * 0.04, abs=1e-15) and v2 == pytest.approx(w2 * 0.05, abs=1e-15)
        # Steady and round the axis: v'' + v'/r − v/r² = 0, by differences.
        h, r = 1e-4, 0.0437
        v = [taylor_couette.speed_m_s(PAGE, inner, outer, r + k * h) for k in (-1, 0, 1)]
        lhs = (v[2] - 2 * v[1] + v[0]) / h**2 + (v[2] - v[0]) / (2 * h) / r - v[1] / r**2
        a, b = taylor_couette.profile(PAGE, inner, outer)
        assert abs(lhs) < 1e-4 * (abs(a) * r + abs(b) / r) / r**2
    assert f"{taylor_couette.speed_m_s(PAGE, 3.0, 1.5, 0.045) * 100:.2f}" == "1.00"


def test_rayleigh_s_line_is_the_outer_at_0_64_times_the_inner_and_against_it_only_the_inside_breaks():
    places = [0.04 + 0.001 * k for k in range(11)]
    assert all(taylor_couette.rayleigh(PAGE, 3.0, 0.0, r) < 0 for r in places)
    assert all(abs(taylor_couette.rayleigh(PAGE, 3.0, 1.92, r)) < 1e-12 for r in places)
    assert all(taylor_couette.rayleigh(PAGE, 3.0, 2.0, r) > 0 for r in places)
    eta = taylor_couette.radius_ratio(PAGE)
    re1, re2 = taylor_couette.reynolds(PAGE, 3.0, 1.92)
    assert re1 == pytest.approx(taylor_couette.rayleigh_bound(eta, re2), rel=1e-14)
    assert f"{eta**2:.2f}" == "0.64"
    # Turned against at the same rate: Φ < 0 inside 4.42 cm only.
    nodal = taylor_couette.nodal_radius_m(PAGE, 3.0, -3.0)
    assert nodal is not None and f"{nodal * 100:.2f}" == "4.42"
    assert (
        taylor_couette.rayleigh(PAGE, 3.0, -3.0, nodal - 1e-4)
        < 0
        < taylor_couette.rayleigh(PAGE, 3.0, -3.0, nodal + 1e-4)
    )
    assert (
        taylor_couette.nodal_radius_m(PAGE, 3.0, 1.0) is None and taylor_couette.nodal_radius_m(PAGE, 0.0, -1.0) is None
    )
    # Rayleigh's verdict by its line: still, along slower, along faster, the inner still.
    assert not taylor_couette.rayleigh_stable(eta, 0.0, 50.0)
    assert taylor_couette.rayleigh_stable(eta, 100.0, 100.0) and not taylor_couette.rayleigh_stable(eta, 70.0, 100.0)
    assert taylor_couette.rayleigh_stable(eta, -300.0, 0.0)


def test_with_the_outer_still_the_rings_set_in_at_94_73_or_2_27_turns_a_minute_each_1_00_cm_tall_30_of_them():
    start = couette_figures(PAGE, 1.5, 0.0)
    assert f"{start.onset_re:.2f}" == "94.73" and f"{start.onset_rpm:.2f}" == "2.27"
    assert f"{start.wavenumber:.3f}" == "3.133"
    assert f"{start.ring_m * 100:.2f}" == "1.00" and round(start.rings_in_height) == 30
    assert f"{start.re_inner:.2f}" == "62.62" and not start.rings and not start.rayleigh_stable
    assert start.speed_ratio == 0.0
    at = couette_figures(PAGE, start.onset_rpm, 0.0)
    assert at.rings and at.re_inner == pytest.approx(at.onset_re, rel=1e-12)
    assert not couette_figures(PAGE, start.onset_rpm * (1 - 1e-8), 0.0).rings


def test_the_outer_cylinder_along_raises_the_onset_against_it_too_with_narrower_rings():
    along = couette_figures(PAGE, 1.5, 2.0)
    against = couette_figures(PAGE, 1.5, -2.0)
    assert f"{along.onset_rpm:.2f}" == "3.91"
    assert f"{against.onset_rpm:.2f}" == "3.17" and f"{against.ring_m * 100:.2f}" == "0.87"
    assert along.onset_rpm > against.onset_rpm > couette_figures(PAGE, 1.5, 0.0).onset_rpm
    # The museum's two cases: the outer turning as fast as the inner, or the inner still.
    same = couette_figures(PAGE, 5.0, 5.0)
    assert same.rayleigh_stable and not same.rings and same.speed_ratio == 1.0
    still = couette_figures(PAGE, 0.0, 5.0)
    assert still.rayleigh_stable and not still.rings and still.speed_ratio is None


def test_a_wide_gap_needs_68_19_a_narrow_one_412_0_and_esser_and_grossmann_give_70_25():
    wide, narrow = couette_figures(WIDE, 0.0, 0.0), couette_figures(NARROW, 0.0, 0.0)
    assert f"{wide.radius_ratio:.2f}" == "0.50" and f"{narrow.radius_ratio:.2f}" == "0.99"
    assert f"{wide.onset_re:.2f}" == "68.19" and f"{wide.onset_rpm:.2f}" == "1.05"
    assert f"{narrow.onset_re:.1f}" == "412.0" and f"{narrow.onset_rpm:.0f}" == "160"
    eg = (1 / 0.1556**2) * 1.5**2 / (2 * 0.5 * math.sqrt(0.5 * 3.5))
    assert f"{eg:.2f}" == "70.25" and f"{eg / wide.onset_re - 1:.0%}" == "3%"
    # Every ring about as tall as the gap, from the wide gap to the narrow.
    for cylinders in (WIDE, PAGE, NARROW):
        f = couette_figures(cylinders, 0.0, 0.0)
        assert 0.99 < f.ring_m / f.gap_m < 1.01


def test_in_the_narrow_gap_the_thin_gap_s_taylor_number_is_1708_3_and_a_ring_1_008_gaps_tall():
    eta = taylor_couette.radius_ratio(NARROW)
    re2 = taylor_couette.reynolds(NARROW, 0.0, 365.0)[1]
    found = couette_onset(eta, re2)
    mu = eta * re2 / found.re_inner
    assert f"{mu:.3f}" == "0.900"
    # The thin gap's Taylor number in gap units: Ω₁ = Re₁/x₁, R₂ = x₂.
    x1, x2 = eta / (1 - eta), 1 / (1 - eta)
    w1 = found.re_inner / x1
    a = w1 * (mu - eta**2) / (1 - eta**2)
    ta = -2 * a * w1 * x2**4 * (1 - eta) ** 4 * (1 + mu)
    assert f"{ta:.1f}" == "1708.3"
    assert f"{found.wavenumber:.3f}" == "3.116" and f"{math.pi / found.wavenumber:.3f}" == "1.008"
    assert f"{math.pi / 3.117:.3f}" == "1.008"


def test_the_onset_is_the_least_root_over_every_wavenumber():
    eta = taylor_couette.radius_ratio(PAGE)
    for re2 in (-300.0, 0.0, 150.0):
        found = couette_onset(eta, re2)
        lo = taylor_couette.rayleigh_bound(eta, re2)
        first = taylor_couette.neutral_det(eta, re2, lo, found.wavenumber)
        for i in range(1, 60):
            re = lo + (found.re_inner - lo) * i / 60
            assert (taylor_couette.neutral_det(eta, re2, re, found.wavenumber) > 0) == (first > 0)
        for k in (1.5, 2.5, 3.0, 4.0, 6.0, 9.0):
            assert taylor_couette.neutral_re(eta, re2, k) >= found.re_inner - 1e-9
        assert taylor_couette.neutral_det(eta, re2, found.re_inner, found.wavenumber) == pytest.approx(0, abs=1e-6)


def test_twice_the_steps_move_the_onset_by_under_a_part_in_a_million(monkeypatch):
    assert taylor_couette.STEPS == 80
    coarse = couette_onset(0.8, 0.0)
    monkeypatch.setattr(taylor_couette, "STEPS", 2 * taylor_couette.STEPS)
    fine = couette_onset(0.8, 0.0)
    assert coarse.re_inner == pytest.approx(fine.re_inner, rel=1e-6)
    assert coarse.wavenumber == pytest.approx(fine.wavenumber, abs=1e-4)


def test_the_rings_shape_vanishes_at_both_walls_and_hugs_the_inner_one_turned_against():
    for re2 in (0.0, -300.0):
        found = couette_onset(0.8, re2)
        shape = taylor_couette.mode(0.8, re2, found)
        assert len(shape) == taylor_couette.STEPS + 1
        assert shape[0] == 0.0 and abs(shape[-1]) < 1e-6 and max(shape) == 1.0
    still = taylor_couette.mode(0.8, 0.0, couette_onset(0.8, 0.0))
    against = taylor_couette.mode(0.8, -300.0, couette_onset(0.8, -300.0))
    # One cell across the gap with the outer still; turned against, the rings
    # crowd to the inside, and a weak cell turning the other way lies outside them.
    assert all(s > -1e-6 for s in still)
    assert against.index(1.0) < still.index(1.0) < 0.6 * taylor_couette.STEPS
    assert f"{min(against):.2f}" == "-0.17"


def test_the_line_in_the_plane_rises_from_the_outer_still_both_ways_above_rayleigh_s():
    eta = 0.8
    outers = (-300.0, -150.0, -50.0, 0.0, 50.0, 150.0, 300.0)
    line = taylor_couette.boundary(eta, outers)
    for re2, found in zip(outers, line, strict=True):
        assert found.re_inner > taylor_couette.rayleigh_bound(eta, re2)
    lows = [found.re_inner for found in line]
    assert lows[3] == min(lows)
    assert lows[3:] == sorted(lows[3:]) and lows[:4] == sorted(lows[:4], reverse=True)


def test_the_engine_refuses_what_no_apparatus_can_be():
    with pytest.raises(ValueError, match="5 mm to 1 m"):
        taylor_couette.Cylinders(outer_radius_m=2.0)
    with pytest.raises(ValueError, match=r"0\.5 to 0\.99 of the outer"):
        taylor_couette.Cylinders(inner_radius_m=0.02)
    with pytest.raises(ValueError, match="1 cm to 2 m"):
        taylor_couette.Cylinders(height_m=3.0)
    with pytest.raises(ValueError, match=r"0\.1 to 1000 mm²/s"):
        taylor_couette.Cylinders(viscosity_m2_s=1.0)
    with pytest.raises(ValueError, match="turns forwards"):
        taylor_couette.reynolds(PAGE, -1.0, 0.0)
    with pytest.raises(ValueError, match="either way"):
        taylor_couette.reynolds(PAGE, 1.0, 20_000.0)
    with pytest.raises(ValueError, match="between the walls"):
        taylor_couette.speed_m_s(PAGE, 1.0, 0.0, 0.06)
    with pytest.raises(ValueError, match="radius ratio"):
        couette_onset(0.3, 0.0)
    with pytest.raises(ValueError, match="outer Reynolds number"):
        couette_onset(0.8, 30_000.0)
    with pytest.raises(ValueError, match="wavenumber"):
        taylor_couette.neutral_det(0.8, 0.0, 90.0, 20.0)


def test_the_six_checks_hold():
    found = results("couette")
    assert [r.key for r in found] == ["profile", "rayleigh", "counter", "wide_gap", "narrow_gap", "ring_height"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("couette")}
    assert f"{found['profile'].expected * 100:.4f}" == "1.0016" and f"{found['profile'].expected:.6f}" == "0.010016"
    a, b = taylor_couette.profile(PAGE, 3.0, 1.5)
    assert f"{a:.5f}" == "-0.12217" and f"{b * 1e4:.4f}" == "6.9813"
    assert f"{0.8 * math.sqrt(2 / 1.64):.5f}" == "0.88345" and f"{1 / 0.1556**2:.3f}" == "41.303"
    assert f"{1707.76 * (1 - 0.00761 * (0.1 / 1.9) ** 2):.2f}" == "1707.72"
    assert found["rayleigh"].expected == 3.0 and found["rayleigh"].setting["outer_rpm"] == 1.92
    assert f"{found['counter'].expected:.4f}" == "4.4173" and found["counter"].unit == "cm"
    assert f"{found['wide_gap'].expected:.2f}" == "70.25" and f"{found['wide_gap'].measured:.2f}" == "68.19"
    assert f"{found['wide_gap'].deviation:.1%}" == "2.9%" and found["wide_gap"].tolerance == 0.082
    assert f"{found['narrow_gap'].expected:.2f}" == "1707.72" and f"{found['narrow_gap'].measured:.1f}" == "1708.3"
    assert f"{found['ring_height'].expected:.4f}" == "0.5039" and f"{found['ring_height'].measured:.4f}" == "0.5040"
    assert found["narrow_gap"].setting == {"inner_radius_m": 0.0495, "outer_rpm": 365.0, "inner": "onset"}
    assert found["profile"].setting == {"inner_radius_m": 0.04, "outer_rpm": 1.5, "inner_rpm": 3.0}
