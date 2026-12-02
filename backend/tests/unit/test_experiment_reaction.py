"""The pulsing reaction: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import reaction as r

pytestmark = pytest.mark.unit

PAGE = r.Reaction()
#: The run the page shows and charts, in τ (``SHOWN_TAU`` on the page).
SHOWN_TAU = 30.0


@pytest.fixture(scope="module")
def shown() -> r.Beaker:
    return r.run(PAGE, SHOWN_TAU)


def _three_variable_period(h: float) -> float:
    """Field's full Eqs. (4)–(6), bromide ``y`` kept, by an implicit Euler of
    this test's own: ``z₁`` and ``y₁`` follow from ``x₁`` (both equations are
    linear in their own variable), which leaves one equation for ``x₁``,
    solved by bisection. The gap between the second and third flash."""
    eps = r.epsilon(PAGE)
    eps_y = 2 * PAGE.kc * r.K4 * r.MALONIC_M / (r.K2 * r.K3 * r.BROMATE_M)
    q, f = r.Q, PAGE.f
    x = r.steady_x(f, q)
    z = x
    y = f * z / (q + x)
    x *= 1 + r.NUDGE
    flashes: list[float] = []
    for i in range(round(16.0 / h)):

        def rest(v: float, x0: float = x, y0: float = y, z0: float = z) -> tuple[float, float, float]:
            z1 = (z0 + h * v) / (1 + h)
            y1 = (eps_y * y0 + h * f * z1) / (eps_y + h * (q + v))
            return eps * (v - x0) - h * (q * y1 - v * y1 + v * (1 - v)), y1, z1

        lo, hi = 0.0, max(1.0, x)
        for _ in range(80):
            mid = (lo + hi) / 2
            if rest(mid)[0] > 0:
                hi = mid
            else:
                lo = mid
        nx = (lo + hi) / 2
        _, y, z = rest(nx)
        if x < r.FLASH_X <= nx:
            flashes.append((i + (r.FLASH_X - x) / (nx - x)) * h)
        x = nx
    return flashes[2] - flashes[1]


# ── Field's numbers ──────────────────────────────────────────────────────────


def test_field_s_rate_constants_give_epsilon_0_00992_q_0_0000762_and_a_tau_of_50_s():
    assert (r.K1, r.K2, r.K3, r.K4) == (1.28, 2.4e6, 33.6, 2400.0)
    assert (r.BROMATE_M, r.MALONIC_M) == (0.06, 0.02)
    assert round(r.epsilon(PAGE), 5) == 0.00992
    assert round(r.Q, 7) == 0.0000762
    assert r.tau_s(PAGE) == pytest.approx(50.0, rel=1e-12)
    # Field writes ε = 9.90·10⁻³: his own constants give 0.2 % more.
    assert 0.002 < r.epsilon(PAGE) / 9.90e-3 - 1 < 0.0025


def test_the_engine_s_rates_are_eqs_8_and_9():
    eps = r.epsilon(PAGE)
    dx, dz = r.rates(1.0, eps, r.Q, 0.3, 0.1)
    assert dx == pytest.approx((0.3 * 0.7 - 0.1 * (0.3 - r.Q) / (0.3 + r.Q)) / eps, rel=1e-14)
    assert dz == pytest.approx(0.2, rel=1e-14)


# ── the resting state and its eigenvalues ────────────────────────────────────


@pytest.mark.parametrize("f", [0.3, 0.5, 1.0, 2.0, 3.0, 4.0])
def test_the_resting_state_solves_the_quadratic_and_stops_both_rates(f: float):
    x = r.steady_x(f, r.Q)
    assert abs(x**2 + (f + r.Q - 1) * x - r.Q * (1 + f)) <= 1e-13 * max(x * x, r.Q)
    dx, dz = r.rates(f, r.epsilon(PAGE), r.Q, x, x)
    assert abs(dx) < 1e-11 and dz == 0


def test_the_determinant_is_positive_for_every_factor_so_the_trace_alone_decides():
    eps = r.epsilon(PAGE)
    for i in range(391):
        f = 0.1 + i * 0.01
        a, b, c, d = r.jacobian(f, eps, r.Q)
        assert a * d - b * c > 0, f


def test_the_beaker_oscillates_between_f_0_505_and_2_397():
    low, high = r.onset(PAGE)
    assert (round(low, 3), round(high, 3)) == (0.505, 2.397)
    eps = r.epsilon(PAGE)
    # Hopf points: the pair is complex there and its real part changes sign.
    for edge in (low, high):
        (re, im), _ = r.eigenvalues(edge, eps, r.Q)
        assert abs(re) < 1e-6 and im > 5
    assert r.growth(r.Reaction(f=0.5)) < 0 < r.growth(r.Reaction(f=0.51))
    assert r.growth(r.Reaction(f=2.39)) > 0 > r.growth(r.Reaction(f=2.40))


def test_as_the_organic_step_slows_the_range_widens_to_one_half_and_one_plus_root_two():
    low, high = r.onset(r.Reaction(kc=1e-6))
    assert low == pytest.approx(0.5, rel=1e-3)
    assert high == pytest.approx(1 + math.sqrt(2), rel=1e-3)
    # Field's q, not zero, keeps the upper edge 3.1·10⁻⁴ below it.
    assert round(1 - high / (1 + math.sqrt(2)), 5) == 0.00031


def test_at_f_1_the_resting_state_is_an_unstable_node_and_at_2_3_it_turns_away():
    eps = r.epsilon(PAGE)
    (a, ai), (b, bi) = r.eigenvalues(1.0, eps, r.Q)
    assert ai == bi == 0 and a > b > 0
    assert round(a, 1) == 96.1
    (re, im), _ = r.eigenvalues(2.3, eps, r.Q)
    assert (round(re, 2), round(im, 2)) == (2.87, 9.26)


# ── the time loop ────────────────────────────────────────────────────────────


@pytest.mark.parametrize("h", [1e-5, 2.5e-4, 1e-3])
@pytest.mark.parametrize(("x0", "z0"), [(0.9, 0.3), (1e-4, 0.25), (0.012, 0.012), (1.0, 1.0), (2e-4, 5e-4)])
def test_each_implicit_step_lands_on_the_one_positive_root(h: float, x0: float, z0: float):
    eps = r.epsilon(PAGE)
    x1, z1 = r.implicit_step(1.0, eps, r.Q, x0, z0, h)
    assert x1 > 0
    assert z1 == pytest.approx((z0 + h * x1) / (1 + h), rel=1e-15)
    residual = eps * (x1 - x0) - h * (x1 * (1 - x1) - 1.0 * z1 * (x1 - r.Q) / (x1 + r.Q))
    assert abs(residual) <= 1e-15 * max(eps * x1, h * 1.0 * z1, 1e-300) + 1e-19


def test_the_page_s_beaker_flashes_every_7_45_tau_or_6_2_minutes(shown: r.Beaker):
    assert r.behaviour(PAGE, shown) == "flashing"
    assert len(shown.flashes_tau) == 5
    period = r.period_tau(shown)
    assert round(period, 2) == 7.45
    assert round(period * r.tau_s(PAGE) / 60, 1) == 6.2
    # It leaves its resting state at once: the first flash within a tenth of τ.
    assert shown.flashes_tau[0] < 0.1
    # The page shows 30 τ, which are 25 minutes.
    assert SHOWN_TAU * r.tau_s(PAGE) / 60 == pytest.approx(25.0, rel=1e-12)


def test_implicit_euler_s_period_runs_1_2e_4_short_at_the_page_s_step():
    fine, finer = (r.period_tau(r.run(PAGE, 16.0, h)) for h in (2.5e-4, 1.25e-4))
    shown = r.period_tau(r.run(PAGE, SHOWN_TAU))
    # The settled gap is the same from the second flash on, to 10⁻⁷.
    assert fine == pytest.approx(shown, rel=1e-7)
    reference = 2 * finer - fine
    assert round(1 - fine / reference, 5) == 0.00012


def test_the_equations_are_stiff_x_settling_up_to_180000_times_faster_than_z(shown: r.Beaker):
    eps = r.epsilon(PAGE)
    late = [i for i, t in enumerate(shown.t_tau) if t > SHOWN_TAU / 2]
    fastest = max(-(1 - 2 * shown.x[i] - 2 * r.Q * shown.z[i] / (shown.x[i] + r.Q) ** 2) / eps for i in late)
    assert round(fastest, -4) == 180000
    # Runge–Kutta's stability on the negative axis ends at h·|λ| = 2.785.
    assert f"{2.785 / fastest:.1e}" == "1.5e-05"
    assert r.STEP_TAU == 2.5e-4


def test_past_either_edge_the_beaker_rests_red_above_and_blue_below():
    above = r.Reaction(f=3.0)
    run = r.run(above, SHOWN_TAU)
    assert r.behaviour(above, run) == "resting"
    assert run.x[-1] == pytest.approx(r.steady_x(3.0, r.Q), rel=1e-9)
    assert r.blue_share(3.0, run.z[-1]) < 0.01
    below = r.Reaction(f=0.3)
    run = r.run(below, SHOWN_TAU)
    assert r.behaviour(below, run) == "resting"
    assert r.blue_share(0.3, run.z[-1]) > 0.8


def test_just_inside_the_upper_edge_the_page_s_run_ends_before_it_flashes_twice():
    near = r.Reaction(f=2.39)
    assert r.growth(near) > 0
    assert r.behaviour(near, r.run(near, SHOWN_TAU)) == "starting"


def test_the_colour_is_blue_in_proportion_to_4fz(shown: r.Beaker):
    assert r.blue_share(1.0, 0.125) == 0.5
    assert r.blue_share(1.0, 0.3) == 1.0
    # Over a swing the page's beaker runs from red to fully blue.
    shares = [r.blue_share(1.0, z) for z in shown.z[len(shown.z) // 2 :]]
    assert min(shares) < 0.002 and max(shares) == 1.0


def test_the_full_three_equations_swing_4_percent_slower_every_7_74_tau():
    coarse, fine = (_three_variable_period(h) for h in (1e-3, 5e-4))
    full = 2 * fine - coarse
    reduced = r.period_tau(r.run(PAGE, SHOWN_TAU))
    assert round(full, 2) == 7.74
    assert round(full / reduced - 1, 2) == 0.04


def test_the_reaction_refuses_what_it_cannot_be():
    with pytest.raises(ValueError):
        r.Reaction(f=0.05)
    with pytest.raises(ValueError):
        r.Reaction(kc=20.0)
    with pytest.raises(ValueError):
        r.run(PAGE, 500.0)
    with pytest.raises(ValueError):
        r.run(PAGE, 1.0, step_tau=0.02)
    with pytest.raises(ValueError):
        r.Layer(step=0.05)


# ── the thin layer ───────────────────────────────────────────────────────────


def test_the_thin_layer_takes_its_own_numbers_and_rests_past_its_upper_edge():
    layer = r.Layer()
    assert (layer.cells, layer.epsilon, layer.q, layer.f) == (100, 0.05, 0.002, 2.5)
    assert (layer.cell, layer.step) == (0.4, 0.03)
    assert r.eigenvalues(layer.f, layer.epsilon, layer.q)[0][0] < 0
    small = r.Layer(cells=12)
    state = r.layer_start(small)
    before = list(state.x)
    for _ in range(20):
        r.layer_step(small, state)
    assert state.x == pytest.approx(before, rel=1e-12)


def test_a_tap_sends_a_ring_out_to_the_rim_and_the_dish_turns_back_to_rest():
    layer = r.Layer(cells=40)
    state = r.layer_start(layer)
    rest = r.steady_x(layer.f, layer.q)
    r.layer_poke(layer, state, 20, 20)
    n = layer.cells

    def excited(row: int, col: int) -> bool:
        return state.x[row * n + col] > 0.1

    for _ in range(round(1.0 / layer.step)):
        r.layer_step(layer, state)
    # After one τ the centre is spent and a ring stands some cells out.
    ring = [d for d in range(20) if excited(20, 20 + d)]
    assert not excited(20, 20) and ring and min(ring) > 5
    for _ in range(round(14.0 / layer.step)):
        r.layer_step(layer, state)
    assert max(state.x) < 2 * rest


def test_a_wipe_sets_the_cells_under_it_back_to_rest():
    layer = r.Layer(cells=20)
    state = r.layer_start(layer)
    r.layer_poke(layer, state, 10, 10)
    assert state.x[10 * 20 + 10] == r.POKE_X
    r.layer_wipe(layer, state, 10, 10)
    rest = r.steady_x(layer.f, layer.q)
    assert state.x[10 * 20 + 10] == rest and state.z[10 * 20 + 10] == rest
    # The corners are outside the round dish and never take part.
    assert not state.inside[0] and state.x[0] == 0.0


# ── the checks ───────────────────────────────────────────────────────────────


def test_every_check_case_holds_within_its_tolerance():
    for result in checks.results("reaction"):
        assert result.deviation <= result.tolerance, (result.key, result.measured, result.expected)
