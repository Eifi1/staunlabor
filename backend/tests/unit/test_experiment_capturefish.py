"""Counting fish by their marks: the engine against what its page states.

Every figure in the page's sentences is asserted here: the first net's ten marks, how far the estimates scatter with 100 and with 300 of
each, where they go once marks fall off or the marked fish shun the net, and how often a net's range holds the truth.
"""

from __future__ import annotations

import json
import re
from collections import Counter
from dataclasses import replace
from math import comb, sqrt
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import capture_recapture as e
from staunlabor.domain.experiments import capturefish_chances as chances
from staunlabor.domain.experiments import capturefish_corrected as corrected
from staunlabor.domain.experiments import capturefish_estimate as estimate
from staunlabor.domain.experiments import capturefish_figures as figures
from staunlabor.domain.experiments import capturefish_haul as haul
from staunlabor.domain.experiments import capturefish_limits as limits

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/capturefish"
PAGE = e.Setup()
LARGE = replace(PAGE, marked=300, caught=300)


def told(part: str, key: str, *said: int) -> None:
    """The sentence holds these whole numbers in all seven languages, each standing alone (28 is not in 1280)."""
    for code in ("de-CH", "en", "es", "fr", "it", "hu", "zh"):
        words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["capturefish"]
        numbers = [int(n) for n in re.findall(r"\d+", words[part][key])]
        assert [figure for figure in said if figure not in numbers] == [], code


def swing(setup: e.Setup) -> float:
    """How much the number of marks in the net varies, as a share of its mean."""
    odds = chances(setup)
    mean = sum(k * p for k, p in enumerate(odds))
    return sqrt(sum((k - mean) ** 2 * p for k, p in enumerate(odds))) / mean


def test_with_every_fish_alike_the_chances_are_the_hypergeometric_ones():
    ways = comb(1000, 100)
    by_hand = [comb(100, k) * comb(900, 100 - k) / ways for k in range(101)]
    assert chances(PAGE) == pytest.approx(by_hand, abs=1e-12)


@pytest.mark.parametrize(
    "setup",
    [
        PAGE,
        LARGE,
        replace(PAGE, ready=0.25, lost_pct=50.0),
        e.Setup(200, 200, 200),
        e.Setup(200, 20, 200, 2.0, 33.0),
        e.Setup(2000, 20, 20),
    ],
)
def test_the_chances_add_up_to_one(setup: e.Setup):
    odds = chances(setup)
    assert sum(odds) == pytest.approx(1, abs=1e-9)
    assert min(odds) >= 0


@pytest.mark.parametrize(
    "setup", [PAGE, replace(PAGE, ready=0.5, lost_pct=20.0), replace(LARGE, ready=2.0, lost_pct=40.0)]
)
def test_the_nets_drawn_fish_by_fish_follow_the_chances(setup: e.Setup):
    # Two reckonings that share nothing but the setup: 4000 nets drawn, their mean within four standard errors, every count its chance.
    nets = 4000
    found = Counter(haul(setup, number).marked for number in range(nets))
    odds = chances(setup)
    mean = sum(k * p for k, p in enumerate(odds))
    drawn = sum(k * n for k, n in found.items()) / nets
    assert abs(drawn - mean) < 4 * swing(setup) * mean / sqrt(nets)
    for k, p in enumerate(odds):
        assert abs(found[k] / nets - p) < 5 * sqrt(p * (1 - p) / nets) + 1 / nets


def test_lost_marks_are_in_the_net_without_being_counted():
    everything = haul(e.Setup(200, 200, 200, 1.0, 25.0), 0)
    assert (everything.marked, everything.lost) == (150, 50)
    assert haul(PAGE, 0).lost == 0


def test_the_first_net_makes_a_thousand_and_the_second_two_thousand():
    assert [haul(PAGE, number).marked for number in range(2)] == [10, 5]
    assert (estimate(100, 100, 10), estimate(100, 100, 5)) == (1000, 2000)
    told("at", "lake", 1000, 100)
    told("sweet", "answer", 10, 100, 1000)


def test_a_net_without_a_mark_gives_no_estimate_but_a_corrected_one_and_a_range():
    assert estimate(100, 100, 0) is None
    assert corrected(100, 100, 0) == 101 * 101 - 1
    low, high = limits(100, 100, 0)
    assert 200 < low < high
    # So few marks and so small a net that most nets have none: the middle 95 % have no upper end.
    assert figures(e.Setup(2000, 20, 20)).high is None


def test_the_estimates_scatter_as_far_as_the_page_says():
    small, large = figures(PAGE), figures(LARGE)
    assert (round(small.low), round(small.high or 0)) == (625, 2000)
    assert (round(large.low), round(large.high or 0)) == (874, 1169)
    told("sweet", "scatter", 100, 95, 625, 2000, 300, 874, 1169)
    # The middle 95 %: no more than 2.5 % beyond either end.
    odds = chances(PAGE)
    assert sum(odds[:5]) < 0.025 < sum(odds[:6])
    assert sum(odds[17:]) < 0.025 < sum(odds[16:])


def test_more_marks_help_as_much_as_a_larger_net():
    assert chances(replace(PAGE, marked=300))[:101] == pytest.approx(
        chances(replace(PAGE, caught=300))[:101], abs=1e-12
    )
    # The chart: longer bars with 100 marked than with 300, and shorter ones the larger the net; all within its scale.
    for marked in (100, 300):
        spans = [
            (f.high or 9999) - f.low
            for f in (figures(replace(PAGE, marked=marked, caught=c)) for c in range(100, 501, 100))
        ]
        assert spans == sorted(spans, reverse=True)
        assert (figures(replace(PAGE, marked=marked)).high or 9999) <= 2200


def test_the_number_of_marks_swings_as_the_formula_says():
    for setup in (PAGE, LARGE):
        mean = setup.marked * setup.caught / setup.fish
        assert figures(setup).mean_marked == pytest.approx(mean, rel=1e-9)
        by_hand = sqrt((1 - setup.marked / setup.fish) * (1 - setup.caught / setup.fish) / mean)
        assert swing(setup) == pytest.approx(by_hand, rel=1e-3)
    assert (round(100 * swing(PAGE)), round(100 * swing(LARGE))) == (28, 7)
    told("model", "swing_numbers", 100, 1000, 10, 28, 300, 90, 7)


def test_the_simple_estimate_is_too_large_on_average_and_the_corrected_one_right():
    # Krebs: unbiased if M + C > N.
    many = e.Setup(900, 500, 500)
    assert figures(many).corrected_mean == pytest.approx(900, rel=1e-9)
    simple = sum(p * (estimate(500, 500, k) or 0) for k, p in enumerate(chances(many)))
    assert simple > 900
    # Not so many, but ten marks on average: right to a tenth of a fish. With hardly a mark coming back it is far off.
    assert figures(PAGE).corrected_mean == pytest.approx(1000, abs=0.1)
    assert figures(e.Setup(2000, 20, 20)).corrected_mean < 500


def test_the_range_of_a_net_holds_the_truth_for_about_95_nets_in_100():
    assert round(figures(PAGE).held_pct) == 96
    for marked in (100, 200, 300, 400, 500):
        for caught in (100, 200, 300, 400, 500):
            assert 94 < figures(e.Setup(marked=marked, caught=caught)).held_pct < 97
    told("model", "range", 95, 100, 96)
    low, high = limits(10, 15, 5)
    assert (round(low), round(high)) == (22, 65)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_turtles_range_is_told_as_a_range_in_every_language(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]
    case = words["checks"]["cases"]["capturefish"]["turtles"]
    assert re.findall(r"\d+", case["title"]) == ["65"]
    assert {"30", "95", "22", "65"} <= set(re.findall(r"\d+", case["why"]))


def test_a_larger_net_does_not_cure_lost_marks():
    for setup in (PAGE, LARGE):
        assert figures(replace(setup, lost_pct=20.0)).centre == pytest.approx(1250, rel=1e-9)
    lossy = figures(replace(LARGE, lost_pct=20.0))
    assert (round(lossy.low), round(lossy.high or 0)) == (1071, 1500)
    told("sweet", "lean", 1250, 1000, 300, 95, 1071, 1500)


def test_fish_that_shun_the_net_seem_more_than_they_are():
    shy = figures(replace(PAGE, ready=0.5)).centre
    assert round(shy, -1) == 1850
    told("sweet", "lean", 1000, 1850, 100)
    assert figures(replace(PAGE, ready=2.0)).centre < 1000
    # The page's formula for a small net, with lost marks too.
    both = figures(e.Setup(2000, 500, 20, 0.5, 20.0)).centre
    assert both == pytest.approx((500 + 1500 / 0.5) / 0.8, rel=0.01)


def test_the_salamanders_scatter_by_chance_alone_as_the_case_says():
    mean = 552 * 312 / 875
    assert round(100 * sqrt((1 - 552 / 875) * (1 - 312 / 875) / mean), 1) == 3.5
    # The thousand's 22 of 500 swing by a fifth themselves.
    assert round(sqrt(22 * (1 - 22 / 500)) / 22, 1) == 0.2


@pytest.mark.parametrize("result", results("capturefish"), ids=lambda result: result.key)
def test_every_check_case_holds(result):
    assert result.deviation <= result.tolerance


@pytest.mark.parametrize(
    "change",
    [
        {"fish": 199},
        {"fish": 2001},
        {"marked": 19},
        {"fish": 200, "marked": 201},
        {"caught": 501},
        {"fish": 200, "caught": 201},
        {"ready": 0.2},
        {"ready": float("nan")},
        {"lost_pct": 51.0},
    ],
)
def test_a_setup_out_of_bounds_is_refused(change: dict):
    for ask in (chances, figures, lambda setup: haul(setup, 0)):
        with pytest.raises(ValueError):
            ask(replace(PAGE, **change))


@pytest.mark.parametrize("count", [(0, 10, 0), (10, 0, 0), (10, 10, 11), (10, 10, -1)])
def test_a_count_that_cannot_be_is_refused(count: tuple[int, int, int]):
    for ask in (estimate, corrected, limits):
        with pytest.raises(ValueError):
            ask(*count)
