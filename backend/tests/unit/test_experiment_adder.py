"""Reckoning with switches: every pair of four-place numbers added, by five
gates and by nine; Leibniz's three sums; Shannon's rule; the row one step after
another, the numbers it shows on the way and the slowest change there is; what
four lamps can say, plainly and with a minus sign; the carry sequences and their
average against counting all pairs; the drawn numbers; the refusals; the checks
and the figures their words name."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import binary_adder as e
from staunlabor.domain.experiments import birthday

S = e.Switches
NUMBERS = range(16)


def test_the_page_opens_with_leibniz_s_first_sum() -> None:
    shown = e.figures(S())
    assert (0b110, 0b111, 0b1101) == (6, 7, 13)
    assert (shown.total, shown.shown, shown.with_carry) == (13, 13, 13)
    # The twos and the fours carry.
    assert shown.carries == (0, 1, 1, 0)


@pytest.mark.parametrize("build", ["five", "nand"])
def test_either_build_adds_every_pair_of_numbers(build: str) -> None:
    for a, b, one in itertools.product(NUMBERS, NUMBERS, (0, 1)):
        state = e.settled(build, e.digits(a, 4), e.digits(b, 4), one)
        lamps, carries = e.sums_of(build, state), e.carries_of(build, state)
        assert e.number((*lamps, carries[-1])) == a + b + one
        assert e.number(lamps) == (a + b + one) % 16


def test_leibniz_s_three_sums_come_out_as_he_printed_them() -> None:
    for a, b, total in (("110", "111", "1101"), ("101", "1011", "10000"), ("1110", "10001", "11111")):
        x, y = int(a, 2), int(b, 2)
        state = e.settled("five", e.digits(x, 5), e.digits(y, 5), 0)
        assert e.number(e.sums_of("five", state)) == int(total, 2) == x + y
    # His dots under 5 + 11: every one of the four places carries.
    assert e.figures(S(5, 11)).carries == (1, 1, 1, 1)
    # 14 + 17: none does.
    assert e.carry_runs(e.digits(14, 5), e.digits(17, 5)) == ()


def test_a_place_counts_its_lit_wires_and_writes_the_count_in_binary() -> None:
    for build in e.BUILDS:
        for a, b, c in itertools.product((0, 1), repeat=3):
            state = e.settled(build, (a,), (b,), c)
            (lamp,), (carry,) = e.sums_of(build, state), e.carries_of(build, state)
            assert 2 * carry + lamp == a + b + c
            assert lamp == (a + b + c) % 2 and carry == (a + b + c >= 2)
            # The half adders inside: x and g count two wires.
            assert 2 * (a & b) + (a ^ b) == a + b


def test_a_place_takes_five_gates_or_nine_nand_the_row_twenty_or_thirty_six() -> None:
    assert [len(made.gates) for made in e.BUILDS.values()] == [5, 9]
    assert [4 * len(made.gates) for made in e.BUILDS.values()] == [20, 36]
    assert {g.kind for g in e.BUILDS["nand"].gates.values()} == {"nand"}
    # An exclusive or from the first four of them.
    for a, b in itertools.product((0, 1), repeat=2):
        nand = e.settled("nand", (a,), (b,), 0)[0]
        assert nand[3] == a ^ b


def test_one_more_on_fifteen_runs_through_every_place_and_shows_false_numbers_on_the_way() -> None:
    shown = e.way("five", S(15, 0), S(15, 1))
    assert shown == (15, 14, 12, 12, 8, 8, 0, 16)
    assert len(shown) == 8
    assert len(e.way("nand", S(15, 0), S(15, 1))) == 9
    # A switch that starts no carry is quick: 8 + 0 to 8 + 1.
    assert len(e.way("five", S(8, 0), S(8, 1))) == 2


def test_no_change_of_the_switches_takes_longer_than_two_steps_a_place_and_one() -> None:
    for width in (1, 2, 3):
        rows = list(itertools.product(itertools.product((0, 1), repeat=width), repeat=2))
        every = [(a, b, one) for a, b in rows for one in (0, 1)]
        slowest = 0
        for before, after in itertools.product(every, every):
            slowest = max(slowest, len(e.run("five", e.settled("five", *before), *after)))
        assert slowest == 2 * width + 1 == e.worst_steps(width)
    for width in (1, 2, 4, 8, 32, 40, 64):
        assert e.longest_way(width) == e.worst_steps(width)
    assert (e.worst_steps(4), e.worst_steps(32), e.worst_steps(40), e.worst_steps(64)) == (9, 65, 81, 129)
    assert len(e.way("five", S(14, 0, 1), S(15, 0, 1))) == 9


def test_nine_nand_a_place_take_three_steps_more_twelve_for_four_places() -> None:
    def longest_path(width: int) -> int:
        """The gates on the longest path of the row: no change can take more steps."""
        made, carry, longest = e.BUILDS["nand"], 0, 0
        for _ in range(width):
            depth = {"a": 0, "b": 0, "c": carry}
            for name, gate in made.gates.items():
                depth[name] = 1 + max(depth[gate.first], depth[gate.second])
            longest = max(longest, *depth.values())
            carry = depth[made.carry]
        return longest

    assert longest_path(4) == 12 == e.worst_steps(4) + 3
    # And one change does take them: 1 + 15 and one more, the first number's last switch thrown off.
    assert len(e.way("nand", S(1, 15, 1), S(0, 15, 1))) == 12


def test_a_row_disturbed_on_its_way_still_comes_to_the_right_rest() -> None:
    a, b = e.digits(15, 4), e.digits(1, 4)
    midway = e.run("five", e.settled("five", a, e.digits(0, 4), 0), a, b, 0)[3]
    a, b = e.digits(9, 4), e.digits(5, 4)
    assert e.run("five", midway, a, b, 1)[-1] == e.settled("five", a, b, 1)
    assert e.run("five", e.settled("five", a, b, 1), a, b, 1) == ()


def test_four_lamps_begin_again_after_fifteen_and_with_a_minus_sign_after_seven() -> None:
    wrapped = e.figures(S(15, 1))
    assert (wrapped.total, wrapped.shown, wrapped.with_carry) == (16, 0, 16)
    assert e.signed(e.digits(0b1111, 4)) == -1 and e.signed(e.digits(0b1000, 4)) == -8
    assert sorted(e.signed(e.digits(n, 4)) for n in NUMBERS) == list(range(-8, 8))
    over = e.figures(S(7, 1))
    assert (over.signed_total, over.signed_shown) == (8, -8)
    for a, b, one in itertools.product(NUMBERS, NUMBERS, (0, 1)):
        f = e.figures(S(a, b, one))
        assert (f.signed_shown == f.signed_total) == (-8 <= f.signed_total <= 7)
        assert (f.signed_shown - f.signed_total) % 16 == 0


def test_every_switch_of_b_flipped_and_one_more_takes_b_away() -> None:
    for a, b in itertools.product(NUMBERS, NUMBERS):
        assert e.figures(S(a, 15 - b, 1)).shown == (a - b) % 16
    # 7 − 3: 0111 + 1100 + 1, read as 7 + (−4) + 1.
    f = e.figures(S(7, 0b1100, 1))
    assert (f.signed_a, f.signed_b, f.signed_total, f.signed_shown) == (7, -4, 4, 4)
    # −6 is 1010.
    assert e.signed((0, 1, 0, 1)) == -6


def test_the_average_of_the_longest_carry_is_that_of_all_pairs_and_under_the_logarithm() -> None:
    for width in (1, 2, 3, 4, 6):
        all_pairs = itertools.product(itertools.product((0, 1), repeat=width), repeat=2)
        longest = [max((r.length for r in e.carry_runs(a, b)), default=0) for a, b in all_pairs]
        assert e.mean_longest(width) == pytest.approx(sum(longest) / len(longest), abs=1e-12)
    # The report's bound holds from two places on; a single one averages 1/4, over log₂ 1 = 0.
    assert e.mean_longest(1) == 0.25
    for width in range(2, e.MOST_WIDTH + 1):
        assert e.mean_longest(width) <= math.log2(width)
    assert [round(e.mean_longest(n), 1) for n in (4, 32, 40, 64)] == [1.2, 4.3, 4.6, 5.3]
    assert e.mean_longest(40) == pytest.approx(4.62, abs=0.005)
    # Twice as many places: about one more.
    assert e.mean_longest(64) - e.mean_longest(32) == pytest.approx(1, abs=0.05)


def test_a_carry_begins_where_both_are_one_and_runs_through_where_one_is() -> None:
    assert e.carry_runs(e.digits(15, 4), e.digits(1, 4)) == (e.Run(0, 4),)
    assert e.carry_runs(e.digits(5, 4), e.digits(11, 4)) == (e.Run(0, 4),)
    assert e.carry_runs(e.digits(6, 4), e.digits(7, 4)) == (e.Run(1, 1), e.Run(2, 1))
    assert e.carry_runs((0, 1), (1, 0)) == ()
    for seed in range(40):
        w = e.wide(24, seed)
        carried = {r.start + k for r in w.runs for k in range(r.length)}
        assert carried == {j for j, c in enumerate(e.carries_of("five", e.settled("five", w.a, w.b, 0))) if c}


def test_the_wide_row_opens_with_forty_places_and_adds_what_it_drew() -> None:
    w = e.wide(e.EXHIBIT_WIDTH, e.EXHIBIT_SEED)
    assert (len(w.a), w.longest, w.gates, w.steps) == (40, 4, 200, 81)
    assert w.largest == "1099511627775" == str(2**40 - 1)
    assert e.wide(64, 0).largest == "18446744073709551615"
    for seed in (0, 7, 2**32 - 1):
        w = e.wide(64, seed)
        assert e.number((*w.lamps, w.last_carry)) == e.number(w.a) + e.number(w.b)
        assert [e.draw(seed, i) for i in range(5)] == [birthday._draw(seed, i) for i in range(5)]


def test_the_engine_refuses_what_it_cannot_do() -> None:
    with pytest.raises(ValueError, match="the first number: a whole number from 0 to 15"):
        S(a=16)
    with pytest.raises(ValueError, match="the second number"):
        S(b=-1)
    with pytest.raises(ValueError, match="the ninth switch"):
        S(one=2)
    with pytest.raises(ValueError, match="the number: a whole number from 0 to 3"):
        e.digits(4, 2)
    with pytest.raises(ValueError, match="five gates or of nand"):
        e.settled("nor", (0,), (0,), 0)
    with pytest.raises(ValueError, match="the same 1 to 64 places"):
        e.settled("five", (0, 1), (0,), 0)
    with pytest.raises(ValueError, match="no gate is called"):
        e.gate("nor", 0, 0)
    with pytest.raises(ValueError, match="the places: a whole number from 1 to 64"):
        e.wide(65, 0)
    with pytest.raises(ValueError, match="a seed"):
        e.wide(8, -1)


def test_the_checks_hold_and_their_words_figures_are_the_engines() -> None:
    results = {r.key: r for r in checks.results("adder")}
    assert list(results) == ["leibniz", "shannon", "nine_nand", "sixty_five", "minus_one", "average"]
    for r in results.values():
        assert r.deviation <= r.tolerance and not r.derived, r.key
    assert {key: r.measured for key, r in results.items() if key != "average"} == {
        "leibniz": 16,
        "shannon": 8,
        "nine_nand": 9,
        "sixty_five": 65,
        "minus_one": 2,
    }
    assert results["average"].measured == pytest.approx(4.619, abs=0.0005)
    # The minus-one case's plain reading: 15 + 3 = 18, five lamps 10010.
    assert e.figures(S(15, 3)).with_carry == 0b10010 == 18
    # Shannon's setting: every wire of every place on, so every place shows 1 and carries.
    full = e.figures(S(15, 15, 1))
    assert (full.with_carry, full.carries) == (31, (1, 1, 1, 1))
