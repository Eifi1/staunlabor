"""Names out of a hat (``wrongpresent``): the engine's chances against every order counted one by one, its draws against the
chances, and every figure the page's words state."""

from __future__ import annotations

import json
import math
from collections import Counter
from dataclasses import replace
from itertools import permutations
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.derangement import (
    GUESTS,
    MANY,
    MOST_SEED,
    Setup,
    chances,
    draw,
    figures,
    own,
    rounds,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/wrongpresent"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def test_every_name_is_drawn_once() -> None:
    for guests in (*range(2, 30), 100, 10_000):
        for seed in (0, 1, MOST_SEED):
            assert sorted(draw(Setup(guests, seed))) == list(range(1, guests + 1))


def test_own_names_are_those_drawn_by_their_guest() -> None:
    assert own([2, 1, 3, 5, 4, 6]) == [3, 6]
    assert own([2, 3, 1]) == []


def test_the_chances_against_every_order_counted_one_by_one() -> None:
    for guests in range(2, 9):
        counted = Counter(len(own(list(order))) for order in permutations(range(1, guests + 1)))
        ways = [counted[k] for k in range(MANY)] + [sum(n for k, n in counted.items() if k >= MANY)]
        assert chances(guests) == pytest.approx([100 * n / math.factorial(guests) for n in ways], abs=1e-12)


def test_the_chances_add_up_and_the_average_is_one_whatever_the_number() -> None:
    for guests in (2, 3, 4, 5, 6, 7, 12, 25, 26, 100, 10_000):
        assert len(chances(guests)) == MANY + 1
        assert sum(chances(guests)) == pytest.approx(100)
        shown = figures(guests)
        assert shown.average == pytest.approx(1)
        assert shown.each_pct * guests == pytest.approx(100)
        assert shown.draws * shown.nobody_pct == pytest.approx(100)


def test_every_order_of_four_comes_up_as_often_as_any_other() -> None:
    drawn = Counter(tuple(draw(Setup(4, seed))) for seed in range(24_000))
    assert len(drawn) == 24
    assert all(abs(times - 1000) < 5 * math.sqrt(1000) for times in drawn.values())


def test_draws_come_out_as_the_chances_say() -> None:
    for guests in (12, 1000):
        found = rounds(Setup(guests, 5000), 1000)
        share = figures(guests).nobody_pct / 100
        assert abs(found.count(0) - 1000 * share) < 3 * math.sqrt(1000 * share * (1 - share))
        # The variance is one as well: a thousand draws' average lies within 3/√1000 of one.
        assert abs(sum(found) / 1000 - 1) < 3 / math.sqrt(1000)


def test_the_rounds_are_the_seeds_that_follow_round_the_end_too() -> None:
    assert rounds(Setup(12, 1705), 2) == [2, 0]
    assert rounds(Setup(12, MOST_SEED), 1) == [len(own(draw(Setup(12, 0))))]


def test_the_page_starts_with_two_of_twelve_who_drew_themselves() -> None:
    assert Setup().guests == 12
    assert own(draw(Setup())) == [1, 10]


def test_ten_guests_or_ten_thousand() -> None:
    ten, crowd = figures(10).nobody_pct, figures(10_000).nobody_pct
    assert round(ten, 1) == round(crowd, 1) == 36.8
    assert crowd == pytest.approx(100 / math.e)
    # "um weniger als ein Hunderttausendstel Prozentpunkt"
    assert 0 < ten - crowd < 1e-5
    # From six guests on it is 36.8 % to one decimal; below that it swings.
    assert all(round(figures(n).nobody_pct, 1) == 36.8 for n in (*range(6, 200), 10_000))
    assert [round(figures(n).nobody_pct, 1) for n in range(2, 6)] == [50.0, 33.3, 37.5, 36.7]
    # "gut ein Drittel"
    assert 100 / 3 < crowd < 40


def test_what_one_on_average_means() -> None:
    # Nobody, one, and several: 36.8, 36.8 and 26.4 %.
    many = chances(12)
    assert (round(many[0], 1), round(many[1], 1), round(sum(many[2:]), 1)) == (36.8, 36.8, 26.4)
    # Ten guests: one in ten each; ten thousand: one in ten thousand.
    assert (figures(10).each_pct, figures(10_000).each_pct) == (10.0, 0.01)
    # Two guests: either swapped or both with their own name.
    assert chances(2)[:3] == [50.0, 0.0, 50.0]


def test_how_long_it_takes_until_it_works() -> None:
    assert round(figures(10).draws, 2) == round(figures(10_000).draws, 2) == round(math.e, 2) == 2.72
    # Ten draws in a row that all fail: 1 %; so 99 % have worked by then.
    assert round(100 * (1 - (1 - figures(12).nobody_pct / 100) ** 10)) == 99


def test_the_sum_step_by_step() -> None:
    # 100 − 100 + 50 − 16.7 + 4.2 …, as the page writes it.
    steps = [100 * (-1) ** i / math.factorial(i) for i in range(5)]
    assert [round(step, 1) for step in steps] == [100.0, -100.0, 50.0, -16.7, 4.2]


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["wrongpresent"]
    comma = code in ("es", "fr", "it", "hu")
    # Each is asserted above.
    for where, stated in {
        "sweet.spread": ("36.8", "26.4"),
        "sweet.answer": ("36.8", "50", "33.3"),
        "model.sum": ("100", "50", "16.7", "4.2"),
        "model.until": ("99",),
    }.items():
        part, key = where.split(".")
        for figure in stated:
            assert (figure.replace(".", ",") if comma else figure) in words[part][key], f"{code} {where}: {figure}"


def test_a_circle_never_gives_anyone_the_own_name() -> None:
    names = draw(Setup())
    gives_to = dict(zip(names, [*names[1:], names[0]], strict=True))
    assert all(guest != name for guest, name in gives_to.items())
    # Nor do two of them give to each other.
    assert all(gives_to[name] != guest for guest, name in gives_to.items())


def test_the_first_26_terms_are_enough() -> None:
    whole = math.fsum((-1) ** i / math.factorial(i) for i in range(100))
    assert figures(10_000).nobody_pct == pytest.approx(100 * whole, rel=1e-15)
    assert 100 / math.factorial(26) < 1e-24


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"guests": GUESTS[0] - 1}, "2 to 10000 guests"),
        ({"guests": GUESTS[1] + 1}, "2 to 10000 guests"),
        ({"guests": 2.5}, "whole numbers"),
        ({"guests": math.nan}, "whole numbers"),
        ({"seed": -1}, "the seed"),
        ({"seed": MOST_SEED + 1}, "the seed"),
        ({"seed": math.inf}, "whole numbers"),
    ],
)
def test_what_is_outside_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(Setup(), **change)  # type: ignore[arg-type]


def test_no_such_number_of_rounds() -> None:
    for count in (0, 1001, 1.5):
        with pytest.raises(ValueError, match="rounds at a time"):
            rounds(Setup(), count)  # type: ignore[arg-type]


def test_the_checks_hold(monkeypatch: pytest.MonkeyPatch) -> None:
    from staunlabor.domain.checks import wrongpresent

    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"wrongpresent": wrongpresent.CASES})
    found = results("wrongpresent")
    assert [r.key for r in found] == ["four", "ten", "two", "crowd", "average", "until"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["until"]
    # As the cases' words round them.
    expected = {r.key: r.expected for r in found}
    assert [round(expected[key], 2) for key in ("four", "ten", "two", "crowd", "until")] == [
        37.5,
        36.79,
        18.33,
        36.79,
        2.67,
    ]
    assert math.factorial(10) == 3_628_800
    assert math.factorial(7) == 5040
