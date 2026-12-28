"""Full with a quarter still free: the parked streets against trying one spot after another, Rényi's constant and averages
against a reckoning of their own, the bounds, the checks, and every figure the page's texts state."""

from __future__ import annotations

import math
import random
from dataclasses import replace
from itertools import pairwise
from statistics import mean, median, pstdev

import pytest

from staunlabor.domain.checks.randomparking import CASES
from staunlabor.domain.experiments import car_parking_problem as kerb

PAGE = kerb.Setup()
RENYI = 0.7475979202534


def _full(setup: kerb.Setup) -> kerb.StreetFigures:
    cars = kerb.park(setup)
    return kerb.figures(setup, cars, len(cars))


@pytest.fixture(scope="module")
def streets() -> list[kerb.StreetFigures]:
    return [_full(replace(PAGE, seed=seed)) for seed in range(3000)]


def _averages(longest: int, parts: int = 400) -> list[float]:
    """The average number of cars on kerbs of 0, 1, … ``longest``, by the rule MathWorld states (equation 1), step by step."""
    mean_at, sums = [0.0], [0.0]
    for i in range(1, longest * parts + 1):
        x = i / parts
        mean_at.append(0.0 if x < 1 else 1.0 if i == parts else 1 + 2 / (x - 1) * sums[i - parts])
        # The jump from 0 to 1 at one car length adds nothing to the step before it.
        before = 0.0 if i == parts else mean_at[i]
        sums.append(sums[-1] + (mean_at[i - 1] + before) / 2 / parts)
    return mean_at[::parts]


@pytest.mark.parametrize("street", [3, 4, 11, 40, 80])
def test_no_two_cars_overlap_and_no_gap_takes_another(street: int) -> None:
    for seed in range(200):
        cars = kerb.park(kerb.Setup(street=street, seed=seed))
        rears = sorted(car.at for car in cars)
        assert rears[0] >= 0 and rears[-1] + 1 <= street + 1e-9
        assert all(b - a >= 1 - 1e-9 for a, b in pairwise(rears))
        full = kerb.figures(kerb.Setup(street=street, seed=seed), cars, len(cars))
        assert full.open == 0 and full.gaps[0] < 1 + kerb.SLIVER
        assert len(full.gaps) == len(cars) + 1
        assert sum(full.gaps) + len(cars) == pytest.approx(street, abs=1e-9)


def test_trying_spot_after_spot_gives_the_same_streets_and_as_many_who_drove_on() -> None:
    dice = random.Random(7)
    counts, tries = [], []
    for _ in range(1500):
        rears: list[float] = []
        gone = 0
        while len(rears) < 5:
            spot = dice.random() * 9
            if all(abs(spot - other) >= 1 for other in rears):
                rears.append(spot)
            else:
                gone += 1
        counts.append(max(rears) - min(rears))
        tries.append(gone)
    mine_gone, mine_reach = [], []
    for seed in range(1500):
        cars = kerb.park(kerb.Setup(street=10, seed=seed))[:5]
        mine_gone.append(sum(car.away for car in cars))
        mine_reach.append(max(c.at for c in cars) - min(c.at for c in cars))
    # Five cars on ten car lengths: as far apart, and as many tries in vain before the fifth stands.
    assert mean(mine_reach) == pytest.approx(mean(counts), abs=0.1)
    assert mean(mine_gone) == pytest.approx(mean(tries), rel=0.1)


def test_the_constant_and_the_filling_by_a_sum_worked_here() -> None:
    assert kerb.covered(math.inf) == pytest.approx(RENYI, abs=1e-11)
    # Plain steps of 1/2000 up to three arrivals per car length.
    inner = total = 0.0
    h = 1 / 2000
    for i in range(6000):
        u = (i + 0.5) * h
        rate = (1 - math.exp(-u)) / u
        total += h * math.exp(-2 * (inner + rate * h / 2))
        inner += rate * h
    assert kerb.covered(3) == pytest.approx(total, abs=1e-6)
    assert kerb.covered(0) == 0


def test_the_average_holds_from_three_car_lengths_on() -> None:
    exact = _averages(12)
    assert exact[3] == pytest.approx(2, abs=1e-6)
    assert exact[4] == pytest.approx(1 + 2 / 3 * (4 - 2 * math.log(2)), abs=1e-5)
    for street in range(3, 13):
        stated = _full(kerb.Setup(street=street)).average
        assert stated == pytest.approx(RENYI * (street + 1) - 1, abs=1e-9)
        assert abs(stated - exact[street]) < 0.01


def test_close_up_and_in_bays() -> None:
    close = _full(replace(PAGE, way="close"))
    assert (close.cars, close.covered, close.open, close.away) == (40, 1.0, 0, 0)
    assert max(close.gaps) == 0
    # The start's bays, 20 % longer than a car: 33, more than 29.65 at random; at 1.35 only 29.
    bays = replace(PAGE, way="bays")
    assert (_full(bays).cars, _full(bays).open) == (33, 0)
    assert _full(replace(bays, bay=1.35)).cars == 29
    assert _full(replace(bays, bay=1.3)).cars == 30
    assert _full(replace(bays, bay=1.0)).cars == 40
    assert _full(replace(bays, bay=1.6)).cars == 25
    cars = kerb.park(bays)
    assert sorted(round(car.at / 1.2 - 1 / 12, 9) for car in cars) == list(range(33))
    assert kerb.figures(bays, cars, 10).open == 23


def test_what_is_refused() -> None:
    for wrong in ({"street": 2}, {"street": 81}, {"street": 40.5}, {"way": "tidy"}, {"bay": 0.9}, {"bay": math.nan}):
        with pytest.raises(ValueError):
            replace(PAGE, **wrong)
    for seed in (-1, kerb.MOST_SEED + 1):
        with pytest.raises(ValueError):
            replace(PAGE, seed=seed)
    cars = kerb.park(PAGE)
    for parked in (-1, len(cars) + 1):
        with pytest.raises(ValueError):
            kerb.figures(PAGE, cars, parked)
    with pytest.raises(ValueError):
        kerb.covered(-1)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


# ── the figures the page states ──────────────────────────────────────────────


def test_the_first_street() -> None:
    """28 cars, 70 %, 214 in vain; the last of them came after 18; the draw is Rényi's year and lies below the average."""
    full = _full(PAGE)
    assert PAGE.seed == 1958
    assert (full.cars, full.away) == (28, 214)
    assert full.covered == pytest.approx(0.7)
    assert math.floor(full.gaps[0] * 100) / 100 == 0.94
    assert round(full.average, 1) == 29.7
    assert kerb.figures(PAGE, kerb.park(PAGE), 14).open == 9


def test_what_a_street_of_forty_takes(streets: list[kerb.StreetFigures]) -> None:
    counts = [s.cars for s in streets]
    assert mean(counts) == pytest.approx(RENYI * 41 - 1, abs=0.1)
    # "In nine draws out of ten 28 to 31"; about 74 % on average, a little less than on a long street.
    assert sum(28 <= n <= 31 for n in counts) / len(counts) == pytest.approx(0.9, abs=0.02)
    assert pstdev(counts) == pytest.approx(1.23, abs=0.06)
    assert round((RENYI * 41 - 1) / 40, 3) == 0.741
    # "Half the time more than about 700 have looked in vain."
    assert median(s.away for s in streets) == pytest.approx(700, rel=0.08)


def test_the_smallest_gaps_are_the_most_frequent(streets: list[kerb.StreetFigures]) -> None:
    tenths = [0] * 10
    for s in streets:
        for gap in s.gaps:
            tenths[min(9, int(gap * 10))] += 1
    assert tenths == sorted(tenths, reverse=True)


def test_how_the_street_fills() -> None:
    """47.1 % after one arrival per car length, 71.6 after ten, 74.4 after a hundred; ten times as many, a tenth missing."""
    assert [round(100 * kerb.covered(a), 1) for a in (1, 10, 100)] == [47.1, 71.6, 74.4]
    missing = [RENYI - kerb.covered(a) for a in (10, 100, 1000)]
    assert missing[0] / missing[1] == pytest.approx(10, rel=1e-3)
    assert missing[1] / missing[2] == pytest.approx(10, rel=1e-3)
    assert missing[0] == pytest.approx(0.0315, abs=5e-5)


def test_painted_bays_win_below_a_third_more_than_a_car() -> None:
    assert 1 / kerb.covered(math.inf) == pytest.approx(1.34, abs=5e-3)
    assert round(1 - RENYI, 2) == 0.25
    # On a short street whole bays count: 7 of 1.3 on 10 car lengths, 7.2 cars on average at random.
    short = _full(kerb.Setup(street=10, way="bays", bay=1.3))
    assert (short.cars, round(short.average, 1)) == (7, 7.2)
    # 0.75² = 0.56 for squares side by side is only near the truth, so the page does not state it; discs are the source's.
    assert kerb.DISCS_COVERED == 0.547


def test_londons_gaps_are_the_sources() -> None:
    assert (kerb.LONDON_GAPS, kerb.LONDON_MEAN_CM) == (500, 154.2)
