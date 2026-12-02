"""Brownian motion's engine against Stokes, Einstein and Sutherland and the
table of water's measured viscosities, and every figure its page states.

The second computation is written here: the viscosity's table typed out
again, ``D`` from the SI's Boltzmann constant, the generator against
Mulberry32's published first draw and against the Galton board's copy, the
normals' mean and variance, a run's squares added up afresh.
"""

from __future__ import annotations

import itertools
import math
import statistics

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import brownian, galton

pytestmark = pytest.mark.unit

#: Wikipedia's "Viscosity", §Water, the table: mPa·s by °C.
TABLE = {10: 1.3059, 20: 1.0016, 30: 0.79722, 50: 0.54652, 70: 0.40355, 90: 0.31417}


@pytest.fixture(scope="module")
def run() -> brownian.Walk:
    return brownian.walk(brownian.DROPLETS, brownian.STEPS, brownian.EXHIBIT_SEED)


# ── the viscosity and D ──────────────────────────────────────────────────────


def test_the_viscosity_formula_stays_within_0_6_percent_of_the_table_from_10_to_90_degrees():
    off = {c: brownian.viscosity_mpa_s(float(c)) / eta - 1 for c, eta in TABLE.items()}
    assert max(abs(v) for v in off.values()) < 0.006
    # The worst row, the case's words: 0.57 % at 90 °C; at 20 °C 0.19 %.
    assert max(off, key=lambda c: abs(off[c])) == 90
    assert round(off[90] * 100, 2) == 0.57
    assert round(off[20] * 100, 2) == 0.19
    assert round(brownian.viscosity_mpa_s(20.0), 4) == 1.0035


def test_the_viscosity_falls_from_1_31_to_0_32_mpa_s_between_10_and_90_degrees():
    assert round(brownian.viscosity_mpa_s(10.0), 2) == 1.31
    assert round(brownian.viscosity_mpa_s(90.0), 2) == 0.32
    temperatures = [10 + i for i in range(81)]
    etas = [brownian.viscosity_mpa_s(float(c)) for c in temperatures]
    assert all(a > b for a, b in itertools.pairwise(etas))


def test_d_is_the_heats_push_over_stokes_drag():
    for r in (0.2, 0.5, 1.0, 2.0):
        for c in (10.0, 20.0, 55.5, 90.0):
            eta_pa_s = brownian.viscosity_mpa_s(c) * 1e-3
            by_hand = 1.380649e-23 * (c + 273.15) / (6 * math.pi * eta_pa_s * r * 1e-6)
            assert brownian.diffusion_um2_s(r, c) == pytest.approx(by_hand * 1e12, rel=1e-13)


def test_the_exhibits_droplet_has_0_43_um2_per_s_and_goes_0_93_um_in_a_second_and_4_1_in_the_run():
    f = brownian.figures(brownian.EXHIBIT_RADIUS_UM, brownian.EXHIBIT_CELSIUS)
    assert (brownian.EXHIBIT_RADIUS_UM, brownian.EXHIBIT_CELSIUS) == (0.5, 20.0)
    assert round(f.diffusion_um2_s, 2) == 0.43
    assert round(f.second_um, 2) == 0.93
    assert round(f.run_um, 1) == 4.1
    assert round(f.step_um, 2) == 0.21
    assert f.viscosity_mpa_s == brownian.viscosity_mpa_s(20.0)
    assert f.second_um == pytest.approx(brownian.spread_um(0.5, 20.0, 1.0), rel=1e-15)
    assert f.run_um == pytest.approx(brownian.spread_um(0.5, 20.0, 20.0), rel=1e-15)


def test_four_times_as_long_is_twice_as_far():
    one = brownian.spread_um(0.5, 20.0, 4.0)
    assert brownian.spread_um(0.5, 20.0, 16.0) == pytest.approx(2 * one, rel=1e-15)
    assert brownian.spread_um(0.5, 20.0, 0.0) == 0.0


def test_the_smallest_droplet_has_ten_times_the_largests_d_and_goes_3_2_times_as_far():
    small, large = brownian.diffusion_um2_s(0.2, 20.0), brownian.diffusion_um2_s(2.0, 20.0)
    assert small / large == pytest.approx(10, rel=1e-14)
    assert round(math.sqrt(small / large), 1) == 3.2


def test_from_10_to_90_degrees_d_grows_5_3_times_the_heat_28_percent_the_thinning_4_1_times():
    ratio = brownian.diffusion_um2_s(0.5, 90.0) / brownian.diffusion_um2_s(0.5, 10.0)
    heat = brownian.kelvin(90.0) / brownian.kelvin(10.0)
    thinning = brownian.viscosity_mpa_s(10.0) / brownian.viscosity_mpa_s(90.0)
    assert ratio == pytest.approx(heat * thinning, rel=1e-14)
    assert round(ratio, 1) == 5.3
    assert round((heat - 1) * 100) == 28
    assert round(thinning, 1) == 4.1


def test_a_droplet_forgets_its_push_in_under_a_microsecond_even_the_largest_in_the_coldest_water():
    worst = brownian.relaxation_s(brownian.LARGEST_UM, brownian.COLDEST_C, 1000.0)
    assert worst < 1e-6
    assert round(worst * 1e6, 2) == 0.68
    assert worst < brownian.STEP_S / 10_000
    # m/(6π·η·r) written out.
    r = 2e-6
    mass = 4 / 3 * math.pi * r**3 * 1000.0
    assert worst == pytest.approx(mass / (6 * math.pi * brownian.viscosity_mpa_s(10.0) * 1e-3 * r), rel=1e-13)


def test_the_run_is_400_pictures_of_0_05_s_500_droplets_40_drawn_in_a_40_um_field():
    assert (brownian.STEPS, brownian.STEP_S, brownian.STEPS * brownian.STEP_S) == (400, 0.05, 20.0)
    assert (brownian.DROPLETS, brownian.DRAWN, brownian.FIELD_UM, brownian.EXHIBIT_SEED) == (500, 40, 40.0, 1905)


def test_the_constants_the_legends_name_are_the_sis_and_the_sources():
    assert brownian.BOLTZMANN_J_K == 1.380649e-23
    assert (brownian.WATER_A_MPA_S, brownian.WATER_B_K, brownian.WATER_C_K) == (0.02939, 507.88, 149.3)
    assert (brownian.SMALLEST_UM, brownian.LARGEST_UM, brownian.COLDEST_C, brownian.WARMEST_C) == (0.2, 2.0, 10.0, 90.0)


# ── the generator and the walk ───────────────────────────────────────────────


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it():
    # Mulberry32's first draw from seed 1, as its reference implementation gives it.
    assert brownian.uniforms(1, 1) == (0.6270739405881613,)
    assert brownian.uniforms(1874, 50) == galton.uniforms(1874, 50)
    assert brownian.uniforms(2**32 - 1, 8) == galton.uniforms(2**32 - 1, 8)


def test_the_polar_method_keeps_the_points_inside_the_circle_and_stretches_them():
    u = brownian.uniforms(7, 40)
    pairs = brownian.normals(7, 5)
    i, made = 0, []
    while len(made) < 5:
        a, b = 2 * u[i] - 1, 2 * u[i + 1] - 1
        i += 2
        s = a * a + b * b
        if 0 < s < 1:
            f = math.sqrt(-2 * math.log(s) / s)
            made.append((a * f, b * f))
    assert pairs == tuple(made)


def test_the_normals_have_mean_0_and_variance_1_and_the_two_of_a_pair_are_uncorrelated():
    pairs = brownian.normals(brownian.EXHIBIT_SEED, 50_000)
    xs = [p[0] for p in pairs]
    ys = [p[1] for p in pairs]
    n = len(xs)
    # Four standard errors: the mean's 1/√n, the variance's √(2/n).
    for v in (xs, ys):
        assert abs(statistics.fmean(v)) < 4 / math.sqrt(n)
        assert abs(statistics.pvariance(v) - 1) < 4 * math.sqrt(2 / n)
    assert abs(statistics.correlation(xs, ys)) < 4 / math.sqrt(n)
    # A share of the draws beyond two sigma, as the normal has it: 4.55 %.
    beyond = sum(abs(x) > 2 for x in xs) / n
    assert abs(beyond - 0.0455) < 4 * math.sqrt(0.0455 * 0.9545 / n)


def test_a_walk_starts_at_naught_and_adds_one_pair_of_normals_per_step(run):
    assert len(run.starts) == len(run.xs) == len(run.ys) == brownian.DROPLETS
    assert all(len(path) == brownian.STEPS + 1 for path in run.xs + run.ys)
    assert all(path[0] == 0.0 for path in run.xs + run.ys)
    assert all(0 <= a < 1 and 0 <= b < 1 for a, b in run.starts)
    # The stream: the starts' draws first, then droplet 0's pairs.
    small = brownian.walk(2, 3, 11)
    u = brownian.uniforms(11, 4)
    assert small.starts == ((u[0], u[1]), (u[2], u[3]))
    first = brownian.walk(1, 1, 11)
    assert first.starts == ((u[0], u[1]),)


def test_the_same_seed_is_the_same_run_and_the_next_seed_another(run):
    again = brownian.walk(brownian.DROPLETS, brownian.STEPS, brownian.EXHIBIT_SEED)
    assert again == run
    other = brownian.walk(brownian.DROPLETS, brownian.STEPS, brownian.EXHIBIT_SEED + 1)
    assert other.xs[0] != run.xs[0]


def test_the_runs_squares_are_the_mean_of_x2_and_y2_over_every_droplet(run):
    s = brownian.squares(run)
    j = 137
    by_hand = sum(run.xs[i][j] ** 2 + run.ys[i][j] ** 2 for i in range(brownian.DROPLETS)) / (2 * brownian.DROPLETS)
    assert s[j] == pytest.approx(by_hand, rel=1e-12)
    assert s[0] == 0.0
    m = brownian.measured_um2(0.5, 20.0, run)
    variance = 2 * brownian.diffusion_um2_s(0.5, 20.0) * brownian.STEP_S
    assert m[j] == pytest.approx(s[j] * variance, rel=1e-15)


def test_the_exhibits_run_follows_2dt_within_its_standard_error(run):
    s = brownian.squares(run)
    error = 1 / math.sqrt(brownian.DROPLETS)
    assert round(error * 100, 1) == 4.5
    assert round(error * 100, 2) == 4.47
    # At its end, at a quarter and at half the run, within three standard errors.
    for j in (100, 200, brownian.STEPS):
        assert abs(s[j] / j - 1) < 3 * error
    # The page's words: 17.27 µm² after 20 s, 0.7 % above the line by hand.
    measured = brownian.measured_um2(0.5, 20.0, run)[-1]
    assert round(measured, 2) == 17.27


def test_many_runs_scatter_about_the_line_by_one_over_root_n():
    # Twenty runs of 100 droplets over 40 steps: the end's relative deviations
    # have a mean near naught and a spread near 1/√100.
    ends = [brownian.squares(brownian.walk(100, 40, seed))[-1] / 40 - 1 for seed in range(20)]
    assert abs(statistics.fmean(ends)) < 4 * 0.1 / math.sqrt(20)
    assert 0.05 < statistics.pstdev(ends) < 0.16


# ── the checks ───────────────────────────────────────────────────────────────


def test_every_brownian_case_holds_and_the_figures_its_words_name_are_these():
    results = {r.key: r for r in checks.results("brownian")}
    assert set(results) == {"viscosity", "stokes_einstein", "warm", "small", "run"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    v = results["viscosity"]
    assert (v.expected, round(v.measured, 4), round(v.deviation * 100, 2), v.tolerance) == (1.0016, 1.0035, 0.19, 0.006)
    d = results["stokes_einstein"]
    assert (round(d.expected, 4), round(d.measured, 4), round(d.deviation * 100, 2)) == (0.4288, 0.4279, 0.19)
    w = results["warm"]
    assert (round(w.expected, 3), round(w.measured, 3), round(w.tolerance * 100, 1)) == (2.905, 2.910, 1.2)
    assert round(brownian.kelvin(70.0) / brownian.kelvin(20.0), 2) == 1.17
    s = results["small"]
    assert s.expected == 10 and round(s.measured, 12) == 10
    # The slips its words name: r² or √r in place of r.
    assert (round(s.expected**2), round(math.sqrt(s.expected), 2)) == (100, 3.16)
    r = results["run"]
    assert (round(r.expected, 2), round(r.measured, 2)) == (17.15, 17.27)
    assert round(r.deviation * 100, 1) == 0.7
    assert round(r.tolerance * 100, 1) == 13.4
    assert r.derived


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "call",
    [
        lambda: brownian.viscosity_mpa_s(9.9),
        lambda: brownian.viscosity_mpa_s(90.1),
        lambda: brownian.diffusion_um2_s(0.19, 20.0),
        lambda: brownian.diffusion_um2_s(2.01, 20.0),
        lambda: brownian.spread_um(0.5, 20.0, -1.0),
        lambda: brownian.relaxation_s(0.5, 20.0, 0.0),
        lambda: brownian.uniforms(-1, 1),
        lambda: brownian.uniforms(2**32, 1),
        lambda: brownian.uniforms(0, -1),
        lambda: brownian.normals(0, -1),
        lambda: brownian.walk(0, 10, 1),
        lambda: brownian.walk(brownian.MOST_DROPLETS + 1, 10, 1),
        lambda: brownian.walk(10, 0, 1),
        lambda: brownian.walk(10, brownian.MOST_STEPS + 1, 1),
        lambda: brownian.walk(10, 10, 2**32),
    ],
)
def test_the_microscope_refuses_what_it_cannot_show(call):
    with pytest.raises(ValueError):
        call()
