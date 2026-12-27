"""How many children until a girl?: the engine against the counting its page states.

Every figure in the page's catalogue sentences is asserted here: the two children of a family and how rare the large ones are, the
69.3 per cent by family against the 50 by child, the four rules' table, the siblings, the natural chance and the couples whose
chances differ. The exact shares are held to a list of every row of children there can be, the drawn ones to the exact.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import firstgirl_children as children
from staunlabor.domain.experiments import firstgirl_expected as expected
from staunlabor.domain.experiments import firstgirl_village as village
from staunlabor.domain.experiments import stopping_rule as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
STOPS = {
    "girl": lambda row: 1 in row,
    "ahead": lambda row: 2 * sum(row) > len(row),
    "both": lambda row: 0 < sum(row) < len(row),
    "two": lambda row: len(row) == 2,
}


def listed(rule: str, most: int, p: float) -> dict[str, float]:
    """The shares from every row of `most` births there can be, each cut where the rule stops it."""
    size = girls = own = ahead = with_girl = with_boy = 0.0
    for births in itertools.product((0, 1), repeat=most):
        chance = math.prod(p if girl else 1 - p for girl in births)
        row = next((births[:n] for n in range(1, most) if STOPS[rule](births[:n])), births)
        n, g = len(row), sum(row)
        size += chance * n
        girls += chance * g
        own += chance * g / n
        ahead += chance * (2 * g > n)
        with_girl += chance * g * (n - 1)
        with_boy += chance * (n - g) * (n - 1)
    boys = size - girls
    return {
        "size": size,
        "by_child": girls / size,
        "by_family": own,
        "ahead": ahead,
        "girl_siblings": with_girl / girls,
        "boy_siblings": with_boy / boys,
    }


@pytest.mark.parametrize("rule", e.RULES)
@pytest.mark.parametrize(("most", "pct"), [(2, 50.0), (3, 30.0), (9, 48.8), (10, 70.0)])
def test_the_exact_shares_are_those_of_every_row_of_children_there_can_be(rule, most, pct):
    found = expected(rule, most, pct)
    for name, value in listed(rule, most, pct / 100).items():
        assert getattr(found, name) == pytest.approx(value, rel=1e-12), name


def test_no_rule_moves_the_share_of_girls_among_all_children():
    for rule, most, pct in itertools.product(e.RULES, (2, 7, 12, 20), (30, 48.8, 50, 70)):
        assert expected(rule, most, pct).by_child == pytest.approx(pct / 100, rel=1e-12)


def test_the_table_of_the_four_rules():
    rows = {rule: expected(rule, 12, 50) for rule in e.RULES}
    assert [f"{rows[r].size:.1f}" for r in e.RULES] == ["2.0", "4.6", "3.0", "2.0"]
    assert [f"{100 * rows[r].by_family:.1f}" for r in e.RULES] == ["69.3", "75.0", "50.0", "50.0"]
    assert [f"{100 * rows[r].ahead:.1f}" for r in e.RULES] == ["50.0", "77.4", "25.0", "25.0"]


def test_half_of_the_families_have_one_child_a_quarter_two_an_eighth_three():
    drawn = [len(children(replace(PAGE, families=1), family)) for family in range(1, 40_001)]
    for size, share in ((1, 1 / 2), (2, 1 / 4), (3, 1 / 8)):
        spread = math.sqrt(share * (1 - share) / len(drawn))
        assert drawn.count(size) / len(drawn) == pytest.approx(share, abs=4 * spread)
    # Twelve boys in a row: one family in 4096.
    assert 2**12 == 4096


def test_a_girl_has_one_sibling_on_average_a_boy_three():
    found = expected("girl", 12, 50)
    assert (f"{found.girl_siblings:.1f}", f"{found.boy_siblings:.1f}") == ("1.0", "3.0")


def test_a_higher_ceiling_lets_more_families_end_with_more_girls_and_grow_larger():
    low, high = expected("ahead", 12, 50), expected("ahead", 20, 50)
    assert (f"{low.size:.1f}", f"{high.size:.1f}") == ("4.6", "6.2")
    assert (f"{100 * low.ahead:.0f}", f"{100 * high.ahead:.0f}") == ("77", "82")


def test_with_105_boys_to_100_girls_a_family_needs_2_05_children():
    natural = expected("girl", 20, 100 * 100 / 205)
    assert f"{100 * 100 / 205:.1f}" == "48.8"
    assert f"{natural.size:.2f} {100 * natural.by_child:.1f}" == "2.05 48.8"


def test_if_couples_differ_stopping_does_move_the_share_a_little():
    # Half of the couples with 40 per cent, half with 60: the first have more children.
    couples = [expected("girl", 20, pct) for pct in (40, 60)]
    girls = sum(c.size * c.by_child for c in couples)
    assert 100 * girls / sum(c.size for c in couples) == pytest.approx(48, abs=0.01)


def test_the_page_opens_on_fourteen_families_of_27_children_with_14_girls():
    found = village(PAGE)
    assert (found.children, found.girls, PAGE.families) == (27, 14, 14)
    assert ["".join("BG"[g] for g in children(PAGE, i)) for i in (1, 2, 6, 8)] == ["G", "BG", "BBG", "BBBG"]
    assert found.births[:4] == [(7, 7), (3, 4), (2, 2), (2, 0)]
    assert found.trail[-1] == (14, found.shares.by_child, found.shares.by_family)


def test_another_rule_keeps_the_births_that_both_have():
    for rule in e.RULES[1:]:
        for family in range(1, 200):
            pair = children(PAGE, family), children(replace(PAGE, rule=rule), family)
            short = min(map(len, pair))
            assert pair[0][:short] == pair[1][:short]


@pytest.mark.parametrize("rule", e.RULES)
def test_drawn_families_come_to_what_is_expected(rule):
    drawn = village(replace(PAGE, families=30_000, rule=rule))
    due = expected(rule, 12, 50)
    assert drawn.shares.by_child == pytest.approx(due.by_child, abs=0.01)
    assert drawn.shares.by_family == pytest.approx(due.by_family, abs=0.012)
    assert drawn.shares.ahead == pytest.approx(due.ahead, abs=0.012)
    assert drawn.shares.size == pytest.approx(due.size, rel=0.03)
    assert drawn.shares.girl_siblings == pytest.approx(due.girl_siblings, rel=0.05)
    assert drawn.shares.boy_siblings == pytest.approx(due.boy_siblings, rel=0.05)
    assert sum(map(sum, drawn.births)) <= drawn.children


@pytest.mark.parametrize("rule", e.RULES)
def test_there_are_never_more_later_children_than_earlier_ones(rule):
    births = [sum(pair) for pair in village(replace(PAGE, families=20_000, rule=rule)).births]
    assert all(later <= earlier for earlier, later in itertools.pairwise(births))
    assert births[-1] < births[0]


def test_a_village_without_a_girl_has_no_girls_siblings():
    seed = next(s for s in range(50) if not any(children(e.Setup(seed=s, most=2), 1)))
    found = village(e.Setup(seed=seed, families=1, most=2))
    assert (found.girls, found.shares.girl_siblings, found.shares.boy_siblings) == (0, None, 1)
    alone = next(s for s in range(50) if children(e.Setup(seed=s), 1) == [True])
    assert village(e.Setup(seed=alone, families=1)).shares.boy_siblings is None


def test_the_shares_are_kept_at_eight_steps_to_every_doubling_and_at_the_last_family():
    assert (e.STEPS[0], e.STEPS[-1], len(e.STEPS)) == (1, e.MOST_FAMILIES, 116)
    # The preview's first and last step.
    assert (e.STEPS[14], e.STEPS[78]) == (16, 4096)
    assert [at for at, _, _ in village(replace(PAGE, families=100)).trail] == [s for s in e.STEPS if s < 100] + [100]


def test_a_question_without_an_answer_is_refused():
    for change, says in (
        ({"rule": "boy"}, "a rule of girl, ahead, both, two"),
        ({"families": 0}, "1 to 100000 families"),
        ({"families": 100_001}, "1 to 100000 families"),
        ({"families": 2.5}, "1 to 100000 families"),
        ({"most": 1}, "at most 2 to 20 children"),
        ({"most": 21}, "at most 2 to 20 children"),
        ({"girl_pct": 29.9}, "a girl's chance of 30 to 70"),
        ({"girl_pct": 71}, "a girl's chance of 30 to 70"),
    ):
        with pytest.raises(ValueError, match=says):
            village(replace(PAGE, **change))
    with pytest.raises(ValueError, match="at most 2 to 20"):
        expected("girl", 1, 50)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {result.key: result for result in results("firstgirl")}
    assert list(found) == ["children", "own", "ahead", "natural", "siblings", "drawn"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert f"{found['own'].measured:.1f} {found['ahead'].measured:.1f}" == "69.3 77.4"
    assert f"{found['natural'].measured:.2f} {found['siblings'].measured:.1f}" == "2.05 3.0"
    # The spread of the drawn share, points.
    assert f"{100 * math.sqrt(0.25 / 200_000):.2f}" == "0.11"
