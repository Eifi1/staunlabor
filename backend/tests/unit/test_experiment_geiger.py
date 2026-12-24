"""The clicks of a Geiger counter against the statistics its page states: every figure of the prose is asserted here."""

from __future__ import annotations

import itertools
import math
import statistics

import pytest

from staunlabor.domain.checks import geiger as checks
from staunlabor.domain.experiments import geiger_statistics as engine

pytestmark = pytest.mark.unit

PAGE = engine.Counter()
F = engine.figures(PAGE)
FIRST = engine.minute(PAGE)


def _gaps(run: engine.Minute) -> list[float]:
    return [b - a for a, b in itertools.pairwise(run.clicks)]


def test_the_page_starts_with_two_particles_a_second_and_no_dead_time():
    assert (PAGE.rate_s, PAGE.dead_ms, engine.SEED) == (2.0, 0.0, 1910)
    assert (F.clicks_s, F.mean_gap_s, F.lost_share, F.a_minute) == (2.0, 0.5, 0.0, 120.0)


def test_the_first_minute_has_105_clicks_and_a_pause_of_more_than_three_seconds():
    whole = engine.so_far(FIRST, 60, PAGE)
    assert (whole.clicks, whole.lost) == (105, 0)
    assert whole.longest_s is not None and f"{whole.longest_s:.1f}" == "3.2"
    assert whole.shortest_s is not None and whole.shortest_s < 0.001
    fives = [sum(1 for t in FIRST.clicks if 5 * k <= t < 5 * k + 5) for k in range(12)]
    assert (min(fives), max(fives)) == (2, 13)


def test_39_per_cent_of_the_gaps_are_under_half_the_mean_and_14_over_twice_it():
    assert f"{100 * F.short_share:.0f}" == "39" and f"{100 * F.long_share:.0f}" == "14"
    # And 63 % are shorter than the mean; the shortest class is the fullest.
    shares = engine.gap_shares(PAGE)
    assert f"{100 * sum(shares[:4]):.0f}" == "63"
    assert max(shares) == shares[0] and f"{100 * shares[0]:.0f}" == "22"
    assert shares[:-1] == sorted(shares[:-1], reverse=True)
    assert sum(shares) == pytest.approx(1)


@pytest.mark.parametrize("counter", [PAGE, engine.Counter(0.5), engine.Counter(10, 100), engine.Counter(20, 200)])
def test_drawn_minutes_have_the_closed_forms_mean_scatter_and_gaps(counter: engine.Counter):
    runs = [engine.minute(counter, seed) for seed in range(1500)]
    f = engine.figures(counter)
    clicks = [len(run.clicks) for run in runs]
    assert statistics.mean(clicks) == pytest.approx(f.a_minute, rel=0.01)
    assert statistics.pstdev(clicks) == pytest.approx(f.scatter, rel=0.08)
    lost = sum(len(run.lost) for run in runs)
    assert lost / (lost + sum(clicks)) == pytest.approx(f.lost_share, abs=0.005)
    counts = [sum(c) for c in zip(*(engine.so_far(run, 60, counter).counts for run in runs), strict=True)]
    for count, share in zip(counts, engine.gap_shares(counter), strict=True):
        assert count / sum(counts) == pytest.approx(share, abs=0.015)


def test_about_one_minute_in_three_lies_further_off_than_eleven_clicks():
    far = [abs(len(engine.minute(PAGE, seed).clicks) - 120) > F.scatter for seed in range(3000)]
    assert 0.28 < sum(far) / len(far) < 0.36


def test_no_gap_is_shorter_than_the_dead_time_and_every_lost_particle_came_within_it():
    run = engine.minute(engine.Counter(10, 100), 7)
    assert min(_gaps(run)) >= 0.1
    assert run.lost and all(any(0 < t - c < 0.1 for c in run.clicks) for t in run.lost)


def test_in_half_of_all_minutes_at_two_a_second_the_longest_pause_is_over_two_and_a_half_seconds():
    longest = [max(_gaps(engine.minute(PAGE, seed))) for seed in range(2000)]
    assert 2.5 < statistics.median(longest) < 2.65
    # Five mean gaps.
    assert 2.5 / F.mean_gap_s == 5


def test_a_pause_makes_no_click_due():
    # After a second without a click, the wait for the next one is as long as ever.
    left = [g - 1 for seed in range(400) for g in _gaps(engine.minute(PAGE, seed)) if g > 1]
    assert statistics.mean(left) == pytest.approx(0.5, rel=0.04)


def test_ten_thousand_clicks_give_one_per_cent_with_and_without_a_dead_time():
    assert engine.ONE_PER_CENT == 10_000 and 1 / math.sqrt(engine.ONE_PER_CENT) == 0.01
    assert F.one_per_cent_s == 5000 and f"{F.one_per_cent_s / 60:.0f}" == "83"
    # 120 clicks: 9 %.
    assert f"{100 / math.sqrt(120):.0f}" == "9" and f"{F.scatter:.0f}" == "11"
    # The corrected rate r = m/(1 − m·τ) scatters by 1/√N as well, though the clicks themselves scatter less.
    counter = engine.Counter(10, 100)
    f = engine.figures(counter)
    rates = [m / (1 - m * 0.1) for m in (len(engine.minute(counter, seed).clicks) / 60 for seed in range(3000))]
    assert statistics.mean(rates) == pytest.approx(10, rel=0.01)
    assert statistics.pstdev(rates) / 10 == pytest.approx(1 / math.sqrt(f.a_minute), rel=0.06)


def test_ten_particles_a_second_and_a_tenth_of_a_second_of_dead_time_lose_half():
    f = engine.figures(engine.Counter(10, 100))
    assert f.lost_share == pytest.approx(0.5) and f.clicks_s == pytest.approx(5)
    assert f.short_share == pytest.approx(0)
    # As a tube with 100 µs at 10,000 a second: only the product counts.
    assert pytest.approx(10 * 0.1) == 10_000 * 100e-6
    # At the page's start with the real tube's 100 µs: one particle in five thousand.
    assert f"{(1 + 1 / (2 * 100e-6)) / 1000:.0f}" == "5"
    # The page's longest dead time is 2000 to 4000 times a tube's 50 to 100 µs.
    assert [round(engine.LONGEST_DEAD_MS / 1000 / tube) for tube in (100e-6, 50e-6)] == [2000, 4000]


def test_evenly_laid_clicks_are_as_many_and_all_their_gaps_are_the_mean():
    run = engine.evenly(PAGE)
    assert len(run.clicks) == 120 and run.lost == () and run.clicks[-1] == 60
    assert engine.so_far(run, 60, PAGE).counts == (0, 0, 0, 0, 119, *[0] * 12)
    for counter in (engine.Counter(20, 200), engine.Counter(0.5), engine.Counter(7.3, 35)):
        counts = engine.so_far(engine.evenly(counter), 60, counter).counts
        assert counts[4] == sum(counts)


def test_rutherford_and_geigers_table_adds_up_as_they_say():
    counts = engine.RUTHERFORD
    assert sum(counts) == 2608 and sum(n * k for n, k in enumerate(counts)) == 10_097
    assert f"{10_097 / 2608:.2f}" == "3.87" and engine.INTERVAL_S == 60 / 8
    assert len(counts) == 15 and counts[14] == 1 and counts[0] == 57


def test_chance_gives_their_calculated_row_and_their_counts_scatter_no_more_than_chance():
    chance = engine.intervals(engine.RUTHERFORD)
    # Their printed row up to 11 particles, whole numbers.
    theirs = (54, 210, 407, 525, 508, 394, 254, 140, 68, 29, 11, 4)
    for ours, printed in zip(chance, theirs, strict=False):
        assert abs(ours - printed) < 0.6
    # Eight stands out most, 45 for 68, measured by the scatter of each number.
    off = [abs(seen - meant) / math.sqrt(meant) for seen, meant in zip(engine.RUTHERFORD[:10], chance, strict=False)]
    assert off.index(max(off)) == 8 and engine.RUTHERFORD[8] == 45 and f"{chance[8]:.0f}" == "68"
    ratio = engine.scatter_ratio(engine.RUTHERFORD)
    assert f"{ratio:.2f}" == "0.95"
    # Chance alone moves that ratio by 0.03, so 0.95 is no bunching and no clear distance either.
    assert f"{math.sqrt(2 / 2608):.2f}" == "0.03" and 1 - ratio < 2 * math.sqrt(2 / 2608)
    # Pearson's test from ten particles on taken together: 13 at 9 degrees of freedom (5 % would be 16.9).
    seen = [*engine.RUTHERFORD[:10], sum(engine.RUTHERFORD[10:])]
    meant = [*chance[:10], 2608 - sum(chance[:10])]
    assert 12.8 < sum((o - m) ** 2 / m for o, m in zip(seen, meant, strict=True)) < 13


def test_clicks_that_set_each_other_off_would_scatter_more():
    # Rutherford and Geiger's worry: each particle brings a second one along with every other one. The ratio leaves 1.
    pairs = [0] * 60
    for seed in range(300):
        run = engine.minute(PAGE, seed)
        for k in range(8):
            inside = [i for i, t in enumerate(run.clicks) if 7.5 * k <= t < 7.5 * (k + 1)]
            pairs[len(inside) + sum(1 for i in inside if i % 2)] += 1
    assert engine.scatter_ratio(pairs) > 1.2


def test_a_moment_before_the_second_click_has_no_gap():
    assert engine.so_far(FIRST, 0, PAGE) == engine.SoFar(0, 0, None, None, None, (0,) * 17)
    first = engine.so_far(FIRST, FIRST.clicks[0], PAGE)
    assert first.clicks == 1 and first.longest_s is None
    third = engine.so_far(FIRST, FIRST.clicks[2], PAGE)
    assert third.clicks == 3 and third.longest_from_s in FIRST.clicks[:2]


@pytest.mark.parametrize("rate", [0.4, 20.1, math.nan, math.inf])
def test_a_rate_outside_the_bounds_is_refused(rate: float):
    with pytest.raises(ValueError, match=r"0\.5 to 20"):
        engine.Counter(rate)


@pytest.mark.parametrize("dead", [-1, 201, math.nan])
def test_a_dead_time_outside_the_bounds_is_refused(dead: float):
    with pytest.raises(ValueError, match="0 to 200"):
        engine.Counter(2, dead)


@pytest.mark.parametrize("seed", [-1, 2**32, True, 1.5])
def test_a_seed_that_is_no_32_bit_number_is_refused(seed: int):
    with pytest.raises(ValueError, match="a seed is"):
        engine.minute(PAGE, seed)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda c: c.key)
def test_every_check_holds(case):
    expected, measured = case.expected(), case.measured()
    assert abs(measured - expected) <= case.tolerance * abs(expected)
