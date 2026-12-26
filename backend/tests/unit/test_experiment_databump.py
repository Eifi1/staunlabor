"""The bump in the data: the ground and the particle against ATLAS's numbers, the draws against the Poisson distribution,
the search, the searches without a particle, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.databump import CASES
from staunlabor.domain.experiments import particle_bump as bump

PAGE = bump.Setup()


@pytest.fixture(scope="module")
def empty() -> tuple[float, ...]:
    return bump.empty_searches()


@pytest.fixture(scope="module")
def runs() -> tuple[tuple[int, ...], ...]:
    return bump.collect(PAGE)


def test_the_ground_and_the_particle_add_up_to_what_atlas_counted_and_expected() -> None:
    assert bump.PAIRS == 23_788 + 35_251
    assert pytest.approx(79.6 + 110.5) == bump.EXTRA
    assert bump.background(*bump.RANGE_GEV) + bump.EXTRA == pytest.approx(bump.PAIRS)
    # The last of the peak lies outside the range, however heavy the particle may be.
    for mass in bump.MASS_GEV:
        assert bump.peak(*bump.RANGE_GEV, mass) == pytest.approx(bump.EXTRA, rel=1e-6)
    assert bump.RANGE_GEV[1] - bump.RANGE_GEV[0] == bump.BINS * bump.BIN_GEV


def test_the_ground_falls_as_in_the_papers_figure() -> None:
    # Figure 4(a), read by eye: 3650 pairs from 100 to 102 GeV, 950 from 158 to 160 GeV.
    assert bump.background(100, 102) == pytest.approx(3650, rel=0.04)
    assert bump.background(158, 160) == pytest.approx(950, rel=0.04)
    # The window is about as wide as the peak at half its height, 3.9 GeV in the paper.
    assert 2 * math.sqrt(2 * math.log(2)) * bump.SMEAR_GEV == pytest.approx(3.77, abs=0.01)
    assert bump.WINDOW * bump.BIN_GEV == 4


def test_the_draws_are_mulberry32s_and_the_counts_poissons() -> None:
    # Mulberry32's published first draw from seed 1.
    assert bump._draw(1, 0) == pytest.approx(0.6270739405881613, rel=1e-15)
    for mean in (3.0, 40.0, 900.0):
        least, sums = bump._chances(mean)
        chances = [sums[0]] + [b - a for a, b in pairwise(sums)]
        middle = sum((least + i) * p for i, p in enumerate(chances))
        assert middle == pytest.approx(mean, rel=1e-9)
        assert sum((least + i - mean) ** 2 * p for i, p in enumerate(chances)) == pytest.approx(mean, rel=1e-9)
        n = round(mean)
        assert chances[n - least] == pytest.approx(math.exp(n * math.log(mean) - mean - math.lgamma(n + 1)), rel=1e-9)


def test_more_data_keep_what_was_there(runs: tuple[tuple[int, ...], ...]) -> None:
    assert len(runs) == bump.SLICES == bump.DATA[1] * bump.SLICES_PER_DATA
    assert all(b >= a for x, y in pairwise(runs) for a, b in zip(x, y, strict=True))
    # Every slice's bins together are within five standard deviations of what is expected.
    for i, counts in enumerate(runs):
        mean = bump.PAIRS * (i + 1) / 10
        assert abs(sum(counts) - mean) < 5 * math.sqrt(mean)
    # With the same draw and without a particle no bin holds more.
    without = bump.collect(replace(PAGE, strength=0.0))
    assert all(b <= a for a, b in zip(runs[-1], without[-1], strict=True))


def test_the_search_finds_the_strongest_window() -> None:
    counts = [round(bump.background(100 + k / 2, 100.5 + k / 2)) for k in range(120)]
    for k in range(60, 68):
        counts[k] += 60
    best = bump.look(tuple(counts), 1.0)
    assert best.at_gev == 132
    assert best.sigma == pytest.approx(bump.significance(best.seen, best.ground))
    assert bump.significance(90, 100) == 0
    # For a small excess it is the excess over the root of the ground.
    assert bump.significance(10_100, 10_000) == pytest.approx(1, rel=0.01)


def test_the_start_shows_a_bump_that_is_not_the_particle(
    runs: tuple[tuple[int, ...], ...], empty: tuple[float, ...]
) -> None:
    f = bump.figures(PAGE, runs, empty)
    assert f.pairs == 59_182
    assert f.best.at_gev == 145
    assert round(f.best.sigma, 1) == 2.6
    assert not f.there
    # A quarter of the searches without a particle have one as strong.
    assert f.alike == 244


def test_the_particles_window_150_among_some_3900(runs: tuple[tuple[int, ...], ...]) -> None:
    f = bump.figures(PAGE, runs, ())
    assert round(f.window_extra) == 150
    assert round(f.window_ground, -2) == 3900
    assert round(math.sqrt(f.window_ground)) == 63
    assert round(f.expected_sigma, 1) == 2.4
    assert round(f.needed_data or 0, 1) == 4.4


def test_four_times_the_data_make_twice_the_sigma(runs: tuple[tuple[int, ...], ...]) -> None:
    one = bump.figures(PAGE, runs, ())
    four = bump.figures(replace(PAGE, data=4.0), runs, ())
    assert four.window_extra == pytest.approx(4 * one.window_extra)
    assert four.expected_sigma == pytest.approx(2 * one.expected_sigma)
    assert four.needed_data == pytest.approx(one.needed_data)


def test_with_more_data_the_particle_stands_out(runs: tuple[tuple[int, ...], ...], empty: tuple[float, ...]) -> None:
    found = [bump.figures(replace(PAGE, data=(i + 1) / 10), runs, empty) for i in range(100)]
    # Past five sigma from 4.2 times the data on, always at the particle's place, and never by chance elsewhere before.
    assert [f.best.sigma >= bump.DISCOVERY for f in found].index(True) == 41
    assert all(f.best.sigma >= bump.DISCOVERY and f.there and f.alike == 0 for f in found[41:])
    assert found[-1].best.at_gev == 126.5
    assert round(found[-1].best.sigma, 1) == 7.8


def test_without_the_particle_the_same_draw_never_comes_to_a_hint() -> None:
    none = bump.collect(replace(PAGE, strength=0.0))
    sigmas = [bump.look(counts, (i + 1) / 10).sigma for i, counts in enumerate(none)]
    assert max(sigmas) < bump.HINT
    f = bump.figures(replace(PAGE, strength=0.0), none, ())
    assert f.needed_data is None and not f.there and f.expected_sigma == f.extra == 0


def test_most_draws_without_a_particle_touch_a_hint_on_the_way_and_none_a_discovery() -> None:
    """The page's first draw is the lucky one: of 200 others, about two of three come to 3 sigma at some amount of data."""
    strongest = [
        max(
            bump.look(counts, (i + 1) / 10).sigma
            for i, counts in enumerate(bump.collect(bump.Setup(strength=0, seed=n)))
        )
        for n in range(1000, 1200)
    ]
    touched = sum(z >= bump.HINT for z in strongest)
    assert touched == 129 and touched / 200 == pytest.approx(2 / 3, abs=0.03)
    assert max(strongest) < bump.DISCOVERY


def test_a_thousand_empty_searches(empty: tuple[float, ...]) -> None:
    assert len(empty) == 1000
    # Three sigma somewhere: 82 of a thousand; at a place chosen before, 1.35 of a thousand.
    assert sum(z >= 3 for z in empty) == 82
    assert round(1000 * bump.tail(3), 2) == 1.35
    assert sum(z >= 2 for z in empty) == 633
    assert max(empty) < 4.2


def test_the_chances_the_texts_state() -> None:
    assert round(1 / bump.tail(5), -5) == 3_500_000
    assert round(1 / bump.tail(3), -1) == 740
    assert round(1 / bump.tail(3.9), -2) == 20_800
    assert round(1 / bump.tail(2.1)) == 56
    assert round(bump.tail(2.1) / bump.tail(3.9), -1) == 370
    # ATLAS's 5.9 sigma: 1.7e-9 in the paper, from the unrounded value.
    assert bump.tail(5.9) == pytest.approx(1.7e-9, rel=0.1)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize(
    "change",
    [
        {"data": 0.0},
        {"data": 11.0},
        {"data": math.nan},
        {"strength": -1.0},
        {"strength": 2.5},
        {"mass_gev": 105.0},
        {"mass_gev": 155.0},
        {"seed": -1},
        {"seed": 1.5},
    ],
)
def test_it_refuses_what_it_cannot_search(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)
