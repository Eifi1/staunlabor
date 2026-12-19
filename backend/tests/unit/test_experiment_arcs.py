"""The jumping water arcs' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's jet
from a head of 1 m at 45° through an 8 mm nozzle, 4.43 m/s and 0.22 L/s,
landing 2.00 m away, twice the head and the farthest any angle reaches, its
top 0.50 m up after 0.32 s of its 0.64 s; at the top 3.13 m/s and 4.76 mm
thick, 1.19 times the nozzle's; pieces of 0.1 s, 44 cm long, 31 cm at the top,
their centre 4.1 mm under the arc and falling as a stone; 30° and 60° landing
alike at 1.73 m; Re 35,300 at the nozzle, 63 in a straw; the thermal ripple
0.45 Å, ln(a/δ₀) 18.3, a ripple's e-fold 0.084 s, whole for 1.54 s, 2.4
flights, 6.82 m straight; ripples 36 mm long, drops 15 mm; whole from a 4.5 mm
nozzle; a 2 mm jet breaking after 0.18 s, 28 % of its flight, into 3.8 mm
drops; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import arcs_figures
from staunlabor.domain.experiments import water_arcs as arcs

pytestmark = pytest.mark.unit

PAGE = arcs.Jet()


def test_the_page_s_jet_lands_two_metres_away_twice_its_head():
    assert PAGE.head_m == 1.0 and PAGE.angle_deg == 45.0 and PAGE.nozzle_m == 0.008 and PAGE.open_s == 0.1
    f = arcs_figures(PAGE)
    assert f"{f.speed_m_s:.2f}" == "4.43" and f"{f.flow_l_s:.2f}" == "0.22"
    assert f"{f.range_m:.2f}" == "2.00" and f.range_m == pytest.approx(2 * PAGE.head_m, rel=1e-14)
    assert f.best_range_m == pytest.approx(f.range_m, rel=1e-14), "45° reaches farthest"
    assert f"{f.apex_m:.2f}" == "0.50" and f"{f.flight_s:.2f}" == "0.64" and f"{f.flight_s / 2:.2f}" == "0.32"
    # The water is back at the nozzle's level where the range says, and highest halfway.
    x, y = arcs.position(PAGE, f.flight_s)
    assert x == pytest.approx(f.range_m, rel=1e-14) and abs(y) < 1e-14
    assert arcs.position(PAGE, f.flight_s / 2)[1] == pytest.approx(f.apex_m, rel=1e-14)


def test_no_angle_reaches_farther_and_complementary_angles_land_alike():
    best = arcs_figures(PAGE).best_range_m
    for angle in range(5, 86):
        assert arcs.range_m(arcs.Jet(angle_deg=float(angle))) <= best * (1 + 1e-14)
    low, high = arcs.Jet(angle_deg=30.0), arcs.Jet(angle_deg=60.0)
    assert f"{arcs.range_m(low):.2f}" == f"{arcs.range_m(high):.2f}" == "1.73"
    assert f"{arcs.apex_m(high):.2f}" == "0.75"
    # The parabola's directrix is the water's surface: no arc rises above the head.
    assert all(arcs.apex_m(arcs.Jet(angle_deg=float(a))) < PAGE.head_m for a in range(5, 86))
    assert f"{arcs.range_m(arcs.Jet(head_m=3.0)):.2f}" == "6.00"


def test_the_jet_is_thickest_and_slowest_at_the_top_its_flow_the_same_all_along():
    f = arcs_figures(PAGE)
    top = f.flight_s / 2
    assert f"{arcs.speed_at(PAGE, top):.2f}" == "3.13"
    assert arcs.speed_at(PAGE, top) == pytest.approx(f.speed_m_s * math.cos(math.radians(45)), rel=1e-14)
    assert f"{f.apex_radius_m * 1000:.2f}" == "4.76" and f"{f.thicker:.2f}" == "1.19"
    for k in range(11):
        age = f.flight_s * k / 10
        flow = math.pi * arcs.radius_at(PAGE, age) ** 2 * arcs.speed_at(PAGE, age)
        assert flow * 1000 == pytest.approx(f.flow_l_s, rel=1e-13)
    # Bernoulli along the jet: v² = v₀² − 2g·y.
    for age in (0.1, 0.3, 0.5):
        y = arcs.position(PAGE, age)[1]
        assert arcs.speed_at(PAGE, age) ** 2 == pytest.approx(f.speed_m_s**2 - 2 * arcs.G * y, rel=1e-13)


def test_a_piece_flies_the_jet_s_arc_its_centre_falling_as_a_stone():
    f = arcs_figures(PAGE)
    assert f"{f.piece_m * 100:.0f}" == "44" and f"{f.piece_apex_m * 100:.0f}" == "31"
    assert f"{f.sag_m * 1000:.1f}" == "4.1"
    # Every parcel of a piece is on the jet's arc: the arc's height at its distance.
    theta = math.radians(PAGE.angle_deg)
    for age in (0.05, 0.2, 0.4, 0.6):
        x, y = arcs.position(PAGE, age)
        arc = math.tan(theta) * x - arcs.G / (2 * f.speed_m_s**2 * math.cos(theta) ** 2) * x * x
        assert y == pytest.approx(arc, abs=1e-14)
    # The centre: under the arc by g·Δt²/24, its acceleration gravity's alone.
    for age in (0.15, 0.37, 0.6):
        x, y = arcs.centre(PAGE, age)
        arc = math.tan(theta) * x - arcs.G / (2 * f.speed_m_s**2 * math.cos(theta) ** 2) * x * x
        assert arc - y == pytest.approx(f.sag_m, rel=1e-9)
    h = 0.05
    ys = [arcs.centre(PAGE, 0.37 + k * h)[1] for k in (-1, 0, 1)]
    xs = [arcs.centre(PAGE, 0.37 + k * h)[0] for k in (-1, 0, 1)]
    assert (ys[0] - 2 * ys[1] + ys[2]) / h**2 == pytest.approx(-arcs.G, rel=1e-9)
    assert abs(xs[0] - 2 * xs[1] + xs[2]) < 1e-12


def test_the_nozzle_runs_at_re_35300_the_straws_at_63():
    f = arcs_figures(PAGE)
    assert f"{f.reynolds:,.0f}" == "35,309" and round(f.reynolds, -2) == 35_300
    assert f.reynolds > arcs.TURBULENT_RE, "in a long pipe this would run turbulent"
    assert f"{f.straw_reynolds:.0f}" == "63" and f.straw_reynolds < arcs.LAMINAR_RE
    # The assumed calming tank, 15 cm across, its straws 5 mm.
    assert arcs.TANK_M == 0.15 and arcs.STRAW_M == 0.005


def test_the_jet_stays_whole_for_1_54_s_two_and_a_half_flights():
    f = arcs_figures(PAGE)
    assert f"{f.ripple_m * 1e10:.2f}" == "0.45" and f"{f.log_factor:.1f}" == "18.3"
    assert f"{f.growth_s:.3f}" == "0.084" and f"{f.breakup_s:.2f}" == "1.54"
    assert f"{f.breakup_s / f.flight_s:.1f}" == "2.4" and f"{f.breakup_m:.2f}" == "6.82"
    assert f.whole and f.breaks_at is None
    assert f"{f.wavelength_m * 1000:.0f}" == "36" and f"{f.drop_m * 1000:.0f}" == "15"
    # A drop holds one wavelength of the jet.
    assert math.pi / 6 * f.drop_m**3 == pytest.approx(math.pi * (PAGE.nozzle_m / 2) ** 2 * f.wavelength_m, rel=1e-13)
    # Kooij et al.'s eq. (7), δ₀ put into eq. (4), gives the same length.
    we, z, d = f.weber, f.ohnesorge, PAGE.nozzle_m
    seven = d * 0.5 * math.log(math.pi**2 * arcs.WATER_N_M * d * d / (math.sqrt(2) * arcs.BOLTZMANN_J_K * arcs.ROOM_K))
    assert seven * math.sqrt(we) * (1 + 3 * z) == pytest.approx(f.breakup_m, rel=1e-13)
    # Whatever the speed: the breakup time is the nozzle's.
    assert arcs_figures(arcs.Jet(head_m=4.0)).breakup_s == f.breakup_s


def test_a_jet_arrives_whole_from_a_4_5_mm_nozzle_up():
    f = arcs_figures(PAGE)
    assert f"{f.whole_from_m * 1000:.1f}" == "4.5"
    assert arcs.breakup_s(f.whole_from_m) >= f.flight_s > arcs.breakup_s(f.whole_from_m * (1 - 1e-12))
    thin = arcs_figures(arcs.Jet(nozzle_m=0.002))
    assert not thin.whole and thin.breaks_at is not None
    assert f"{thin.breakup_s:.2f}" == "0.18" and f"{100 * thin.breakup_s / thin.flight_s:.0f}" == "28"
    assert f"{thin.drop_m * 1000:.1f}" == "3.8"
    assert thin.breaks_at == arcs.position(arcs.Jet(nozzle_m=0.002), thin.breakup_s)
    # Wider nozzles stay whole longer.
    times = [arcs.breakup_s(d / 1000) for d in range(1, 21)]
    assert times == sorted(times)
    # Every nozzle arrives whole from a low head; the widest even from 5 m nearly straight up.
    assert arcs.whole_from_m(arcs.Jet(head_m=0.1, angle_deg=5.0)) == arcs.NOZZLE_LOWEST_M
    longest = arcs.flight_s(arcs.Jet(head_m=5.0, angle_deg=85.0))
    assert f"{longest:.1f}" == "2.0" and f"{arcs.breakup_s(arcs.NOZZLE_HIGHEST_M):.1f}" == "6.4"
    assert arcs.whole_from_m(arcs.Jet(head_m=5.0, angle_deg=85.0)) < arcs.NOZZLE_HIGHEST_M


def test_the_engine_refuses_what_it_cannot_model():
    with pytest.raises(ValueError, match=r"0\.1 to 5 m"):
        arcs.Jet(head_m=0.05)
    with pytest.raises(ValueError, match="5° to 85°"):
        arcs.Jet(angle_deg=90.0)
    with pytest.raises(ValueError, match="1 to 20 mm"):
        arcs.Jet(nozzle_m=0.03)
    with pytest.raises(ValueError, match=r"0\.01 to 2 s"):
        arcs.Jet(open_s=math.nan)
    with pytest.raises(ValueError, match="naught or more"):
        arcs.position(PAGE, -0.1)
    with pytest.raises(ValueError, match="naught or more"):
        arcs.speed_at(PAGE, math.inf)
    with pytest.raises(ValueError, match="not yet all out"):
        arcs.centre(PAGE, 0.05)


def test_the_six_checks_hold():
    found = results("arcs")
    assert [r.key for r in found] == ["range", "thicker", "sag", "wavelength", "breakup", "growth"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, True, True, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("arcs")}
    assert f"{found['range'].expected:.3f}" == "2.000"
    assert f"{found['thicker'].expected:.4f}" == "1.1892"
    assert f"{found['sag'].expected * 1000:.3f}" == "4.086"
    assert f"{found['wavelength'].expected * 1000:.3f}" == "36.057" and found["wavelength"].measured == 0.03608
    assert f"{100 * found['wavelength'].deviation:.2f}" == "0.06"
    assert f"{found['breakup'].expected:.2f}" == "6.82"
    f = arcs_figures(PAGE)
    assert f"{f.ripple_m * 1e10:.3f}" == "0.446" and f"{f.weber:.0f}" == "2151" and f"{f.ohnesorge:.4f}" == "0.0013"
    assert f"{f.log_factor:.2f}" == "18.31" and f"{math.sqrt(f.weber):.2f}" == "46.38"
    assert f"{1 + 3 * f.ohnesorge:.4f}" == "1.0039" and f"{f.speed_m_s:.4f}" == "4.4287"
    fastest_ka = 2 * math.pi * (PAGE.nozzle_m / 2) / found["wavelength"].expected
    assert f"{fastest_ka:.5f}" == "0.69702" and f"{2 * math.pi / fastest_ka:.4f}" == "9.0144"
    assert f"{found['growth'].expected:.4f}" == "0.1205" and f"{found['growth'].measured:.4f}" == "0.1175"
    assert f"{100 * found['growth'].deviation:.1f}" == "2.5"
    assert found["growth"].setting["nozzle_m"] == 0.01
    assert f"{math.sqrt(8):.2f}" == "2.83" and f"{100 * (1 - math.sqrt(8) / 2.91):.1f}" == "2.8"
    assert f"{300 * arcs.ohnesorge(0.01):.1f}" == "0.4"
    assert [found[k].tolerance for k in ("sag", "wavelength", "growth")] == [1e-6, 1e-3, 0.03]
    # The search for the narrowest whole nozzle runs between 1 and 20 mm; Fuller's 500 and 2000.
    assert (arcs.NOZZLE_LOWEST_M, arcs.NOZZLE_HIGHEST_M) == (0.001, 0.02)
    assert (arcs.LAMINAR_RE, arcs.TURBULENT_RE) == (500.0, 2000.0)
    for r in found.values():
        assert r.setting["head_m"] == 1.0 and r.setting["angle_deg"] == 45.0 and r.setting["valve"] == "pieces"
