"""The spikes in the ferrofluid: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import cmath
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import ferrofluid as e
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

THICK, MEDIUM, THIN = e.FLUIDS["thick"], e.FLUIDS["medium"], e.FLUIDS["thin"]


def _mt(b_t: float) -> float:
    return 1000 * b_t


def _lange_line_t(fluid: e.Fluid) -> float:
    """Lange, Reimann and Richter's eq. 2.15 with ``μr = 1 + χ0``."""
    mur = 1 + fluid.susceptibility
    root = math.sqrt(fluid.density_kg_m3 * fluid.tension_n_m * G)
    return math.sqrt(2 * e.MU0 * mur * (mur + 1) * root / (mur - 1) ** 2)


def test_the_fluids_are_the_papers_and_water_is_wikipedia_s_at_25_c():
    assert (THICK.density_kg_m3, THICK.tension_n_m, THICK.viscosity_pa_s) == (1236.0, 0.03057, 0.120)
    assert (THICK.susceptibility, THICK.saturation_a_m, THICK.measured_mt) == (1.172, 14590.0, 16.747)
    assert (MEDIUM.density_kg_m3, MEDIUM.tension_n_m, MEDIUM.viscosity_pa_s) == (1097.0, 0.0289, 0.0519)
    assert (MEDIUM.susceptibility, MEDIUM.saturation_a_m, MEDIUM.measured_mt) == (0.91, 12120.0, 21.7)
    assert (THIN.density_kg_m3, THIN.tension_n_m, THIN.viscosity_pa_s) == (1005.0, 0.024, 0.0042)
    assert (THIN.susceptibility, THIN.saturation_a_m, THIN.measured_mt) == (0.65, 10920.0, 25.7)
    assert (e.WATER_DENSITY_KG_M3, e.WATER_TENSION_N_M) == (997.04702, 0.07199)
    assert tuple(e.FLUIDS) == e.FLUID_NAMES


def test_the_langevin_functions_are_the_library_s_and_join_their_series_without_a_step():
    for x in (0.1, 0.3, 1.0, 1.6, 3.0, 10.0, 40.0):
        coth = 1 / math.tanh(x)
        assert e.chord(x) == pytest.approx(3 * (coth - 1 / x) / x, rel=1e-13)
        assert e.tangent(x) == pytest.approx(3 * (1 / x**2 - 1 / math.sinh(x) ** 2), rel=1e-12)
    # Both are 1 at naught (M = χ0·H at first) and fall towards naught as the grains line up.
    assert e.chord(0.0) == e.tangent(0.0) == 1.0
    assert e.chord(1e3) == pytest.approx(3e-3, rel=1e-3)
    below, above = e.SERIES_BELOW * (1 - 1e-12), e.SERIES_BELOW
    assert e.chord(below) == pytest.approx(e.chord(above), rel=1e-12)
    assert e.tangent(below) == pytest.approx(e.tangent(above), rel=1e-11)


def test_the_curve_is_the_langevin_law_and_the_line_its_first_slope():
    h = 5000.0
    gamma = 3 * THICK.susceptibility / THICK.saturation_a_m
    langevin = 1 / math.tanh(gamma * h) - 1 / (gamma * h)
    assert e.magnetisation_a_m(THICK, h) == pytest.approx(THICK.saturation_a_m * langevin, rel=1e-13)
    assert e.magnetisation_a_m(THICK, h, "line") == THICK.susceptibility * h
    # The curve bends under its line; r0 lies between 1 and 1 + χ0.
    assert e.magnetisation_a_m(THICK, h) < e.magnetisation_a_m(THICK, h, "line")
    assert 1 < e.permeability_ratio(THICK, h) < 1 + THICK.susceptibility
    assert e.permeability_ratio(THICK, h, "line") == pytest.approx(1 + THICK.susceptibility, rel=1e-15)
    # r0 = √(μ_c·μ_t)/μ0 with μ_t = dB/dH by a difference.
    dm = (e.magnetisation_a_m(THICK, h + 1e-2) - e.magnetisation_a_m(THICK, h - 1e-2)) / 2e-2
    expected = math.sqrt((1 + e.magnetisation_a_m(THICK, h) / h) * (1 + dm))
    assert e.permeability_ratio(THICK, h) == pytest.approx(expected, rel=1e-9)


def test_the_field_in_the_fluid_carries_the_applied_induction():
    for fluid in e.FLUIDS.values():
        for b in (0.001, 0.0172, 0.04):
            for law in e.LAWS:
                h = e.inside_a_m(fluid, b, law)
                assert e.MU0 * (h + e.magnetisation_a_m(fluid, h, law)) == pytest.approx(b, rel=1e-14)
    assert e.inside_a_m(THICK, 0.0) == 0.0


def test_the_thick_fluid_spikes_at_17_22_mt_its_line_at_15_6_measured_16_7_three_percent_off():
    onset = e.onset_t(THICK)
    assert round(_mt(onset), 2) == 17.22
    assert round(_mt(e.onset_t(THICK, "line")), 1) == 15.6
    assert round(THICK.measured_mt, 1) == 16.7
    assert round(100 * (_mt(onset) / THICK.measured_mt - 1), 1) == 2.8
    # There the pull is the critical one: M_c² = (2/μ0)(1 + 1/r0)√(ρgσ), M_c 6.86 kA/m.
    h = e.inside_a_m(THICK, onset)
    m, r0 = e.magnetisation_a_m(THICK, h), e.permeability_ratio(THICK, h)
    root = math.sqrt(G * THICK.density_kg_m3 * THICK.tension_n_m)
    assert m * m == pytest.approx(2 / e.MU0 * (1 + 1 / r0) * root, rel=1e-12)
    assert round(m / 1000, 2) == 6.86
    assert e.pull_pa(THICK, onset) == pytest.approx(e.critical_pull_pa(THICK), rel=1e-12)


def test_the_medium_and_thin_fluids_spike_at_20_4_and_24_8_mt_against_21_7_and_25_7_measured():
    assert round(_mt(e.onset_t(MEDIUM)), 1) == 20.4
    assert round(_mt(e.onset_t(THIN)), 1) == 24.8
    assert round(100 * (1 - _mt(e.onset_t(MEDIUM)) / MEDIUM.measured_mt)) == 6
    assert round(100 * (1 - _mt(e.onset_t(THIN)) / THIN.measured_mt), 1) == 3.5
    # The line comes earlier for every fluid: 17.2 and 20.0 mT.
    assert round(_mt(e.onset_t(MEDIUM, "line")), 1) == 17.2
    assert round(_mt(e.onset_t(THIN, "line")), 1) == 20.0


def test_on_the_line_the_onset_is_lange_reimann_and_richter_s_closed_form():
    for fluid in e.FLUIDS.values():
        assert e.onset_t(fluid, "line") == pytest.approx(_lange_line_t(fluid), rel=1e-13)


def test_the_first_ripple_is_9_98_mm_long_the_spikes_11_5_mm_apart_whatever_the_magnet():
    lam = e.slowest_ripple_m(THICK.density_kg_m3, THICK.tension_n_m)
    assert round(1000 * lam, 2) == 9.98
    assert round(2 * math.pi / lam / 1000, 3) == 0.630
    assert round(1000 * e.spike_distance_m(lam), 1) == 11.5
    assert round(1000 * e.capillary_length_m(THICK.density_kg_m3, THICK.tension_n_m), 2) == 1.59
    assert round(1000 * e.slowest_ripple_m(MEDIUM.density_kg_m3, MEDIUM.tension_n_m), 1) == 10.3
    assert round(1000 * e.slowest_ripple_m(THIN.density_kg_m3, THIN.tension_n_m), 1) == 9.8
    # Just past the onset the band of growing ripples opens round it, whatever the fluid's magnetisation.
    for fluid in e.FLUIDS.values():
        k_c = math.sqrt(fluid.density_kg_m3 * G / fluid.tension_n_m)
        low, high = e.band(fluid, e.critical_pull_pa(fluid) * (1 + 1e-9))  # type: ignore[misc]
        assert low < k_c < high and high / low == pytest.approx(1, abs=1e-3)
        assert e.band(fluid, e.critical_pull_pa(fluid) * (1 - 1e-9)) is None


def test_water_s_slowest_ripple_is_1_7_cm_its_capillary_length_2_71_mm():
    assert round(1000 * e.slowest_ripple_m(e.WATER_DENSITY_KG_M3, e.WATER_TENSION_N_M)) == 17
    assert round(1000 * e.capillary_length_m(e.WATER_DENSITY_KG_M3, e.WATER_TENSION_N_M), 2) == 2.71


def test_three_ripples_at_120_degrees_put_the_spikes_2_lambda_over_root_3_apart():
    lam = 0.01
    k = 2 * math.pi / lam

    def height(x: float, y: float) -> float:
        return sum(math.cos(k * (x * math.cos(a) + y * math.sin(a))) for a in (0, 2 * math.pi / 3, 4 * math.pi / 3))

    a = e.spike_distance_m(lam)
    for angle in range(30, 360, 60):
        x, y = a * math.cos(math.radians(angle)), a * math.sin(math.radians(angle))
        assert height(x, y) == pytest.approx(3, abs=1e-9)
    # None nearer: the six neighbours are the nearest crests.
    assert all(height(r * a, 0.0) < 3 - 1e-6 for r in (0.25, 0.5, 0.75, 0.95))


def test_the_band_is_where_gravity_and_surface_tension_lose_and_nothing_grows_outside():
    pull = e.pull_pa(THICK, 0.02)
    low, high = e.band(THICK, pull)  # type: ignore[misc]
    assert e.restoring(THICK, pull, low) == pytest.approx(0, abs=1e-9 * THICK.density_kg_m3 * G * low)
    assert e.restoring(THICK, pull, high) == pytest.approx(0, abs=1e-9 * THICK.density_kg_m3 * G * high)
    for k in (low * 0.9, high * 1.1):
        assert e.growth_per_s(THICK, pull, k) == e.growth_per_s(THICK, pull, k, viscous=False) == 0.0
    mid = math.sqrt(low * high)
    flat = e.restoring(THICK, pull, mid)
    assert e.growth_per_s(THICK, pull, mid, viscous=False) == pytest.approx(math.sqrt(-flat / 1236.0), rel=1e-15)


def test_the_viscous_rate_solves_lange_s_dispersion_relation_for_a_deep_layer():
    for fluid in e.FLUIDS.values():
        pull = e.pull_pa(fluid, 0.035)
        low, high = e.band(fluid, pull)  # type: ignore[misc]
        nu = fluid.viscosity_pa_s / fluid.density_kg_m3
        for share in (0.1, 0.5, 0.9):
            k = low + share * (high - low)
            s = e.growth_per_s(fluid, pull, k)
            omega = 1j * s
            left = (1 - 1j * omega / (2 * nu * k * k)) ** 2 + e.restoring(fluid, pull, k) / (
                4 * fluid.density_kg_m3 * nu * nu * k**4
            )
            right = cmath.sqrt(1 - 1j * omega / (nu * k * k))
            assert abs(left - right) < 1e-9 * abs(right)
            # Viscosity slows the growth.
            assert 0 < s < e.growth_per_s(fluid, pull, k, viscous=False)


def test_a_fluid_without_much_viscosity_grows_as_the_frictionless_one():
    runny = e.Fluid(1236.0, 0.03057, 1e-6, 1.172, 14590.0, 16.747)
    pull = e.pull_pa(runny, 0.02)
    k = 2 * math.pi / 0.008
    assert e.growth_per_s(runny, pull, k) == pytest.approx(e.growth_per_s(runny, pull, k, viscous=False), rel=1e-3)


def test_the_fastest_ripple_is_the_top_of_the_growth_rate():
    for fluid in e.FLUIDS.values():
        for b in (0.026, 0.04):
            pull = e.pull_pa(fluid, b)
            low, high = e.band(fluid, pull)  # type: ignore[misc]
            grid = [low + (high - low) * i / 4000 for i in range(1, 4000)]
            for viscous in (True, False):
                k, s = e.fastest(fluid, pull, viscous)  # type: ignore[misc]
                assert s == pytest.approx(e.growth_per_s(fluid, pull, k, viscous), rel=1e-15)
                assert max(e.growth_per_s(fluid, pull, q, viscous) for q in grid) <= s * (1 + 1e-12)
    # At the onset it is the first ripple, k_c.
    pull = e.critical_pull_pa(THICK) * (1 + 1e-10)
    k_c = math.sqrt(THICK.density_kg_m3 * G / THICK.tension_n_m)
    assert e.fastest(THICK, pull)[0] == pytest.approx(k_c, rel=1e-4)  # type: ignore[index]
    assert e.fastest(THICK, pull, viscous=False)[0] == pytest.approx(k_c, rel=1e-4)  # type: ignore[index]
    assert e.fastest(THICK, e.critical_pull_pa(THICK) * 0.99) is None


def test_at_20_mt_the_thick_fluid_grows_8_7_mm_ripples_28_5_times_e_a_second_frictionless_6_9_mm_69_6():
    f = e.figures(e.Dish(fluid="thick", field_mt=20.0))
    assert (round(f.fastest_mm, 1), round(f.rate_per_s, 1)) == (8.7, 28.5)  # type: ignore[arg-type]
    assert (round(f.ideal_fastest_mm, 1), round(f.ideal_rate_per_s, 1)) == (6.9, 69.6)  # type: ignore[arg-type]
    assert f.band_mm is not None and (round(f.band_mm[0], 1), round(f.band_mm[1], 1)) == (4.9, 20.1)
    assert round(f.pull_share, 2) == 1.26
    # The thin fluid under 27 mT: 36.2 a second, the check's.
    thin = e.fastest(THIN, e.pull_pa(THIN, 0.027))
    assert thin is not None and round(thin[1], 1) == 36.2


def test_the_page_s_start_lies_flat():
    f = e.figures(e.Dish())
    assert (e.Dish().fluid, e.Dish().field_mt) == ("thick", 10.0)
    assert f.band_mm is None and f.fastest_mm is None and f.ideal_fastest_mm is None
    assert f.rate_per_s == f.ideal_rate_per_s == 0.0
    assert round(f.pull_share, 2) == 0.39
    assert (round(f.onset_mt, 2), round(f.line_onset_mt, 1), f.measured_mt) == (17.22, 15.6, 16.747)
    assert (round(f.wavelength_mm, 2), round(f.spike_mm, 1), round(f.critical_ka_m, 2)) == (9.98, 11.5, 6.86)


def test_the_spikes_rise_by_the_logistic_law_and_sink_back_to_the_seed():
    # dA/dt = sA(1 − A), stepped finely, lands where the exact step does.
    a, s = 0.01, 20.0
    for _ in range(100000):
        a += 1e-6 * s * a * (1 - a)
    assert e.rise(0.01, s, 0.1) == pytest.approx(a, rel=1e-4)
    assert e.rise(e.SEED, 30.0, 10.0) == pytest.approx(1.0, abs=1e-12)
    assert e.rise(0.8, -e.SINK_PER_S, 100.0) == e.SEED
    assert e.rise(0.5, 1.0, 0.0) == 0.5
    # A long frame saturates rather than overflows.
    assert e.rise(0.5, 300.0, 10.0) == 1.0


def test_the_engine_refuses_what_the_dish_cannot_be():
    with pytest.raises(ValueError, match="one of"):
        e.Dish(fluid="honey")
    with pytest.raises(ValueError, match="40 mT"):
        e.Dish(field_mt=41.0)
    with pytest.raises(ValueError, match="40 mT"):
        e.Dish(field_mt=-1.0)
    with pytest.raises(ValueError, match="density"):
        e.Fluid(0.0, 0.03, 0.1, 1.0, 14590.0, 17.0)
    with pytest.raises(ValueError, match="susceptibility"):
        e.Fluid(1236.0, 0.03, 0.1, 0.0, 14590.0, 17.0)
    with pytest.raises(ValueError, match="spikes at all"):
        e.Fluid(1236.0, 0.03057, 0.1, 1.0, 7000.0, 17.0)
    with pytest.raises(ValueError, match="curve or the line"):
        e.magnetisation_a_m(THICK, 1.0, "bent")
    with pytest.raises(ValueError, match="naught or more"):
        e.magnetisation_a_m(THICK, -1.0)
    with pytest.raises(ValueError, match="naught or more"):
        e.inside_a_m(THICK, -0.01)
    with pytest.raises(ValueError, match="naught or more"):
        e.chord(-1.0)
    with pytest.raises(ValueError, match="naught or more"):
        e.tangent(-1.0)
    with pytest.raises(ValueError, match="above naught"):
        e.restoring(THICK, 1.0, 0.0)
    with pytest.raises(ValueError, match="above naught"):
        e.spike_distance_m(0.0)
    with pytest.raises(ValueError, match="density and surface tension"):
        e.slowest_ripple_m(1000.0, 0.0)
    with pytest.raises(ValueError, match="full height"):
        e.rise(0.0, 1.0, 1.0)
    with pytest.raises(ValueError, match="from naught on"):
        e.rise(0.5, 1.0, -1.0)
    with pytest.raises(ValueError, match="curve or the line"):
        e.onset_t(THICK, "bent")


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("ferrofluid")
    assert [r.key for r in results] == ["wavelength", "onset", "measured", "line", "growth", "water"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by = {r.key: r for r in results}
    # The numbers the cases' words give.
    assert round(by["wavelength"].measured, 3) == 9.978
    assert round(by["onset"].measured, 4) == 17.2208
    assert round(100 * by["measured"].deviation, 1) == 2.8
    assert round(by["line"].measured, 2) == 15.58
    assert round(by["growth"].measured, 2) == 36.17
    assert round(by["water"].measured, 2) == 17.05
    assert [r.derived for r in results] == [False, False, False, False, True, False]


def test_the_prose_s_remaining_figures_hold():
    # The fluids' labels: 120, 52 and 4.2 mPa·s.
    assert [round(1000 * f.viscosity_pa_s, 1) for f in e.FLUIDS.values()] == [120.0, 51.9, 4.2]
    assert round(1000 * MEDIUM.viscosity_pa_s) == 52
    # The trick: water's 1.7 cm against the ferrofluid's 1.0 cm, heavier and less taut.
    assert round(100 * e.slowest_ripple_m(THICK.density_kg_m3, THICK.tension_n_m), 1) == 1.0
    assert THICK.density_kg_m3 > e.WATER_DENSITY_KG_M3 and THICK.tension_n_m < e.WATER_TENSION_N_M
    # The line 1.6 mT under the curve; μr = 2.172 on it.
    assert round(_mt(e.onset_t(THICK)) - _mt(e.onset_t(THICK, "line")), 1) == 1.6
    assert round(1 + THICK.susceptibility, 3) == 2.172
    # The air over the water (1.2 kg/m³) moves the slowest ripple by less than a part in a thousand.
    with_air = 2 * math.pi * math.sqrt(e.WATER_TENSION_N_M / ((e.WATER_DENSITY_KG_M3 - 1.2) * G))
    plain = e.slowest_ripple_m(e.WATER_DENSITY_KG_M3, e.WATER_TENSION_N_M)
    assert 0 < with_air / plain - 1 < 1e-3
    # The sources say what the page says of them: the hysteresis, the shape, the layers' depths.
    sources = {s.quote for c in checks.cases("ferrofluid") for s in c.sources}
    said = " ".join(sources)
    for words in ("0.17 mT", "within 10% accuracy for a range of up to 40%", "filled 10 mm", "a depth of 5 mm"):
        assert words in said, words
    # The drawn height at the onset is about 1.5 mm, a sixth of 9.98 mm and less.
    assert round(0.15 * 1000 * e.slowest_ripple_m(THICK.density_kg_m3, THICK.tension_n_m), 1) == 1.5
