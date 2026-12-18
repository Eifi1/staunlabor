"""The cloud chamber's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the chamber's
20 cm, 10 cm, 20 °C and −30 °C, the threshold 3 and the 48 Bq/m³; Antoine's
curve through the CRC's three points, 42.4 and 0.92 hPa, 43.4 kJ/mol at 25 °C;
the vapour supersaturated 4.01 times 2.1 cm up, the layer from 0.7 to 4.6 cm,
2.1 to 2.6 cm with the plate at −25 °C and none at −24 °C, 5.55 and 7.96 times
at −35 and −40 °C; 400 muons a minute, give or take 20, 359 in the first run's
first minute; the zenith's ``cos θ = (1 − u)^(1/4)`` against ``cos²θ``, 44 %
within 30° of the vertical, ``tan θ`` π/4 on average; the alphas' 11.5 a
minute, 5.49 MeV and 4.19, 4.18 and 3.72 cm; the muon's descent from 6 to
4 GeV, γ 56.8 to 37.9, 50.0 µs and 1.07 µs, 46.7 times, 61 % against
1.3·10⁻¹⁰, one muon in 23 years; the decay lengths 24.9 and 14.9 km, 456 m
for half without dilation; Frisch and Smith's 8.35 (8.31 to 8.41), 6.44 µs,
0.77 µs, 396 and 30 an hour; the closed forms against a sum; the tracks
inside the layer; the generator against galton's; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cloud_alphas, cloud_figures, cloud_half_distance_m, cloud_track, galton
from staunlabor.domain.experiments import cloud_chamber as cc

pytestmark = pytest.mark.unit

PAGE = cc.Chamber()
DOWN = cc.Descent()


def _beta(e_mev: float) -> float:
    return cc.beta_gamma(e_mev) / (e_mev / cc.MUON_MEV)


def test_the_page_s_chamber_is_20_cm_square_10_cm_high_between_20_and_minus_30_degrees():
    assert (PAGE.side_m, PAGE.height_m, PAGE.top_c, PAGE.plate_c) == (0.2, 0.1, 20.0, -30.0)
    assert (PAGE.threshold, PAGE.radon_bq_m3, cc.SEED) == (3.0, 48.0, 1963)
    assert (DOWN.production_m, DOWN.ground_mev) == (15_000.0, 4_000.0)
    assert DOWN.loss_mev_m * DOWN.production_m == pytest.approx(2_000.0, rel=1e-15)
    assert (cc.MUON_MEV, cc.MUON_LIFE_S, cc.FLUX_CM2_MIN) == (105.6583755, 2.1969811e-6, 1.0)


def test_antoine_s_curve_runs_through_the_crc_s_three_points():
    a, b, c = cc.ANTOINE
    assert (f"{a:.4f}", f"{b:.1f}", f"{c:.2f}") == ("8.0834", "1631.9", "227.98")
    for t_c, mmhg in cc.VAPOUR_POINTS:
        assert cc.vapour_pa(t_c) == pytest.approx(mmhg * cc.MMHG_PA, rel=1e-12)
    assert f"{cc.vapour_pa(20.0) / 100:.1f}" == "42.4"
    assert f"{cc.vapour_pa(-30.0) / 100:.2f}" == "0.92"
    # Beyond its points the curve drifts: 96 mmHg at 39.5 °C, where the CRC has 100.
    assert cc.vapour_pa(39.5) / cc.MMHG_PA == pytest.approx(96.05, abs=0.01)


def test_the_latent_heat_is_the_curve_s_slope_by_clausius_clapeyron():
    assert f"{cc.latent_heat_j_mol(25.0) / 1000:.1f}" == "43.4"
    assert f"{cc.latent_heat_j_mol(20.0) / 1000:.1f}" == "43.7"
    # dp/dT = p·L/(R·T²), against the curve's own slope by differences.
    for t_c in (-30.0, 0.0, 20.0):
        slope = (cc.vapour_pa(t_c + 1e-4) - cc.vapour_pa(t_c - 1e-4)) / 2e-4
        expected = cc.vapour_pa(t_c) * cc.latent_heat_j_mol(t_c) / (cc.GAS_J_MOL_K * (t_c + cc.KELVIN) ** 2)
        assert slope == pytest.approx(expected, rel=1e-7)


def test_temperature_and_vapour_run_straight_and_the_vapour_is_saturated_only_at_the_ends():
    assert cc.temperature_c(PAGE, 0.0) == -30.0 and cc.temperature_c(PAGE, 0.1) == 20.0
    assert cc.temperature_c(PAGE, 0.05) == pytest.approx(-5.0, abs=1e-12)
    assert cc.saturation(PAGE, 0.0) == pytest.approx(1.0, rel=1e-14)
    assert cc.saturation(PAGE, 0.1) == pytest.approx(1.0, rel=1e-14)
    middle = cc.pressure_pa(PAGE, 0.05)
    assert middle == pytest.approx((cc.vapour_pa(-30.0) + cc.vapour_pa(20.0)) / 2, rel=1e-14)
    heights = [k * 0.001 for k in range(1, 100)]
    values = [cc.saturation(PAGE, z) for z in heights]
    assert min(values) > 1
    # One hump: up to the peak and down after it.
    top = values.index(max(values))
    assert all(a < b for a, b in itertools.pairwise(values[: top + 1]))
    assert all(a > b for a, b in itertools.pairwise(values[top:]))


def test_the_vapour_is_most_supersaturated_4_01_times_2_1_cm_up_the_layer_from_0_7_to_4_6_cm():
    z, most = cc.peak(PAGE)
    assert (f"{most:.2f}", f"{z * 100:.1f}") == ("4.01", "2.1")
    assert most >= max(cc.saturation(PAGE, k * 1e-4) for k in range(1001))
    low, high = cc.layer(PAGE)
    assert (f"{low * 100:.1f}", f"{high * 100:.1f}", f"{(high - low) * 100:.1f}") == ("0.7", "4.6", "3.9")
    assert cc.saturation(PAGE, low) == pytest.approx(3.0, rel=1e-12)
    assert cc.saturation(PAGE, high) == pytest.approx(3.0, rel=1e-12)


def test_the_plate_must_be_colder_than_about_minus_25_degrees():
    warm = cc.layer(cc.Chamber(plate_c=-25.0))
    assert warm is not None and (f"{warm[0] * 100:.1f}", f"{warm[1] * 100:.1f}") == ("2.1", "2.6")
    assert cc.layer(cc.Chamber(plate_c=-24.0)) is None
    assert f"{cc.peak(cc.Chamber(plate_c=-35.0))[1]:.2f}" == "5.55"
    assert f"{cc.peak(cc.Chamber(plate_c=-40.0))[1]:.2f}" == "7.96"
    assert cc.track(cc.Chamber(plate_c=-24.0), cc.muons(PAGE, DOWN, cc.SEED, 1)[0]) is None


def test_four_hundred_muons_a_minute_give_or_take_twenty_and_359_in_the_first_run_s_first_minute():
    shown = cloud_figures(PAGE, DOWN)
    assert (shown.per_minute, shown.spread) == (pytest.approx(400.0, rel=1e-14), pytest.approx(20.0, rel=1e-14))
    run = cc.muons(PAGE, DOWN, cc.SEED, 1000)
    assert sum(1 for e in run if e.t_s <= 60) == 359
    assert run[-1].t_s > 60
    times = [e.t_s for e in run]
    assert times == sorted(times)
    # On average 400 a minute: the 1000th comes after about 150 s.
    assert run[-1].t_s == pytest.approx(150, rel=0.1)


def test_the_muons_come_from_cos_squared_and_cross_the_plate_evenly():
    run = cc.muons(PAGE, DOWN, 7, 20_000)
    cosines = [-e.dz for e in run]
    # Through a level floor cos θ is (1 − u)^(1/4): 1 − cos⁴(30°) = 0.4375 within 30°.
    assert 1 - math.cos(math.radians(30)) ** 4 == pytest.approx(0.4375, abs=1e-12)
    within = sum(1 for c in cosines if c >= math.cos(math.radians(30))) / len(run)
    assert within == pytest.approx(0.4375, abs=0.01)
    # cos²θ per solid angle times cos θ: the mean of cos θ is 4/5.
    assert sum(cosines) / len(run) == pytest.approx(0.8, abs=0.005)
    # The mean of tan θ is π/4: a track's length over the layer's thickness.
    assert sum(math.sqrt(1 - c * c) / c for c in cosines) / len(run) == pytest.approx(math.pi / 4, rel=0.03)
    for e in run[:50]:
        assert math.hypot(e.dx, e.dy, e.dz) == pytest.approx(1.0, abs=1e-12)
        assert 0 <= e.x_m <= 0.2 and 0 <= e.y_m <= 0.2 and e.z_m == 0.0 and e.kind == "muon"
        assert e.length_m == pytest.approx(0.1 / -e.dz, rel=1e-12)
    assert sum(e.x_m for e in run) / len(run) == pytest.approx(0.1, abs=0.002)


def test_a_track_is_the_part_of_the_path_inside_the_layer_and_the_walls():
    low, high = cc.layer(PAGE)
    seen = [cloud_track(PAGE, e) for e in cc.muons(PAGE, DOWN, cc.SEED, 400)]
    shown = [s for s in seen if s is not None]
    assert len(shown) == 381
    for s in shown:
        for x in (s.x0_m, s.x1_m, s.y0_m, s.y1_m):
            assert -1e-12 <= x <= 0.2 + 1e-12
        for z in (s.z0_m, s.z1_m):
            assert low - 1e-12 <= z <= high + 1e-12
    # A straight muon down the middle: from the layer's top to its bottom.
    straight = cc.Event("muon", 1.0, 0.1, 0.1, 0.0, 0.0, 0.0, -1.0, 0.1)
    t = cc.track(PAGE, straight)
    assert (t.x0_m, t.y0_m, t.x1_m, t.y1_m) == (0.1, 0.1, 0.1, 0.1)
    assert (t.z0_m, t.z1_m) == (pytest.approx(high, abs=1e-15), pytest.approx(low, abs=1e-15))
    # A level alpha above the layer misses it.
    above = cc.Event("alpha", 1.0, 0.1, 0.1, 0.08, 1.0, 0.0, 0.0, 0.04)
    assert cc.track(PAGE, above) is None
    # One from inside running out through the wall stops at it.
    out = cc.track(PAGE, cc.Event("alpha", 1.0, 0.19, 0.1, 0.02, 1.0, 0.0, 0.0, 0.04))
    assert (out.x0_m, out.x1_m) == (0.19, pytest.approx(0.2, abs=1e-15))


def test_the_alphas_are_radon_s_5_49_mev_11_5_a_minute_4_18_cm_at_15_degrees():
    shown = cloud_figures(PAGE, DOWN)
    assert f"{shown.alphas_per_minute:.1f}" == "11.5"
    assert f"{cc.alpha_energy_mev():.2f}" == "5.49"
    assert f"{cc.alpha_range_m(cc.alpha_energy_mev(), 15.0) * 100:.2f}" == "4.18"
    assert f"{cc.alpha_range_m(5.5, 15.0) * 100:.2f}" == "4.19"
    # At the layer's middle, −16.7 °C: 3.72 cm.
    low, high = cc.layer(PAGE)
    assert f"{cc.temperature_c(PAGE, (low + high) / 2):.1f}" == "-16.7"
    assert f"{shown.alpha_range_m * 100:.2f}" == "3.72"
    run = cloud_alphas(PAGE, cc.SEED, 200)
    assert all(e.kind == "alpha" and 0 <= e.z_m <= 0.1 for e in run)
    for e in run[:20]:
        assert e.length_m == pytest.approx(cc.alpha_range_m(shown.alpha_mev, cc.temperature_c(PAGE, e.z_m)))
        assert math.hypot(e.dx, e.dy, e.dz) == pytest.approx(1.0, abs=1e-12)
    # Even over the sphere: as many up as down.
    assert sum(e.dz for e in cc.alphas(PAGE, 3, 20_000)) / 20_000 == pytest.approx(0.0, abs=0.02)
    assert cc.alphas(cc.Chamber(radon_bq_m3=0.0), cc.SEED, 10) == ()


def test_the_muon_from_15_km_arrives_with_61_percent_and_would_with_1_3_in_ten_billion():
    f = cloud_figures(PAGE, DOWN).flight
    assert (f.top_mev, f.ground_mev) == (6_000.0, 4_000.0)
    assert (f"{f.gamma_top:.1f}", f"{f.gamma_ground:.1f}") == ("56.8", "37.9")
    assert f"{f.lab_s * 1e6:.1f}" == "50.0" and f"{f.proper_s * 1e6:.2f}" == "1.07"
    assert f"{f.dilation:.1f}" == "46.7"
    assert f"{f.survival * 100:.0f}" == "61" and f"{f.survival_without:.1e}" == "1.3e-10"
    shown = cloud_figures(PAGE, DOWN)
    assert f"{shown.per_minute_without:.1e}" == "8.3e-08"
    assert f"{shown.years_between_without:.0f}" == "23"
    assert cc.muon_rate_per_s(PAGE, DOWN, dilated=False) * 60 == pytest.approx(shown.per_minute_without, rel=1e-14)


def test_the_closed_forms_are_the_sums_of_dt_over_beta_c_and_over_beta_gamma_c():
    f = cc.descend(DOWN)
    steps = 200_000
    lab = proper = 0.0
    dx = DOWN.production_m / steps
    for k in range(steps):
        e = f.top_mev - DOWN.loss_mev_m * (k + 0.5) * dx
        beta = _beta(e)
        lab += dx / (beta * cc.LIGHT_M_S)
        proper += dx / (cc.beta_gamma(e) * cc.LIGHT_M_S)
    assert f.lab_s == pytest.approx(lab, rel=1e-9)
    assert f.proper_s == pytest.approx(proper, rel=1e-9)
    # With no loss: t = L/(βc), τ' = t/γ.
    still = cc.flight(4_000.0, 4_000.0, 15_000.0)
    assert still.lab_s == pytest.approx(15_000.0 / (_beta(4_000.0) * cc.LIGHT_M_S), rel=1e-14)
    assert still.dilation == pytest.approx(4_000.0 / cc.MUON_MEV, rel=1e-14)
    # A hair of a loss lands on the same as none.
    hair = cc.flight(4_000.0 + 1e-6, 4_000.0, 15_000.0)
    assert hair.proper_s == pytest.approx(still.proper_s, rel=1e-6)


def test_the_decay_lengths_are_24_9_and_14_9_km_and_half_would_be_gone_after_456_m():
    assert f"{cloud_figures(PAGE, DOWN).decay_length_m / 1000:.1f}" == "24.9"
    assert f"{cc.decay_length_m(2_400.0) / 1000:.1f}" == "14.9"
    assert f"{cloud_half_distance_m(0.9997):.0f}" == "456"


def test_frisch_and_smith_s_descent_slows_the_clock_8_35_times_and_leaves_396_of_563():
    def descent(top: float, bottom: float) -> cc.Flight:
        energy = lambda b: cc.MUON_MEV / math.sqrt(1 - b * b)  # noqa: E731
        return cc.flight(energy(top), energy(bottom), 1917.0)

    middle = descent(0.9952, 0.9889)
    assert f"{middle.dilation:.2f}" == "8.35"
    assert (f"{middle.gamma_top:.1f}", f"{middle.gamma_ground:.1f}") == ("10.2", "6.7")
    assert f"{descent(0.9954, 0.9881).dilation:.2f}" == "8.31"
    assert f"{descent(0.9950, 0.9897).dilation:.2f}" == "8.41"
    assert f"{middle.lab_s * 1e6:.2f}" == "6.44" and f"{middle.proper_s * 1e6:.2f}" == "0.77"
    assert f"{563 * middle.survival:.0f}" == "396" and f"{563 * middle.survival_without:.0f}" == "30"


def test_the_generator_is_galton_s():
    draws = cc._draws(cc.SEED)
    assert [next(draws) for _ in range(10)] == list(galton.uniforms(cc.SEED, 10))
    alphas = cc._draws(cc.SEED + 1)
    first = cc.alphas(PAGE, cc.SEED, 1)[0]
    wait, x = next(alphas), next(alphas)
    assert first.t_s == pytest.approx(-math.log(1 - wait) / cc.alpha_rate_per_s(PAGE), rel=1e-15)
    assert first.x_m == x * 0.2


def test_the_engine_refuses_what_no_chamber_or_muon_can_be():
    with pytest.raises(ValueError, match="5 cm to 1 m"):
        cc.Chamber(side_m=2.0)
    with pytest.raises(ValueError, match="2 to 50 cm"):
        cc.Chamber(height_m=0.01)
    with pytest.raises(ValueError, match="-60 to 40"):
        cc.Chamber(plate_c=-70.0)
    with pytest.raises(ValueError, match="at least 5 °C colder"):
        cc.Chamber(plate_c=18.0)
    with pytest.raises(ValueError, match="above 1, at most 10"):
        cc.Chamber(threshold=1.0)
    with pytest.raises(ValueError, match="10,000 Bq"):
        cc.Chamber(radon_bq_m3=-1.0)
    with pytest.raises(ValueError, match="between the plate and the lid"):
        cc.saturation(PAGE, 0.2)
    with pytest.raises(ValueError, match=r"105\.66 MeV"):
        cc.Descent(ground_mev=100.0)
    with pytest.raises(ValueError, match="100 m to 30 km"):
        cc.Descent(production_m=50.0)
    with pytest.raises(ValueError, match="0 to 1 MeV"):
        cc.Descent(loss_mev_m=-0.1)
    with pytest.raises(ValueError, match="loses energy"):
        cc.flight(1_000.0, 2_000.0, 1_000.0)
    with pytest.raises(ValueError, match="above 0 and below 1"):
        cc.half_distance_m(1.0)
    with pytest.raises(ValueError, match="3 to 9 MeV"):
        cc.alpha_range_m(10.0, 15.0)
    with pytest.raises(ValueError, match="up to 20 MeV"):
        cc.alpha_energy_mev(0.0)
    with pytest.raises(ValueError, match="2³² − 1"):
        cc.muons(PAGE, DOWN, -1, 1)
    with pytest.raises(ValueError, match="0 to 20000"):
        cc.alphas(PAGE, 1, 20_001)


def test_the_six_checks_hold():
    found = results("cloud")
    assert [r.key for r in found] == ["flux", "decay_length", "dilation", "sea_level", "alpha_range", "latent_heat"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, True, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("cloud")}
    assert (found["flux"].expected, found["flux"].measured) == (400.0, 359.0)
    assert f"{found['flux'].deviation * 100:.0f}" == "10"
    assert f"{found['decay_length'].measured / 1000:.3f}" == "14.946"
    assert f"{found['dilation'].measured:.3f}" == "8.352"
    assert f"{found['sea_level'].measured:.1f}" == "396.3"
    assert f"{found['sea_level'].deviation * 100:.1f}" == "3.8"
    assert f"{found['alpha_range'].expected * 100:.3f}" == "4.121"
    assert f"{found['alpha_range'].measured * 100:.3f}" == "4.192"
    assert f"{found['latent_heat'].measured / 1000:.2f}" == "43.39"
    assert found["flux"].setting == {"seed": 1963.0, "t_s": 60.0}
    setting = found["dilation"].setting
    assert setting["production_m"] == 1917.0
    assert f"{setting['ground_mev']:.0f}" == "711" and f"{setting['loss_mev_m'] * 1000:.1f}" == "192.3"
    assert found["decay_length"].setting == {"production_m": 15_000.0, "ground_mev": 2_400.0, "loss_mev_m": 0.0}


def test_the_prose_s_other_figures():
    # The muon from 15 km needs 23 of its mean lives to come down; the chamber holds 4 litres.
    assert f"{cc.descend(DOWN).lab_s / cc.MUON_LIFE_S:.0f}" == "23"
    assert f"{PAGE.side_m * PAGE.side_m * PAGE.height_m * 1000:.0f}" == "4"
    assert f"{DOWN.loss_mev_m * 1000:.1f}" == "133.3"
    assert f"{cc.MUON_MEV / 1000:.3f}" == "0.106"
    # Blind from −24.9 °C: a layer at −24.95, none at −24.9.
    assert cc.layer(cc.Chamber(plate_c=-24.95)) is not None
    assert cc.layer(cc.Chamber(plate_c=-24.9)) is None
    # The first minute's 359 lie a little over two standard deviations under 400.
    assert 2 < (400 - 359) / 20 < 2.1


def test_the_cases_words_work_their_figures_by_hand():
    gamma = 2400 / cc.MUON_MEV
    assert (f"{gamma:.2f}", f"{math.sqrt(gamma * gamma - 1):.2f}") == ("22.71", "22.69")
    assert f"{cc.LIGHT_M_S * cc.MUON_LIFE_S:.1f}" == "658.6"
    g0, g1 = (1 / math.sqrt(1 - b * b) for b in (0.9952, 0.9889))
    assert (f"{g0:.2f}", f"{g1:.2f}") == ("10.22", "6.73")
    top = math.sqrt(g0 * g0 - 1) - math.sqrt(g1 * g1 - 1)
    arc = math.acosh(g0) - math.acosh(g1)
    assert (f"{top:.3f}", f"{arc:.4f}", f"{top / arc:.2f}") == ("3.514", "0.4207", "8.35")
    lab = 1917 * top / ((g0 - g1) * cc.LIGHT_M_S)
    assert (f"{lab * 1e6:.3f}", f"{lab / (top / arc) * 1e6:.3f}") == ("6.441", "0.771")
    _, b, c = cc.ANTOINE
    assert (f"{b:.2f}", f"{c + 25:.2f}") == ("1631.86", "252.98")
    assert f"{(23.8 - -26.1):.0f}" == "50"
    # ASTAR's CSDA range lies 0.76 % beyond its projected range at 5.5 MeV.
    assert f"{(5.048 / 5.010 - 1) * 100:.2f}" == "0.76"
