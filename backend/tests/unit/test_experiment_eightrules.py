"""The eight rules: the rows against working them out cell by cell, the two starts, the middle column and its repetitions, the
bounds, the checks, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.eightrules import CASES
from staunlabor.domain.experiments import elementary_automaton as automaton

PAGE = automaton.Setup()


def _by_hand(rule: int, row: list[int], steps: int, ring: bool) -> list[list[int]]:
    """Cell by cell; without a ring on a row long enough that its ends are never reached by the start."""
    answers = f"{rule:08b}"[::-1]
    out = [row]
    for _ in range(steps):
        last = out[-1]
        wide = len(last)
        ends = (last[-1], last[0]) if ring else (last[0], last[-1])
        padded = [ends[0], *last, ends[1]]
        out.append([int(answers[4 * padded[i] + 2 * padded[i + 1] + padded[i + 2]]) for i in range(wide)])
    return out


def _surplus(column: str) -> list[int]:
    out, now = [], 0
    for cell in column:
        now += 1 if cell == "1" else -1
        out.append(now)
    return out


@pytest.fixture(scope="module")
def columns() -> list[str]:
    """The middle column of every one of the 256 numbers from one black cell."""
    return [automaton.middle(automaton.Setup(rule=rule)) for rule in range(256)]


def test_every_number_draws_what_working_it_out_cell_by_cell_gives() -> None:
    for rule in range(256):
        seeded = [0] * 40 + [1] + [0] * 40
        mine = automaton.picture(automaton.Setup(rule=rule, rows=20))
        hand = _by_hand(rule, seeded, 19, ring=False)
        assert mine == ["".join(map(str, row[21:60])) for row in hand], rule


def test_a_start_by_lot_is_a_closed_ring() -> None:
    for rule in (30, 45, 90, 110, 184):
        lot = automaton.Setup(rule=rule, rows=128, start="lot")
        drawn = automaton.picture(lot)
        assert len(drawn[0]) == automaton.RING == 255
        hand = _by_hand(rule, [int(cell) for cell in drawn[0]], 127, ring=True)
        assert drawn == ["".join(map(str, row)) for row in hand]
        # Fewer rows show the ring's middle.
        assert automaton.picture(replace(lot, rows=20)) == [row[108:147] for row in drawn[:20]]


def test_a_start_by_lot_is_about_half_black() -> None:
    counts = [automaton.picture(automaton.Setup(rows=128, start="lot", seed=s))[0].count("1") for s in range(200)]
    assert sum(counts) / 200 / 255 == pytest.approx(0.5, abs=0.01)


def test_the_same_start_gives_the_same_pattern() -> None:
    assert automaton.picture(PAGE) == automaton.picture(automaton.Setup())


def test_a_repetition_is_found_where_there_is_one() -> None:
    assert automaton.period("10" * 500) == 2
    assert automaton.period("0" * 1000) == 1
    assert automaton.period(("1" + "0" * 299) * 4) == 300
    assert automaton.period(("1" + "0" * 300) * 4) == 0


def test_what_is_refused() -> None:
    wrongs = ({"rule": -1}, {"rule": 256}, {"rule": 30.5}, {"rows": 7}, {"rows": 129}, {"start": "two"}, {"seed": -1})
    for wrong in wrongs:
        with pytest.raises(ValueError):
            replace(PAGE, **wrong)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == case.expected()


# ── the figures the page states ──────────────────────────────────────────────


def test_the_first_picture() -> None:
    """481 of 1000 black, no repetition; 78 black cells in row 64 and 2174 in the picture."""
    assert automaton.figures(PAGE) == automaton.RuleFigures(last=78, all=2174, middle=481, period=0)
    assert f"{30:08b}" == "00011110"
    assert 16 + 8 + 4 + 2 == 30


def test_thirtys_left_edge_stays_regularly_striped() -> None:
    """Each of the first 24 slanting lines from the left edge repeats after one, two or four rows: only the middle looks like chance."""
    count = 400
    _, drawn = automaton.rows(PAGE, count)
    for inward in range(24):
        line = [drawn[n] >> (count - 1 + n - inward) & 1 for n in range(200, count)]
        assert any(line[p:] == line[:-p] for p in (1, 2, 4)), inward


def test_the_other_known_numbers() -> None:
    """Twice as many rows of 90's lace have three times the black; its column turns white at once, 110's stays black."""
    lace = automaton.Setup(rule=90)
    assert [automaton.figures(replace(lace, rows=r)).all for r in (32, 64, 128)] == [243, 729, 2187]
    assert automaton.middle(lace) == "1" + "0" * 999
    assert automaton.middle(automaton.Setup(rule=110)) == "1" * 1000
    assert automaton.figures(automaton.Setup(rule=184)).all == 64
    # From a row by lot 90 and 184 come round after as many steps as the ring has cells.
    for rule in (90, 184):
        assert automaton.figures(automaton.Setup(rule=rule, start="lot")).period == 255


def test_rules_thirty_ninety_and_a_hundred_and_eighty_four_in_words() -> None:
    for case in range(8):
        left, here, right = case >> 2 & 1, case >> 1 & 1, case & 1
        assert 30 >> case & 1 == left ^ (here | right)
        assert 90 >> case & 1 == left ^ right
        # A car drives on when the cell to its right is free, else it stands.
        assert 184 >> case & 1 == (right if here else left)


def test_the_cars_of_184_are_never_lost() -> None:
    drawn = automaton.picture(automaton.Setup(rule=184, rows=128, start="lot"))
    assert len({row.count("1") for row in drawn}) == 1


def test_thirty_keeps_within_what_a_coin_mostly_keeps_to(columns: list[str]) -> None:
    surplus = _surplus(columns[30])
    assert all(abs(now) <= 2 * math.sqrt(n) for n, now in enumerate(surplus, 1))
    assert surplus[-1] == -38
    assert round(2 * math.sqrt(1000)) == 63
    # Twice the square root is a coin's 95 %.
    assert math.erf(2 / math.sqrt(2)) == pytest.approx(0.95, abs=5e-3)


def test_thirteen_numbers_without_a_repetition_and_eight_of_them_half_black(columns: list[str]) -> None:
    never = [rule for rule, column in enumerate(columns) if automaton.period(column) == 0]
    assert never == [30, 45, 75, 86, 89, 101, 126, 129, 135, 149, 161, 167, 181]
    black = {rule: columns[rule].count("1") for rule in never}
    half = [rule for rule in never if 481 <= black[rule] <= 519]
    assert half == [30, 45, 75, 86, 89, 101, 135, 149]
    assert min(black[rule] for rule in half) == 481 and max(black[rule] for rule in half) == 519
    # The other five are nearly all of one colour.
    assert all(min(black[rule], 1000 - black[rule]) <= 10 for rule in never if rule not in half)

    def mirrored(rule: int) -> int:
        return sum((rule >> (4 * (c & 1) + (c & 2) + (c >> 2)) & 1) << c for c in range(8))

    def swapped(rule: int) -> int:
        return sum((1 - (rule >> 7 - c & 1)) << c for c in range(8))

    # 30 and 45, each mirrored, with the colours swapped, and both.
    kin = {twin for r in (30, 45) for twin in (r, mirrored(r), swapped(r), mirrored(swapped(r)))}
    assert sorted(kin) == half


def test_half_black_alone_is_no_chance(columns: list[str]) -> None:
    """Number 50 swaps the colour at every step: exactly half black, and it repeats after two."""
    assert columns[50] == "10" * 500


def test_what_is_told_beside_the_model() -> None:
    assert automaton.BLACK_IN_A_BILLION == 500_025_038
    assert automaton.PRIZE_DOLLARS == 30_000


def test_a_hundred_and_ten_grows_only_to_the_left() -> None:
    drawn = automaton.picture(automaton.Setup(rule=110))
    assert all("1" not in row[64:] for row in drawn)
    assert all(row[63 - n] == "1" for n, row in enumerate(drawn))
