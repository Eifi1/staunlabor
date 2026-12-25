"""How far one word is from another (``editdistance``): every figure the page, its checks and its catalogue text state.

Kitten and sitting are three changes apart, found with 42 boxes instead of 19 825 ways; at fifteen letters it is 225
boxes against 45 billion; flaw and lawn are 2 apart and 4 place by place, the changed gene 3 and 7, in six
equally short ways; TEH is two changes from THE; a G for an H is a half on the keyboard, which parts HOTEL from MOTEL;
"adres" is nearer to "acres" than to "address".
"""

from __future__ import annotations

import itertools
import json
import random
from functools import cache
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import edit_distance as engine
from staunlabor.domain.experiments import editdistance_figures
from staunlabor.domain.experiments.edit_distance import Setup

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
GENE = ("ATCATCTTTGGTGTT", "ATCATTGGTGTT")
#: Norvig's simple corrector on his final test: "68% of 400 correct".
NORVIG_RIGHT_PERCENT, NORVIG_TESTED = 68, 400
#: Damerau's slips that were a single error of one of four kinds: "more than 80%".
DAMERAU_SINGLE_PERCENT = 80


def apart(a: str, b: str, keys: str = "alike") -> float:
    return editdistance_figures(Setup(a=a, b=b, keys=keys)).distance


def by_recursion(a: str, b: str) -> int:
    """The definition without a table: every way tried."""

    @cache
    def d(i: int, j: int) -> int:
        if i == 0 or j == 0:
            return i + j
        return min(d(i - 1, j) + 1, d(i, j - 1) + 1, d(i - 1, j - 1) + (a[i - 1] != b[j - 1]))

    return d(len(a), len(b))


def test_kitten_is_three_changes_from_sitting():
    page = Setup()
    assert (page.a, page.b, page.keys, page.typed) == ("KITTEN", "SITTING", "alike", "GOTEL")
    f = editdistance_figures(page)
    assert (f.distance, f.boxes, f.ways, f.shortest, f.place_by_place) == (3, 42, 19825, 1, 3)
    kinds = [step.kind for step in engine.path(page.a, page.b, page.keys)]
    assert kinds == ["change", "keep", "keep", "keep", "change", "keep", "add"]
    # The box of KITT and SIT, which the background works out: 2 + 0 slanting, 1 + 1 from above, 3 + 1 from the left.
    d = engine.table(page.a, page.b, page.keys)
    assert (d[3][3], d[3][2], d[4][2], d[4][3]) == (1, 2, 3, 2)
    assert engine.change_cost("T", "T", "alike") == 0


def test_the_table_agrees_with_trying_every_way():
    rng = random.Random(20261225)
    for _ in range(60):
        a, b = ("".join(rng.choice("ABC") for _ in range(rng.randrange(8))) for _ in range(2))
        assert apart(a, b) == by_recursion(a, b)
        steps = engine.path(a, b, "alike")
        assert sum(step.cost for step in steps) == apart(a, b)
        assert abs(len(a) - len(b)) <= apart(a, b) <= max(len(a), len(b))


@pytest.mark.parametrize("keys", engine.KEYS)
def test_the_way_makes_the_second_word_of_the_first(keys):
    for a, b in [("KITTEN", "SITTING"), GENE, ("TEH", "THE"), ("", "ABC"), ("ABC", ""), ("SPELING", "SPELLING")]:
        out = ""
        for step in engine.path(a, b, keys):
            assert step.kind in ("keep", "change", "drop", "add")
            out += {"keep": a[step.i - 1 : step.i], "drop": ""}.get(step.kind, b[step.j - 1 : step.j])
        assert out == b


def test_a_table_needs_far_fewer_boxes_than_there_are_ways():
    assert [engine.all_ways(n, n) for n in (1, 2, 3, 5)] == [3, 13, 63, 1683]
    assert engine.all_ways(15, 15) == 44_642_381_823
    assert round(engine.all_ways(15, 15) / 1e9) == 45
    assert editdistance_figures(Setup(a="A" * 15, b="B" * 15)).boxes == 225
    assert all(engine.all_ways(n, n) > n * n for n in range(1, 16))


def test_place_by_place_one_missing_letter_shifts_all_that_follow():
    flaw = editdistance_figures(Setup(a="FLAW", b="LAWN"))
    assert (flaw.distance, flaw.place_by_place) == (2, 4)
    gene = editdistance_figures(Setup(a=GENE[0], b=GENE[1]))
    assert (gene.distance, gene.place_by_place, gene.shortest, gene.boxes) == (3, 7, 6, 180)
    assert [step.kind for step in engine.path(*GENE, "alike")].count("drop") == 3
    # The three letters 1521 to 1523 of the reference taken out of its words 506 to 510.
    assert GENE[0][:5] + GENE[0][8:] == GENE[1]
    assert GENE[0][5:8] == "CTT"


def test_two_letters_that_changed_places_count_two():
    assert all(apart("TEH", "THE", keys) == 2 for keys in engine.KEYS)
    # On keys that touch the two changes are halves.
    assert (apart("ER", "RE"), apart("ER", "RE", "qwerty")) == (2, 1)


def test_the_nearest_word_is_not_always_the_one_meant():
    assert apart("ADRES", "ACRES") == 1
    assert apart("ADRES", "ADDRESS") == 2


def test_the_keyboard_parts_hotel_from_motel():
    alike = editdistance_figures(Setup())
    assert (alike.nearest, alike.nearest_cost) == (("HOTEL", "MOTEL"), 1)
    for keys in engine.KEYBOARDS:
        near = editdistance_figures(Setup(keys=keys))
        assert (near.nearest, near.nearest_cost) == (("HOTEL",), 0.5)
        assert dict(engine.guess("GOTEL", keys))["MOTEL"] == 1
    assert len(engine.WORDS) == 12
    assert editdistance_figures(Setup(typed="TAXI")).nearest_cost == 0


def test_keys_that_touch_are_the_neighbours_on_the_board():
    def near(letter, keys):
        letters = "".join(engine.KEYBOARDS[keys])
        return "".join(sorted(y for y in letters if engine.change_cost(letter, y, keys) == engine.NEAR_COST))

    assert near("G", "qwerty") == "BFHTVY"
    assert near("G", "qwertz") == "BFHTVZ"
    assert near("A", "azerty") == "QZ"
    assert near("L", "qwertz") == "KOPÖ"
    # No keyboard here has it, so it is a whole change.
    assert engine.change_cost("É", "E", "azerty") == 1
    for keys in engine.KEYBOARDS:
        letters = sorted("".join(engine.KEYBOARDS[keys]))
        for x, y in itertools.product(letters, repeat=2):
            assert engine.change_cost(x, y, keys) == engine.change_cost(y, x, keys)


def test_it_refuses_what_is_no_word():
    for word in ("A" * 16, "TWO WORDS", "small", "4"):
        with pytest.raises(ValueError):
            Setup(a=word)
    with pytest.raises(ValueError):
        Setup(keys="dvorak")
    with pytest.raises(ValueError):
        engine.table("a", "B", "alike")
    with pytest.raises(ValueError):
        engine.all_ways(16, 1)


@pytest.mark.parametrize("result", results("editdistance"), ids=lambda r: r.key)
def test_the_checks_hold(result):
    assert result.deviation <= result.tolerance


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_tested_figures(code):
    own = json.loads((LOCALES / f"exhibits/editdistance/{code}.json").read_text(encoding="utf-8"))["experiments"]
    words = own["editdistance"]
    # The title's pair, in each language its own, is one letter apart.
    assert apart(words["play"]["pair_a"], words["play"]["pair_b"]) == 1
    assert str(NORVIG_RIGHT_PERCENT) in words["model"]["nearest"] and str(NORVIG_TESTED) in words["model"]["nearest"]
    assert str(DAMERAU_SINGLE_PERCENT) in words["model"]["swapped"]
    for figure in ("42", "225", "45" if code != "zh" else "446"):
        assert figure in words["sweet"]["table"]
