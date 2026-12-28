"""Twenty tests, one hit: the risks against sums and counts worked out here, the draws against the bell curve, a hit and its second
test, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.twentytests import CASES
from staunlabor.domain.experiments import multiple_testing as many

PAGE = many.Setup()
STRICT = replace(PAGE, corrected=True)


def _tail(z: float) -> float:
    """The share of the bell curve beyond ``±z``."""
    return math.erfc(z / math.sqrt(2))


def _at_least_one(tests: int, share: float) -> float:
    """All ways to have one hit or more, added up, %."""
    return 100 * sum(math.comb(tests, k) * share**k * (1 - share) ** (tests - k) for k in range(1, tests + 1))


def test_chance_passes_the_line_as_often_as_was_asked() -> None:
    assert many.error_ms() == pytest.approx(8)
    for level in many.LEVELS:
        for tests in (1, 7, 20, 100):
            for corrected in (False, True):
                f = many.figures(many.Setup(tests=tests, level_pct=level, corrected=corrected))
                asked = level / 100 / (tests if corrected else 1)
                assert _tail(f.line_ms / 8) == pytest.approx(asked, rel=1e-9)
                assert f.single_pct == pytest.approx(100 * asked)
                assert f.any_pct == pytest.approx(_at_least_one(tests, asked))
                assert f.average == pytest.approx(tests * asked)


def test_the_risk_grows_with_the_colours() -> None:
    risk = [many.figures(replace(PAGE, tests=n)).any_pct for n in range(1, 101)]
    assert all(a < b for a, b in pairwise(risk))
    # The page's figures: 5 % for one, more than a half from fourteen on, 64.2 % for twenty, 99.4 % for a hundred.
    assert risk[0] == pytest.approx(5)
    assert risk[12] < 50 < risk[13]
    assert round(risk[13], 1) == 51.2 and round(risk[19], 1) == 64.2 and round(risk[99], 1) == 99.4
    # One false alarm a study on average with twenty colours.
    assert many.figures(PAGE).average == pytest.approx(1)


def test_bonferronis_line_holds_for_the_whole_study_and_costs_real_finds() -> None:
    plain, strict = many.figures(PAGE), many.figures(STRICT)
    assert strict.single_pct == pytest.approx(0.25) and round(strict.any_pct, 1) == 4.9
    assert round(plain.line_ms, 1) == 15.7 and round(strict.line_ms, 1) == 24.2
    for tests in range(1, 101):
        for level in many.LEVELS:
            risk = many.figures(many.Setup(tests=tests, level_pct=level, corrected=True)).any_pct
            assert risk <= level + 1e-9
    # A colour that makes people 22.4 ms faster: found in 80 of a hundred tests, with the strict line in 41.
    assert many.EFFECT_MS == 22.4
    assert round(plain.found_pct) == 80 and round(strict.found_pct) == 41
    for f in (plain, strict):
        beyond = (_tail_above((f.line_ms - 22.4) / 8) + _tail_above((f.line_ms + 22.4) / 8)) * 100
        assert f.found_pct == pytest.approx(beyond)


def _tail_above(z: float) -> float:
    return math.erfc(z / math.sqrt(2)) / 2


def test_the_pages_first_study_has_one_hit_green_and_green_fails_again() -> None:
    s = many.study(PAGE)
    assert s.hits == (3,) and s.held == ()
    assert round(s.first_ms[3], 1) == 17.3 and round(s.second_ms[3], 1) == -12.5
    assert round(s.chance_pct[0], 2) == 3.05
    assert s.chance_pct[0] == pytest.approx(100 * _tail(s.first_ms[3] / 8))
    # Bonferroni's line lets it fall.
    assert many.study(STRICT).hits == ()


def test_a_hundred_such_studies() -> None:
    plain, strict = many.lot(PAGE), many.lot(STRICT)
    assert (sum(plain.alarmed), plain.hits, plain.held) == (64, 92, 3)
    assert (sum(strict.alarmed), strict.hits, strict.held) == (5, 5, 0)
    # The setup's own study is one of them, at its place in the hundred.
    assert plain.alarmed[PAGE.seed % many.LOT] and not strict.alarmed[PAGE.seed % many.LOT]
    assert many.lot(replace(PAGE, seed=7100)) == plain == many.lot(replace(PAGE, seed=7199))


def test_the_draws_are_the_bell_curves() -> None:
    first, again = [], []
    for seed in range(1000):
        s = many.study(replace(PAGE, seed=seed))
        first += s.first_ms
        again += s.second_ms
    n = len(first)
    for sample in (first, again):
        assert sum(sample) / n == pytest.approx(0, abs=0.25)
        assert math.sqrt(sum(d * d for d in sample) / n) == pytest.approx(8, rel=0.02)
        for line in (8.0, 15.68, 24.0):
            assert sum(abs(d) > line for d in sample) / n == pytest.approx(_tail(line / 8), abs=0.01)
    assert sum(a * b for a, b in zip(first, again, strict=True)) / n / 64 == pytest.approx(0, abs=0.03)


def test_a_false_hit_is_confirmed_once_in_forty() -> None:
    """The page's 2.5 %: half of the 5 %, since the second difference must lie on the same side."""
    hits = held = 0
    for seed in range(0, 10_000, many.LOT):
        found = many.lot(replace(PAGE, seed=seed))
        hits, held = hits + found.hits, held + found.held
    assert hits / 10_000 == pytest.approx(1, abs=0.03)
    assert held / hits == pytest.approx(0.025, abs=0.005)


def test_more_colours_leave_the_first_ones_as_they_were() -> None:
    few, all_of_them = many.study(PAGE), many.study(replace(PAGE, tests=100))
    assert all_of_them.first_ms[:20] == few.first_ms and all_of_them.second_ms[:20] == few.second_ms


def test_no_difference_leaves_the_drawing() -> None:
    """The drawing ends at ±40 ms: the largest of the two million differences the page can come to lies inside."""
    largest = 0.0
    for seed in range(many.MOST_SEED + 1):
        largest = max(largest, *(max(abs(a), abs(b)) for a, b in many._drawn(100, seed)))
    assert 39 < largest < 40


def test_the_same_question_to_a_salmon() -> None:
    """130 000 places in a brain scan, the line at p < 0.001 (Bennett and others 2010): were they independent, at least one hit would be
    almost certain, as the paper says."""
    assert _at_least_one_by_far(130_000, 0.001) > 99.9999


def _at_least_one_by_far(tests: int, share: float) -> float:
    return 100 * (1 - (1 - share) ** tests)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize(
    "change",
    [{"tests": 0}, {"tests": 101}, {"tests": 2.5}, {"level_pct": 4}, {"seed": -1}, {"seed": 10_000}, {"seed": 0.5}],
)
def test_it_refuses_what_is_no_study(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)
