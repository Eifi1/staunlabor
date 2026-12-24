"""The machine of four rules: the cards read and written; the champions of one
to four cards and the ones they leave; the machines that reckon; what can be
proved about stopping, and that the proof is right; all 20,736 machines of two
cards; the laps of the champion of five; Antihydra's numbers and its first
steps; the refusals; the checks and the figures the page's words name."""

from __future__ import annotations

from collections import Counter
from itertools import pairwise

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import turing_machine as e

M = e.Machine
END = 10_000


def _named(name: str) -> e.Machine:
    return M(e.MACHINES[name], e.TAPES.get(name, ()))


def _binary(ones: tuple[int, ...], last: int) -> int:
    """The tape read as a binary number whose ones stand on square ``last``."""
    return sum(1 << (last - at) for at in ones)


@pytest.fixture(scope="module")
def census() -> tuple[int, ...]:
    return e.census()


def test_the_page_opens_with_four_rules_on_two_cards_and_an_empty_tape() -> None:
    cards = e.read_cards(M().code)
    assert len(cards) == 4 and M().ones == ()
    assert cards[0] == e.Rule(1, 1, 1) and cards[3] == e.Rule(1, 1, e.STOP)
    for code in e.MACHINES.values():
        assert e.write_cards(e.read_cards(code)) == code


@pytest.mark.parametrize(("name", "steps", "ones"), [("two", 6, 4), ("three", 21, 5), ("four", 107, 13)])
def test_the_champions_stop_where_the_literature_says(name: str, steps: int, ones: int) -> None:
    before, shown = e.run(_named(name), steps - 1), e.run(_named(name), END)
    assert before.card != e.STOP and before.steps == steps - 1
    assert (shown.card, shown.steps, len(shown.ones)) == (e.STOP, steps, ones)
    assert e.RECORDS[len(e.read_cards(e.MACHINES[name])) // 2][0] == steps


def test_with_three_cards_others_reach_six_ones_but_sooner() -> None:
    # The five that leave the most ones (the collaboration's Appendix B).
    winners = (
        "1RB1RH_0RC1RB_1LC1LA",
        "1RB1RC_1LC1RH_1RA0LB",
        "1RB1LC_1LA1RB_1LB1RH",
        "1RB1RA_1LC1RH_1RA1LB",
        "1RB1LC_1RC1RH_1LA0LB",
    )
    for code in winners:
        shown = e.run(M(code), END)
        assert (shown.card, len(shown.ones)) == (e.STOP, e.RECORDS[3][1]) and 11 <= shown.steps <= 14


def test_one_card_counts_one_on_in_binary() -> None:
    assert _binary(e.TAPES["next"], 0) == 0b1011 == 11
    after = e.run(_named("next"), END)
    assert (after.card, _binary(after.ones, 0)) == (e.STOP, 0b1100) == (e.STOP, 12)
    for number in range(2**7):
        ones = tuple(sorted(-place for place in range(7) if number >> place & 1))
        assert _binary(e.run(M(e.MACHINES["next"], ones), END).ones, 0) == number + 1


def test_strokes_are_added_up_and_written_out_again() -> None:
    assert e.TAPES["sum"] == (0, 1, 3, 4, 5)
    assert e.run(_named("sum"), END).ones == (0, 1, 2, 3, 4)
    for first in range(1, 5):
        for second in range(1, 6 - first + 1):
            ones = (*range(first), *range(first + 1, first + 1 + second))
            shown = e.run(M(e.MACHINES["sum"], ones), END)
            assert (shown.card, shown.ones) == (e.STOP, tuple(range(first + second)))
    assert e.TAPES["copy"] == (0, 1, 2)
    for strokes in range(1, 7):
        shown = e.run(M(e.MACHINES["copy"], tuple(range(strokes))), END)
        twice = (*range(strokes), *range(strokes + 1, 2 * strokes + 1))
        assert (shown.card, shown.ones) == (e.STOP, twice)


def test_what_repeats_never_stops_and_does_repeat() -> None:
    assert e.fate(_named("trail")) == e.Fate("repeats", 1, 1, 1)
    # To and fro over the same two squares, and off to the left.
    assert e.fate(M("0RB1RH_0LA1RH")) == e.Fate("repeats", 2, 2, 0)
    assert e.fate(M("1LA1RH")) == e.Fate("repeats", 1, 1, -1)
    # No H anywhere, and one on a card that is never called.
    assert e.fate(M("1RB1LB_1LA1LA")).kind == "no_stop"
    assert e.fate(M("1RB1LB_1LA1LA_1RH1RH")).kind == "no_stop"
    # On a tape with a one on it the trail's second line has its turn.
    assert e.fate(M(e.MACHINES["trail"], (3,))) == e.Fate("stops", 4)


def _seen(machine: e.Machine, first: int, last: int) -> list[tuple[int, int, int]]:
    """Card, place and symbol read at the steps from ``first`` to ``last``."""
    out = []
    for step in range(first, last):
        shown = e.run(machine, step)
        out.append((shown.card, shown.at, int(shown.at in shown.ones)))
    return out


def test_the_proof_of_a_repeat_holds_for_the_next_three_rounds() -> None:
    checked = 0
    for index in range(0, e.SIDE * e.SIDE, 37):
        machine = M(e.write_cards(e.pair(index)))
        found = e.fate(machine)
        if found.kind != "repeats":
            continue
        checked += 1
        way = _seen(machine, found.steps, found.steps + 4 * found.period)
        for k, (card, at, symbol) in enumerate(way[: 3 * found.period]):
            assert way[k + found.period] == (card, at + found.shift, symbol)
    assert checked > 100


def test_the_page_cannot_tell_of_the_champion_of_five_nor_of_antihydra() -> None:
    for name in ("five", "antihydra"):
        assert e.fate(_named(name)) == e.Fate("unknown", e.LOOK) == e.Fate("unknown", 2_000)


def test_every_machine_of_two_cards_is_decided_and_none_that_stops_takes_more_than_six_steps(
    census: tuple[int, ...],
) -> None:
    counts = Counter(census)
    assert counts == {0: 10_952, 1: 6_912, 2: 2_304, 3: 384, 4: 128, 5: 16, 6: 40}
    assert len(census) == e.machines(2) == 20_736 == 144**2
    assert sum(counts[k] for k in range(1, 7)) == 9_784
    stoppers = [M(e.write_cards(e.pair(i))) for i, steps in enumerate(census) if steps]
    assert max(len(e.run(m, 6).ones) for m in stoppers) == e.RECORDS[2][1] == 4
    # The page's own machine is one of the forty.
    assert e.fate(_named("two")).steps == 6 == e.RECORDS[2][0]
    fates = [e.fate(M(e.write_cards(e.pair(i))), 8).kind for i in range(0, e.SIDE * e.SIDE, 5)]
    assert "unknown" not in fates


def test_how_many_machines_there_are() -> None:
    assert [e.machines(n) for n in (1, 2, 3)] == [64, 20_736, 16_777_216]
    assert 63e12 < e.machines(5) < 64e12
    assert e.machines_plain(5) == 21**10 == 16_679_880_978_201


def test_the_laps_of_the_champion_are_those_it_walks() -> None:
    laps = e.laps()
    assert [lap.n for lap in laps[:5]] == [0, 6, 16, 34, 64]
    assert len(laps) == 15 and laps[-1] == e.Lap(12_284, 24_576) and laps[-2].steps == 30_196_527
    assert [lap.n % 3 == 2 for lap in laps] == [False] * 14 + [True]
    assert sum(lap.steps for lap in laps) == 47_176_870 == e.RECORDS[5][0]
    # Walked: at each lap's start card A stands on the empty square left of so many ones.
    steps = 0
    for lap in laps[:8]:
        shown = e.run(_named("five"), steps)
        assert (shown.card, shown.ones) == (0, tuple(range(shown.at + 1, shown.at + 1 + lap.n)))
        steps += lap.steps
    # The block grows by about two thirds a lap.
    for before, after in pairwise(laps[5:]):
        assert after.n / before.n == pytest.approx(5 / 3, abs=0.06)


def test_antihydra_walks_the_numbers_of_its_conjecture() -> None:
    numbers = e.hydra(1000)
    assert numbers[:6] == (8, 12, 18, 27, 40, 60)
    odd = [n % 2 for n in numbers]
    assert (sum(odd), 1000 - sum(odd)) == (501, 499)
    # Never more than twice as many odd as even on the way.
    assert all(sum(odd[:k]) <= 2 * (k - sum(odd[:k])) for k in range(1, 1001))
    # The collaboration's A(0, 4) after 11 steps: card E on the empty square after four ones.
    shown = e.run(_named("antihydra"), 11)
    assert ("ABCDEF"[shown.card], shown.at, shown.ones) == ("E", 1, (-3, -2, -1, 0))


def test_nobody_can_write_down_what_six_cards_can_do() -> None:
    # S(6) > 2 ↑↑↑ 5, and 2 ↑↑↑ 4 is a tower of 2 ↑↑ 4 = 65,536 twos.
    assert 2 ** (2 ** (2**2)) == 65_536


def test_the_page_s_tape_has_an_end_and_the_picture_s_figures_hold() -> None:
    shown = e.run(_named("trail"), 20_000)
    assert shown.off and shown.steps == shown.at == e.HALF_TAPE == 16_384
    # Ten million steps a second: the champion takes about five seconds.
    assert round(e.RECORDS[5][0] / 1e7) == 5


def test_the_engine_refuses_what_it_cannot_do() -> None:
    for code in ("", "1RB", "1RB1LB1LA1RH", "_".join(["1RH1RH"] * 7)):
        with pytest.raises(ValueError, match="one to 6 cards of two rules"):
            M(code)
    for code in ("2RA1RH", "1UA1RH", "1RB1RH", "1R 1RH"):
        with pytest.raises(ValueError, match="a rule writes 0 or 1"):
            M(code)
    for ones in ((7,), (1, 0), (2, 2)):
        with pytest.raises(ValueError, match="ones on squares from −6 to 6"):
            M(ones=ones)
    with pytest.raises(ValueError, match="the steps"):
        e.run(M(), -1)
    for count in (e.machines, e.machines_plain):
        with pytest.raises(ValueError, match="1 to 6 cards"):
            count(7)
    with pytest.raises(ValueError, match="a square of the map"):
        e.pair(e.SIDE * e.SIDE)


def test_the_checks_hold_and_their_words_figures_are_the_engine_s() -> None:
    results = {r.key: r for r in checks.results("turing")}
    assert {key: r.measured for key, r in results.items()} == {
        "two": 6,
        "three": 21,
        "four": 107,
        "five": 47_176_870,
        "copy": 15,
        "count": 16_679_880_978_201,
    }
    for r in results.values():
        assert r.deviation == 0 and not r.derived, r.key
