"""The fire whirl: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import fire_whirl as f

pytestmark = pytest.mark.unit

START = f.Whirl()


def test_the_exhibit_and_its_bounds():
    # A burner 4 cm across, a ring of slats 30 cm across and 90 cm tall, the core 2 cm in radius,
    # the air through the slats at 0.25 m/s, sixteen slats drawn.
    assert (f.BURNER_M, 2 * f.RING_M, f.TOWER_M, f.CORE_M) == (0.04, 0.3, 0.9, 0.02)
    assert f.INFLOW_M_S == 0.25 and f.SLATS == 16
    # The page's start: 55°, 1.5 kW; the slats 0 to 70°, the fire 0.4 to 1.9 kW.
    assert (START.angle_deg, START.power_kw) == (55.0, 1.5)
    assert (f.ANGLE_MAX_DEG, f.POWER_MIN_KW, f.POWER_MAX_KW) == (70.0, 0.4, 1.9)
    # Heskestad's constants, Hartl et al.'s 3.4, their measurements' Γ* 6.6 to 20.3 up to 1.9 kW,
    # and the pool fires' tenfold to thirtyfold growth.
    assert (f.HESKESTAD_Q, f.HESKESTAD_D, f.WHIRL_K) == (0.235, 1.02, 3.4)
    assert (f.FIT_LOW, f.FIT_HIGH, f.FIT_MOST_KW) == (6.6, 20.3, 1.9)
    assert f.POOL_GROWTH == (10, 30)
    assert f.G == 9.80665


def test_the_slats_give_the_circulation():
    # Γ = 2πR·u·tan α: naught for radial slats, 0.34 m²/s at 55°, Γ* 13.4.
    assert f.circulation_m2_s(0.0) == 0.0
    gamma = f.circulation_m2_s(55.0)
    assert gamma == pytest.approx(2 * math.pi * 0.15 * 0.25 * math.tan(math.radians(55.0)), rel=1e-15)
    assert round(gamma, 2) == 0.34 and round(f.circulation_star(gamma), 1) == 13.4
    assert f.circulation_scale_m2_s() == pytest.approx(0.04 * math.sqrt(9.80665 * 0.04), rel=1e-15)
    # The measurements' circulations lie between 35° and 65° of the slats.
    assert round(f.angle_deg(f.FIT_LOW)) == 35 and round(f.angle_deg(f.FIT_HIGH)) == 65
    for angle in (0.0, 12.5, 55.0, 70.0):
        assert f.angle_deg(f.circulation_star(f.circulation_m2_s(angle))) == pytest.approx(angle, abs=1e-12)
    assert f.in_fit(gamma) and not f.in_fit(f.circulation_m2_s(30.0)) and not f.in_fit(f.circulation_m2_s(70.0))
    # The swirl grows with the angle.
    swirls = [f.circulation_m2_s(a) for a in range(71)]
    assert all(a < b for a, b in itertools.pairwise(swirls))


def test_the_air_keeps_its_angular_momentum_and_spirals_in():
    gamma = f.circulation_m2_s(55.0)
    # At the slats 0.36 m/s of swirl; 7.5 times closer in, at the core's edge, 2.68 m/s.
    at_slats = f.INFLOW_M_S * math.tan(math.radians(55.0))
    assert round(at_slats, 2) == 0.36 and f.swirl_m_s(gamma, f.RING_M) == pytest.approx(at_slats, rel=1e-14)
    assert f.RING_M / f.CORE_M == 7.5
    core = f.swirl_m_s(gamma, f.CORE_M)
    assert round(core, 2) == 2.68 and core == pytest.approx(7.5 * at_slats, rel=1e-14)
    # r·v is Γ/2π outside the core; inside, the core turns as a solid body.
    for r in (0.03, 0.08, 0.15):
        assert r * f.swirl_m_s(gamma, r) == pytest.approx(gamma / (2 * math.pi), rel=1e-14)
    assert f.swirl_m_s(gamma, 0.0) == 0.0
    assert f.swirl_m_s(gamma, 0.01) == pytest.approx(core / 2, rel=1e-14)
    # The fastest swirl is at the core's edge.
    assert max(f.swirl_m_s(gamma, r / 1000) for r in range(151)) == pytest.approx(core, rel=1e-14)
    # A logarithmic spiral: at 55° the air turns 165° from the slats to the core; radial slats, none.
    assert round(math.degrees(f.inflow_turn_rad(55.0, f.CORE_M))) == 165
    assert f.inflow_turn_rad(0.0, 0.01) == 0.0 and f.inflow_turn_rad(55.0, f.RING_M) == 0.0


def test_rayleigh_s_criterion_and_the_pull():
    gamma = f.circulation_m2_s(55.0)
    omega = gamma / (2 * math.pi * f.CORE_M**2)
    # In the core Φ = 4Ω², Ω = 134 1/s, Φ = 7.17·10⁴ 1/s²; outside naught.
    assert round(omega) == 134
    assert f.rayleigh_s2(gamma, 0.01) == pytest.approx(4 * omega**2, rel=1e-14)
    assert round(f.rayleigh_s2(gamma, 0.01) / 1e4, 2) == 7.17
    assert f.rayleigh_s2(gamma, 0.03) == 0.0 and f.rayleigh_s2(gamma, 0.15) == 0.0
    # r·v rises outwards in the core and stays outside it: Φ by differences agrees.
    for r in (0.005, 0.015, 0.05):
        h = 1e-6

        def square(x: float) -> float:
            return (x * f.swirl_m_s(gamma, x)) ** 2

        by_difference = (square(r + h) - square(r - h)) / (2 * h) / r**3
        assert by_difference == pytest.approx(f.rayleigh_s2(gamma, r), rel=1e-6, abs=1e-6)
    # The pull at the core's edge: 37 times gravity at 55°.
    assert round(f.core_pull_g(gamma)) == 37
    assert f.core_pull_g(gamma) == pytest.approx(f.swirl_m_s(gamma, 0.02) ** 2 / 0.02 / 9.80665, rel=1e-14)


def test_the_heights_the_page_states():
    # Heskestad: 24 cm at 1.5 kW on the burner of 4 cm; 12 cm at 0.4 kW, 26 cm at 1.9 kW.
    assert f.plain_height_m(1.5) == pytest.approx(0.235 * 1.5**0.4 - 1.02 * 0.04, rel=1e-15)
    assert round(100 * f.plain_height_m(1.5)) == 24
    assert round(100 * f.plain_height_m(0.4)) == 12 and round(100 * f.plain_height_m(1.9)) == 26
    # The NRC's worked example: 250 kW on 0.28 m², the circle 0.597 m across, 1.53 m.
    nrc_d = math.sqrt(4 * 0.28 / math.pi)
    assert round(nrc_d, 3) == 0.597 and round(f.plain_height_m(250.0, nrc_d), 2) == 1.53
    assert round(f.plain_height_m(250.0, nrc_d), 4) == 1.5301
    # The whirl at 55°: 50 cm, 0.498 m, 2.12 times the plain flame.
    figures = f.figures(START)
    assert (
        figures.flame_m == figures.law_m and round(figures.flame_m, 3) == 0.498 and round(100 * figures.flame_m) == 50
    )
    assert round(figures.ratio, 2) == 2.12 and round(figures.ratio, 1) == 2.1
    # Four times the circulation, twice as tall; the fire's power changes nothing of the whirl.
    assert f.whirl_law_m(4 * 0.1) == pytest.approx(2 * f.whirl_law_m(0.1), rel=1e-14)
    assert {f.flame_height_m(f.Whirl(55.0, q)) for q in (0.4, 1.0, 1.9)} == {figures.flame_m}


def test_a_weak_swirl_leaves_the_plain_flame():
    # At 1.5 kW the whirl's law outgrows the plain flame between 17° and 18°.
    weak, strong = f.Whirl(17.0, 1.5), f.Whirl(18.0, 1.5)
    assert f.whirl_law_m(f.circulation_m2_s(17.0)) < f.plain_height_m(1.5) < f.whirl_law_m(f.circulation_m2_s(18.0))
    assert f.flame_height_m(weak) == f.plain_height_m(1.5) and f.figures(weak).ratio == 1.0
    assert f.flame_height_m(strong) > f.plain_height_m(1.5)
    assert f.flame_height_m(f.Whirl(0.0, 0.4)) == f.plain_height_m(0.4)
    # Never lower than the plain flame, and growing with the angle.
    heights = [f.flame_height_m(f.Whirl(a, 1.0)) for a in range(71)]
    assert min(heights) == f.plain_height_m(1.0)
    assert all(a <= b for a, b in itertools.pairwise(heights))


def test_the_figures_hold_together():
    whirl = f.Whirl(angle_deg=62.0, power_kw=0.8)
    figures = f.figures(whirl)
    gamma = f.circulation_m2_s(62.0)
    assert figures.circulation_m2_s == gamma and figures.circulation_star == f.circulation_star(gamma)
    assert figures.in_fit == f.in_fit(gamma) and figures.plain_m == f.plain_height_m(0.8)
    assert figures.law_m == f.whirl_law_m(gamma) and figures.flame_m == f.flame_height_m(whirl)
    assert figures.ratio == figures.flame_m / figures.plain_m
    assert figures.core_swirl_m_s == f.swirl_m_s(gamma, f.CORE_M) and figures.core_pull_g == f.core_pull_g(gamma)


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    for bad in ({"angle_deg": -1.0}, {"angle_deg": 71.0}, {"power_kw": 0.3}, {"power_kw": 2.0}):
        with pytest.raises(ValueError):
            f.Whirl(**bad)
    with pytest.raises(ValueError, match="0 to 70°"):
        f.circulation_m2_s(80.0)
    with pytest.raises(ValueError, match="wider than naught"):
        f.circulation_scale_m2_s(0.0)
    with pytest.raises(ValueError, match="naught or more"):
        f.angle_deg(-1.0)
    with pytest.raises(ValueError, match="more than naught"):
        f.plain_height_m(0.0)
    with pytest.raises(ValueError, match="too wide"):
        f.plain_height_m(0.01, 1.0)
    with pytest.raises(ValueError, match="naught or more"):
        f.whirl_law_m(-0.1)
    with pytest.raises(ValueError, match="naught or more"):
        f.swirl_m_s(0.3, -0.01)
    with pytest.raises(ValueError, match="more than naught"):
        f.rayleigh_s2(0.3, 0.0)
    with pytest.raises(ValueError, match="inside the ring"):
        f.inflow_turn_rad(55.0, 0.2)
    with pytest.raises(ValueError, match="0 to 70°"):
        f.inflow_turn_rad(75.0, 0.1)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("tornado")
    assert [r.key for r in results] == ["heskestad", "rankine", "hartl", "rayleigh", "ratio"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The words of the cases: the NRC's 1.53 m, the page's 1.5301 m.
    assert round(by_key["heskestad"].measured, 4) == 1.5301 and by_key["heskestad"].setting == {}
    # 2.68 m/s at the core's edge, 7.5 times the slats' 0.36 m/s.
    assert round(by_key["rankine"].measured, 2) == 2.68 and by_key["rankine"].deviation < 1e-12
    # 0.498 m against the two fits' 0.494 m, 0.95 % apart; 1.5 % allowed.
    assert round(by_key["hartl"].measured, 3) == 0.498 and round(by_key["hartl"].expected, 3) == 0.494
    assert round(100 * by_key["hartl"].deviation, 2) == 0.95 and by_key["hartl"].tolerance == 0.015
    # Φ = 7.17·10⁴ 1/s² halfway into the core, by differences as by 4Ω².
    assert round(by_key["rayleigh"].expected / 1e4, 2) == 7.17
    # 0.498 m against 0.236 m: 2.12 times.
    assert round(by_key["ratio"].measured, 2) == 2.12 and round(f.plain_height_m(1.5), 3) == 0.236
    assert by_key["ratio"].derived
