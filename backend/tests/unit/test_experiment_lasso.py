"""The lasso chain: the hanging loop against the still chain's catenary, the
pull λv² in its links, the kinks a knock makes, the thrown loop's shape and
its centre of mass against the closed forms, the stepping against the tests'
own integrator, every figure the page's prose states, its checks, and the
browser cases' reach.

The figures are asserted twice where the catalogue states them: the engine's
number, and the German sentence that quotes it (the fallback language, from
which the six others are translated), so a sentence cannot keep a figure the
engine no longer gives.
"""

from __future__ import annotations

import itertools
import json
import math
from collections.abc import Callable
from dataclasses import replace
from functools import cache
from pathlib import Path
from typing import Any

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks import lasso as lasso_checks
from staunlabor.domain.experiments import lasso as la
from staunlabor.domain.experiments import lasso_drift_m_s
from staunlabor.domain.experiments.numerics import rk4_second_order
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit

ROOT = Path(__file__).resolve().parents[3]
DE = json.loads((ROOT / "frontend/src/shared/i18n/locales/de-CH.json").read_text(encoding="utf-8"))["experiments"]
PAGE = DE["lasso"]
CASES = DE["checks"]["cases"]["lasso"]

#: Standard gravity, written out here as the checks do.
G = 9.80665

L = la.Lasso()
FREE = la.Lasso(gravity_m_s2=0.0, drag_per_s=0.0)


def _de(x: float, digits: int) -> str:
    """A number as the German page writes it: a decimal point."""
    return f"{x:.{digits}f}"


def _stepped(lasso: la.Lasso, x: list[float], u: list[float], time_s: float, on_wheel: bool = True):
    a = la.accelerations(lasso, on_wheel)
    for _ in range(round(time_s / la.STEP_S)):
        x, u = rk4_second_order(a, x, u, la.STEP_S)
    return x, u


@cache
def _hung(lasso: la.Lasso, time_s: float) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """The loop run round its wheel for ``time_s`` from the start."""
    x, u = _stepped(lasso, *la.start(lasso), time_s)
    return tuple(x), tuple(u)


def _shape(lasso: la.Lasso) -> la.Hanging:
    return la.hanging(la.spacing_m(lasso) * la.BEADS)


# ── the hanging loop ─────────────────────────────────────────────────────────


def test_the_page_s_chain_is_2_4_m_in_80_beads_over_a_wheel_of_0_3_m():
    assert (la.BEADS, la.LENGTH_M, la.WHEEL_M, la.AXLE_M) == (80, 2.4, 0.3, 1.5)
    assert (L.speed_m_s, L.density_kg_m, L.gravity_m_s2, L.drag_per_s) == (6.0, 0.1, G, 0.1)
    assert la.rest_m() == pytest.approx(0.03)
    assert la.bead_kg(L) == pytest.approx(0.003)


def test_the_hanging_catenary_leaves_the_rim_along_it_and_takes_the_chain_s_length():
    shape = _shape(L)
    phi, c = shape.leave_rad, shape.catenary_m
    leave_x = la.WHEEL_M * math.cos(phi)
    # Its slope where it leaves is the rim's there: cot φ.
    assert math.sinh(leave_x / c) == pytest.approx(math.cos(phi) / math.sin(phi), rel=1e-12)
    length = 2 * c * math.sinh(leave_x / c) + la.WHEEL_M * (math.pi + 2 * phi)
    assert length == pytest.approx(la.spacing_m(L) * la.BEADS, rel=1e-12)
    # It meets the rim at the point it leaves from.
    base = shape.bottom_m - c
    assert base + c * math.cosh(leave_x / c) == pytest.approx(-la.WHEEL_M * math.sin(phi), abs=1e-12)


def test_the_start_runs_every_bead_along_the_loop_at_the_rim_s_speed():
    x, u = la.start(L)
    for i in range(la.BEADS):
        assert math.hypot(u[2 * i], u[2 * i + 1]) == pytest.approx(L.speed_m_s, rel=1e-12)
        j = (i + 1) % la.BEADS
        # Along the chain: the velocity points to the next bead, a chord away.
        chord = (x[2 * j] - x[2 * i], x[2 * j + 1] - x[2 * i + 1])
        cos = (chord[0] * u[2 * i] + chord[1] * u[2 * i + 1]) / (math.hypot(*chord) * L.speed_m_s)
        assert cos > 0.95


def test_it_hangs_as_a_still_chain_leaving_the_wheel_10_degrees_below_the_axle_in_a_12_cm_bend():
    shape = _shape(L)
    assert round(math.degrees(shape.leave_rad)) == 10
    assert round(shape.catenary_m * 100) == 12
    assert "10° unter der Achse" in PAGE["model"]["hanging"]
    assert "Bogen von 12 cm Radius" in PAGE["model"]["hanging"]


def test_without_gravity_and_drag_the_hanging_shape_stands_and_pulls_with_lambda_v_squared():
    x0, _ = la.start(FREE)
    x, _ = _hung(FREE, 0.3)
    reference = tuple(x0)
    moved = max(abs(lasso_checks._across(reference, x[2 * i], x[2 * i + 1])[1]) for i in range(la.BEADS))
    # A centimetre at most on a loop 0.94 m tall: the start's stretch settling.
    assert moved < 0.01
    pulls = [la.link_n(FREE, list(x), i) for i in range(la.BEADS)]
    assert all(abs(p / la.pull_n(FREE) - 1) < 0.04 for p in pulls)


def test_the_pull_is_lambda_v_squared_3_60_n_and_the_weight_below_adds_to_it():
    assert la.pull_n(L) == pytest.approx(3.6)
    assert "Bei 6 m/s und 0.1 kg pro Meter sind das 3.60 N" in PAGE["model"]["pull"]
    shape = _shape(L)
    bottom = la.pull_n(L) + L.density_kg_m * G * shape.catenary_m
    top = la.pull_n(L) + L.density_kg_m * G * (shape.catenary_m + shape.depth_m)
    weight = PAGE["model"]["weight"]
    assert f"unten {_de(bottom, 2)} N" in weight
    assert f"verlässt, {_de(top, 2)} N" in weight


def test_the_model_s_links_pull_1_to_3_percent_under_the_formula_at_6_m_s():
    """Along the strand that runs down, the links below where it leaves the
    rim, after half a second: what the trick's chart draws."""
    x, _ = _hung(L, 0.5)
    shape = _shape(L)
    leave_y = -la.WHEEL_M * math.sin(shape.leave_rad)
    under = []
    for i in range(la.BEADS):
        j = (i + 1) % la.BEADS
        mx, my = (x[2 * i] + x[2 * j]) / 2, (x[2 * i + 1] + x[2 * j + 1]) / 2
        if mx > 0 and my < leave_y:
            formula = la.pull_n(L) + L.density_kg_m * G * (shape.catenary_m + my - shape.bottom_m)
            under.append(1 - la.link_n(L, list(x), i) / formula)
    assert len(under) > 15
    assert min(under) >= 0.01 and max(under) <= 0.035
    assert "bei 6 m/s 1 bis 3 %" in PAGE["sweet"]["numbers"]


def test_the_bottom_s_pull_in_the_model_is_lambda_v_squared_and_the_weight_less_the_stretch():
    x, _ = _hung(L, 1.0)
    shape = _shape(L)
    formula = la.pull_n(L) + L.density_kg_m * G * shape.catenary_m
    assert la.bottom_n(L, list(x)) == pytest.approx(formula, rel=0.02)


def test_the_mass_per_metre_changes_only_the_pull_not_the_shape_or_the_motion():
    heavy = replace(L, density_kg_m=0.5)
    assert la.start(heavy) == la.start(L)
    x, u = la.start(L)
    assert la.accelerations(heavy, True)(x, u) == pytest.approx(la.accelerations(L, True)(x, u), rel=1e-12)
    assert la.pull_n(heavy) == pytest.approx(5 * la.pull_n(L))
    assert "ändert nur den Zug, nicht die Form" in PAGE["change"]["hint"]


# ── the kinks ────────────────────────────────────────────────────────────────


def test_a_short_kink_creeps_against_the_chain_where_the_pull_is_more_than_lambda_v_squared():
    """The formula: nought without gravity; on the hanging loop slower at the
    bottom than up at the wheel; less at a faster wheel."""
    shape = _shape(L)
    assert lasso_drift_m_s(FREE, 0.3) == 0.0
    bottom, top = la.drift_m_s(L, 0.0), la.drift_m_s(L, shape.depth_m)
    assert 0 < bottom < top
    assert la.drift_m_s(replace(L, speed_m_s=10.0), 0.0) < bottom
    assert "unten in der Schlaufe fast still, weiter oben wandert er langsam zum Rad hinauf" in PAGE["at"]["knock"]


def _upstream_front(lasso: la.Lasso, times: tuple[float, float]) -> tuple[float, float]:
    """Where the kink against the chain stands on the strand that runs down,
    m along the chain from its highest bead, at two times after the page's
    knock at 0.2 s."""
    x, u = (list(v) for v in _hung(lasso, 0.2))
    top = max(range(la.BEADS), key=lambda i: x[2 * i + 1])
    reference = tuple(x[2 * top :] + x[: 2 * top])
    u = la.tap(x, u, la.TAP_X_M, la.TAP_Y_M)
    first, _ = _stepped(lasso, x, u, times[0])
    second, _ = _stepped(lasso, x, u, times[1])

    def front(state: list[float]) -> float:
        points = sorted(
            lasso_checks._across(reference, state[2 * i], state[2 * i + 1])
            for i in range(la.BEADS)
            if state[2 * i] > 0 and state[2 * i + 1] < -0.02
        )
        half = max(o for _, o in points) / 2
        return next(
            s1 + (half - o1) * (s2 - s1) / (o2 - o1)
            for (s1, o1), (s2, o2) in itertools.pairwise(points)
            if (o1 - half) * (o2 - half) < 0
        )

    return front(first), front(second)


def test_on_the_hanging_loop_a_kink_high_up_creeps_up_to_the_wheel():
    # 5 cm towards the wheel in 0.35 s, against the chain's run.
    before, after = _upstream_front(replace(L, drag_per_s=0.0), (0.05, 0.4))
    assert before - after > 0.04


def test_without_gravity_the_kink_against_the_chain_stays_where_it_was_struck():
    # 2 cm downstream in 0.35 s, a short kink's slip: under half the other's
    # creep, and the other way.
    before, after = _upstream_front(FREE, (0.05, 0.4))
    assert abs(after - before) < 0.025


def test_a_tap_far_from_the_chain_misses_it():
    x, u = la.start(L)
    assert la.nearest(x, la.TAP_X_M, la.TAP_Y_M)[1] < la.TAP_NEAR_M
    with pytest.raises(ValueError, match="15 cm"):
        la.tap(x, u, 1.0, -1.0)


# ── the throw ────────────────────────────────────────────────────────────────


def test_the_thrown_loop_s_centre_flies_as_one_body_under_linear_drag():
    """x(t) and y(t) of a body under gravity and Stokes drag, from the centre's
    own place and speed at the throw: the links' pulls cancel to rounding."""
    x, u = (list(v) for v in _hung(L, 0.2))
    u = la.throw(u)
    cx, cy = la.centre_m(x)
    vx = sum(u[0::2]) / la.BEADS
    vy = sum(u[1::2]) / la.BEADS
    t = 0.5
    x, u = _stepped(L, x, u, t, on_wheel=False)
    gamma = L.drag_per_s
    decay = 1 - math.exp(-gamma * t)
    ex = cx + vx / gamma * decay
    ey = cy - G / gamma * t + (vy + G / gamma) / gamma * decay
    nx, ny = la.centre_m(x)
    assert nx == pytest.approx(ex, abs=1e-12)
    assert ny == pytest.approx(ey, abs=1e-12)


def test_the_loop_sways_1_2_mm_s_on_the_wheel_before_the_page_s_throw():
    _, u = _hung(L, 0.2)
    sway = abs(sum(u[0::2]) / la.BEADS)
    assert f"{_de(sway * 1000, 1)} mm/s" in CASES["travel"]["why"]


def test_thrown_at_2_m_s_it_lands_after_0_67_s_1_30_m_further_on():
    r = la.run(L, 3.0, throw_s=1.0)
    assert r.landed_s is not None
    flight = r.landed_s - 1.0
    sample = round(1.0 / (la.STEP_S * la.SAMPLE_STEPS))
    travel = la.centre_m(list(r.x))[0] - r.centre_x_m[sample]
    travel_words = PAGE["model"]["travel"]
    assert f"nach {_de(flight, 2)} s, {_de(travel, 2)} m weiter vorn" in travel_words
    assert (la.THROW_X_M_S, la.THROW_Y_M_S) == (2.0, 2.0)
    assert "mit 2 m/s nach vorn und 2 m/s nach oben" in PAGE["play"]["hint"]
    assert f"mit {_de(L.drag_per_s, 1)} pro Sekunde" in travel_words
    assert min(r.x[1::2]) <= -la.AXLE_M


def test_a_run_stops_where_the_thrown_loop_lands_and_lasts_at_most_a_minute():
    r = la.run(L, 2.0, throw_s=0.0)
    assert r.landed_s is not None and r.t[-1] < r.landed_s
    with pytest.raises(ValueError, match="at most"):
        la.run(L, 0.0)
    with pytest.raises(ValueError, match="at most"):
        la.run(L, 61.0)


# ── the stepping ─────────────────────────────────────────────────────────────


def test_the_engine_s_loop_is_the_tests_own_integrator_s():
    a = la.accelerations(L, True)
    n = 2 * la.BEADS

    def f(_t: float, y: list[float]) -> list[float]:
        return [*y[n:], *a(list(y[:n]), list(y[n:]))]

    steps = 100
    x0, u0 = la.start(L)
    trace = rk4(f, [*x0, *u0], la.STEP_S, steps * la.STEP_S)
    x, _ = _stepped(L, list(x0), list(u0), steps * la.STEP_S)
    for k in (0, 1, n // 2, n - 1):
        assert x[k] == pytest.approx(trace.states[k][-1], abs=1e-12)


def test_the_step_is_well_inside_runge_kutta_s_reach():
    quickest = 2 * math.sqrt(la.link_n_m(L) / la.bead_kg(L))
    assert quickest * la.STEP_S == pytest.approx(1.667, abs=0.001)


def test_the_chain_s_beads_equations_stretch_and_step_are_as_the_page_says():
    chain, step = PAGE["computed"]["chain"], PAGE["computed"]["step"]
    assert f"{_de(la.LENGTH_M, 1)} m lange Kette in {la.BEADS} Perlen, {round(la.rest_m() * 100)} cm" in chain
    stretch_top = (la.spacing_m(replace(L, speed_m_s=la.MAX_SPEED_M_S)) - la.rest_m()) / la.rest_m()
    stretch = (la.spacing_m(L) - la.rest_m()) / la.rest_m()
    assert stretch_top == pytest.approx(la.STRETCH, rel=0.05)
    assert f"bei 10 m/s um {round(100 * la.STRETCH)} % dehnen, bei 6 m/s um {_de(100 * stretch, 1)} %" in step
    assert f"die {4 * la.BEADS} Gleichungen" in step
    assert f"Schritten von {_de(la.STEP_S * 1000, 1)} ms, {round(1 / la.STEP_S)} in der Sekunde" in step
    assert f"über {round(la.TEETH_M * 100)} cm" in PAGE["computed"]["wheel"]
    assert f"{round(la.GRIP_PER_S)} pro Sekunde" in PAGE["symbols"]["kappa"]
    assert f"{round(la.rest_m() * 100)} cm" in PAGE["symbols"]["a0"]
    assert la.BEADS == 80 and "Achtzigstel" in PAGE["symbols"]["m"]


@pytest.mark.parametrize(
    ("kwargs", "words"),
    [
        ({"speed_m_s": 11.0}, "wheel runs"),
        ({"speed_m_s": -1.0}, "wheel runs"),
        ({"density_kg_m": 0.01}, "20 g"),
        ({"gravity_m_s2": 25.0}, "gravity"),
        ({"drag_per_s": 2.0}, "drag"),
    ],
)
def test_the_lasso_refuses_what_cannot_run(kwargs: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        la.Lasso(**kwargs)


def test_the_hanging_shape_needs_more_chain_than_half_the_rim():
    with pytest.raises(ValueError, match="longer than half the rim"):
        la.hanging(0.5)


# ── the checks ───────────────────────────────────────────────────────────────


@pytest.fixture
def result_of(check_results: Callable[[str], tuple[checks.Result, ...]]) -> Callable[[str], checks.Result]:
    def find(key: str) -> checks.Result:
        (found,) = [r for r in check_results("lasso") if r.key == key]
        return found

    return find


def test_every_lasso_case_holds_within_its_tolerance(check_results: Callable[[str], tuple[checks.Result, ...]]):
    results = check_results("lasso")
    assert [r.key for r in results] == ["pull", "running", "standing", "shape", "travel"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
        assert r.sources and all(s.url.startswith("https://") for s in r.sources)


def test_the_cases_words_state_the_figures_the_checks_compute(result_of: Callable[[str], checks.Result]):
    pull = result_of("pull")
    assert f"{_de(pull.expected, 1)} N" in CASES["pull"]["reads"]
    assert f"{_de(pull.measured, 3)} N" in CASES["pull"]["why"]
    assert f"{_de(100 * pull.deviation, 2)} %" in CASES["pull"]["why"]
    stretch = (la.spacing_m(FREE) - la.rest_m()) / la.rest_m()
    assert f"um {_de(100 * stretch, 1)} % dehnen" in CASES["pull"]["why"]
    running = result_of("running")
    assert f"{_de(running.expected, 0)} m/s" in CASES["running"]["reads"]
    assert f"{_de(running.measured, 2)} m/s" in CASES["running"]["why"]
    assert f"{_de(100 * running.deviation, 2)} %" in CASES["running"]["why"]
    standing = result_of("standing")
    assert f"−{_de(-standing.measured, 3)} m/s" in CASES["standing"]["why"]
    assert round(L.speed_m_s / -standing.measured, -2) == 400 and "Vierhundertstel" in CASES["standing"]["why"]
    shape = result_of("shape")
    assert f"{_de(shape.measured, 1)} mm" in CASES["shape"]["why"]
    tall = la.WHEEL_M - _shape(L).bottom_m
    assert f"bei {_de(tall, 1)} m Höhe" in CASES["shape"]["why"]
    travel = result_of("travel")
    assert f"{_de(travel.expected, 4)} m" in CASES["travel"]["reads"]
    assert f"{_de(travel.measured, 4)} m" in CASES["travel"]["why"]
    assert f"{_de(100 * travel.deviation, 3)} %" in CASES["travel"]["why"]


def test_the_cases_set_the_page_s_inputs_and_say_when_the_clock_stops():
    stops = {
        "pull": (0.2, "nach 0.2 s angehalten"),
        "running": (0.228, "nach 0.228 s angehalten"),
        "standing": (0.45, "nach 0.45 s angehalten"),
        "shape": (0.7, "nach 0.7 s angehalten"),
        "travel": (0.7, "0.5 s danach angehalten"),
    }
    for case in lasso_checks.CASES:
        assert set(case.setting) <= {"speed_m_s", "gravity_m_s2", "drag_per_s", "tap_s", "throw_s", "time_s"}
        time_s, words = stops[case.key]
        assert case.setting["time_s"] == pytest.approx(time_s)
        assert words in CASES[case.key]["setting"]


# ── the browser's cases ──────────────────────────────────────────────────────


def test_the_browser_s_cases_cross_every_branch_the_page_can_reach():
    stored: dict[str, Any] = json.loads(
        (ROOT / "frontend/src/features/experiments/simulate/engine-cases.json").read_text(encoding="utf-8")
    )
    builds = stored["lasso"]["builds"]
    assert any(b["lasso"]["gravity_m_s2"] == 0 for b in builds), "a chain without gravity"
    assert any(b["drift_m_s"][0] > 0 for b in builds), "a hanging loop whose kinks creep"
    assert stored["lasso"]["run"]["tap_s"] < stored["lasso"]["run"]["throw_s"], "tapped on the wheel, then thrown"
    assert stored["lasso"]["flight"]["run"]["landed_s"] is not None, "a thrown loop that lands"
