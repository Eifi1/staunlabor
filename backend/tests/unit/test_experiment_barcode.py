"""The last digit keeps watch: the published numbers and the digit that belongs to each;
every slip tried out on whole numbers against what the rules say of it; the bars read
back as a scanner reads them; the refusals, the checks and the figures the page's words
name."""

from __future__ import annotations

import random
from itertools import combinations

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import check_digit as e

PEN, BOOK, AHV = (e.NUMBERS[name] for name in ("pen", "book", "ahv"))


def _digits(number: str) -> tuple[int, ...]:
    return tuple(int(digit) for digit in number)


def _drawn(count: int) -> list[tuple[int, ...]]:
    """Valid numbers drawn at random."""
    chance = random.Random(1974)
    firsts = [tuple(chance.randrange(10) for _ in range(12)) for _ in range(count)]
    return [(*first, e.check_digit(first)) for first in firsts]


def _wrong(digits: tuple[int, ...]) -> list[tuple[int, ...]]:
    """The 117 numbers with just one digit wrong."""
    return [
        (*digits[:place], new, *digits[place + 1 :])
        for place, old in enumerate(digits)
        for new in range(10)
        if new != old
    ]


def _read(modules: str) -> tuple[int, ...]:
    """The bars back to digits, from the left: the parity of the six on the left tells the first."""
    assert len(modules) == 95 and modules[:3] == modules[-3:] == "101" and modules[45:50] == "01010"
    left = [modules[3 + 7 * k : 10 + 7 * k] for k in range(6)]
    right = [modules[50 + 7 * k : 57 + 7 * k] for k in range(6)]
    odd = {code: digit for digit, code in enumerate(e.LEFT)}
    negative = {"".join("10"[int(m)] for m in code): digit for code, digit in odd.items()}
    mirror = {code[::-1]: digit for code, digit in negative.items()}
    sets = "".join("A" if code.count("1") % 2 else "B" for code in left)
    six = [odd.get(code, mirror.get(code)) for code in left]
    return (e.FIRST.index(sets), *(digit for digit in six if digit is not None), *(negative[c] for c in right))


# ── the last digit ───────────────────────────────────────────────────────────


def test_the_page_opens_with_the_pen_and_all_three_numbers_are_right() -> None:
    assert e.Task() == e.Task(number="pen")
    assert sum(e.products(PEN)) == 90 and sum(e.products(PEN)[:-1]) == 89
    assert sum(e.products(BOOK)) == 100 and sum(e.products(AHV)) == 130
    for number in (PEN, BOOK, AHV):
        assert e.passes(number) and e.check_digit(number[:-1]) == number[-1]


def test_an_old_american_number_of_twelve_digits_takes_a_0_in_front() -> None:
    # Wikipedia, "Universal Product Code": 03600029145 and the check digit 2.
    assert e.check_digit(_digits("003600029145")) == 2


def test_the_number_made_up_in_the_insurances_own_handbook_does_not_pass() -> None:
    # UPI handbook 3.4, §5.1.1.3.3: 756.1234.5678.90, for a person who does not exist.
    assert e.check_digit(_digits("756123456789")) == 7 != 0


def test_one_wrong_digit_is_always_noticed() -> None:
    for number in (PEN, BOOK, AHV, *_drawn(100)):
        assert len(_wrong(number)) == 117
        assert not any(e.passes(wrong) for wrong in _wrong(number))


def test_neighbours_changed_over_slip_through_just_where_they_differ_by_five() -> None:
    for number in (PEN, BOOK, AHV, *_drawn(200)):
        for place in range(12):
            apart = abs(number[place] - number[place + 1])
            moved = sum(e.products(number)) - sum(e.products(e.swapped(number, place)))
            assert abs(moved) == 2 * apart
            assert e.passes(e.swapped(number, place)) == (apart in (0, 5))
    # In each of the page's numbers there is one such pair: 3 and 8, 6 and 1, 6 and 1.
    traps = [[p for p in range(12) if abs(n[p] - n[p + 1]) == 5] for n in (PEN, BOOK, AHV)]
    assert traps == [[4], [9], [2]]
    assert PEN[4:6] == (3, 8) and BOOK[9:11] == (6, 1) and AHV[2:4] == (6, 1)
    assert sum(e.products(e.swapped(PEN, 4))) == 80 and sum(e.products(e.swapped(BOOK, 9))) == 90


def test_two_digits_changed_over_with_one_between_are_never_noticed() -> None:
    # Both count the same, so the sum does not move at all.
    for number in _drawn(50):
        for place in range(11):
            digits = list(number)
            digits[place], digits[place + 2] = digits[place + 2], digits[place]
            assert e.passes(digits)


def test_a_sum_that_does_not_come_out_could_be_mended_at_any_of_the_thirteen_places() -> None:
    for number in _drawn(20):
        for wrong in _wrong(number)[::7]:
            mends = e.mends(wrong)
            for place, digit in enumerate(mends):
                assert digit != wrong[place]
                assert e.passes((*wrong[:place], digit, *wrong[place + 1 :]))
        assert e.mends(number) == number


# ── the bars ─────────────────────────────────────────────────────────────────


def test_the_bars_read_back_give_the_number_also_from_the_other_end() -> None:
    for number in (PEN, BOOK, AHV, *_drawn(200)):
        assert _read(e.bars(number)) == number
        # Read backwards, the first digit is an even one: the scanner knows it holds the label upside down.
        assert e.bars(number)[3:10].count("1") % 2 == 1 and e.bars(number)[::-1][3:10].count("1") % 2 == 0


def test_the_bars_of_wikipedias_example_have_its_parities() -> None:
    # "OEOOEE EEEEEE (O = Odd parity, E = Even parity)", 4 003994 155486.
    modules = e.bars(_digits("4003994155486"))
    parities = ["EO"[modules[e.module_of(place) :][:7].count("1") % 2] for place in range(1, 13)]
    assert "".join(parities) == "OEOOEEEEEEEE" and e.FIRST[4] == "ABAABB"


def test_each_digit_is_two_bars_and_two_gaps_and_the_first_digit_changes_only_the_left_half() -> None:
    assert len(e.LEFT) == len(set(e.LEFT)) == len(set(e.FIRST)) == 10
    for code in e.LEFT:
        assert len(code) == 7 and code[0] == "0" and code[-1] == "1" and code.count("01") == 2
    drawn = {e.bars((first, *PEN[1:])) for first in range(10)}
    assert len(drawn) == 10 and len({modules[45:] for modules in drawn}) == 1
    # 0 in front takes the American code's own sets: the same bars, one digit more.
    assert e.FIRST[0] == "AAAAAA" and [e.module_of(place) for place in (1, 6, 7, 12)] == [3, 38, 50, 85]


# ── the rules ────────────────────────────────────────────────────────────────


def _numbers(rule: str) -> tuple[str, int]:
    """A valid number of a rule's full length, and what its digits are weighed to."""
    return {
        "plain": ("4006381333937", 10),
        "ean": ("4006381333931", 10),
        "luhn": ("0000017893729974", 10),
        "isbn": ("0306406152", 11),
    }[rule]


@pytest.mark.parametrize("rule", ["plain", "ean", "luhn", "isbn"])
def test_the_shares_are_those_of_every_slip_tried_on_a_whole_number(rule: str) -> None:
    number, modulus = _numbers(rule)
    assert e.weighed(rule, number) % modulus == 0
    places = range(len(number))
    fine = random.Random(3)
    caught = {"digit": [0, 0], "swap": [0, 0], "two": [0, 0]}

    def slip(kind: str, places: dict[int, int], old: dict[int, int]) -> None:
        # The other digits do not matter: only the change of the sum does.
        before = [old.get(p, 0) for p in range(len(number))]
        after = [places.get(p, 0) for p in range(len(number))]
        moved = e.weighed(rule, "".join(map(str, after))) - e.weighed(rule, "".join(map(str, before)))
        caught[kind][0] += moved % modulus != 0
        caught[kind][1] += 1

    unlike = [(a, b) for a in range(10) for b in range(10) if a != b]
    for place in places:
        for a, b in unlike:
            slip("digit", {place: b}, {place: a})
            if place + 1 < len(number):
                slip("swap", {place: b, place + 1: a}, {place: a, place + 1: b})
    for p, q in combinations(places, 2):
        for (a, b), (c, d) in fine.sample([(x, y) for x in unlike for y in unlike], 60):
            slip("two", {p: b, q: d}, {p: a, q: c})
    shares = e.shares(rule)
    assert shares.digit == caught["digit"][0] / caught["digit"][1]
    assert shares.swap == pytest.approx(caught["swap"][0] / caught["swap"][1], abs=1e-12)
    # The pairs of errors are too many to try them all here: a sample of some thousands.
    assert shares.two == pytest.approx(caught["two"][0] / caught["two"][1], abs=0.02)


def test_the_iban_notices_every_digit_and_every_pair_on_a_whole_swiss_number() -> None:
    # The example number of banks' help pages; two letters and nineteen digits.
    iban = "CH9300762011623852957"
    assert e.iban_remainder(iban) == e.iban_remainder("CH93 0076 2011 6238 5295 7") == 1
    for place in range(2, len(iban)):
        for digit in "0123456789":
            wrong = iban[:place] + digit + iban[place + 1 :]
            assert (e.iban_remainder(wrong) == 1) == (wrong == iban)
            moved = (e.iban_remainder(wrong) - 1) % 97
            assert e.change("iban", place - 2, int(iban[place]), int(digit)) == moved
        if place + 1 < len(iban):
            over = iban[:place] + iban[place + 1] + iban[place] + iban[place + 2 :]
            assert (e.iban_remainder(over) == 1) == (over == iban)


def test_the_figures_the_words_name() -> None:
    shares = {rule: e.shares(rule) for rule in e.RULES}
    assert all(share.digit == 1 for share in shares.values())
    assert shares["plain"].swap == 0
    assert shares["ean"].swap == pytest.approx(80 / 90)
    assert shares["ean"].two == pytest.approx(8 / 9) and shares["ean"].random == 0.1
    assert shares["luhn"].swap == pytest.approx(88 / 90)
    assert shares["isbn"].swap == shares["iban"].swap == 1
    assert shares["isbn"].random == pytest.approx(1 / 11) and round(100 * shares["iban"].random, 1) == 1.0
    assert round(100 * shares["iban"].two, 1) == 99.1
    missed = {rule: [(a, b) for a in range(10) for b in range(10) if e.swap_passes(rule, a, b)] for rule in e.RULES}
    assert {len(missed[rule]) for rule in ("isbn", "iban")} == {0} and len(missed["plain"]) == 90
    assert len(missed["ean"]) == 10 and all(abs(a - b) == 5 for a, b in missed["ean"])
    assert missed["luhn"] == [(0, 9), (9, 0)]


def test_the_old_book_number_notices_any_two_digits_changed_over_neighbours_or_not() -> None:
    weights = e.RULES["isbn"].weights
    for p, q in combinations(range(10), 2):
        for apart in range(1, 10):
            assert (weights[p] - weights[q]) * apart % 11


def test_a_tenth_of_all_twelve_digit_beginnings_takes_any_last_digit() -> None:
    # So a number typed at random passes once in ten times, whatever its beginning.
    for first in (PEN[:-1], AHV[:-1], (0,) * 12):
        assert sum(e.passes((*first, last)) for last in range(10)) == 1


def test_what_people_get_wrong() -> None:
    assert round(100 * e.SLIPS["digit"] / e.SLIPS["all"]) == 79
    assert round(100 * e.SLIPS["swap"] / e.SLIPS["all"]) == 10
    assert e.SLIPS["all"] == 12_112


def test_the_published_examples_come_out() -> None:
    assert e.weighed("isbn", e.EXAMPLES["isbn"]) == 132 == 12 * 11
    assert e.weighed("isbn", "080442957X") % 11 == 0
    # Wikipedia, "Luhn algorithm": 1789372997 sums to 56, and 4 makes it 60.
    assert e.weighed("luhn", e.EXAMPLES["luhn"]) == 60
    assert e.weighed("ean", e.EXAMPLES["ean"]) == 90
    assert e.iban_remainder(e.EXAMPLES["iban"]) == 1


# ── the refusals and the checks ──────────────────────────────────────────────


def test_what_is_no_number_is_refused() -> None:
    with pytest.raises(ValueError, match="the numbers are pen"):
        e.Task(number="car")
    for digits in (PEN[1:], (*PEN[1:], 10), (*PEN[1:], -1)):
        with pytest.raises(ValueError, match="has 13 digits"):
            e.passes(digits)
    with pytest.raises(ValueError, match="has 12 digits"):
        e.check_digit(PEN)
    for place in (-1, 12):
        with pytest.raises(ValueError, match="no right neighbour"):
            e.swapped(PEN, place)
    for place in (0, 13):
        with pytest.raises(ValueError, match="digits 1 to 12"):
            e.module_of(place)
    with pytest.raises(ValueError, match="the rules are plain"):
        e.shares("mod9")
    with pytest.raises(ValueError, match="divided, not added up"):
        e.weighed("iban", e.EXAMPLES["iban"])
    for number in ("", "12345678901"):
        with pytest.raises(ValueError, match="too long or empty"):
            e.weighed("isbn", number)
    for iban in ("CH93", "CH93-0076"):
        with pytest.raises(ValueError, match="letters and digits"):
            e.iban_remainder(iban)


def test_the_checks_come_out() -> None:
    results = {case.key: case for case in checks.results("barcode")}
    assert {key: case.expected for key, case in results.items()} == pytest.approx(
        {"pen": 89, "swap": 10, "missed": 100 / 9, "isbn": 132, "iban": 1, "ahv": 7}
    )
    assert all(case.deviation <= case.tolerance for case in results.values())
    assert [key for key, case in results.items() if case.derived] == ["ahv"]
