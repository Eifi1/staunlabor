"""Four weights for forty loads (the page ``fourweights``): the figures its texts state, every set of four weights against the forty loads,
the digits by division against the search, the refusals and the checks."""

from __future__ import annotations

import json
from itertools import combinations_with_replacement, product
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import balanced_ternary as e

pytestmark = pytest.mark.unit

THREES, TWOS, COINS = e.SETS["threes"], e.SETS["twos"], e.SETS["coins"]
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/fourweights"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def words(code: str) -> dict:
    """The page's own words, their hard spaces as plain ones."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def loads_of(weights: tuple[int, ...]) -> set[int]:
    """Every difference that ``weights`` can make, by plain trial and apart from the engine."""
    made = {0}
    for w in weights:
        made |= {x + w for x in made} | {x - w for x in made}
    return {x for x in made if x > 0}


def test_the_page_starts_with_five_kilograms_and_all_weights_aside():
    page = e.Weighing()
    assert (page.load_kg, page.weights, page.places) == (5, (1, 3, 9, 27), (0, 0, 0, 0))
    assert e.figures(page) == e.WeighingFigures(5, 0, 5)


@pytest.mark.parametrize("load", range(1, 41))
def test_every_load_up_to_forty_is_weighed_level(load: int):
    places = e.solve(load, THREES)
    assert places is not None and e.figures(e.Weighing(load, THREES, places)).over_kg == 0


def test_each_of_the_81_placings_makes_a_difference_of_its_own():
    made = [sum(w * d for w, d in zip(THREES, places, strict=True)) for places in product((-1, 0, 1), repeat=4)]
    assert len(made) == 81 and sorted(made) == list(range(-40, 41))


def test_the_worked_examples_of_the_text():
    # 4 = 1 + 3 on the right; 5 + 1 + 3 = 9; 20 = 27 − 9 + 3 − 1 with 30 kg on both pans; the preview's 14 takes all four.
    assert e.solve(4, THREES) == (1, 1, 0, 0)
    assert e.solve(5, THREES) == (-1, -1, 1, 0)
    assert e.solve(20, THREES) == (-1, 1, -1, 1)
    assert e.figures(e.Weighing(20, THREES, (-1, 1, -1, 1))) == e.WeighingFigures(30, 30, 0)
    assert e.solve(14, THREES) == (-1, -1, -1, 1)


def test_the_three_sets_reach_as_far_as_the_text_says():
    threes, twos, coins = (e.reach(w) for w in (THREES, TWOS, COINS))
    assert threes.both == tuple(range(1, 41)) and threes.both_to_kg == 40
    # From the right pan alone 15 loads, and 2 kg is missing already.
    assert threes.right_only == (1, 3, 4, 9, 10, 12, 13, 27, 28, 30, 31, 36, 37, 39, 40)
    assert threes.right_only_to_kg == 1
    assert twos.right_only == twos.both == tuple(range(1, 16)) and twos.right_only_to_kg == twos.both_to_kg == 15
    assert coins.both == tuple(range(1, 19)) and (coins.right_only_to_kg, coins.both_to_kg) == (3, 18)


def test_many_loads_of_the_third_set_go_in_several_ways():
    ways = [sum(w * d for w, d in zip(COINS, places, strict=True)) for places in product((-1, 0, 1), repeat=4)]
    assert sum(ways.count(load) > 1 for load in range(1, 19)) >= 9


def test_the_search_takes_few_weights_beside_the_load_then_few_weights():
    # 7 = 1 + 2 + 4, not 8 − 1; 4 = 5 − 1, not 5 + 1 − 2; 14 = 10 + 5 − 1.
    assert e.solve(7, TWOS) == (1, 1, 1, 0)
    assert e.solve(4, COINS) == (-1, 0, 1, 0)
    assert e.solve(14, COINS) == (-1, 0, 1, 1)


def test_no_other_set_of_four_weighs_forty_loads_and_no_three_do():
    # Four weights make at most 40 loads, one of them all four together: to weigh 1 to 40 they must weigh 40 in all.
    full = set(range(1, 41))
    sets = [w for w in combinations_with_replacement(range(1, 38), 4) if sum(w) == 40]
    assert [w for w in sets if loads_of(w) == full] == [THREES]
    # Three make at most 13.
    assert (3**3 - 1) // 2 == 13 == len(loads_of((1, 3, 9)))


def test_a_new_weight_joins_without_a_gap_up_to_twice_the_reach_and_one():
    steps = e.ladder(5)
    assert [s.weight_kg for s in steps] == [1, 3, 9, 27, 81]
    assert [(s.least_kg, s.most_kg) for s in steps] == [(1, 1), (2, 4), (5, 13), (14, 40), (41, 121)]
    # 10 kg in place of 9 leaves a gap at 5; 8 kg cover the 4 kg twice and end at 12.
    assert e.reach((1, 3, 10)).both_to_kg == 4 and 5 not in e.reach((1, 3, 10)).both
    assert 8 - 4 == 4 and e.reach((1, 3, 8)).both_to_kg == 12


@pytest.mark.parametrize(("n", "one", "both"), [(4, 15, 40), (5, 31, 121)])
def test_the_most_loads_with_one_pan_and_with_two(n: int, one: int, both: int):
    assert 2**n - 1 == one and (3**n - 1) // 2 == both
    assert len(e.reach(tuple(2**k for k in range(n))).right_only) == one
    assert len(e.reach(tuple(3**k for k in range(n))).both) == both


def test_dividing_by_three_gives_the_places():
    def digits(load: int) -> tuple[int, ...]:
        found = []
        for _ in range(4):
            rest = (load + 1) % 3 - 1
            found.append(rest)
            load = (load - rest) // 3
        assert load == 0
        return tuple(found)

    assert [20 - 3 * 7, 7 - 3 * 2, 2 - 3 * 1, 1 - 3 * 0] == [-1, 1, -1, 1] == list(digits(20))
    assert all(digits(load) == e.solve(load, THREES) for load in range(1, 41))


def test_what_cannot_be_weighed_has_no_places():
    assert e.solve(41, THREES) is None and e.solve(16, TWOS) is None and e.solve(0, THREES) is None


@pytest.mark.parametrize(
    ("call", "says"),
    [
        (lambda: e.figures(e.Weighing(load_kg=0)), "load_kg must be whole"),
        (lambda: e.figures(e.Weighing(places=(0, 0, 0))), "every weight needs a place"),
        (lambda: e.figures(e.Weighing(places=(0, 0, 0, 2))), "every weight needs a place"),
        (lambda: e.reach((3, 1)), "the lightest first"),
        (lambda: e.reach((2, 2)), "the lightest first"),
        (lambda: e.reach(()), "1 to 6 weights"),
        (lambda: e.solve(5, (1, 2, 3, 4, 5, 6, 7)), "1 to 6 weights"),
        (lambda: e.ladder(0), "count must be 1 to 6"),
        (lambda: e.ladder(7), "count must be 1 to 6"),
    ],
)
def test_it_refuses_what_is_no_weighing(call, says: str):
    with pytest.raises(ValueError, match=says):
        call()


@pytest.mark.parametrize("code", CODES)
def test_the_texts_have_the_figures(code: str):
    page = words(code)["fourweights"]
    text = json.dumps(page, ensure_ascii=False)
    for figure in ("5 + 1 + 3 = 9", "20 = 27 − 9 + 3 − 1", "121", "1202"):
        assert figure in text, figure
    assert all(figure in page["model"]["count_numbers"] for figure in ("15", "40", "31", "121", "18"))
    assert "81" in page["computed"]["trial"] and "15" in page["sweet"]["right_only"]


def test_every_check_agrees():
    found = {result.key: result for result in results("fourweights")}
    assert list(found) == ["forty", "twenty", "fifteen", "sixty", "five", "alone"]
    assert [result.derived for result in found.values()] == [False] * 5 + [True]
    assert [found[key].expected for key in found] == [40, 30, 15, 90, 121, 15]
    assert all(result.deviation <= result.tolerance for result in found.values())
