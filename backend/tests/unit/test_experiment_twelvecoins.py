"""One false among twelve (``twelvecoins``): the engine's marks against every coin weighed as it is, its best weighings played to
the end for every false coin, its counts against Wikipedia's formula, the balance that dodges, and every figure of the prose."""

from __future__ import annotations

import json
import math
import re
from itertools import combinations, pairwise
from pathlib import Path

import pytest

from staunlabor.domain.experiments import twelve_coins as e

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/twelvecoins"


def _words(language: str = "de-CH") -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{language}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["twelvecoins"]
    return words


def _by_weight(marks: str, left: tuple[int, ...], right: tuple[int, ...]) -> dict[str, set[tuple[int, int]]]:
    """Every case still possible laid on the pans with real weights: which answer it gives."""
    found: dict[str, set[tuple[int, int]]] = {answer: set() for answer in e.ANSWERS}
    for place, mark in enumerate(marks):
        for off, live in ((-1, "?-"), (1, "?+")):
            if mark not in live:
                continue
            weights = [10 + off * (one == place) for one in range(len(marks))]
            down = sum(weights[one] for one in left) - sum(weights[one] for one in right)
            found["left" if down > 0 else "right" if down < 0 else "level"].add((place, off))
    return found


def _cases_of(marks: str) -> set[tuple[int, int]]:
    return {(i, off) for i, mark in enumerate(marks) for off, live in ((-1, "?-"), (1, "?+")) if mark in live}


@pytest.mark.parametrize("marks", ["?????", "????===", "++--=", "+++---==", "-----=="])
def test_a_weighing_leaves_what_real_weights_would(marks: str):
    places = range(len(marks))
    for size in range(1, len(marks) // 2 + 1):
        for left in combinations(places, size):
            for right in combinations([one for one in places if one not in left], size):
                shown = e.weighing(marks, left, right)
                truth = _by_weight(marks, left, right)
                assert [_cases_of(after) for after in shown.after] == [truth[answer] for answer in e.ANSWERS]
                assert shown.heaps == tuple(len(truth[answer]) for answer in e.ANSWERS)
                assert sum(shown.heaps) == e.cases_left(marks)


def _play(setup: e.Setup) -> tuple[str, int]:
    marks, count = e.start_marks(setup), 0
    while e.cases_left(marks) > 1:
        left, right = e.best(marks)
        shown = e.weighing(marks, left, right)
        assert shown.total == e.fewest(marks), "the best weighing is one that is surely done soonest"
        marks = shown.after[e.ANSWERS.index(e.answer(setup, marks, left, right))]
        count += 1
    return marks, count


@pytest.mark.parametrize("spare", [False, True])
@pytest.mark.parametrize("coins", range(3, 14))
def test_the_best_weighings_find_every_false_coin_and_its_kind(coins: int, spare: bool):
    enough = e.fewest("?" * coins + "=" * spare)
    counts = []
    for odd in range(1, coins + 1):
        for heavy in (False, True):
            marks, count = _play(e.Setup(coins=coins, spare=spare, odd=odd, heavy=heavy))
            assert marks.strip("=") == ("+" if heavy else "-")
            assert marks[odd - 1] != "="
            counts.append(count)
    assert max(counts) == enough
    # The balance that dodges always costs the most there can be.
    assert _play(e.Setup(coins=coins, spare=spare, odd=1, dodges=True))[1] == enough


def test_the_fewest_are_those_of_wikipedia_s_formula():
    for coins in range(3, 14):
        assert e.fewest("?" * coins) == math.ceil(math.log(2 * coins + 3, 3) - 1e-9), coins
        # One good coin beside them: 2c cases and the answer "level" three times over, 3^w − 1.
        assert e.fewest("?" * coins + "=") == math.ceil(math.log(2 * coins + 1, 3) - 1e-9), coins


def test_without_marks_the_fewest_come_out_of_a_plain_search_too():
    """Coin by coin, not by counts, for few coins."""

    def least(cases: frozenset[tuple[int, int]], coins: int, budget: int) -> bool:
        if len(cases) <= 1:
            return True
        if budget == 0 or len(cases) > 3**budget:
            return False
        for size in range(1, coins // 2 + 1):
            for left in combinations(range(coins), size):
                for right in combinations([one for one in range(coins) if one not in left], size):
                    heaps: list[set[tuple[int, int]]] = [set(), set(), set()]
                    for place, off in cases:
                        down = off * ((place in left) - (place in right))
                        heaps[down].add((place, off))
                    if all(least(frozenset(heap), coins, budget - 1) for heap in heaps):
                        return True
        return False

    for coins in (3, 4, 5):
        everything = frozenset((place, off) for place in range(coins) for off in (-1, 1))
        assert next(n for n in range(5) if least(everything, coins, n)) == e.fewest("?" * coins)


def test_the_first_weighings_of_twelve_and_the_prose_s_bits():
    rows = {row.placed: row for row in e.first_weighings(e.Setup())}
    assert list(rows) == [2, 4, 6, 8, 10, 12]
    assert (rows[8].heaps, rows[10].heaps, rows[12].heaps) == ((8, 8, 8), (10, 10, 4), (12, 12, 0))
    assert [f"{rows[n].bits:.2f}" for n in (8, 10, 12)] == ["1.58", "1.48", "1.00"]
    assert rows[8].bits == pytest.approx(math.log2(3)) == pytest.approx(max(row.bits for row in rows.values()))
    # Only four against four is sure in three; any other beginning may cost four.
    assert {placed: row.total for placed, row in rows.items()} == {2: 4, 4: 4, 6: 4, 8: 3, 10: 4, 12: 4}
    text = _words()["model"]["bits_numbers"]
    assert re.findall(r"\d+(?:\.\d+)? Bit", text) == ["1.58 Bit", "1.48 Bit", "1 Bit"]
    assert "8, 8 und 8" in text and "10, 10 und 4" in text and "12 und 12" in text


def test_thirteen_need_four_though_twenty_six_cases_would_fit():
    assert e.cases_left("?" * 13) == 26 < 3**3
    assert e.fewest("?" * 13) == 4
    rows = e.first_weighings(e.Setup(coins=13))
    assert all(row.total == 4 for row in rows)
    assert all(row.heaps[0] % 2 == 0 for row in rows)
    assert next(row for row in rows if row.placed == 8).heaps == (8, 8, 10)
    with_good = {row.placed: row for row in e.first_weighings(e.Setup(coins=13, spare=True))}
    assert with_good[9].heaps == (9, 9, 8)
    assert [placed for placed, row in with_good.items() if row.total == 3] == [9]
    assert "9, 9 und 8" in _words()["model"]["spare"]


def test_three_weighings_find_the_coin_alone_among_thirteen():
    """The thirteenth stays off the pans: if nothing is left among the twelve, it is the false one, of a kind not known."""
    assert (3**3 - 1) // 2 == 13
    for odd in range(1, 14):
        for heavy in (False, True):
            setup, marks, count = e.Setup(coins=13, odd=odd, heavy=heavy), "?" * 12, 0
            while e.cases_left(marks) > 1:
                pans = e.best(marks)
                marks = e.weighing(marks, *pans).after[e.ANSWERS.index(e.answer(setup, marks, *pans))]
                count += 1
            named = next((place + 1 for place, mark in enumerate(marks) if mark != "="), 13)
            assert (named, count) == (odd, 3)
    assert "mit drei Wägungen sogar bei dreizehn" in _words()["computed"]["left_out"]


def test_two_weighings_do_three_coins_four_39_and_five_120():
    most = [(3**w - 3) // 2 for w in (2, 3, 4, 5)]
    assert most == [3, 12, 39, 120]
    assert all(after == 3 * before + 3 for before, after in pairwise(most))
    assert e.fewest("???") == 2 and e.fewest("????") == 3
    # Past the page's thirteen coins the search itself, by its counts.
    assert e._fewest((39, 0, 0, 0)) == 4 and e._fewest((40, 0, 0, 0)) == 5
    text = _words()["model"]["most_numbers"]
    assert re.findall(r"\d+", text) == ["39", "120"]


def test_the_trick_s_stair_is_24_eight_three_one_with_three_places_empty():
    marks, ends, empty = "?" * 12, [], 0
    first = e.weighing(marks, *e.best(marks))
    assert first.heaps == (8, 8, 8)
    for one in first.after:
        second = e.weighing(one, *e.best(one))
        assert sorted(second.heaps) == [2, 3, 3]
        for two in second.after:
            third = e.weighing(two, *e.best(two))
            empty += third.heaps.count(0)
            ends += [after for after in third.after if e.cases_left(after)]
    assert len(set(ends)) == 24 and all(e.cases_left(end) == 1 for end in ends)
    assert empty == 3


def test_the_second_weighing_of_the_trick():
    """1 2 5 against 3 4 9, once 1 2 3 4 went down against 5 6 7 8: stayed, changed sides, taken off."""
    marks = e.weighing("?" * 12, (0, 1, 2, 3), (4, 5, 6, 7)).after[0]
    assert marks == "++++----===="
    assert e.best(marks) == ((0, 1, 4), (2, 3, 8))
    left, right, level = e.weighing(marks, *e.best(marks)).after
    assert left == "++==========", "the same side again: one that stayed"
    assert right == "==++-=======", "the other side: one that changed sides"
    assert level == "=====---====", "level: one taken off"
    assert "1 2 5 gegen 3 4 9" in _words()["sweet"]["swap"]


def test_a_good_coin_against_a_good_one_tells_nothing():
    shown = e.weighing("????====", (4, 5), (6, 7))
    assert shown.heaps == (0, 0, 8)
    assert shown.bits == 0


def test_the_balance_that_dodges_answers_what_leaves_the_most():
    six = e.answer(e.Setup(dodges=True), "?" * 12, tuple(range(6)), tuple(range(6, 12)))
    assert six == "left"
    # One against one: level leaves twenty cases, a pan down two.
    assert e.answer(e.Setup(dodges=True), "?" * 12, (0,), (1,)) == "level"


def test_the_false_coin_moves_the_balance_its_way():
    heavy, light = e.Setup(odd=2, heavy=True), e.Setup(odd=2, heavy=False)
    for setup, says in ((heavy, ("left", "right", "level")), (light, ("right", "left", "level"))):
        pans = (((1,), (0,)), ((0,), (1,)), ((2,), (3,)))
        assert tuple(e.answer(setup, "?" * 12, *pan) for pan in pans) == says


@pytest.mark.parametrize("change", [{"coins": 2}, {"coins": 14}, {"coins": 7.5}, {"odd": 0}, {"odd": 13}])
def test_a_setup_the_page_does_not_have_is_refused(change: dict[str, float]):
    with pytest.raises(ValueError):
        e.Setup(**change)  # type: ignore[arg-type]


def test_bad_marks_and_pans_are_refused():
    for marks in ("??", "?" * 15, "??x"):
        with pytest.raises(ValueError, match="3 to 14 coins"):
            e.fewest(marks)
    with pytest.raises(ValueError, match="both kinds"):
        e.fewest("?+=")
    with pytest.raises(ValueError, match="is found"):
        e.best("==+")
    for left, right in (((0,), ()), ((), ()), ((0, 1), (2,))):
        with pytest.raises(ValueError, match="as many coins"):
            e.weighing("???", left, right)
    for left, right in (((0,), (0,)), ((0,), (3,))):
        with pytest.raises(ValueError, match="in one place"):
            e.weighing("???", left, right)


def test_every_language_has_the_derived_case_s_figures():
    second = e.weighing("++++----====", *e.best("++++----====")).bits
    assert f"{second:.2f}" == "1.56" and f"{second:.4f}" == "1.5613"
    assert f"{3 / 8 * math.log2(8 / 3):.4f}" == "0.5306"
    assert 2 / 8 * math.log2(8 / 2) == 0.5
    for path in sorted(LOCALES.glob("*.json")):
        case = json.loads(path.read_text(encoding="utf-8"))["experiments"]["checks"]["cases"]["twelvecoins"]["second"]
        assert "1.56" in case["reads"].replace(",", "."), path.name
        assert "0.5306" in case["step"].replace(",", ".") and "1.5613" in case["step"].replace(",", "."), path.name


def test_the_checks_agree(monkeypatch: pytest.MonkeyPatch):
    from staunlabor.domain.checks import results, twelvecoins

    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"twelvecoins": twelvecoins.CASES})
    found = results("twelvecoins")
    assert {one.key: one.measured for one in found} == pytest.approx(
        {"twelve": 3, "thirteen": 4, "reference": 3, "eights": 8, "half": 12, "second": 1.5612781244591328}
    )
    assert all(one.deviation <= one.tolerance for one in found)
