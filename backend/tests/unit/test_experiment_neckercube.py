"""The cube that flips by itself (``bistable_cube.py``, the page ``neckercube``): the model against its own equations and
limits, the reading of waits against waits set by hand, the drawing's two cubes, and every figure the page states."""

from __future__ import annotations

import math
import statistics
from functools import lru_cache

import pytest

from staunlabor.domain.checks import neckercube as checks
from staunlabor.domain.experiments import bistable_cube as engine
from staunlabor.domain.experiments.bistable_cube import NeckerFigures, Rivalry, density, figures, read, run, waits

START = Rivalry()
SEED = checks.SEED

#: Stetza and Kayser 2026: people, the mean wait and its scatter, s, and how many a lognormal curve fitted best.
STETZA = {"people": 20, "mean_s": 3.96, "scatter_s": 2.93, "lognormal": 18}
#: Pastukhov et al. 2013: observers at the Necker cube, their mean wait and how far they differ, s; the gamma shape.
OBSERVERS, OBSERVED_S, OBSERVED_APART_S = 5, 6.6, 5.0
SHAPE, SHAPE_APART = 3.7, 0.7
#: Polgári et al. 2020: the median wait with the cube each one saw for longer anyway, s, when just looking and when
#: holding on to it; and with the other cube.
LIKED_S = {"look": 4.12, "hold": 6.04}
OTHER_S = {"look": 2.94, "hold": 2.54}


@lru_cache(maxsize=64)
def ten_minutes(r: Rivalry, seed: int = SEED) -> tuple[engine.Run, NeckerFigures]:
    done = run(r, seed, engine.RUN_S)
    return done, figures(r, done.flips)


def number(value: float | None) -> float:
    assert value is not None
    return value


# ── the drawing ──────────────────────────────────────────────────────────────


def test_two_cubes_fit_the_same_twelve_lines() -> None:
    # x = X + cZ and y = Y + dZ for the one cube; the other has near and far exchanged and is seen from the other side.
    c, d = 0.4, 0.3
    corners = [(x, y, z) for x in (0, 1) for y in (0, 1) for z in (0, 1)]
    one = {(x + c * z, y + d * z) for x, y, z in corners}
    other = {(x + c - c * z, y + d - d * z) for x, y, z in corners}
    assert {(round(x, 9), round(y, 9)) for x, y in one} == {(round(x, 9), round(y, 9)) for x, y in other}


# ── the model ────────────────────────────────────────────────────────────────


def test_without_noise_and_flips_the_model_rests_where_its_equations_say() -> None:
    r = Rivalry(noise=0)
    r1, r2, a1, a2 = run(r, 1, 120).samples[-1]
    assert (a1, a2) == pytest.approx((r1, r2), abs=1e-6)
    assert r2 == pytest.approx(1 / (1 + math.exp(-(0.5 - 1.75 * r1 - 0.25 * r2) / 0.1)), abs=1e-6)
    assert r2 > 100 * r1


def test_the_noise_scatters_as_it_is_set() -> None:
    # With both readings held down for good only the noise moves an activity; its inverse gives the noise back.
    r = Rivalry(fatigue=0, noise=0.1, grip=1)
    logits = [0.1 * math.log(s[1] / (1 - s[1])) for s in run(r, 3, 600).samples[50:] if s[1] > s[0]]
    assert statistics.pstdev(logits) == pytest.approx(0.1, rel=0.15)


def test_a_step_half_as_long_changes_the_clock_by_less_than_a_thousandth(monkeypatch: pytest.MonkeyPatch) -> None:
    clock = Rivalry(fatigue=1, noise=0)
    whole = number(engine.own_s(clock))
    monkeypatch.setattr(engine, "STEP_S", 0.001)
    assert number(engine.own_s(clock)) == pytest.approx(whole, rel=1e-3)


def test_the_same_seed_gives_the_same_run_and_a_shorter_run_is_its_beginning() -> None:
    long, short = run(START, 5, 60), run(START, 5, 20)
    assert run(START, 5, 20) == short
    assert short.samples == long.samples[:201]
    assert short.flips == tuple(t for t in long.flips if t <= 20)
    assert len(long.samples) == 601
    assert run(START, 6, 60).flips != long.flips


# ── the reading ──────────────────────────────────────────────────────────────


def test_waits_set_by_hand_are_read_as_they_were_set() -> None:
    assert waits([1, 3, 6]) == (2, 3)
    assert waits([]) == waits([4]) == ()
    # 2, 4, 6 twice: mean 4, variance 16/5 = 3.2, shape 5, scale 0.8, the peak at 3.2.
    r = read([2, 4, 6, 2, 4, 6])
    assert (r.count, r.mean_s) == (6, 4)
    assert r.scatter_s == pytest.approx(math.sqrt(3.2))
    assert r.shape == pytest.approx(5)
    assert r.likely_s == pytest.approx(3.2)


def test_too_few_waits_say_nothing_and_equal_ones_are_a_clock() -> None:
    few = read([1, 2, 3, 4, 5])
    assert (few.count, few.mean_s, few.scatter_s, few.shape, few.likely_s) == (5, None, None, None, None)
    clock = read([2.0] * 6)
    assert (clock.mean_s, clock.scatter_s, clock.shape, clock.likely_s) == (2, 0, None, 2)


def test_waits_wilder_than_chance_are_likeliest_at_once() -> None:
    r = read([0.1, 0.1, 0.1, 0.1, 0.1, 10])
    assert number(r.shape) < 1
    assert r.likely_s == 0


@pytest.mark.parametrize("shape", [0.7, 1, 3.7, 26])
def test_the_gamma_curve_holds_everything_and_has_its_mean(shape: float) -> None:
    step = 0.001
    row = [(step * (i + 0.5), density(4, shape, step * (i + 0.5))) for i in range(60_000)]
    assert sum(p for _, p in row) * step == pytest.approx(1, abs=0.01)
    assert sum(t * p for t, p in row) * step == pytest.approx(4, abs=0.01)


def test_the_gamma_curve_peaks_where_the_reading_says() -> None:
    r = read([2, 4, 6, 2, 4, 6])
    peak = number(r.likely_s)
    at = density(4, 5, peak)
    assert at > density(4, 5, peak - 0.01)
    assert at > density(4, 5, peak + 0.01)
    # Shape 1 is the exponential distribution.
    assert density(4, 1, 2) == pytest.approx(math.exp(-0.5) / 4)


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"fatigue": 1.1}, "naught to 1"),
        ({"fatigue": math.nan}, "naught to 1"),
        ({"noise": 0.36}, "naught to 0.35"),
        ({"noise": -0.1}, "naught to 0.35"),
        ({"grip": 0.9}, "1 to 2"),
        ({"recover_s": 0.5}, "1 to 8 seconds"),
        ({"recover_s": math.inf}, "1 to 8 seconds"),
    ],
)
def test_a_rivalry_out_of_bounds_is_refused(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        Rivalry(**change)


def test_bad_seeds_lengths_flips_and_curves_are_refused() -> None:
    for seed in (-1, 2**32, 0.5, True):
        with pytest.raises(ValueError, match="32 bits"):
            run(START, seed, 10)  # type: ignore[arg-type]
    for seconds in (0.5, 601, math.nan):
        with pytest.raises(ValueError, match="1 to 600 seconds"):
            run(START, 1, seconds)
    for flips in ([2, 1], [1, 1], [math.nan]):
        with pytest.raises(ValueError, match="one after another"):
            waits(flips)
    for bad in ((0, 1, 1), (1, 0, 1), (1, 1, 0)):
        with pytest.raises(ValueError, match="above naught"):
            density(*bad)


# ── what the page says ───────────────────────────────────────────────────────


def test_the_starts_figures() -> None:
    _, f = ten_minutes(START)
    assert round(number(f.reading.mean_s), 1) == 4.8
    assert round(number(f.reading.scatter_s), 1) == 2.5
    assert round(number(f.reading.shape), 1) == 3.7
    assert round(number(f.reading.likely_s), 1) == 3.5
    assert round(f.per_minute) == 13
    assert f.reading.count == 112
    assert f.own_s is None


def test_fatigue_alone_never_flips_jolts_alone_seldom_and_both_together_often() -> None:
    fatigue, _ = ten_minutes(Rivalry(noise=0))
    jolts, _ = ten_minutes(Rivalry(fatigue=0))
    both, _ = ten_minutes(START)
    assert (len(fatigue.flips), len(jolts.flips), len(both.flips)) == (0, 5, 127)
    # Other draws: a handful to a dozen against more than a hundred.
    assert all(4 <= len(ten_minutes(Rivalry(fatigue=0), seed)[0].flips) <= 12 for seed in range(1, 6))
    assert all(len(ten_minutes(START, seed)[0].flips) > 110 for seed in range(1, 9))


def test_other_draws_of_the_start_have_other_shapes() -> None:
    drawn = [ten_minutes(START, seed)[1].reading for seed in range(1, 9)]
    shapes = [number(r.shape) for r in drawn]
    assert (round(min(shapes), 1), round(max(shapes), 1)) == (2.8, 4.4)
    means = [number(r.mean_s) for r in drawn]
    assert (round(min(means), 1), round(max(means), 1)) == (4.3, 5.0)


def test_only_a_strong_fatigue_flips_by_itself_and_then_like_a_clock() -> None:
    clock, f = ten_minutes(Rivalry(fatigue=1, noise=0))
    assert round(number(f.own_s), 1) == 4.9
    assert (f.reading.shape, f.reading.scatter_s) == (None, 0)
    assert f.reading.mean_s == pytest.approx(number(f.own_s))
    assert engine.own_s(Rivalry(fatigue=0.85, noise=0)) is None
    assert engine.own_s(Rivalry(fatigue=0.9, noise=0)) is not None
    assert len(clock.flips) > 100


def test_a_little_noise_keeps_the_clock_nearly_regular_and_much_makes_it_chance() -> None:
    nearly = number(ten_minutes(Rivalry(fatigue=1, noise=0.05))[1].reading.shape)
    assert round(nearly) == 22
    chance = number(ten_minutes(Rivalry(fatigue=0, noise=0.2))[1].reading.shape)
    assert round(chance, 1) == 1.2


def test_what_the_page_quotes_from_the_studies() -> None:
    assert engine.PEOPLE == {"look": 14.75, "hold": 13.83, "hurry": 23.67}
    assert engine.LOOK_S == 60
    # Trying to hold on kept the liked cube longer, though it flipped about as often.
    assert LIKED_S["hold"] > LIKED_S["look"]
    assert all(OTHER_S[task] < LIKED_S[task] for task in LIKED_S)
    assert (LIKED_S["look"], LIKED_S["hold"]) == (4.12, 6.04)
    assert (STETZA["people"], STETZA["mean_s"], STETZA["lognormal"]) == (20, 3.96, 18)
    assert (OBSERVERS, OBSERVED_S, OBSERVED_APART_S) == (5, 6.6, 5.0)
    # The start's wait lies between the two studies' and its shape within the observers' own.
    f = ten_minutes(START)[1]
    assert STETZA["mean_s"] < number(f.reading.mean_s) < OBSERVED_S
    assert abs(number(f.reading.shape) - SHAPE) < SHAPE_APART
    assert round(100 * OBSERVED_APART_S / math.sqrt(OBSERVERS) / OBSERVED_S) == 34
    # Their waits' share of scatter alone would be a shape of about 2.
    assert round((STETZA["mean_s"] / STETZA["scatter_s"]) ** 2) == 2


def test_a_minute_of_fourteen_waits_leaves_the_shape_open() -> None:
    row = waits(ten_minutes(START)[0].flips)
    minutes = [number(read(row[i : i + 14]).shape) for i in range(0, 112, 14)]
    assert min(minutes) < 3
    assert max(minutes) > 6


# ── the checks ───────────────────────────────────────────────────────────────


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_holds(case: checks.Case) -> None:
    expected, measured = case.expected(), case.measured()
    off = abs(measured - expected) / abs(expected) if expected else abs(measured)
    assert off <= case.tolerance, (expected, measured, off)


def test_the_checks_values_as_the_page_tells_them() -> None:
    measured = {case.key: case.measured() for case in checks.CASES}
    assert round(measured["chance"], 2) == 0.91
    assert round(measured["twice"], 2) == 1.96
    assert round(measured["peak"], 2) == 3.5
