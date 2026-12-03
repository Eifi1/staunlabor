"""The convection cells' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the three
oils from Gelest's table, the page's layer and its Rayleigh number per kelvin,
the threshold and the roll pair under a lid and open, the heating each takes,
the rolls' time against Cross's coefficients, the neutral curve and its
curvature, the critical mode against its walls and its heat equation, the
amplitude's exact step, its √ε and how long the rolls take to come. The
checks' figures are held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import convection as convection_checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import convection

pytestmark = pytest.mark.unit

LAYER = convection.Layer()


def _heated(eps: float, top: str = "lid") -> convection.Layer:
    """The page's layer heated to ``ε`` past its threshold under ``top``."""
    at = convection.Layer(top=top)
    return convection.Layer(heating_k=(1 + eps) * convection.onset_heating_k(at), top=top)


def test_the_page_s_layer_is_5_mm_of_the_100_cst_oil_under_a_lid_heated_by_10_k():
    assert (LAYER.depth_m, LAYER.heating_k, LAYER.oil, LAYER.top) == (0.005, 10.0, "medium", "lid")
    assert convection.TOPS == ("lid", "open")
    assert (convection.SEED, convection.RISEN) == (1e-3, 0.9)


def test_the_oils_are_gelest_s_10_100_and_1000_cst_silicone_oils():
    thin, medium, thick = (convection.OILS[k] for k in ("thin", "medium", "thick"))
    assert [round(o.viscosity_m2_s * 1e6, 9) for o in (thin, medium, thick)] == [10, 100, 1000]
    assert [o.density_kg_m3 for o in (thin, medium, thick)] == [935.0, 966.0, 971.0]
    assert [round(o.expansion_per_k * 1e4, 9) for o in (thin, medium, thick)] == [10.8, 9.3, 9.3]
    # 3.7·10⁻⁴ cal/(cm·s·°C) is 0.155 W/(m·K); 0.36 cal/(g·°C) is 1506 J/(kg·K).
    assert medium.conductivity_w_m_k == pytest.approx(0.154808, rel=1e-12)
    assert pytest.approx(1506.24, rel=1e-12) == convection.HEAT_CAPACITY_J_KG_K
    assert f"{convection.diffusivity_m2_s(medium):.3e}" == "1.064e-07"
    assert [round(convection.prandtl(o)) for o in (thin, medium, thick)] == [105, 940, 9199]


def test_the_page_s_layer_has_a_rayleigh_number_of_107_per_kelvin_1071_at_10_k():
    assert round(convection.rayleigh(convection.Layer(heating_k=1.0)), 1) == 107.1
    assert round(convection.rayleigh(LAYER)) == 1071
    assert round(convection.epsilon(LAYER), 2) == -0.37
    # Twice as deep, eight times the Rayleigh number.
    deep = convection.Layer(depth_m=0.01)
    assert convection.rayleigh(deep) == pytest.approx(8 * convection.rayleigh(LAYER), rel=1e-12)


def test_under_a_lid_the_layer_moves_at_1707_76_its_rolls_3_116_a_pair_2_016_depths_wide():
    c = convection.onset("lid")
    assert round(c.rayleigh, 2) == 1707.76
    assert round(c.rayleigh, 3) == 1707.762
    assert round(c.wavenumber, 3) == 3.116
    assert round(2 * math.pi / c.wavenumber, 3) == 2.016
    assert round(convection.pair_width_m(LAYER) * 1000, 2) == 10.08
    assert round(convection.onset_heating_k(LAYER), 2) == 15.94


def test_open_at_the_top_it_moves_at_1100_65_with_wider_rolls_on_a_third_less_heating():
    c = convection.onset("open")
    assert round(c.rayleigh, 2) == 1100.65
    assert round(c.wavenumber, 3) == 2.682
    assert round(2 * math.pi / c.wavenumber, 3) == 2.342
    open_layer = convection.Layer(top="open")
    assert round(convection.pair_width_m(open_layer) * 1000, 2) == 11.71
    assert round(convection.onset_heating_k(open_layer), 2) == 10.27
    assert round((1 - c.rayleigh / convection.onset("lid").rayleigh) * 100) == 36
    # The open layer is the upper half of the odd mode of a layer twice as deep.
    assert c.rayleigh == pytest.approx(convection.neutral_rayleigh("open", c.wavenumber), rel=1e-15)


def test_the_neutral_curve_has_its_lowest_point_at_the_threshold_and_rises_either_side():
    for top in convection.TOPS:
        c = convection.onset(top)
        for a in (c.wavenumber - 0.5, c.wavenumber - 0.01, c.wavenumber + 0.01, c.wavenumber + 1.0):
            assert convection.neutral_rayleigh(top, a) > c.rayleigh
        # Narrow rolls rub, wide ones carry their heat sideways: both cost more.
        assert convection.neutral_rayleigh(top, 1.0) > 2 * c.rayleigh
        assert convection.neutral_rayleigh(top, 8.0) > 3 * c.rayleigh
    # A lid holds the oil back at every width.
    for a in (1.0, 2.0, 3.0, 5.0, 10.0):
        assert convection.neutral_rayleigh("lid", a) > convection.neutral_rayleigh("open", a)


def test_the_neutral_curve_s_curvature_is_cross_s_0_148_under_a_lid():
    assert round(convection.coherence("lid"), 4) == 0.1480
    assert round(convection.coherence("open"), 3) == 0.196


def test_the_rolls_time_is_cross_s_one_over_19_65_and_0_5117_over_pr_under_a_lid():
    c = convection.onset("lid")
    assert round(1 / c.settle, 3) == 19.649
    assert round(c.prandtl_term, 4) == 0.5116
    # For the page's layer, 12.0 s; open, 13.7 s.
    assert round(convection.settle_s(LAYER), 2) == 11.96
    assert round(convection.settle_s(convection.Layer(top="open")), 1) == 13.7
    # Twice as deep, four times as long.
    deep = convection.settle_s(convection.Layer(depth_m=0.01))
    assert deep / convection.settle_s(LAYER) == pytest.approx(4, rel=1e-12)
    assert round(1 / convection.onset("open").settle, 2) == 17.19
    assert round(convection.onset("open").prandtl_term, 3) == 0.695


@pytest.mark.parametrize("top", convection.TOPS)
def test_the_critical_mode_meets_its_walls_and_its_heat_equation(top: str):
    c = convection.onset(top)
    mode = convection._mode(top, c.wavenumber)
    a = c.wavenumber

    def profile(z: float) -> tuple[float, float, float]:
        return convection._profile(top, mode, z)

    w0, dw0, t0 = profile(0.0)
    assert (abs(w0), abs(dw0), abs(t0)) < (1e-12, 1e-11, 1e-10)
    w1, dw1, t1 = profile(1.0)
    assert abs(w1) < 1e-12 and abs(t1) < 1e-10
    if top == "lid":
        assert abs(dw1) < 1e-11
    else:
        # A free surface: no stress, so W'' = 0 there; it slides.
        h = 1e-4
        assert abs((profile(1.0)[0] - 2 * profile(1.0 - h)[0] + profile(1.0 - 2 * h)[0]) / h**2) < 1e-2 * abs(dw1)
        assert abs(dw1) > 1
    # (D² − a²)Θ = −W: the heat the rolls carry up is what conduction spreads.
    h = 1e-4
    for z in (0.15, 0.4, 0.5, 0.77):
        second = (profile(z + h)[2] - 2 * profile(z)[2] + profile(z - h)[2]) / h**2
        assert second - a * a * profile(z)[2] == pytest.approx(-profile(z)[0], abs=1e-5 * abs(profile(z)[0]) + 1e-8)


def test_the_rolls_rise_fastest_and_are_warmest_mid_depth_under_a_lid_and_higher_when_open():
    lid, opened = convection.shape("lid"), convection.shape("open")
    n = convection.SHAPE_STEPS
    assert len(lid.w) == len(lid.theta) == n + 1
    assert max(lid.w) == 1.0 and max(lid.theta) == 1.0
    assert lid.w[n // 2] == 1.0 and lid.w[0] == pytest.approx(0, abs=1e-12)
    assert lid.w == pytest.approx(lid.w[::-1], abs=1e-12)
    assert min(lid.w) >= -1e-12 and min(opened.w) >= -1e-12
    assert opened.w.index(1.0) > n // 2


def test_the_rolls_settle_at_root_epsilon_and_none_below_the_threshold():
    assert convection.final_amplitude(0.1) == pytest.approx(0.316, abs=5e-4)
    assert convection.final_amplitude(0.01) == pytest.approx(0.1, rel=1e-15)
    assert convection.final_amplitude(-0.3) == 0.0
    for eps in (0.01, 0.1, 0.25, 0.4):
        ran = convection.run(_heated(eps), 40 * convection.settle_s(LAYER) / eps, 1.0)
        assert ran[-1] == pytest.approx(math.sqrt(eps), rel=1e-9)


def test_the_step_is_the_amplitude_equation_s_exact_solution_whatever_its_length():
    for eps in (-0.3, -1e-9, 0.0, 1e-9, 0.1, 2.0):
        one = convection.step(0.2, eps, 3.0)
        many = 0.2
        for _ in range(300):
            many = convection.step(many, eps, 0.01)
        assert many == pytest.approx(one, rel=1e-12)
        # Against the equation itself, stepped finely by Runge–Kutta.
        a, h = 0.2, 1e-3
        for _ in range(3000):
            k1 = eps * a - a**3
            k2 = eps * (a + h * k1 / 2) - (a + h * k1 / 2) ** 3
            k3 = eps * (a + h * k2 / 2) - (a + h * k2 / 2) ** 3
            k4 = eps * (a + h * k3) - (a + h * k3) ** 3
            a += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6
        assert one == pytest.approx(a, rel=1e-10)


def test_a_disturbance_is_always_there_so_a_still_layer_never_falls_below_a_thousandth():
    assert convection.step(convection.SEED, -0.5, 100.0) == convection.SEED
    assert convection.step(0.5, -0.5, 1e6) == convection.SEED
    still = convection.run(LAYER, 600.0, 1.0)
    assert set(still) == {convection.SEED}


def test_near_the_threshold_the_rolls_come_ever_more_slowly():
    minutes = {eps: (convection.rise_s(_heated(eps)) or 0.0) / 60 for eps in (0.01, 0.1, 0.25)}
    assert round(minutes[0.01]) == 106
    assert round(minutes[0.1], 1) == 12.9
    assert round(minutes[0.25], 1) == 5.5
    assert convection.rise_s(LAYER) is None
    # A hair past the threshold the rolls' final amplitude is under the
    # disturbance's: they are there at once.
    assert convection.rise_s(_heated(1e-7)) == 0.0
    # The run's amplitude crosses nine tenths of √ε when rise_s says.
    layer = _heated(0.25)
    rise = convection.rise_s(layer)
    assert rise is not None
    ran = convection.run(layer, rise, rise / 1000)
    assert ran[-1] == pytest.approx(convection.RISEN * 0.5, rel=1e-9)


def test_a_thinner_oil_moves_with_a_kelvin_a_thicker_one_not_within_the_plate_s_40_k():
    assert round(convection.onset_heating_k(convection.Layer(oil="thin")), 2) == 1.23
    assert round(convection.onset_heating_k(convection.Layer(oil="thick"))) == 163
    assert round(convection.onset_heating_k(convection.Layer(oil="thick", depth_m=0.02)), 2) == 2.54
    assert convection.onset_heating_k(convection.Layer(oil="thick")) > convection.MOST_HEATING_K


def test_the_figures_are_the_engine_s_own_numbers():
    f = convection.figures(_heated(0.25))
    assert f.epsilon == pytest.approx(0.25, rel=1e-12)
    assert f.final == pytest.approx(0.5, rel=1e-12)
    assert (f.critical, f.wavenumber) == (convection.onset("lid").rayleigh, convection.onset("lid").wavenumber)
    assert f.rise_s == pytest.approx(convection.rise_s(_heated(0.25)), rel=1e-15)
    assert f.onset_k == pytest.approx(convection.onset_heating_k(LAYER), rel=1e-12)
    below = convection.figures(LAYER)
    assert (below.final, below.rise_s) == (0.0, None)


def test_the_engine_refuses_what_is_no_exhibit():
    with pytest.raises(ValueError, match="2 to 20 mm"):
        convection.Layer(depth_m=0.001)
    with pytest.raises(ValueError, match="0 to 40 K"):
        convection.Layer(heating_k=-1.0)
    with pytest.raises(ValueError, match="0 to 40 K"):
        convection.Layer(heating_k=41.0)
    with pytest.raises(ValueError, match="oil is one of"):
        convection.Layer(oil="olive")
    with pytest.raises(ValueError, match="top is one of"):
        convection.Layer(top="sieve")
    with pytest.raises(ValueError, match="wavenumber"):
        convection.neutral_rayleigh("lid", 0.1)
    with pytest.raises(ValueError, match="top is one of"):
        convection.onset("sieve")
    with pytest.raises(ValueError, match="positive"):
        convection.step(0.0, 0.1, 1.0)
    with pytest.raises(ValueError, match="forward"):
        convection.step(0.1, 0.1, -1.0)
    with pytest.raises(ValueError, match="steps forward"):
        convection.run(LAYER, 10.0, 0.0)


def test_the_six_checks_hold():
    found = results("convection")
    assert [r.key for r in found] == ["onset", "width", "open", "settle", "curve", "root"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("convection")}
    assert f"{found['onset'].measured:.4f}" == "1707.7618"
    assert f"{found['onset'].deviation:.1e}" == "1.3e-07"
    assert f"{found['width'].measured:.3f}" == "10.081"
    assert found["width"].expected == pytest.approx(10.08, rel=1e-12)
    assert f"{found['open'].measured:.4f}" == "1100.6496"
    assert f"{found['settle'].expected:.3f}" == "11.964"
    assert f"{found['settle'].measured:.3f}" == "11.965"
    assert f"{found['curve'].measured:.4f}" == "0.1480"
    assert found["curve"].derived
    assert found["root"].measured == pytest.approx(2.0, rel=1e-12)
    assert found["root"].deviation < 1e-14
    assert found["onset"].setting == {"heating_k": 15.94, "top": "lid"}
    assert found["open"].setting == {"heating_k": 10.27, "top": "open"}
    assert found["root"].setting == {"heating_k": 22.31, "top": "lid"}
    assert found["width"].setting == {"heating_k": 19.13, "top": "lid"}
    # The √ε case runs the page's loop at a second a step, 6000 s.
    assert (convection_checks._FRAME_S, convection_checks._RUN_S) == (1.0, 6000.0)
