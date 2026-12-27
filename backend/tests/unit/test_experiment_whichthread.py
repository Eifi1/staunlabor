"""Which thread snaps (``two_threads.py``): every figure the page's prose states, the closed form against the motion stepped through in time, the
border and the narrow windows against pulls tried one by one, and the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import whichthread as checks
from staunlabor.domain.experiments import two_threads as engine

pytestmark = pytest.mark.unit

G = 9.80665
PAGE = engine.Pull()
JERK = replace(PAGE, pull_s=0.05)
PULLS = [
    PAGE,
    JERK,
    engine.Pull("sewing", 0.01, 1.2, 0.1),
    engine.Pull("sewing", 3.0, 1.2, 1.0),
    engine.Pull("sewing", 0.17, 0.1, 0.5),
    engine.Pull("fishing", 0.3, 0.05, 1.0),
    engine.Pull("fishing", 3.0, 0.05, 0.1),
]


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_titles_give_their_figures() -> None:
    assert {case.key: f"{case.measured():.3f}" for case in checks.CASES} == {
        "swing": "0.341",
        "jerk": "0.063",
        "again": "0.130",
        "slow": "0.553",
        "border": "0.114",
        "best": "0.114",
    }


def test_the_threads_are_shima_s() -> None:
    assert engine.THREADS == {"sewing": (12.0, 170 * 0.5), "fishing": (30.0, 120 * 1.0)}
    assert (PAGE.thread, PAGE.pull_s, PAGE.mass_kg, PAGE.length_m) == ("sewing", 1.0, 0.5, 0.5)
    # "fmax/mg = 12/(0.5 × 9.8) ≃ 2.45".
    shown = engine.figures(PAGE, 0)
    assert f"{shown.strength_n / shown.weight_n:.2f}" == "2.45"


def test_a_pull_of_one_second_snaps_the_upper_thread_with_the_hand_at_6_6_newtons() -> None:
    slow = engine.figures(PAGE, 1)
    assert slow.breaks == "upper"
    assert f"{slow.break_s:.2f}" == "0.55"
    assert f"{slow.lower_break_n:.1f}" == "6.6" and f"{slow.weight_n:.1f}" == "4.9"
    assert slow.upper_break_n == pytest.approx(12)


def test_a_jerk_of_50_ms_snaps_the_lower_while_the_upper_carries_6_5() -> None:
    jerk = engine.figures(JERK, 1)
    assert jerk.breaks == "lower" and jerk.break_s == 0.05
    assert jerk.lower_break_n == pytest.approx(12) and f"{jerk.upper_break_n:.1f}" == "6.5"
    assert f"{100 * jerk.ball_m:.1f}" == "1.0"
    # Of the pull's 12 N only 1.6 have come through the ball.
    assert f"{jerk.upper_break_n - jerk.weight_n:.1f}" == "1.6"


def test_the_border_is_at_0_114_s_a_third_of_the_ball_s_swing() -> None:
    shown = engine.figures(PAGE, 0)
    assert f"{shown.border_s:.3f}" == "0.114" and f"{shown.swing_s:.2f}" == "0.34"
    assert round(shown.border_s / shown.swing_s, 2) == 0.34
    assert shown.windows_s == ()


def test_the_border_is_longest_for_a_ball_of_540_grams() -> None:
    shown = engine.figures(PAGE, 0)
    assert f"{shown.best_mass_kg:.2f}" == "0.54" and f"{shown.best_mass_kg * G / 12:.2f}" == "0.44"
    assert f"{shown.best_border_s:.3f}" == "0.114"
    # 1.35·√(d/g), d = 7.1 cm.
    stretch = 12 / 170
    assert f"{100 * stretch:.1f}" == "7.1"
    assert f"{shown.best_border_s / math.sqrt(stretch / G):.2f}" == "1.35"
    masses = [k / 1000 for k in range(50, 1201)]
    borders = [engine.figures(replace(PAGE, mass_kg=m), 0).border_s for m in masses]
    assert masses[borders.index(max(borders))] == 0.541
    assert max(borders) <= shown.best_border_s
    # Lighter and heavier: 100 g and 1.2 kg.
    assert f"{engine.figures(replace(PAGE, mass_kg=0.1), 0).border_s:.3f}" == "0.070"
    assert f"{engine.figures(replace(PAGE, mass_kg=1.2), 0).border_s:.3f}" == "0.029"


def test_a_ball_of_100_grams_has_one_window_of_slower_pulls() -> None:
    light = replace(PAGE, mass_kg=0.1)
    ((opens, closes),) = engine.figures(light, 0).windows_s
    assert (f"{opens:.3f}", f"{closes:.3f}") == ("0.167", "0.210")
    said = {t: engine.figures(replace(light, pull_s=t), 1).breaks for t in (0.05, 0.1, 0.19, 0.25)}
    assert said == {0.05: "lower", 0.1: "upper", 0.19: "lower", 0.25: "upper"}
    # They begin where the thread holds 7.8 times the ball's weight: some 157 g.
    counts = [len(engine.figures(replace(PAGE, mass_kg=m), 0).windows_s) for m in (0.157, 0.158)]
    assert counts == [1, 0]
    assert f"{12 / (0.157 * G):.1f}" == "7.8"


def test_in_the_slow_pull_the_upper_always_carries_more_and_the_border_is_under_half_a_swing() -> None:
    for k in range(201):
        now = engine.figures(PAGE, k / 200)
        assert now.upper_n > now.lower_n
    for thread, grams, length in itertools.product(engine.THREADS, range(50, 1201, 50), (0.1, 0.5, 1.0)):
        shown = engine.figures(engine.Pull(thread, 1.0, grams / 1000, length), 0)
        assert shown.border_s < shown.swing_s / 2
    assert f"{engine.figures(replace(PAGE, mass_kg=1.2), 0).weight_n:.1f}" == "11.8"
    # Twice the thread is half as stiff.
    long = engine.figures(replace(PAGE, length_m=1.0), 0)
    assert long.stiffness_n_m == engine.figures(PAGE, 0).stiffness_n_m / 2


@pytest.mark.parametrize("pull", PULLS)
def test_the_snap_is_where_the_border_and_the_windows_say(pull) -> None:
    shown = engine.figures(pull, 0)
    ranges = [(0.0, shown.border_s), *shown.windows_s]
    for k in range(400):
        tried = 0.01 * 300 ** (k / 399)
        inside = any(a < tried < b for a, b in ranges)
        assert (engine.figures(replace(pull, pull_s=tried), 0).breaks == "lower") == inside


@pytest.mark.parametrize("pull", PULLS)
def test_the_forces_are_the_motion_stepped_through_in_time(pull) -> None:
    end = engine.figures(pull, 1)
    k, m = end.stiffness_n_m, pull.mass_kg
    steps = 20_000
    dt, x, v = end.break_s / steps, 0.0, 0.0
    for n in range(steps):
        # Leapfrog.
        v += (end.strength_n * n * dt / pull.pull_s - k * x) / m * dt / 2
        x += v * dt
        v += (end.strength_n * (n + 1) * dt / pull.pull_s - k * x) / m * dt / 2
        if (n + 1) % 5000 == 0:
            now = engine.figures(pull, (n + 1) / steps)
            assert now.ball_m == pytest.approx(x, rel=1e-4)
            assert now.upper_n == pytest.approx(m * G + k * x, rel=1e-4)


@pytest.mark.parametrize("pull", PULLS)
def test_no_thread_carries_more_than_it_holds_and_none_goes_slack(pull) -> None:
    rows = [engine.figures(pull, k / 200) for k in range(201)]
    assert rows[0].lower_n == 0 and rows[0].upper_n == pytest.approx(pull.mass_kg * G)
    for a, b in itertools.pairwise(rows):
        assert b.upper_n >= a.upper_n - 1e-12 and b.lower_n > a.lower_n
    assert max(max(r.upper_n, r.lower_n) for r in rows) == pytest.approx(rows[0].strength_n)
    # The page's film takes 3 s and is never quicker than the pull.
    assert rows[0].break_s < 3


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"thread": "wool"}, "sewing or for fishing"),
        ({"pull_s": 0.009}, "0.01 to 3 s"),
        ({"pull_s": math.nan}, "0.01 to 3 s"),
        ({"mass_kg": 1.21}, "0.05 to 1.2 kg"),
        ({"length_m": 0.09}, "0.1 to 1 m"),
    ],
)
def test_refuses_a_pull_out_of_bounds(change, says) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("share", [-0.1, 1.1, math.nan])
def test_refuses_a_moment_outside_the_pull(share) -> None:
    with pytest.raises(ValueError, match="between the pull's start and the snap"):
        engine.figures(PAGE, share)
