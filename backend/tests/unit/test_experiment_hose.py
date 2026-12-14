"""The dancing hose: the cantilever's modes against their closed forms, the
roots against the determinant, the flowless and weightless hose against the
beam's frequencies, the page's garden hose (where it starts to whip, how a
little water calms it, gravity and length), the time loop, and its checks.

Every number in the page's prose (`experiments.hose.*`) and in its check
cases' words (`experiments.checks.cases.hose.*`) is asserted here.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import hose_figures, hose_loci, run_hose
from staunlabor.domain.experiments import water_hose as e

pytestmark = pytest.mark.unit

ROOT = Path(__file__).resolve().parents[3]
H = e.Hose()
BETA, GAMMA = e.mass_ratio(H), e.gravity_parameter(H)


@pytest.fixture(scope="module")
def u_cr() -> float:
    u = e.critical_speed(BETA, GAMMA)
    assert u is not None
    return u


# ── the cantilever's modes ───────────────────────────────────────────────────


def test_the_beam_s_roots_solve_its_frequency_equation_and_match_wikipedia() -> None:
    for r in range(1, e.MODES + 1):
        lam = e.beam_root(r)
        assert (r - 1) * math.pi < lam < r * math.pi
        assert abs(math.cos(lam) + 1 / math.cosh(lam)) < 4e-15
    assert round(e.beam_root(1), 4) == 1.8751 and round(e.beam_root(2), 4) == 4.6941
    assert round(e.beam_root(1) / math.pi, 6) == 0.596864 and round(e.beam_root(2) / math.pi, 5) == 1.49418
    assert round(e.beam_root(1) ** 2, 4) == 3.5160


def test_the_modes_are_orthonormal_and_their_projections_match_the_closed_forms() -> None:
    a = e.modal_integrals()
    n = len(a.lam)
    sigma = [e.mode(r).sigma for r in range(1, n + 1)]
    for i in range(n):
        for j in range(n):
            assert a.e[i][j] == pytest.approx(1.0 if i == j else 0.0, abs=1e-13)
            if i != j:
                # ∫φᵢφⱼ' = 4/((λᵢ/λⱼ)² + (−1)^(i+j)) (Païdoussis's Appendix D).
                closed = 4 / ((a.lam[i] / a.lam[j]) ** 2 + (-1) ** (i + j))
                assert a.b[i][j] == pytest.approx(closed, rel=1e-11)
        # ∫φφ' = φ(1)²/2 = 2; ∫φφ'' = λσ(2 − λσ); ∫ξφφ'' = half of it.
        assert a.b[i][i] == pytest.approx(2.0, rel=1e-13)
        ls = a.lam[i] * sigma[i]
        assert a.c[i][i] == pytest.approx(ls * (2 - ls), rel=1e-11)
        assert a.d[i][i] == pytest.approx(a.c[i][i] / 2, rel=1e-11)
        assert abs(e.mode_values(e.mode(i + 1), 1.0)[0]) == pytest.approx(2.0, rel=1e-12)
        # ∫φᵢ'φⱼ' = φᵢ(1)φⱼ'(1) − ∫φᵢφⱼ'' by parts.
        for j in range(n):
            end = e.mode_values(e.mode(i + 1), 1.0)[0] * e.mode_values(e.mode(j + 1), 1.0)[1]
            assert a.s[i][j] == pytest.approx(end - a.c[i][j], abs=1e-9 * max(1.0, abs(a.s[i][j])))


def test_gauss_and_legendre_integrate_a_polynomial_exactly() -> None:
    nodes, weights = e.gauss_legendre(e.GAUSS_NODES)
    assert sum(weights) == pytest.approx(2.0, rel=1e-15)
    # Exact up to degree 31.
    assert sum(w * x**30 for x, w in zip(nodes, weights, strict=True)) == pytest.approx(2 / 31, rel=1e-13)
    assert sum(w for _, w in e.quadrature_points()) == pytest.approx(1.0, rel=1e-15)


# ── the hose and its numbers ─────────────────────────────────────────────────


def test_the_page_s_garden_hose_in_numbers() -> None:
    assert H.stiffness_n_m2 == pytest.approx(19.4e6 * 3.27e-9, rel=1e-15)
    assert round(H.stiffness_n_m2, 4) == 0.0634
    assert round(H.mass_kg_m, 3) == 0.147
    assert round(e.water_kg_m(H), 3) == 0.201
    assert round(BETA, 2) == 0.58
    assert round(GAMMA, 1) == 53.8
    assert round(e.u_per_m_s(H), 2) == 1.78
    assert e.flow_u(H, 60.0) == pytest.approx(e.u_per_m_s(H) * e.speed_m_s(H, 60.0), rel=1e-15)
    assert e.flow_l_min(H, e.flow_u(H, 60.0)) == pytest.approx(60.0, rel=1e-14)
    # Twice as long, eight times the weight's pull.
    assert e.gravity_parameter(e.Hose(length_m=2.0)) == pytest.approx(8 * GAMMA, rel=1e-14)


def test_without_flow_and_gravity_the_roots_are_the_beam_s_frequencies() -> None:
    z = e.eigenvalues(BETA, 0.0, 0.0)
    for j in range(e.MODES):
        lam2 = e.beam_root(j + 1) ** 2
        assert z[2 * j][1] == pytest.approx(lam2, rel=1e-13)
        assert z[2 * j + 1][1] == pytest.approx(-lam2, rel=1e-13)
        assert abs(z[2 * j][0]) < 1e-10


def test_the_roots_solve_the_determinant_in_conjugate_pairs() -> None:
    for u in (0.0, 5.0, 14.0, 20.0):
        z = e.eigenvalues(BETA, GAMMA, u)
        damping, stiffness = e.matrices(BETA, GAMMA, u)
        for r in z:
            value = e.determinant(damping, stiffness, r)
            other = e.determinant(damping, stiffness, (r[0] * 1.01, r[1] * 1.01))
            assert math.hypot(*value) < 1e-8 * math.hypot(*other), (u, r)
            assert any(abs(s[0] - r[0]) + abs(s[1] + r[1]) < 1e-8 * (1 + abs(r[1])) for s in z)


def test_without_flow_the_hanging_hose_swings_like_a_pendulum() -> None:
    z = e.eigenvalues(BETA, GAMMA, 0.0)
    slowest = min(abs(r[1]) for r in z) * e.time_scale_per_s(H)
    assert round(slowest / (2 * math.pi), 2) == 0.66
    assert round(2 * math.pi / slowest, 2) == 1.51
    assert round(2 * math.pi * math.sqrt(1.0 / e.G), 2) == 2.01
    assert all(abs(r[0]) < 1e-9 for r in z), "undamped without water"


def test_the_page_s_hose_starts_to_whip_at_95_litres_a_minute(u_cr: float) -> None:
    assert round(u_cr, 2) == 14.04
    assert round(u_cr / e.u_per_m_s(H), 2) == 7.89
    assert round(e.flow_l_min(H, u_cr)) == 95
    assert not e.growing(e.eigenvalues(BETA, GAMMA, u_cr - 1e-6))
    assert e.growing(e.eigenvalues(BETA, GAMMA, u_cr + 1e-6))
    hz = e.flutter_rate(BETA, GAMMA, u_cr) * e.time_scale_per_s(H) / (2 * math.pi)
    assert round(hz, 2) == 3.66
    # The third mode: the root furthest right at u_cr is one of its two.
    z = e.eigenvalues(BETA, GAMMA, u_cr)
    assert max(range(len(z)), key=lambda i: z[i][0]) // 2 == 2


def test_a_little_water_calms_the_hose_and_more_lets_it_whip() -> None:
    flows = (0.0, *(float(q) for q in range(40, 96, 2)))
    rows = hose_loci(BETA, GAMMA, tuple(e.flow_u(H, q) for q in flows))
    rate = {q: e.growth(row) * e.time_scale_per_s(H) for q, row in zip(flows, rows, strict=True)}
    assert round(rate[40], 1) == -3.3
    assert round(1 / -rate[40], 2) == 0.30
    most = min(rate, key=lambda q: rate[q])
    assert most == 74 and round(rate[74], 1) == -5.5, "the most damping at 74 L/min"
    assert all(rate[q] < 0 for q in flows[1:]) and rate[94] > rate[74]
    assert round(e.growth(e.eigenvalues(BETA, GAMMA, e.flow_u(H, 120.0))) * e.time_scale_per_s(H), 1) == 8.6


def test_gravity_and_length_move_where_it_whips() -> None:
    flat = e.critical_speed(BETA, 0.0)
    assert flat is not None and round(flat, 2) == 9.83
    assert round(e.flow_l_min(H, flat)) == 67
    for length, litres in ((0.3, 224), (0.5, 139), (0.7, 108), (1.2, 87)):
        h = e.Hose(length_m=length)
        u = e.critical_speed(e.mass_ratio(h), e.gravity_parameter(h))
        assert u is not None and round(e.flow_l_min(h, u)) == litres, length
    assert e.FLOW_MAX_L_MIN < 224, "the shortest hose does not whip within the slider"


def test_twelve_modes_put_u_cr_a_little_lower(monkeypatch: pytest.MonkeyPatch, u_cr: float) -> None:
    longest = e.Hose(length_m=e.LENGTH_MAX_M)
    gamma_long = e.gravity_parameter(longest)
    eight_long = e.critical_speed(BETA, gamma_long)
    twelve = e.modal_integrals(12)
    monkeypatch.setattr(e, "modal_integrals", lambda n=12: twelve)
    fine, fine_long = e.critical_speed(BETA, GAMMA), e.critical_speed(BETA, gamma_long)
    assert fine is not None and eight_long is not None and fine_long is not None
    assert round((u_cr - fine) / fine * 100, 2) == 0.14
    assert round((eight_long - fine_long) / fine_long * 100, 2) == 0.15


def test_the_water_s_push_at_the_end() -> None:
    assert round(e.thrust_n(H, 95.0), 1) == 12.5
    assert e.thrust_n(H, 95.0) == pytest.approx(e.water_kg_m(H) * e.speed_m_s(H, 95.0) ** 2, rel=1e-15)
    assert e.thrust_n(H, 0.0) == 0.0


def test_the_figures_the_page_shows() -> None:
    calm, whip, still = hose_figures(H, 40.0), hose_figures(H, 120.0), hose_figures(H, 0.0)
    assert (calm.verdict, whip.verdict, still.verdict) == ("settles", "whips", "sways")
    assert calm.critical_flow_l_min is not None and round(calm.critical_flow_l_min) == 95
    assert calm.flutter_hz is not None and round(calm.flutter_hz, 2) == 3.66
    assert round(calm.rate_per_s, 1) == -3.3 and round(whip.rate_per_s, 1) == 8.6
    assert round(whip.thrust_n, 1) == 19.9
    assert (round(calm.beta, 2), round(calm.gamma, 1), round(calm.u, 2)) == (0.58, 53.8, 5.90)


def test_the_loci_follow_the_roots_from_one_flow_to_the_next() -> None:
    us = (0.0, 2.0, 7.5, 14.5)
    out = hose_loci(BETA, GAMMA, us)
    assert len(out) == 4 and all(len(row) == 2 * e.MODES for row in out)
    for u, row in zip(us, out, strict=True):
        alone = e.eigenvalues(BETA, GAMMA, u)
        assert max(abs(a[k] - b[k]) for a, b in zip(row, alone, strict=True) for k in (0, 1)) < 1e-9
    damping = [min(w[1] for w in e.omegas(row)) for row in out]
    assert damping[3] < 0 < damping[2], "past u_cr a mode's damping, Im ω, is negative"
    with pytest.raises(ValueError, match="rise"):
        hose_loci(BETA, GAMMA, (1.0, 0.5))


# ── the time loop ────────────────────────────────────────────────────────────


def test_a_nudge_sets_the_end_moving_at_half_a_metre_a_second() -> None:
    y = e.nudged(H, e.at_rest())
    n = e.MODES
    end = sum(y[n + j] * e.mode_values(e.mode(j + 1), 1.0)[0] for j in range(n)) * H.length_m
    assert end * e.time_scale_per_s(H) == pytest.approx(e.NUDGE_M_S, rel=0.01)
    assert e.NUDGE_M_S == 0.5


def test_without_water_it_swings_on_with_water_it_settles_and_past_u_cr_it_whips() -> None:
    still = run_hose(H, 0.0, 10.0)
    assert max(abs(x) for x in still.end_m[-40:]) > 0.9 * max(abs(x) for x in still.end_m)
    calm = run_hose(H, 40.0, 10.0)
    assert max(abs(x) for x in calm.end_m[-40:]) < 1e-9
    whip = run_hose(H, 120.0, 10.0)
    assert max(whip.slope_rms) == pytest.approx(e.CAP_SLOPE, rel=1e-12)
    assert max(abs(x) for x in whip.end_m[-40:]) > 0.1
    assert still.t[-1] == pytest.approx(10.0, abs=e.STEP_TAU / e.time_scale_per_s(H))


def test_the_step_is_fine_enough() -> None:
    f = e.rhs(BETA, GAMMA, 0.0)
    y0 = e.nudged(H, e.at_rest())
    coarse = e.advance(f, y0, 500)
    fine = e.advance(f, y0, 1000, e.STEP_TAU / 2)
    end = [e.deflection(y, 1.0)[0] * H.length_m for y in (coarse, fine)]
    assert abs(end[0] - end[1]) < 1e-4, "a tenth of a millimetre at the end"


def test_the_cap_scales_the_whole_state() -> None:
    y = tuple(0.3 for _ in range(2 * e.MODES))
    out = e.capped(y)
    assert e.slope_rms(out) == pytest.approx(e.CAP_SLOPE, rel=1e-12)
    assert all(v == pytest.approx(out[0]) for v in out)
    small = e.nudged(H, e.at_rest())
    assert e.capped(small) == small


@pytest.mark.parametrize(
    ("make", "words"),
    [
        (lambda: e.Hose(length_m=6), "hangs"),
        (lambda: e.Hose(inner_m=0.2), "wide"),
        (lambda: e.Hose(stiffness_n_m2=0), "stiffness"),
        (lambda: e.Hose(gravity_m_s2=-1), "gravity"),
        (lambda: e.speed_m_s(H, -1), "flow"),
        (lambda: e.matrices(1.5, 0, 0), "mass ratio"),
        (lambda: e.matrices(0.5, -1, 0), "gravity parameter"),
        (lambda: e.matrices(0.5, 0, 101), "flow speed"),
        (lambda: e.beam_root(0), "count"),
        (lambda: e.modal_integrals(13), "twelve"),
        (lambda: e.run(H, 10.0, 0.0), "run"),
    ],
)
def test_the_engine_refuses_what_is_no_such_hose(make, words: str) -> None:
    with pytest.raises(ValueError, match=words):
        make()


# ── the checks and their words ───────────────────────────────────────────────


@pytest.fixture(scope="module")
def results() -> dict[str, checks.Result]:
    return {r.key: r for r in checks.results("hose")}


def test_every_case_holds_within_its_tolerance(results: dict[str, checks.Result]) -> None:
    assert set(results) == {"root", "second", "frequency", "beck", "hanging", "thrust"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key


def test_the_figures_the_cases_words_state(results: dict[str, checks.Result]) -> None:
    assert round(results["root"].measured, 4) == 1.8751 and f"{results['root'].deviation:.0e}" == "3e-07"
    assert round(results["second"].measured, 4) == 4.6941 and f"{results['second'].deviation:.0e}" == "3e-06"
    assert round(results["frequency"].measured, 4) == 3.5160
    assert f"{results['frequency'].deviation:.0e}" == "4e-06"
    beck = results["beck"]
    assert round(beck.measured, 2) == 20.05 and round(math.sqrt(beck.measured), 3) == 4.478
    assert f"{beck.deviation:.0e}" == "1e-05"
    hanging = results["hanging"]
    assert round(hanging.measured, 3) == 6.109 and round(hanging.deviation * 100, 2) == 0.22
    assert round((6.1425 - 6.1225) / 6.1225 * 100, 2) == 0.33
    # The source's own γ at the page's hose: about 71 cm hanging.
    length = (18.9 * H.stiffness_n_m2 / ((e.water_kg_m(H) + H.mass_kg_m) * e.G)) ** (1 / 3)
    assert round(length, 2) == 0.71
    # The setting's 71 cm: nearly that γ, 19.3, and 110 L/min just above its own limit.
    near = e.Hose(length_m=0.71)
    assert round(e.gravity_parameter(near), 1) == 19.3
    near_u = e.critical_speed(e.mass_ratio(near), e.gravity_parameter(near))
    assert near_u is not None and 100 < e.flow_l_min(near, near_u) < 110
    # Beck's setting: 70 L/min just above the flat hose's 67.
    flat = e.critical_speed(BETA, 0.0)
    assert flat is not None and 66 < e.flow_l_min(H, flat) < 70
    thrust = results["thrust"]
    assert round(thrust.measured, 1) == 12.5 and thrust.deviation < 1e-15
    # The step: Q, A, U, ρQ and F to the digits the words give.
    q = 95 / 1000 / 60
    area = math.pi * 0.008**2
    assert (f"{q:.3e}", f"{area:.3e}", round(q / area, 3)) == ("1.583e-03", "2.011e-04", 7.875)
    assert (round(1000 * q, 3), round(thrust.measured, 2)) == (1.583, 12.47)
    assert round(thrust.measured / e.G, 2) == 1.27, "the weight of 1.27 kg"


def test_the_numbers_the_model_and_its_computation_name() -> None:
    assert (e.HOSE_INNER_M, e.HOSE_OUTER_M, e.WALL_KG_M3) == (0.016, 0.020, 1300.0)
    assert (e.HOSE_AREA_MOMENT_M4, e.HOSE_MODULUS_PA) == (3.27e-9, 19.4e6)
    assert (e.MODES, 2 * e.MODES) == (8, 16)
    assert (e.U_WALK, e.CRITICAL_HALVINGS, e.STEP_TAU, e.CAP_SLOPE) == (0.25, 41, 0.002, 0.5)
    assert (e.START_FLOW_L_MIN, e.FLOW_MAX_L_MIN, H.length_m) == (40.0, 150.0, 1.0)


def test_a_case_s_setting_is_what_the_page_can_set(results: dict[str, checks.Result]) -> None:
    for r in results.values():
        assert 0 <= float(r.setting["flow_l_min"]) <= e.FLOW_MAX_L_MIN, "the flow slider's range"
        assert e.LENGTH_MIN_M <= float(r.setting["length_m"]) <= e.LENGTH_MAX_M, "the length slider's range"
        assert r.setting["gravity"] in (0.0, 1.0)


def test_the_catalogue_has_every_case_in_every_language() -> None:
    for lang in ("de-CH", "en", "es", "fr", "hu", "it", "zh"):
        catalogue = json.loads((ROOT / f"frontend/src/shared/i18n/locales/{lang}.json").read_text(encoding="utf-8"))
        cases = catalogue["experiments"]["checks"]["cases"]["hose"]
        for case in checks.cases("hose"):
            words = cases[case.key]
            assert {"title", "setting", "reads", "why"} <= set(words), (lang, case.key)
            assert ("step" in words) == case.derived, (lang, case.key)
