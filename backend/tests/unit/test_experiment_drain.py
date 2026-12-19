"""The bathtub vortex's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
vessel, 15 cm to the wall, 50 cm of water, a drain of 2 cm, 4 litres a minute
and 5 cm/s along the wall; Γ = 0.047 m²/s and the line vortex's 0.75 m/s a
centimetre out; 0.21 m/s through the drain, a = 0.21 a second; ν_t = 3.8·10⁻⁶
m²/s, nearly four times the water's own; a core of 6.0 mm, the fastest water
0.80 m/s at 1.121 core radii, 33 turns a second; a funnel 11.0 cm deep, 22.0 cm
at twice the outflow with a core √2 thinner and water √2 faster, 5.5 cm at
half; the drain reached at 18.2 litres a minute, at most 59 in free fall; twice
the swirl 2.3 times as deep; no funnel without a swirl; the bucket's 0.13 mm,
the funnel over 800 times as deep; Lautrup's 2.8 cm; Clemens and Duinmeijer's
tank, 36.5 cm at 2.5 m³/h and more than its 0.90 m at 4.3 m³/h; the surface's
slope summed by hand, the line vortex far out, the angular momentum kept; E₁ and
the tail against their integrals; the refusals; and the checks' figures held to
their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bathtub, drain_figures

pytestmark = pytest.mark.unit

PAGE = bathtub.Drain()
F = drain_figures(PAGE)


def _sum(f, start: float, stop: float, n: int = 40000) -> float:
    """A midpoint sum in ``ln r``: the test's own, not the engine's closed form."""
    u0, u1 = math.log(start), math.log(stop)
    h = (u1 - u0) / n
    return h * sum(f(math.exp(u0 + (j + 0.5) * h)) * math.exp(u0 + (j + 0.5) * h) for j in range(n))


def test_the_page_s_vessel_drains_4_litres_a_minute_turning_at_5_cm_s_along_the_wall():
    assert (PAGE.outflow_l_min, PAGE.swirl_m_s, PAGE.drain_m, PAGE.depth_m) == (4.0, 0.05, 0.02, 0.5)
    assert bathtub.VESSEL_M == 0.15
    assert f"{F.circulation_m2_s:.3f}" == "0.047"
    assert f"{F.drain_speed_m_s:.2f}" == "0.21" and f"{F.strain_s:.2f}" == "0.21"
    # The water's own viscosity and Odgaard's eddy viscosity: nearly four times as much.
    assert f"{bathtub.NU:.3g}" == "1e-06" and f"{F.eddy_m2_s * 1e6:.1f}" == "3.8"
    assert 3.5 < F.eddy_m2_s / bathtub.NU < 4


def test_the_funnel_is_11_cm_deep_its_core_6_mm_turning_33_times_a_second():
    assert f"{100 * F.funnel_m:.1f}" == "11.0"
    assert f"{1000 * F.core_m:.1f}" == "6.0"
    assert f"{1000 * F.fastest_r_m:.1f}" == "6.7"
    assert f"{F.fastest_m_s:.2f}" == "0.80"
    assert f"{F.spin_hz:.0f}" == "33"
    assert not F.reaches_drain
    assert f"{F.critical_l_min:.1f}" == "18.2"
    assert f"{100 * F.funnel_m / PAGE.depth_m:.0f}" == "22"


def test_twice_the_outflow_makes_the_funnel_twice_as_deep_its_core_root_two_thinner():
    double = drain_figures(bathtub.Drain(outflow_l_min=8.0))
    half = drain_figures(bathtub.Drain(outflow_l_min=2.0))
    assert f"{100 * double.funnel_m:.1f}" == "22.0" and f"{100 * half.funnel_m:.1f}" == "5.5"
    assert double.funnel_m == pytest.approx(2 * F.funnel_m, rel=1e-12)
    assert half.funnel_m == pytest.approx(F.funnel_m / 2, rel=1e-12)
    assert F.core_m / double.core_m == pytest.approx(math.sqrt(2), rel=1e-12)
    assert double.fastest_m_s / F.fastest_m_s == pytest.approx(math.sqrt(2), rel=1e-12)
    assert f"{1000 * double.core_m:.1f}" == "4.2" and f"{double.fastest_m_s:.2f}" == "1.13"
    # The outflow at which the funnel reaches the floor is the swirl's alone.
    assert double.critical_l_min == pytest.approx(F.critical_l_min, rel=1e-12)
    at = drain_figures(bathtub.Drain(outflow_l_min=F.critical_l_min))
    assert at.funnel_m == pytest.approx(PAGE.depth_m, rel=1e-12)
    assert drain_figures(bathtub.Drain(outflow_l_min=20.0)).reaches_drain


def test_twice_the_swirl_makes_it_2_3_times_as_deep_not_four():
    twice = drain_figures(bathtub.Drain(swirl_m_s=0.10))
    assert f"{twice.funnel_m / F.funnel_m:.1f}" == "2.3"
    # Without the eddy viscosity it would be four times: ν_t grows with Γ.
    assert twice.funnel_m / F.funnel_m == pytest.approx(4 * F.eddy_m2_s / twice.eddy_m2_s, rel=1e-12)


def test_without_a_swirl_no_outflow_makes_a_funnel():
    still = drain_figures(bathtub.Drain(swirl_m_s=0.0, outflow_l_min=50.0))
    assert still.funnel_m == 0.0 and still.critical_l_min is None and not still.reaches_drain
    assert still.fastest_m_s == 0.0 and still.spin_hz == 0.0 and still.bucket_m == 0.0
    assert bathtub.speed_m_s(bathtub.Drain(swirl_m_s=0.0), 0.01) == 0.0


def test_the_depth_is_the_surface_s_slope_summed_from_the_axis_out():
    gamma, c = F.circulation_m2_s, F.core_m

    def slope(r: float) -> float:
        v = bathtub.speed_m_s(PAGE, r)
        return v * v / (bathtub.G * r)

    by_hand = _sum(slope, 1e-7, 10.0) + (gamma / (2 * math.pi)) ** 2 / (2 * bathtub.G * 10.0**2)
    assert F.funnel_m == pytest.approx(by_hand, rel=1e-8)
    assert bathtub.dip_m(PAGE, 0.0) == pytest.approx(F.funnel_m, rel=1e-15)
    # ln 2·Γ²/(4π²·g·c²), Lautrup's k.
    assert F.funnel_m == pytest.approx(math.log(2) * gamma**2 / (4 * math.pi**2 * bathtub.G * c**2), rel=1e-14)
    assert f"{math.log(2):.3f}" == "0.693"
    for r in (0.002, 0.005, 0.01, 0.02):
        assert bathtub.dip_m(PAGE, r) == pytest.approx(
            _sum(slope, r, 10.0) + by_hand - _sum(slope, 1e-7, 10.0), rel=1e-7
        )
    # The surface rises all the way out.
    dips = [bathtub.dip_m(PAGE, 0.001 * k) for k in range(151)]
    assert all(a > b for a, b in itertools.pairwise(dips))
    # A centimetre out it lies 2.8 cm low; far out, the line vortex's Γ²/(8π²·g·r²).
    assert f"{100 * bathtub.dip_m(PAGE, 0.01):.1f}" == "2.8"
    for r in (0.05, 0.1, 0.15):
        assert bathtub.dip_m(PAGE, r) == pytest.approx(gamma**2 / (8 * math.pi**2 * bathtub.G * r**2), rel=1e-12)
    assert f"{1000 * bathtub.dip_m(PAGE, 0.05):.2f}" == "1.15"


def test_e1_and_the_tail_against_their_integrals():
    # E₁(1) = 0.219383934…, E₁(0.5) = 0.559773594…, E₁(5) = 0.001148295… (Abramowitz and Stegun, table 5.1).
    assert bathtub.e1(1.0) == pytest.approx(0.21938393439552, rel=1e-13)
    assert bathtub.e1(0.5) == pytest.approx(0.55977359477616, rel=1e-13)
    assert bathtub.e1(5.0) == pytest.approx(0.0011482955912753, rel=1e-12)
    for x in (1e-6, 0.01, 0.3, 0.999, 1.001, 2.5, 8.0, 40.0):
        integrand = lambda t: math.expm1(-t) ** 2 / t**2  # noqa: E731
        assert bathtub.tail(x) == pytest.approx(_sum(integrand, x, 1e5) + 1e-5, rel=1e-8), x
    assert bathtub.tail(0.0) == 2 * math.log(2)
    assert bathtub.tail(1e-12) == pytest.approx(2 * math.log(2), rel=1e-11)


def test_the_fastest_water_lies_1_121_core_radii_out():
    x = bathtub.FASTEST**2
    assert 1 + 2 * x == pytest.approx(math.exp(x), rel=1e-15)
    assert f"{bathtub.FASTEST:.3f}" == "1.121"
    v = bathtub.speed_m_s(PAGE, F.fastest_r_m)
    assert v == F.fastest_m_s
    assert bathtub.speed_m_s(PAGE, 0.99 * F.fastest_r_m) < v > bathtub.speed_m_s(PAGE, 1.01 * F.fastest_r_m)
    # A centimetre out: the line vortex's 0.75 m/s, cut by the core to 0.70.
    assert f"{F.circulation_m2_s / (2 * math.pi * 0.01):.2f}" == "0.75"
    assert f"{bathtub.speed_m_s(PAGE, 0.01):.2f}" == "0.70"
    # Inside the core the water turns as one body, Γ/(2πc²) a second.
    inner = 1e-5
    assert bathtub.speed_m_s(PAGE, inner) / inner == pytest.approx(2 * math.pi * F.spin_hz, rel=1e-5)


def test_angular_momentum_is_kept_outside_the_core():
    along_wall = bathtub.VESSEL_M * bathtub.speed_m_s(PAGE, bathtub.VESSEL_M)
    assert bathtub.speed_m_s(PAGE, bathtub.VESSEL_M) == pytest.approx(PAGE.swirl_m_s, rel=1e-15)
    for r in (0.04, 0.06, 0.1):
        assert r * bathtub.speed_m_s(PAGE, r) == pytest.approx(along_wall, rel=1e-12)


def test_the_bucket_dips_its_middle_by_0_13_mm_and_the_funnel_is_over_800_times_as_deep():
    assert f"{1000 * F.bucket_m:.2f}" == "0.13"
    assert 800 < F.funnel_m / F.bucket_m < 900
    # As deep as the line vortex's surface lies at the wall below its level far out.
    assert F.bucket_m == pytest.approx(bathtub.dip_m(PAGE, bathtub.VESSEL_M), rel=1e-12)


def test_lautrup_s_example_and_clemens_and_duinmeijer_s_tank():
    found = {r.key: r for r in results("drain")}
    assert f"{100 * found['lautrup'].measured:.1f}" == "2.8"
    assert f"{100 * found['odgaard'].measured:.1f}" == "36.5"
    tank = {"drain_m": 0.044, "depth_m": 0.90}
    for gamma in (0.17, 0.194, 0.279):
        swirl = gamma / (2 * math.pi * bathtub.VESSEL_M)
        strong = drain_figures(bathtub.Drain(outflow_l_min=4300 / 60, swirl_m_s=swirl, **tank))
        assert strong.funnel_m > 0.90 and strong.reaches_drain
    assert (
        f"{drain_figures(bathtub.Drain(outflow_l_min=4300 / 60, swirl_m_s=0.194 / (2 * math.pi * 0.15), **tank)).funnel_m:.2f}"
        == "1.16"
    )


def test_the_drain_takes_at_most_59_litres_a_minute():
    assert f"{F.most_l_min:.0f}" == "59"
    assert F.most_l_min == pytest.approx(math.sqrt(2 * bathtub.G * 0.5) * math.pi * 0.01**2 * 60_000, rel=1e-12)
    bathtub.Drain(outflow_l_min=59.0)
    with pytest.raises(ValueError, match="free fall"):
        bathtub.Drain(outflow_l_min=60.0)


def test_the_engine_refuses_what_it_does_not_model():
    with pytest.raises(ValueError, match="litres a minute"):
        bathtub.Drain(outflow_l_min=0.0)
    with pytest.raises(ValueError, match="litres a minute"):
        bathtub.Drain(outflow_l_min=math.nan)
    with pytest.raises(ValueError, match="along the wall"):
        bathtub.Drain(swirl_m_s=-0.01)
    with pytest.raises(ValueError, match="5 mm to 10 cm"):
        bathtub.Drain(drain_m=0.2)
    with pytest.raises(ValueError, match="5 cm to 2 m"):
        bathtub.Drain(depth_m=0.01)
    with pytest.raises(ValueError, match="naught or more"):
        bathtub.speed_m_s(PAGE, -0.01)
    with pytest.raises(ValueError, match="naught or more"):
        bathtub.dip_m(PAGE, math.inf)
    with pytest.raises(ValueError, match="positive"):
        bathtub.e1(0.0)
    with pytest.raises(ValueError, match="naught or more"):
        bathtub.tail(-1.0)


def test_the_six_checks_hold():
    found = results("drain")
    assert [r.key for r in found] == ["lautrup", "surface", "odgaard", "core", "burgers", "bucket"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("drain")}
    assert f"{100 * found['lautrup'].expected:.3f}" == "2.805"
    assert f"{found['lautrup'].setting['outflow_l_min']:.2f}" == "1.27"
    assert f"{100 * found['lautrup'].setting['swirl_m_s']:.1f}" == "4.2"
    assert f"{100 * found['surface'].expected:.2f}" == "2.79"
    assert f"{found['odgaard'].expected:.4f}" == "0.3652"
    assert f"{found['odgaard'].setting['outflow_l_min']:.1f}" == "41.7"
    assert f"{100 * found['odgaard'].setting['swirl_m_s']:.1f}" == "11.8"
    tank = bathtub.Drain(**found["odgaard"].setting)  # type: ignore[arg-type]
    assert f"{bathtub.strain_s(tank):.4f}" == "0.2537" and f"{bathtub.eddy_m2_s(tank) * 1e6:.2f}" == "7.66"
    assert f"{1000 * found['core'].expected:.2f}" == "6.72" and f"{1000 * found['core'].measured:.2f}" == "6.74"
    assert f"{100 * found['core'].deviation:.2f}" == "0.26"
    assert f"{found['burgers'].expected:.3f}" == "0.703"
    assert f"{1000 * found['bucket'].expected:.3f}" == "0.127"
    for key in ("surface", "core", "burgers", "bucket"):
        assert found[key].setting == {"outflow_l_min": 4.0, "swirl_m_s": 0.05, "drain_m": 0.02, "depth_m": 0.5}
