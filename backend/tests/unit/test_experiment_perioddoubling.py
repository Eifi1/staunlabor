"""The road to chaos: the engine against plain counting, published fork values and every figure the page's sentences state.

The beats are held to a course that is simply run on and compared with itself; the forks to the table in Wikipedia's "Logistic map" (from
Alligood, Sauer and Yorke), the windows to R. M. May's table (Nature 261, 459, 1976).
"""

from __future__ import annotations

import json
import math
import re
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.logistic_map import (
    FIRST,
    KNOB,
    MOST_BEAT,
    SETTLE,
    WATCH,
    YEARS,
    Setup,
    beat,
    course,
    forks,
    seen,
)

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/perioddoubling"
#: Wikipedia, "Logistic map", "Examples of branching points up to 256 periods".
PUBLISHED = (3.0, 3.4494896, 3.5440903, 3.5644073, 3.5687594, 3.5696916, 3.5698913)
#: Wikipedia, "Feigenbaum constants".
DELTA = 4.669201609102990
#: M. Sekatchev, "Chaotic Dynamics of a Dripping Water Faucet" (arXiv:2307.05484): drops recorded, and the days the tank took to empty.
DROPS, DAYS = 1.17e6, 2.5
#: R. M. May 1976: "24 natural populations and 4 laboratory populations".
NATURAL = 24


def _tenths(shares: tuple[float, ...] | list[float]) -> list[float]:
    return [round(100 * share, 1) for share in shares]


def _words(code: str) -> dict:
    text = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))
    return text["experiments"]["perioddoubling"]


def test_the_first_years_by_hand():
    years = course(Setup(2.8))
    assert len(years) == YEARS + 1 == 61
    assert _tenths(years[:4]) == [20.0, 44.8, 69.2, 59.6]
    # Over the target, then back under it.
    assert years[1] < 1 - 1 / 2.8 < years[2] and years[3] < 1 - 1 / 2.8
    assert _tenths([years[-1]]) == [64.3]


@pytest.mark.parametrize("growth", [2.4, 2.8, 2.99, 3.05, 3.2, 3.4, 3.46, 3.5, 3.54, 3.55, 3.56, 3.83, 3.845, 3.9057])
def test_the_beat_is_what_running_on_and_comparing_finds(growth: float):
    years = seen(Setup(growth))
    counted = next(p for p in range(1, 65) if all(abs(years[k] - years[k + p]) < 1e-6 for k in range(100)))
    found = beat(Setup(growth))
    assert found.years == counted == len(found.shares)
    assert max(min(abs(x - share) for share in found.shares) for x in years) < 1e-6
    assert found.low == found.shares[0] == pytest.approx(min(years), abs=1e-6)
    assert found.high == pytest.approx(max(years), abs=1e-6)


@pytest.mark.parametrize("growth", [2.8, 3.2, 3.5, 3.56, 3.83])
def test_almost_every_start_ends_in_the_same_beat(growth: float):
    shares = beat(Setup(growth)).shares
    for start in (0.01, 0.13, 0.37, 0.52, 0.81, 0.99):
        share = start
        for _ in range(5000):
            share = growth * share * (1 - share)
        assert min(abs(share - s) for s in shares) < 1e-9


def test_up_to_three_one_number_and_from_three_on_two():
    for growth in (2.4, 2.8, 2.95, 3.0):
        found = beat(Setup(growth))
        assert found.years == 1
        assert found.low == found.high == pytest.approx(1 - 1 / growth, abs=1e-9)
        assert found.spread == pytest.approx(abs(2 - growth), abs=1e-9)
    assert beat(Setup(3.0001)).years == 2
    two = beat(Setup(3.2))
    assert _tenths(two.shares) == [51.3, 79.9]
    root = math.sqrt(0.2 * 4.2)
    assert two.shares == pytest.approx(((4.2 - root) / 6.4, (4.2 + root) / 6.4), abs=1e-12)


def test_the_beat_of_four_as_the_page_has_it():
    assert _tenths(beat(Setup(3.5)).shares) == [38.3, 82.7, 50.1, 87.5]


def test_the_forks_are_the_published_ones_and_their_stages_shrink_by_feigenbaums_number():
    at = forks()
    assert at == pytest.approx(PUBLISHED, abs=1e-6)
    assert at[1] == pytest.approx(1 + math.sqrt(6), abs=1e-8)
    stages = [b - a for a, b in pairwise(at)]
    ratios = [a / b for a, b in pairwise(stages)]
    assert [round(r, 3) for r in ratios] == [4.751, 4.656, 4.668, 4.669, 4.669]
    assert all(round(r, 1) == 4.7 for r in ratios[1:]) and ratios[-1] == pytest.approx(DELTA, abs=1e-4)
    # Where the forks end if the ratio stays: just before the page's 3.57.
    end = at[-1] + stages[-1] / (DELTA - 1)
    assert end == pytest.approx(3.569946, abs=1e-6)
    assert [beat(Setup(g)).years for g in (3.4495, 3.5, 3.56, 3.565, 3.5688, 3.5697)] == [4, 4, 8, 16, 32, 64]


def test_the_window_with_the_beat_of_three():
    # May's table: from 3.8284 on, unstable at 3.8415, its doublings over at 3.8495.
    assert beat(Setup(3.8284)).years == 0
    assert [beat(Setup(g)).years for g in (3.8285, 3.8414, 3.8416, 3.848)] == [3, 3, 6, 12]
    # One of its branches is the whole tree upside down: where that rises, this falls.
    middle = [next(s for s in beat(Setup(g)).shares if 0.43 < s < 0.57) for g in (3.829, 3.835, 3.841)]
    assert middle == sorted(middle, reverse=True)
    assert beat(Setup(2.8)).low < beat(Setup(2.9)).low


def test_how_many_places_beyond_the_forks_have_a_beat():
    beats = [beat(Setup(round(3.57 + k / 1000, 3))).years for k in range(431)]
    assert len(beats) == 431 and sum(years > 0 for years in beats) == 41
    assert max(beats) <= MOST_BEAT == 64


def test_differences_shrink_with_a_beat_and_grow_without_one():
    assert all(beat(Setup(g)).spread < 1 for g in (2.8, 3.2, 3.5, 3.83))
    assert all(beat(Setup(g)).spread > 1 for g in (3.6, 3.7, 3.9))
    assert beat(Setup(4.0)).spread == pytest.approx(2, abs=1e-3)
    # The sentence for a beat too long to be looked for.
    long = beat(Setup(3.602))
    assert long.years == 0 and long.spread < 1


def test_a_millionth_becomes_a_tenth_in_seventeen_years():
    one, other = FIRST, FIRST + 1e-6
    year = 0
    while abs(one - other) <= 0.1:
        one, other = 4 * one * (1 - one), 4 * other * (1 - other)
        year += 1
    assert year == 17
    # A double's rounding error, doubled every year, is a tenth after some fifty.
    assert 45 < math.log2(0.1 / 2**-53) < 55


def test_near_a_fork_sixty_years_are_not_enough():
    years = course(Setup(3.0))
    assert abs(years[-1] - years[-2]) > 0.01
    assert all(abs(b - a) < 1e-4 for a, b in pairwise(course(Setup(2.8))[-10:]))


def test_eulers_method_on_growth_with_a_limit_is_the_same_rule():
    h, x = 1.8, 0.3
    y, r = h * x / (1 + h), 1 + h
    for _ in range(20):
        x += h * x * (1 - x)
        y = r * y * (1 - y)
        assert y == pytest.approx(h * x / (1 + h), abs=1e-12)


def test_the_words_state_the_sources_and_the_engines_numbers():
    assert (SETTLE, WATCH, FIRST) == (10_000, 1000, 0.2)
    for code in ("de-CH", "en", "es", "fr", "it", "hu", "zh"):
        words = _words(code)
        digits = lambda text: re.findall(r"\d+(?:[.,]\d+)*", text)  # noqa: E731
        tap = digits(words["model"]["tap"])
        if code == "zh":
            assert f"{DROPS / 1e4:.0f}" in tap
        else:
            assert f"{DROPS / 1e6:.2f}" in {n.replace(",", ".") for n in tap}
        assert {str(NATURAL), "1976"} <= set(digits(words["model"]["insects"]))
        assert {"431", "41"} <= set(digits(words["model"]["windows"]))
        assert "17" in digits(words["sweet"]["link_chaos"])
        assert "308" in digits(words["computed"]["tree"])
    assert DAYS == 2.5


@pytest.mark.parametrize("growth", [KNOB[0] - 0.01, KNOB[1] + 0.01, math.nan])
def test_what_is_not_on_the_knob_is_refused(growth: float):
    with pytest.raises(ValueError, match=r"2\.4 to 4\.0"):
        Setup(growth)


def test_the_check_cases_hold():
    held = {r.key: r for r in results("perioddoubling")}
    assert list(held) == ["first", "pair", "fork", "ratio", "window", "chaos"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    shown = {key: round(r.expected, 4) for key, r in held.items()}
    assert shown == {"first": 69.2429, "pair": 51.3045, "fork": 3.4495, "ratio": 4.6692, "window": 3.0, "chaos": 2.0}
