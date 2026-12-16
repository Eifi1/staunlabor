"""The inverted pendulum on a cart: the plant against Lagrange's equations and
its energy, the controller against the Riccati equation and its latency, the
verdicts and the stored map, the swing-ups and the stored paths, every figure
the page states, and its checks.

Every number in the page's prose (`experiments.cartpole.*`) and in its check
cases' words (`experiments.checks.cases.cartpole.*`) is asserted here.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import cart_pole as e
from staunlabor.domain.experiments import cart_pole_control as k
from staunlabor.domain.experiments import cart_pole_matrix as mx
from staunlabor.domain.experiments import cart_pole_paths as stored
from staunlabor.domain.experiments import cart_pole_run as r
from staunlabor.domain.experiments import cart_pole_swing as s
from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

pytestmark = pytest.mark.unit

ROOT = Path(__file__).resolve().parents[3]
ONE, TWO, THREE = e.Chain(1), e.Chain(2), e.Chain(3)
PAGE = k.Controller()


# ── the plant ────────────────────────────────────────────────────────────────


def test_the_page_s_links_are_20_cm_with_100_g_and_the_drive_has_2_g_2_m_s_and_a_metre_of_rail() -> None:
    assert (ONE.length_m, ONE.weight_kg) == (0.2, 0.1)
    assert (e.ACCEL_MAX, e.SPEED_MAX, 2 * e.RAIL_M) == (20.0, 2.0, 1.0)
    assert round(e.ACCEL_MAX / G, 1) == 2.0


def test_one_link_is_wikipedia_s_pendulum_on_a_cart() -> None:
    """``ℓθ'' − g·sin θ = ẍ·cos θ`` with Wikipedia's θ the other way round."""
    for theta, omega, a in ((0.3, 1.2, 4.0), (2.5, -3.0, -7.0)):
        (acc,) = e.accelerations(ONE, [theta], [omega], a)
        assert acc == pytest.approx((G * math.sin(theta) - a * math.cos(theta)) / 0.2, rel=1e-14)


def test_two_links_are_lagrange_s_double_pendulum_with_its_pivot_driven() -> None:
    """The textbook's equations for equal arms and masses, the pivot's
    acceleration added: ``2θ₁'' + cos(θ₁−θ₂)θ₂'' + sin(θ₁−θ₂)θ₂'² = (2g sin θ₁ − 2a cos θ₁)/l``."""
    th, om, a = [0.4, -1.1], [2.0, -0.5], 3.0
    acc = e.accelerations(TWO, th, om, a)
    d = th[0] - th[1]
    first = 2 * acc[0] + math.cos(d) * acc[1] + math.sin(d) * om[1] ** 2
    second = math.cos(d) * acc[0] + acc[1] - math.sin(d) * om[0] ** 2
    assert first == pytest.approx(2 * (G * math.sin(th[0]) - a * math.cos(th[0])) / 0.2, rel=1e-12)
    assert second == pytest.approx((G * math.sin(th[1]) - a * math.cos(th[1])) / 0.2, rel=1e-12)


@pytest.mark.parametrize("chain", [ONE, TWO, THREE])
def test_with_the_cart_not_accelerating_the_energy_is_kept(chain: e.Chain) -> None:
    n = chain.links
    y = (0.0, *(2.0 + 0.7 * i for i in range(n)), 0.3, *(3.0 - i for i in range(n)))
    f = e.rhs(chain, 0.0)
    start = e.energy(chain, y)
    for _ in range(5000):
        y = rk4(f, 0.0, y, 1e-3)
    assert e.energy(chain, y) == pytest.approx(start, rel=1e-8)


@pytest.mark.parametrize("chain", [TWO, THREE])
def test_a_push_on_the_top_weight_of_a_still_chain_turns_the_top_link_alone(chain: e.Chain) -> None:
    for start in (0.0, math.pi):
        y = (0.0, *(start,) * chain.links, 0.0, *(0.0,) * chain.links)
        rates = e.pushed(chain, y, r.NUDGE_N_S)[chain.links + 2 :]
        assert rates[:-1] == pytest.approx([0.0] * (chain.links - 1), abs=1e-15)
        assert abs(rates[-1]) == pytest.approx(r.NUDGE_N_S / (0.1 * 0.2), rel=1e-14)
    assert pytest.approx(0.05) == r.NUDGE_N_S / 0.1, "a 100 g weight set going at 5 cm/s"


def test_the_rail_s_end_is_a_braking_too_short_to_see() -> None:
    """Stopped dead equals a braking of a microsecond, stepped."""
    y0 = (0.49, 0.3, -0.2, 1.5, 0.4, -0.6)
    v = y0[3]
    y = y0
    tau = 1e-6
    f = e.rhs(TWO, -v / tau)
    for _ in range(100):
        y = rk4(f, 0.0, y, tau / 100)
    stop = e.stopped(TWO, y0)
    assert stop[3] == 0.0
    assert stop[4:] == pytest.approx(y[4:], abs=1e-4)


def test_the_written_out_sine_and_cosine_are_the_library_s_within_one_ulp() -> None:
    # Within one ulp of the library's value, and of one near the zeros, where
    # the reduction by π/2 in two parts leaves 10⁻²⁶ and the size is no guide.
    xs = [i * 0.0137 - 40.0 for i in range(5840)] + [k * math.pi / 2 for k in range(-26, 27)]
    for x in xs:
        for ours, theirs in ((mx.sin, math.sin), (mx.cos, math.cos)):
            assert abs(ours(x) - theirs(x)) <= max(math.ulp(theirs(x)), math.ulp(1.0)), x
    assert (mx.sin(0.0), mx.cos(0.0), mx.cos(math.pi)) == (0.0, 1.0, -1.0)


def test_the_upright_poles_grow_with_the_links() -> None:
    assert e.unstable_poles(ONE) == [pytest.approx(math.sqrt(G / 0.2), rel=1e-15)]
    assert round(e.unstable_poles(ONE)[0], 2) == 7.0
    two = e.unstable_poles(TWO)
    assert two == pytest.approx([math.sqrt((2 + s2) * G / 0.2) for s2 in (math.sqrt(2), -math.sqrt(2))], rel=1e-14)
    assert [round(p, 2) for p in two] == [12.94, 5.36]
    three = e.unstable_poles(THREE)
    assert [round(p, 2) for p in three] == [17.56, 10.61, 4.52]
    # λ²·l/g are the roots of x³ − 9x² + 18x − 6, the triple pendulum's.
    for p in three:
        x = p * p * 0.2 / G
        assert x**3 - 9 * x**2 + 18 * x - 6 == pytest.approx(0.0, abs=1e-11)
    assert [round(1000 / p) for p in (e.unstable_poles(ONE)[0], two[0], three[0])] == [143, 77, 57]


# ── the controller ───────────────────────────────────────────────────────────


def test_the_hold_is_the_matrix_exponential_in_closed_form() -> None:
    a, b = k.continuous(ONE)
    lam, t = math.sqrt(G / 0.2), 0.05
    phi, gamma = k.discretised(a, b, t)
    assert phi[1][1] == pytest.approx(math.cosh(lam * t), rel=1e-14)
    assert phi[1][3] == pytest.approx(math.sinh(lam * t) / lam, rel=1e-14)
    assert phi[3][1] == pytest.approx(lam * math.sinh(lam * t), rel=1e-14)
    assert gamma[0] == pytest.approx(t * t / 2, rel=1e-14)
    assert gamma[1] == pytest.approx(-(math.cosh(lam * t) - 1) / (lam * lam * 0.2), rel=1e-12)
    assert gamma[3] == pytest.approx(-math.sinh(lam * t) / (lam * 0.2), rel=1e-13)


@pytest.mark.parametrize("chain", [ONE, TWO, THREE])
def test_the_doubling_solves_the_riccati_equation(chain: e.Chain) -> None:
    dz = k.design(chain, PAGE)
    q, rr = k.weights(chain)
    assert k.riccati_residual(dz.phi, dz.gamma, q, rr, k.dare(dz.phi, dz.gamma, q, rr)) < 1e-13


def test_the_riccati_equation_iterated_as_subtracted_loses_the_cart_after_some_600_steps() -> None:
    """Why the check case iterates Joseph's form: the source's subtracted form,
    repeated from ``P = Q`` at 100 Hz, has the cart's gain at 500 steps and
    has lost it by 600."""
    from staunlabor.domain.checks import cartpole as cp

    ad, bd = cp._held(100.0)
    q, rr = k.weights(ONE)
    p = [[q[i] if i == j else 0.0 for j in range(4)] for i in range(4)]
    gains = {}
    for step in range(1, 601):
        pa = [[sum(p[i][m] * ad[m][j] for m in range(4)) for j in range(4)] for i in range(4)]
        scale = rr + sum(bd[i] * sum(p[i][m] * bd[m] for m in range(4)) for i in range(4))
        f = [sum(bd[m] * pa[m][j] for m in range(4)) / scale for j in range(4)]
        apa = [[sum(ad[m][i] * pa[m][j] for m in range(4)) for j in range(4)] for i in range(4)]
        p = [[apa[i][j] - scale * f[i] * f[j] + (q[i] if i == j else 0.0) for j in range(4)] for i in range(4)]
        gains[step] = f[0]
    exact = k.design(ONE, k.Controller(100.0, 0.0)).gain[0]
    assert gains[500] == pytest.approx(exact, rel=0.01)
    assert abs(gains[600]) < 1


def test_bryson_s_weights_are_the_page_s_bounds() -> None:
    q, rr = k.weights(TWO)
    assert q == pytest.approx([1 / 0.25, 1 / 0.04, 1 / 0.04, 1 / 4, 1 / 4, 1 / 4], rel=1e-15)
    assert rr == 1 / 400
    assert (k.ANGLE_RAD, k.TURN_RAD_S) == (0.2, 2.0)


@pytest.mark.parametrize(("chain", "latency"), [(ONE, 0.03), (TWO, 0.02), (THREE, 0.01)])
def test_the_latency_planned_in_the_state_is_the_gain_on_the_predicted_state(chain: e.Chain, latency: float) -> None:
    ctrl = k.Controller(100.0, latency)
    planned = k.design(chain, ctrl).planned
    solved = k.solve_planned(chain, ctrl)
    assert planned == pytest.approx(solved, rel=1e-8, abs=1e-9 * max(map(abs, solved)))


@pytest.mark.parametrize("chain", [ONE, TWO, THREE])
def test_the_latency_moves_no_eigenvalue_outside(chain: e.Chain) -> None:
    sizes = [k.largest_eigenvalue(k.design(chain, k.Controller(100.0, lat))) for lat in (0.0, 0.01, 0.05)]
    assert sizes == pytest.approx([sizes[0]] * 3, rel=1e-8)
    assert sizes[0] < 1


def test_the_page_s_controller_samples_100_times_a_second_one_sample_late() -> None:
    assert (PAGE.rate_hz, PAGE.latency_s, k.delay(PAGE)) == (100.0, 0.01, 1)
    assert [round(k.largest_eigenvalue(k.design(c, PAGE)), 3) for c in (ONE, TWO, THREE)] == [0.985, 0.987, 0.989]


# ── the verdict and the map ──────────────────────────────────────────────────


@pytest.mark.parametrize("chain", [ONE, TWO, THREE])
def test_the_page_s_controller_holds_every_chain(chain: e.Chain) -> None:
    assert r.holds(chain, PAGE)


def test_the_least_sample_rates_without_latency() -> None:
    assert r.holds(ONE, k.Controller(2.0, 0.0))
    for chain, rate in ((TWO, 5.11), (THREE, 22.5)):
        assert r.holds(chain, k.Controller(rate * 1.002, 0.0))
        assert not r.holds(chain, k.Controller(rate * 0.998, 0.0))


def test_the_most_latency_at_100_hz() -> None:
    assert r.holds(ONE, k.Controller(100.0, 0.2))
    assert r.holds(TWO, k.Controller(100.0, 0.12)) and not r.holds(TWO, k.Controller(100.0, 0.13))
    assert r.holds(THREE, k.Controller(100.0, 0.01)) and not r.holds(THREE, k.Controller(100.0, 0.02))


def test_the_stored_map_is_the_engine_s_verdict() -> None:
    limits = {links: dict(row) for links, row in stored.LIMITS.items()}
    assert limits[1][100.0] == 0.2 and limits[2][100.0] == 0.12 and limits[3][100.0] == 0.01
    assert limits[3][200.0] == 0.015 and limits[2][200.0] == 0.13
    assert limits[2][5.0] is None and limits[3][20.0] is None and limits[3][30.0] == 0.0
    assert all(latency == 0.2 for rate, latency in limits[1].items() if rate in (5.0, 10.0, 20.0, 50.0, 200.0))
    assert r.holds(THREE, k.Controller(200.0, 0.015)) and not r.holds(THREE, k.Controller(200.0, 0.02))
    assert r.holds(TWO, k.Controller(200.0, 0.13)) and not r.holds(TWO, k.Controller(200.0, 0.135))


def test_the_same_nudge_costs_each_link_more_acceleration_and_rail() -> None:
    peaks = []
    for chain in (ONE, TWO, THREE):
        run = r.run(chain, PAGE, "upright", 3.0)
        assert run.failed == ""
        peaks.append((round(max(map(abs, run.accel)), 1), round(100 * max(map(abs, run.x_m)), 1)))
    assert peaks == [(4.1, 1.9), (14.7, 5.2), (20.0, 15.8)]


def test_too_late_three_links_fall() -> None:
    run = r.run(THREE, k.Controller(100.0, 0.05), "upright", 3.0)
    assert run.failed in ("fell", "rail")


# ── the swing-ups ────────────────────────────────────────────────────────────


def test_the_swing_up_s_numbers_are_the_page_s() -> None:
    assert (s.SWING_ACCEL, s.SWING_GAIN, s.CENTRE_X, s.CENTRE_V) == (8.0, 10.0, 10.0, 5.0)
    assert s.CATCH_RAD == 0.35 and round(math.degrees(s.CATCH_RAD)) == 20
    assert s.PIECES == 16 and r.VERDICT_S == 5.0
    assert [len(row) for row in stored.LIMITS.values()] == [15, 15, 15]
    assert (stored.LIMITS[1][0][0], stored.LIMITS[1][-1][0]) == (2.0, 200.0)
    from staunlabor.domain.experiments.cart_pole_matrix import SQUARINGS

    assert SQUARINGS == 30
    # Glück, Eder and Kugi's arms: 0.323 + 0.419 + 0.484 m.
    assert round(0.323 + 0.419 + 0.484, 2) == 1.23


def test_the_energy_law_raises_the_energy_while_below_the_top() -> None:
    for y in ((0.0, 2.8, 0.0, 1.0), (0.0, -2.0, 0.0, 3.0), (0.0, 3.1, 0.0, -0.5)):
        a = s.energy_law(ONE, y)
        rate = -ONE.weight_kg * a * ONE.length_m * y[3] * math.cos(y[1])
        assert rate > 0


def test_one_link_swings_up_by_its_energy_and_is_caught() -> None:
    run = r.run(ONE, PAGE, "swing", 5.0)
    caught = run.t[run.modes.index("balance")]
    assert round(caught, 2) == 1.62
    assert run.failed == "" and run.modes[-1] == "balance"
    assert abs(run.angles_deg[-1][0]) < 0.5
    assert round(100 * max(map(abs, run.x_m))) == 31


@pytest.mark.parametrize("links", [2, 3])
def test_a_stored_path_lands_its_links_upright_at_rest(links: int) -> None:
    path = stored.PATHS[links]
    end = s.path_end(e.Chain(links), path)
    assert max(abs(e.wrapped(t)) for t in end[:links]) < 1e-6
    assert max(abs(w) for w in end[links:]) < 1e-5
    assert s.path_cart(path, path.duration_s) == pytest.approx((0.0, 0.0), abs=1e-12)
    accel, speed, travel = s.path_limits(path)
    assert accel <= 0.9 * e.ACCEL_MAX and speed <= 0.9 * e.SPEED_MAX and travel <= 0.85 * e.RAIL_M + 1e-9


def test_the_paths_durations_and_what_they_ask_of_the_drive() -> None:
    assert (stored.PATHS[2].duration_s, stored.PATHS[3].duration_s) == (2.0, 2.5)
    two = [round(v, 2) for v in s.path_limits(stored.PATHS[2])]
    assert two == [12.6, 1.76, 0.42]
    three = [round(v, 2) for v in s.path_limits(stored.PATHS[3])]
    assert [round(three[0], 1), three[1], three[2]] == [12.2, 1.7, 0.3]


@pytest.mark.parametrize("links", [2, 3])
def test_two_and_three_links_swing_up_along_their_path_and_stay(links: int) -> None:
    chain = e.Chain(links)
    run = r.run(chain, PAGE, "swing", stored.PATHS[links].duration_s + 2.0, stored.PATHS[links])
    assert run.failed == ""
    assert run.modes[-1] == "balance"
    assert max(abs(a) for a in run.angles_deg[-1]) < 2.0


def test_the_engine_refuses_what_is_no_such_exhibit() -> None:
    with pytest.raises(ValueError, match="one, two or three"):
        e.Chain(4)
    with pytest.raises(ValueError, match="samples at"):
        k.Controller(1.0, 0.0)
    with pytest.raises(ValueError, match="latency"):
        k.Controller(100.0, 0.3)
    with pytest.raises(ValueError, match="one coefficient"):
        s.SwingPath(2.0, (1, 2), (0.0,))
    with pytest.raises(ValueError, match="along a path"):
        r.run(TWO, PAGE, "swing", 1.0)


# ── the checks and their words ───────────────────────────────────────────────


@pytest.fixture(scope="module")
def results() -> dict[str, checks.Result]:
    return {res.key: res for res in checks.results("cartpole")}


def test_every_case_holds_within_its_tolerance(results: dict[str, checks.Result]) -> None:
    assert set(results) == {"pole", "double", "hold", "riccati", "energy", "swing"}
    for res in results.values():
        assert res.deviation <= res.tolerance, res.key


def test_the_figures_the_cases_words_state(results: dict[str, checks.Result]) -> None:
    assert round(results["pole"].expected, 4) == 7.0024 and results["pole"].deviation == 0.0
    assert round(results["double"].expected, 4) == 12.9387 and results["double"].deviation == 0.0
    assert round(results["hold"].expected, 4) == 1.2553 and results["hold"].deviation < 1e-14
    assert round(results["riccati"].expected, 2) == -118.68 and results["riccati"].deviation < 1e-13
    assert round(results["energy"].expected, 4) == 0.5127 and results["energy"].deviation < 1e-8
    assert results["swing"].measured < 1e-5


def test_a_case_s_setting_is_what_the_page_can_set(results: dict[str, checks.Result]) -> None:
    for res in results.values():
        assert res.setting["links"] in (1, 2, 3)
        rate = float(res.setting.get("rate_hz", 100.0))
        assert k.RATE_MIN_HZ <= rate <= k.RATE_MAX_HZ


def test_the_catalogue_has_every_case_in_every_language() -> None:
    for lang in ("de-CH", "en", "es", "fr", "hu", "it", "zh"):
        catalogue = json.loads((ROOT / f"frontend/src/shared/i18n/locales/{lang}.json").read_text(encoding="utf-8"))
        cases = catalogue["experiments"]["checks"]["cases"]["cartpole"]
        for case in checks.cases("cartpole"):
            words = cases[case.key]
            assert {"title", "setting", "reads", "why"} <= set(words), (lang, case.key)
            assert ("step" in words) == case.derived, (lang, case.key)
