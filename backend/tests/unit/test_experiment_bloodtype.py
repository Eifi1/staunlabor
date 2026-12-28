"""Who can give blood to whom: the engine against the numbers its page states and against what others give.

Every figure in the page's sentences is asserted here: the children of two parents, the published tables of who suits whom, the groups' shares and
the counted ones of the Swiss army, the hidden O, what two genes would give, the refusals, the check cases.
"""

from __future__ import annotations

import math
from itertools import product

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bloodtype_figures as figures
from staunlabor.domain.experiments import bloodtype_suits as suits
from staunlabor.domain.experiments.abo_groups import COUNTED_PCT, GENOTYPES, GROUPS, Setup

pytestmark = pytest.mark.unit

PAGE = figures(Setup())
#: The table in "Blood Group Distribution in Switzerland" (2017): O, A, B, AB among recruits 2004–2015 and among soldiers and wardens 1940–1945.
RECRUITS = {"O": 50_305, "A": 55_514, "B": 12_068, "AB": 5_038}
WARTIME = {"O": 113_873, "A": 130_201, "B": 23_263, "AB": 8_327}


def bernstein(counted: dict[str, int]) -> tuple[float, float, float]:
    """The shares of the forms A, B and O from the counted groups, by the equation in "The trick"."""
    share = {name: number / sum(counted.values()) for name, number in counted.items()}
    r = math.sqrt(share["O"])
    return math.sqrt(share["A"] + share["O"]) - r, math.sqrt(share["B"] + share["O"]) - r, r


def test_a_and_b_can_have_a_child_with_none_of_either():
    assert (PAGE.mother_group, PAGE.father_group) == ("A", "B")
    assert PAGE.children == ("AB", "AO", "OB", "OO")
    assert PAGE.child_groups == ("AB", "A", "B", "O")
    assert PAGE.chances_pct == {"O": 25, "A": 25, "B": 25, "AB": 25}


def test_a_parent_with_ab_and_one_with_0_share_no_group_with_any_child():
    f = figures(Setup(mother="AB", father="OO"))
    assert f.chances_pct == {"O": 0, "A": 50, "B": 50, "AB": 0}
    assert set(f.child_groups).isdisjoint({f.mother_group, f.father_group})


def test_the_children_are_those_of_the_swiss_blood_service_s_table():
    table = {
        ("O", "O"): "O",
        ("O", "A"): "O A",
        ("O", "B"): "O B",
        ("O", "AB"): "A B",
        ("A", "A"): "O A",
        ("A", "B"): "O A B AB",
        ("A", "AB"): "A B AB",
        ("B", "B"): "O B",
        ("B", "AB"): "A B AB",
        ("AB", "AB"): "A B AB",
    }
    found: dict[tuple[str, str], set[str]] = {}
    for mother, father in product(GENOTYPES, GENOTYPES):
        f = figures(Setup(mother=mother, father=father))
        assert sum(f.chances_pct.values()) == 100
        found.setdefault((f.mother_group, f.father_group), set()).update(f.child_groups)
    assert all(found[pair] == found[pair[::-1]] == set(groups.split()) for pair, groups in table.items())
    assert len(found) == 16


def test_red_cells_and_plasma_suit_as_the_published_tables_say():
    cells = {"O": "O A B AB", "A": "A AB", "B": "B AB", "AB": "AB"}
    plasma = {"O": "O", "A": "O A", "B": "O B", "AB": "O A B AB"}
    for donor, receiver in product(GROUPS, GROUPS):
        assert suits(donor, receiver, "cells") == (receiver in cells[donor].split())
        assert suits(donor, receiver, "plasma") == (receiver in plasma[donor].split())
        assert suits(donor, receiver, "cells") == suits(receiver, donor, "plasma")


def test_the_groups_shares_against_the_counted_ones():
    assert PAGE.shares_pct == pytest.approx({"O": 40.8, "A": 45.1, "B": 9.9, "AB": 4.2}, abs=0.05)
    assert sum(PAGE.shares_pct.values()) == pytest.approx(100)
    assert sum(RECRUITS.values()) == 122_925
    assert {name: round(100 * number / 122_925, 1) for name, number in RECRUITS.items()} == COUNTED_PCT
    # Nowhere further off than a tenth of a per cent of the people.
    assert all(abs(round(PAGE.shares_pct[name], 1) - COUNTED_PCT[name]) < 0.11 for name in GROUPS)


def test_how_many_may_give_to_whom():
    cells = {name: figures(Setup(receiver=name)).donors_pct for name in GROUPS}
    assert cells == pytest.approx({"O": 40.8, "A": 85.9, "B": 50.7, "AB": 100}, abs=0.05)
    plasma = {name: figures(Setup(receiver=name, product="plasma")).donors_pct for name in GROUPS}
    assert plasma == pytest.approx({"O": 100, "A": 49.3, "B": 14.1, "AB": 4.2}, abs=0.05)
    assert figures(Setup(receiver="A")).donors == ("O", "A")


def test_most_people_with_a_or_b_hide_an_o():
    assert PAGE.hidden_a_pct == pytest.approx(81.6, abs=0.05)
    assert PAGE.hidden_b_pct == pytest.approx(94.6, abs=0.05)
    assert PAGE.unknown_pct == pytest.approx(19.3, abs=0.05)
    # Added up over all couples of an A and a B.
    p, q, r = 0.288, 0.073, 0.639
    mothers = {"AA": p * p, "AO": 2 * p * r}
    fathers = {"BB": q * q, "BO": 2 * q * r}
    both = sum(
        m * f * figures(Setup(mother=mother, father=father)).chances_pct["O"]
        for mother, m in mothers.items()
        for father, f in fathers.items()
    )
    assert both / (sum(mothers.values()) * sum(fathers.values())) == pytest.approx(PAGE.unknown_pct)


def test_two_genes_would_make_ab_far_more_common():
    assert PAGE.two_genes_pct == pytest.approx(6.9, abs=0.05)
    share = {name: number / 122_925 for name, number in RECRUITS.items()}
    assert 100 * (share["A"] + share["AB"]) * (share["B"] + share["AB"]) == pytest.approx(6.9, abs=0.05)


def test_the_page_s_shares_are_bernstein_s_from_the_recruits():
    p, q, r = bernstein(RECRUITS)
    assert (round(100 * p, 1), round(100 * q, 1), round(100 * r, 1)) == (28.8, 7.3, 64.0)
    assert p + q + r == pytest.approx(1.000, abs=0.0005)


def test_the_wartime_count_does_not_fit_as_well():
    p, q, r = bernstein(WARTIME)
    people = sum(WARTIME.values())
    assert people == 275_664
    assert p + q + r == pytest.approx(1.004, abs=0.0005)
    assert 2 * p * q * people == pytest.approx(10_300, abs=50)
    assert 100 * 2 * p * q == pytest.approx(3.7, abs=0.05)
    assert 100 * WARTIME["AB"] / people == pytest.approx(3.0, abs=0.05)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"mother": "OA"}, "a parent carries"),
        ({"father": "0"}, "a parent carries"),
        ({"receiver": "C"}, "the groups are"),
        ({"product": "platelets"}, "cells or plasma"),
        ({"a_pct": 0.9}, "1 to 60"),
        ({"a_pct": math.nan}, "1 to 60"),
        ({"b_pct": 39.1}, "1 to 39"),
    ],
)
def test_a_setting_beyond_the_page_is_refused(change: dict, words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


def test_the_checks_hold_and_state_what_the_page_prints():
    checked = {result.key: result for result in results("bloodtype")}
    assert list(checked) == ["quarter", "neither", "ab", "cells", "plasma", "unknown"]
    assert all(result.deviation <= result.tolerance for result in checked.values())
    assert checked["ab"].measured == pytest.approx(4.2, abs=0.05)
    assert checked["cells"].measured == pytest.approx(85.9, abs=0.05)
    assert checked["cells"].expected == pytest.approx(86.1)
    assert checked["plasma"].measured == pytest.approx(14.1, abs=0.05)
    assert checked["plasma"].expected == pytest.approx(13.9)
    assert checked["unknown"].measured == pytest.approx(19.3, abs=0.05)
