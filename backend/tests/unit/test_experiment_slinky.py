"""The falling slinky: the chain's hanging shape, its fall and its collapse
time against Cross and Wheatland's closed forms and the tests' own
integrator, every figure the page's prose states, its checks, and the browser
cases' reach.

The figures are asserted twice where the catalogue states them: the engine's
number, and the German sentence that quotes it (the fallback language, from
which the six others are translated), so a sentence cannot keep a figure the
engine no longer gives.
"""

from __future__ import annotations

import json
import math
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import slinky as sl
from staunlabor.domain.experiments.numerics import rk4_second_order
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit

ROOT = Path(__file__).resolve().parents[3]
DE = json.loads((ROOT / "frontend/src/shared/i18n/locales/de-CH.json").read_text(encoding="utf-8"))["experiments"]
PAGE = DE["slinky"]
CASES = DE["checks"]["cases"]["slinky"]

#: Standard gravity, written out here as the checks do.
G = 9.80665

S = sl.Slinky()


def _de(x: float, digits: int) -> str:
    """A number as the German page writes it: a decimal point."""
    return f"{x:.{digits}f}"


@dataclass(frozen=True)
class Fall:
    """The page's slinky let go and stepped one and a half collapse times,
    the step at a time: what the prose says of the fall, in one pass."""

    rest: list[float]
    #: The bottom's largest move up to 99 % of the collapse time, and up to
    #: the collapse time, as the front's first push arrives.
    bottom_before_m: float
    bottom_until_m: float
    #: The centre of mass's largest miss of ½gt² over the whole fall.
    centre_miss_m: float
    #: The top, m below the hand, at the collapse time.
    top_at_collapse_m: float
    #: The closest two joints came, as a share of the closed turns' spacing.
    closest_share: float
    steps_to_collapse: int


@pytest.fixture(scope="module")
def fall() -> Fall:
    a = sl.accelerations(S)
    h = sl.step_s(S)
    rest = sl.hanging(S)
    x, v = list(rest), [0.0] * len(rest)
    centre0 = sl.centre_m(S, x)
    gap = S.closed_m / sl.PIECES
    to_collapse = round(sl.collapse_s(S) / h)
    bottom_before = bottom_until = centre_miss = 0.0
    top_at = math.nan
    closest = 1.0
    for i in range(1, round(1.5 * sl.collapse_s(S) / h) + 1):
        x, v = rk4_second_order(a, x, v, h)
        t = i * h
        if i < to_collapse:
            bottom_until = max(bottom_until, abs(x[-1] - rest[-1]))
        if i < 0.99 * to_collapse:
            bottom_before = max(bottom_before, abs(x[-1] - rest[-1]))
        if i == to_collapse:
            top_at = x[0]
        centre_miss = max(centre_miss, abs(sl.centre_m(S, x) - centre0 - 0.5 * G * t * t))
        closest = min(closest, *((x[j] - x[j - 1]) / gap for j in range(1, len(x))))
    return Fall(rest, bottom_before, bottom_until, centre_miss, top_at, closest, to_collapse)


# ── the hanging slinky ───────────────────────────────────────────────────────


def test_the_page_s_slinky_is_cross_and_wheatland_s_slinky_a():
    # Their Table I: 215.5 g, 58 mm closed, 1.26 m hanging, 86 turns; Table II:
    # k = 0.69 N/m, ξ₁ = 0.89, t_c = 0.27 s.
    assert (S.mass_kg, S.closed_m, S.stiffness_n_m, sl.TURNS) == (0.2155, 0.058, 0.69, 86)
    assert round(sl.hanging_length_m(S), 2) == 1.26
    assert round(sl.open_share(S), 2) == 0.89
    assert round(sl.collapse_s(S), 2) == 0.27


def test_the_closed_forms_are_the_integrals_of_the_hanging_profile():
    # Their Eq. (10) by a midpoint sum: the stretch ℓ₁ + (mg/k)(ξ₁ − ξ) where
    # the turns are open, ℓ₁ where they touch.
    xi1, n = sl.open_share(S), 200_000
    stretch = [S.closed_m + (S.mass_kg * G / S.stiffness_n_m) * max(0.0, xi1 - (i + 0.5) / n) for i in range(n)]
    positions, total = [], 0.0
    for d in stretch:
        positions.append(total + d / (2 * n))
        total += d / n
    assert sl.hanging_length_m(S) == pytest.approx(total, rel=1e-9)
    assert sl.hanging_centre_m(S) == pytest.approx(sum(positions) / n, rel=1e-9)


def test_hanging_each_piece_carries_the_weight_below_it_and_nothing_moves():
    rest = sl.hanging(S)
    assert rest[0] == 0.0
    # Every joint but the top, which only the hand held.
    assert max(abs(a) for a in sl.accelerations(S)(rest, [0.0] * len(rest))[1:]) < 1e-6
    # The chain against Eqs. (11) and (12): the piece where the turns begin to
    # touch, and the closed turns' give.
    assert rest[-1] == pytest.approx(sl.hanging_length_m(S), rel=1e-4)
    assert sl.centre_m(S, rest) == pytest.approx(sl.hanging_centre_m(S), rel=1e-3)


def test_a_slinky_that_takes_no_pull_to_open_hangs_with_every_turn_apart():
    b = sl.Slinky(mass_kg=0.0487, stiffness_n_m=0.22, closed_m=0.066, pretension_n=0.0)
    assert sl.open_share(b) == 1.0
    gaps = [q - p for p, q in zip(sl.hanging(b), sl.hanging(b)[1:], strict=False)]
    assert min(gaps) > b.closed_m / sl.PIECES
    # Their slinky B: the table's t_c = 0.27 s, the measured 1.14 m hanging (1 % off).
    assert round(sl.collapse_s(b), 2) == 0.27
    assert sl.hanging_length_m(b) == pytest.approx(1.14, rel=0.012)


# ── the fall ─────────────────────────────────────────────────────────────────


def test_the_bottom_does_not_move_until_the_collapse_reaches_it(fall: Fall):
    assert fall.bottom_before_m < 1e-12
    # The last per cent: the front's push through the closed bottom turns,
    # less than a nanometre.
    assert fall.bottom_until_m < 1e-9


def test_the_centre_of_mass_falls_with_g_from_the_first_instant(fall: Fall):
    assert fall.centre_miss_m < 1e-12


def test_closed_turns_press_into_each_other_by_about_an_eighth_of_their_spacing(fall: Fall):
    assert 0.85 < fall.closest_share < 0.9


@pytest.mark.parametrize(
    "s",
    [
        S,
        sl.Slinky(mass_kg=0.1, stiffness_n_m=2.0),
        sl.Slinky(mass_kg=0.3, stiffness_n_m=0.5),
        sl.Slinky(mass_kg=0.0487, stiffness_n_m=0.22, closed_m=0.066, pretension_n=0.0),
    ],
    ids=["slinky A", "light and stiff", "heavy and soft", "slinky B"],
)
def test_the_chain_s_bottom_starts_within_half_a_percent_after_t_c(s: sl.Slinky):
    ratio = sl.bottom_leaves_s(s) / sl.collapse_s(s)
    assert 1.0 < ratio < 1.005


def test_on_the_page_s_slinky_the_bottom_starts_a_tenth_of_a_percent_late():
    assert sl.bottom_leaves_s(S) / sl.collapse_s(S) == pytest.approx(1.0011, abs=1e-4)


def test_the_engine_s_loop_is_the_tests_own_integrator_s():
    a = sl.accelerations(S)
    h = sl.step_s(S)
    n = len(sl.hanging(S))

    def f(_t: float, y: list[float]) -> list[float]:
        return [*y[n:], *a(y[:n], y[n:])]

    steps = 600
    trace = rk4(f, [*sl.hanging(S), *([0.0] * n)], h, steps * h)
    run = sl.run(S, steps * h)
    assert run.top_m[-1] == pytest.approx(trace.states[0][-1], rel=1e-9)
    assert run.bottom_m[-1] == pytest.approx(trace.states[n - 1][-1], rel=1e-12)


def test_without_the_damper_the_blow_runs_ahead_of_the_front(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(sl, "CONTACT_DAMPING", 0.0)
    early = sl.bottom_leaves_s(S)
    assert early < 0.75 * sl.collapse_s(S)
    assert round(early, 2) == 0.19
    assert f"{_de(early, 2)} s" in PAGE["computed"]["contact"]


@pytest.mark.parametrize(
    ("kwargs", "words"),
    [
        ({"mass_kg": 0.01}, "20 g"),
        ({"stiffness_n_m": 0.01}, "stiffness"),
        ({"closed_m": 1.0}, "closed"),
        ({"pretension_n": -0.1}, "parts the turns"),
        ({"mass_kg": 0.025}, "four fifths"),
    ],
)
def test_the_slinky_refuses_what_cannot_hang(kwargs: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        sl.Slinky(**kwargs)


def test_a_run_lasts_more_than_nothing_and_at_most_four_collapse_times():
    with pytest.raises(ValueError, match="collapse times"):
        sl.run(S, 0.0)
    with pytest.raises(ValueError, match="collapse times"):
        sl.run(S, 4.01 * sl.collapse_s(S))


# ── the prose ────────────────────────────────────────────────────────────────


def test_at_the_exhibit_it_hangs_1_26_m():
    assert f"{_de(sl.hanging_length_m(S), 2)} m" in PAGE["at"]["hang"]


def test_89_percent_hang_open_and_about_10_turns_are_closed():
    share = sl.open_share(S)
    assert f"{round(100 * share)} %" in PAGE["model"]["open"]
    assert f"etwa {round((1 - share) * sl.TURNS)} Windungen" in PAGE["model"]["open"]


def test_the_sliders_leave_the_pretension_and_the_closed_length():
    assert f"{_de(S.pretension_n, 2)} N" in PAGE["change"]["hint"]
    assert f"{round(S.closed_m * 1000)} mm" in PAGE["change"]["hint"]


def test_in_the_wait_the_centre_falls_as_a_stone_and_the_top_nearly_all_the_way(fall: Fall):
    tc = sl.collapse_s(S)
    stone = PAGE["sweet"]["stone"]
    assert f"{_de(tc, 2)} s" in stone and _de(sl.bottom_leaves_s(S), 2) == _de(tc, 2)
    assert f"{_de(0.5 * G * tc * tc, 2)} m" in stone
    assert f"{_de(fall.top_at_collapse_m, 2)} m" in stone
    # All the way down but for the closed slinky.
    assert fall.top_at_collapse_m == pytest.approx(fall.rest[-1] - S.closed_m, abs=0.002)


def test_the_chain_s_pieces_points_equations_and_step_are_as_the_page_says(fall: Fall):
    chain, step = PAGE["computed"]["chain"], PAGE["computed"]["step"]
    assert f"{sl.PIECES} Stücke zu je zwei Windungen" in chain and sl.TURNS == 2 * sl.PIECES
    assert f"{sl.PIECES + 1} Massenpunkten" in chain
    assert f"{2 * (sl.PIECES + 1)} Gleichungen" in step
    assert sl.STEPS_PER_CONTACT == 5 and "ein Fünftel" in step
    assert f"{round(sl.step_s(S) * 1e6)} µs" in step
    assert f"rund {round(fall.steps_to_collapse, -2)} Schritte" in step
    assert f"{sl.PIECES}" in PAGE["symbols"]["n"]


# ── the checks ───────────────────────────────────────────────────────────────


@pytest.fixture
def result_of(check_results: Callable[[str], tuple[checks.Result, ...]]) -> Callable[[str], checks.Result]:
    def find(key: str) -> checks.Result:
        (found,) = [r for r in check_results("slinky") if r.key == key]
        return found

    return find


def test_every_slinky_case_holds_within_its_tolerance(check_results: Callable[[str], tuple[checks.Result, ...]]):
    results = check_results("slinky")
    assert [r.key for r in results] == ["collapse", "measured", "still", "centre", "hanging"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
        assert r.sources and all(s.url.startswith("https://") for s in r.sources)


def test_the_cases_words_state_the_figures_the_checks_compute(result_of: Callable[[str], checks.Result]):
    collapse = result_of("collapse")
    assert f"{_de(collapse.expected, 5)} s" in CASES["collapse"]["why"]
    assert f"{_de(collapse.measured, 5)} s" in CASES["collapse"]["why"]
    assert f"{_de(100 * collapse.deviation, 2)} %" in CASES["collapse"]["why"]
    assert f"ξ₁ = {_de(sl.open_share(S), 4)}" in CASES["collapse"]["step"]
    measured = result_of("measured")
    assert f"{_de(measured.expected, 2)} s" in CASES["measured"]["reads"]
    assert f"{_de(measured.measured, 2)} s" in CASES["measured"]["why"]
    assert f"{_de(100 * measured.deviation, 2)} %" in CASES["measured"]["why"]
    assert f"{_de(sl.hanging_length_m(S), 2)} m" in CASES["measured"]["setting"]
    still = result_of("still")
    assert still.measured < 1e-12
    steps = round(0.9 * sl.collapse_s(S) / sl.step_s(S))
    assert f"{steps} Schritten" in CASES["still"]["why"]
    assert f"{_de(0.9 * sl.collapse_s(S), 3)} s" in CASES["still"]["setting"]
    centre = result_of("centre")
    assert f"{_de(centre.expected, 1)} mm" in CASES["centre"]["reads"]
    assert f"{round(0.2 / sl.step_s(S))} Schritten" in CASES["centre"]["why"]
    hanging = result_of("hanging")
    assert f"{_de(hanging.expected, 5)} m" in CASES["hanging"]["why"]
    assert f"{_de(hanging.measured, 5)} m" in CASES["hanging"]["why"]


# ── the browser's cases ──────────────────────────────────────────────────────


def test_the_browser_s_cases_cross_every_branch_the_page_can_reach():
    stored: dict[str, Any] = json.loads(
        (ROOT / "frontend/src/features/experiments/simulate/engine-cases.json").read_text(encoding="utf-8")
    )
    builds = stored["slinky"]["builds"]
    assert any(b["open_share"] == 1.0 for b in builds), "a slinky that takes no pull to open"
    assert any(b["open_share"] < 1.0 for b in builds), "turns closed at the bottom"
    assert any(b["hanging_length_m"] > 2.0 for b in builds), "the longest slinky the sliders make"
    assert all(b["run"]["t"]["length"] > 300 for b in builds), "past the collapse"
