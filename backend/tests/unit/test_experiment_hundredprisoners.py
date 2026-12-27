"""A hundred drawers (``hundredprisoners``): the engine's loops against slips followed by hand and orders counted one by one,
the published chances, and every figure the page's words state."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import permutations

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.hundred_drawers import (
    PEOPLE,
    PLANS,
    Setup,
    _loops,
    distribution,
    figures,
    finders,
    loops,
    path,
    slips,
    swapped,
    won,
)

NUMBERS = Setup(plan="numbers")
#: The player whose way the page shows first (``START_PERSON`` in ``hundredprisoners-page.tsx``).
FIRST = 29


def test_every_drawer_holds_one_number_and_every_number_lies_in_one_loop() -> None:
    for setup in (Setup(seed=s, people=n, tries=n // 2) for s in range(20) for n in range(10, 101, 30)):
        order = slips(setup)
        everyone = list(range(1, setup.people + 1))
        assert sorted(order) == everyone
        lie = loops(setup)
        assert sorted(drawer for loop in lie for drawer in loop) == everyone
        assert [len(loop) for loop in lie] == sorted((len(loop) for loop in lie), reverse=True)
        for loop in lie:
            assert [order[drawer - 1] for drawer in loop] == [*loop[1:], loop[0]]


def test_the_loops_of_the_locker_puzzles_own_example() -> None:
    # Curtin and Warshauer, p. 29: the numbers in the order 6, 8, 9, 7, 2, 4, 1, 5, 10, 3.
    assert _loops((6, 8, 9, 7, 2, 4, 1, 5, 10, 3)) == ((1, 6, 4, 7), (2, 8, 5), (3, 9, 10))


def test_by_the_numbers_a_player_goes_round_the_own_loop() -> None:
    for seed in range(12):
        setup = replace(NUMBERS, seed=seed)
        found = finders(setup)
        for loop in loops(setup):
            for person in loop:
                way = path(setup, person)
                assert way[0] == person
                assert set(way) <= set(loop)
                assert len(way) == min(len(loop), 50)
                # A loop finds its slips whole or not at all.
                assert found[person - 1] == (len(loop) <= 50)


def test_blind_a_player_opens_no_drawer_twice_and_stops_at_the_own_number() -> None:
    order = slips(Setup())
    for person in range(1, 101):
        way = path(Setup(), person)
        assert len(set(way)) == len(way) <= 50
        assert all(order[drawer - 1] != person for drawer in way[:-1])
        assert finders(Setup())[person - 1] == (order[way[-1] - 1] == person)


def test_the_chances_against_all_orders_of_six_counted_one_by_one() -> None:
    # Ten players are the fewest the page takes; the sums themselves are held to all 720 orders of six.
    from staunlabor.domain.experiments.hundred_drawers import _without

    for tries in range(1, 7):
        counted = [0] * 7
        for order in permutations(range(1, 7)):
            counted[sum(len(loop) for loop in _loops(order) if len(loop) <= tries)] += 1
        short, long = _without(6, range(1, tries + 1)), _without(6, range(tries + 1, 7))
        assert [720 * short[k] * long[6 - k] for k in range(7)] == pytest.approx(counted)


def test_how_many_find_theirs_adds_up_and_is_the_same_on_average() -> None:
    for people in range(PEOPLE[0], PEOPLE[1] + 1, 10):
        for tries in {1, people // 3, people // 2, people - 1, people}:
            for plan in PLANS:
                setup = Setup(people, tries, plan)
                shares = distribution(setup)
                assert len(shares) == people + 1
                assert sum(shares) == pytest.approx(100)
                assert figures(setup).average == pytest.approx(tries)


def test_a_hundred_by_the_numbers() -> None:
    shown = figures(NUMBERS)
    assert shown.numbers_percent == pytest.approx(31.1828, abs=5e-5)
    assert round(100 / shown.numbers_percent, 1) == 3.2
    shares = distribution(NUMBERS)
    # Never 50 to 99; below that every number from 0 to 49, each at 1 to 2 %.
    assert shares[50:100] == (0.0,) * 50
    for k in range(50):
        assert shares[k] == pytest.approx(100 / (100 - k))
    assert (round(shares[0], 1), round(shares[49], 1)) == (1.0, 2.0)


def test_a_hundred_blind() -> None:
    shown = figures(Setup())
    assert shown.blind_percent == pytest.approx(100 / 2**100)
    assert f"{100 / shown.blind_percent:.1e}" == "1.3e+30"
    assert len(str(2**100)) == 31
    # "In 99.8 % der Runden finden 35 bis 65 ihre Nummer": the blind hump.
    assert round(sum(distribution(Setup())[35:66]), 1) == 99.8


def test_more_than_thirty_percent_however_many_play() -> None:
    percents = [figures(Setup(n, n // 2, "numbers")).numbers_percent for n in range(10, 101, 10)]
    assert percents == sorted(percents, reverse=True)
    assert round(percents[0], 1) == 35.4
    assert round(percents[-1], 1) == 31.2
    limit = 100 * (1 - math.log(2))
    assert round(limit, 1) == 30.7
    assert percents[-1] > limit
    # With a million players too: the sum of 1/k from n + 1 to 2n stays below ln 2.
    assert 1 - math.fsum(1 / k for k in range(500_001, 1_000_001)) > 1 - math.log(2)


def test_what_ten_drawers_more_or_less_do() -> None:
    assert round(figures(Setup(100, 40, "numbers")).numbers_percent, 1) == 13.5
    assert round(figures(Setup(100, 60, "numbers")).numbers_percent, 1) == 49.2


def test_the_page_starts_with_a_round_lost_blind_and_won_by_the_numbers() -> None:
    assert figures(Setup()).found == 51
    assert [len(loop) for loop in loops(NUMBERS)] == [41, 18, 15, 14, 11, 1]
    assert figures(NUMBERS).found == 100
    assert not finders(Setup())[FIRST - 1]
    assert (len(path(Setup(), FIRST)), len(path(NUMBERS, FIRST))) == (50, 41)


def test_two_slips_swapped_halve_the_longest_loop() -> None:
    for seed in range(60):
        setup = replace(NUMBERS, seed=seed)
        before, after = loops(setup), loops(replace(setup, swap=True))
        whole = len(before[0])
        assert len(after) == len(before) + 1
        assert sorted(map(len, after)) == sorted([*map(len, before[1:]), whole // 2, whole - whole // 2])
        assert len(after[0]) <= 50
        assert figures(replace(setup, swap=True)).found == 100
        pair = swapped(replace(setup, swap=True))
        order, now = slips(setup), slips(replace(setup, swap=True))
        assert {k + 1 for k in range(100) if order[k] != now[k]} == set(pair)
    # A single loop of all hundred: nobody finds the own number, after the swap everybody.
    worst = replace(NUMBERS, seed=17)
    assert (figures(worst).longest, figures(worst).found, figures(worst).loops) == (100, 0, 1)
    assert [len(loop) for loop in loops(replace(worst, swap=True))] == [50, 50]


def test_nothing_is_swapped_where_every_slip_lies_in_its_own_drawer(monkeypatch: pytest.MonkeyPatch) -> None:
    from staunlabor.domain.experiments import hundred_drawers

    monkeypatch.setattr(hundred_drawers, "_shuffled", lambda setup, who: iter(range(1, setup.people + 1)))
    assert swapped(Setup(swap=True)) == ()
    assert slips(Setup(swap=True)) == tuple(range(1, 101))


def test_rounds_played_come_out_as_the_chance_says() -> None:
    rounds = 600
    share = figures(NUMBERS).numbers_percent / 100
    spread = math.sqrt(rounds * share * (1 - share))
    assert abs(won(replace(NUMBERS, seed=5000), rounds) - rounds * share) < 3 * spread
    assert won(Setup(seed=5000), 100) == 0
    assert won(replace(NUMBERS, swap=True), 50) == 50
    # The seeds that follow, one after another, and round the end.
    assert won(replace(NUMBERS, seed=2**32 - 1), 1) == int(all(finders(replace(NUMBERS, seed=0))))


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"people": 9}, "10 to 100 people"),
        ({"people": 101}, "10 to 100 people"),
        ({"people": 50.5}, "whole numbers"),
        ({"tries": 0}, "at least one drawer"),
        ({"tries": 101}, "at least one drawer"),
        ({"tries": math.nan}, "whole numbers"),
        ({"seed": -1}, "the seed"),
        ({"seed": 2**32}, "the seed"),
        ({"seed": math.inf}, "whole numbers"),
        ({"plan": "luck"}, "the plan"),
    ],
)
def test_what_is_outside_is_refused(change: dict[str, float | str], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(Setup(), **change)  # type: ignore[arg-type]


def test_no_such_player_and_no_such_number_of_rounds() -> None:
    for person in (0, 101, 1.5):
        with pytest.raises(ValueError, match="no such player"):
            path(Setup(), person)  # type: ignore[arg-type]
    for rounds in (0, 1001, 2.5):
        with pytest.raises(ValueError, match="rounds at a time"):
            won(Setup(), rounds)  # type: ignore[arg-type]


def test_the_checks_hold(monkeypatch: pytest.MonkeyPatch) -> None:
    from staunlabor.domain.checks import hundredprisoners

    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"hundredprisoners": hundredprisoners.CASES})
    found = results("hundredprisoners")
    assert [r.key for r in found] == ["hundred", "ten", "blind", "six", "swap", "average"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["average"]
    # The six's own order has a loop of six: four of ten find theirs.
    assert figures(Setup(10, 5, "numbers", 8)).found == 4
    # As the cases' words round them.
    expected = {r.key: r.expected for r in found}
    assert [round(expected[key], 2) for key in ("hundred", "ten")] == [31.18, 35.44]
    assert (round(expected["blind"], 3), round(expected["six"], 1)) == (0.098, 16.7)
