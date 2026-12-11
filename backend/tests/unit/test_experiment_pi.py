"""Your birthday in π: the engine's decimals against published ones and against
a second computation, its search, its chance against a count over every string
of a few digits, its waits against the exact chain of a string's matches, and
every figure its page states.

The second computations are written here: Machin's formula in whole numbers
for the first thousands of decimals (another series, another arithmetic);
the chance to find a string among a few random digits by listing every row of
them; the wait for a string by solving the chain of how much of it has been
matched, in exact fractions.
"""

from __future__ import annotations

import math
import sys
import threading
from fractions import Fraction
from itertools import pairwise, product

import pytest

from staunlabor.domain.experiments import pi_dates_found
from staunlabor.domain.experiments import pi_digits as engine

pytestmark = pytest.mark.unit

#: Wikipedia, "Six nines in pi", §Decimal expansion: the first 1,000 decimal
#: places, as printed there.
WIKIPEDIA_1000 = (
    "1415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679"
    "8214808651328230664709384460955058223172535940812848111745028410270193852110555964462294895493038196"
    "4428810975665933446128475648233786783165271201909145648566923460348610454326648213393607260249141273"
    "7245870066063155881748815209209628292540917153643678925903600113305305488204665213841469519415116094"
    "3305727036575959195309218611738193261179310511854807446237996274956735188575272489122793818301194912"
    "9833673362440656643086021394946395224737190702179860943702770539217176293176752384674818467669405132"
    "0005681271452635608277857713427577896091736371787214684409012249534301465495853710507922796892589235"
    "4201995611212902196086403441815981362977477130996051870721134999999837297804995105973173281609631859"
    "5024459455346908302642522308253344685035261931188171010003137838752886587533208381420617177669147303"
    "5982534904287554687311595628638823537875937519577818577805321712268066130019278766111959092164201989"
)
#: The University of Exeter's page "Digits of pi": the first fifty decimals and
#: the count of every digit 0 … 9 in the first million.
EXETER_50 = "14159265358979323846264338327950288419716939937510"
EXETER_COUNTS = (99959, 99758, 100026, 100229, 100230, 100359, 99548, 99800, 99985, 100106)


def _machin(count: int) -> str:
    """The first ``count`` decimals by Machin's π = 16·atan(1/5) − 4·atan(1/239),
    each arctangent's series summed in whole numbers ten digits past them."""
    one = 10 ** (count + 10)

    def atan_inverse(x: int) -> int:
        power = one // x
        total = power
        k, sign = 3, -1
        while power:
            power //= x * x
            total += sign * (power // k)
            k, sign = k + 2, -sign
        return total

    # Python writes out at most 4300 digits of a whole number unless told.
    limit = sys.get_int_max_str_digits()
    sys.set_int_max_str_digits(0)
    try:
        return str(16 * atan_inverse(5) - 4 * atan_inverse(239))[1 : 1 + count]
    finally:
        sys.set_int_max_str_digits(limit)


# ── the decimals ─────────────────────────────────────────────────────────────


def test_the_first_thousand_decimals_are_those_printed_in_wikipedia() -> None:
    assert engine.decimals(1000) == WIKIPEDIA_1000


@pytest.mark.parametrize("count", [1, 2, 13, 14, 15, 29, 100, 761, 767, 2000, 5003])
def test_any_number_of_decimals_is_what_machins_formula_gives(count: int) -> None:
    assert engine.decimals(count) == _machin(count)


def test_the_million_has_the_published_counts_of_every_digit_and_ends_on_a_1() -> None:
    text = engine.million()
    assert len(text) == engine.DECIMALS == 1_000_000
    assert text.startswith(EXETER_50)
    assert text.startswith(WIKIPEDIA_1000)
    assert engine.digit_counts() == EXETER_COUNTS
    # "The millionth digit after the decimal point is a '1'".
    assert text[-1] == "1"


def test_the_million_agrees_with_machins_formula_far_into_it() -> None:
    # Machin's series for 20 000 decimals: a second computation well past the
    # ten thousand a slip in the splitting would first show in.
    assert engine.million()[:20_000] == _machin(20_000)


def test_shorter_runs_are_the_millions_beginning_whatever_their_guard_digits_meet() -> None:
    text = engine.million()
    for count in (1, 37, 762, 4096, 70_000):
        assert engine.decimals(count) == text[:count]


def test_the_million_is_computed_once_however_many_ask_at_once(monkeypatch: pytest.MonkeyPatch) -> None:
    calls = []
    started = threading.Event()

    def slow(count: int) -> str:
        calls.append(count)
        started.set()
        # Hold the lock while the others arrive.
        threading.Event().wait(0.2)
        return "9" * 6

    monkeypatch.setattr(engine, "_KEPT", [])
    monkeypatch.setattr(engine, "decimals", slow)
    answers: list[str] = []
    threads = [threading.Thread(target=lambda: answers.append(engine.million())) for _ in range(8)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert calls == [engine.DECIMALS]
    assert answers == ["999999"] * 8
    assert engine.million() is answers[0]


def test_a_count_of_decimals_outside_the_million_is_refused() -> None:
    for count in (0, -3, engine.DECIMALS + 1):
        with pytest.raises(ValueError, match="decimals"):
            engine.decimals(count)


def test_each_term_of_the_series_is_worth_some_14_18_decimals() -> None:
    per_term = engine._PER_TERM
    assert per_term == pytest.approx(math.log10(640320**3 / 1728))
    assert per_term == pytest.approx(14.18, abs=0.005)
    # Some 70 500 terms for the million.
    assert int(engine.DECIMALS / per_term) + 2 == 70_515


# ── the search ───────────────────────────────────────────────────────────────


def test_overlapping_finds_are_all_counted_and_places_count_from_the_first_decimal() -> None:
    found = engine.find_in("1112311", "11")
    assert (found.first, found.count, found.positions) == (1, 3, (1, 2, 6))
    assert (found.before, found.after) == ("", "12311")
    assert engine.find_in("1112311", "4").first is None
    assert engine.find_in("1112311", "4").count == 0


def test_a_find_shows_up_to_twenty_digits_either_side_and_lists_ten_places_at_most() -> None:
    text = "0123456789" * 5 + "5" * 30
    found = engine.find_in(text, "5")
    assert found.first == 6
    assert found.before == "01234"
    assert found.after == "67890123456789012345"
    assert len(found.after) == engine.CONTEXT
    assert found.count == 35
    assert found.positions == (6, 16, 26, 36, 46, 51, 52, 53, 54, 55)
    late = engine.find_in(text, "9" + "5" * 3)
    assert late.first == 50
    assert late.before == text[29:49]
    assert len(late.before) == engine.CONTEXT


@pytest.mark.parametrize("string", ["", "12a456", "1234567890123", " 123", "١٢٣", "12.3", "+12"])
def test_a_search_takes_one_to_twelve_ascii_digits_only(string: str) -> None:
    with pytest.raises(ValueError, match="digits"):
        engine.search(string)


def test_the_six_9s_stand_from_the_762nd_decimal_and_again_from_the_193_034th() -> None:
    found = engine.search("999999")
    assert found.first == 762
    assert found.positions == (762, 193_034)
    assert found.count == 2
    # Wikipedia: the next six alike after those, 8s from 222,299.
    assert engine.search("888888").first == 222_299
    # The digits round it, as Wikipedia prints them: …1134 999999 8372…
    assert found.before.endswith("1134")
    assert found.after.startswith("8372")


def test_the_strings_the_exeter_page_names_are_where_it_says() -> None:
    assert engine.search("123456").count == 0
    assert engine.search("12345").count == 8
    twice = engine.search("012345")
    assert twice.count == 2
    assert all(engine.million()[p - 1 + 6] == "5" for p in twice.positions)


def test_a_date_is_six_digits_and_eight_and_only_a_day_the_calendar_has() -> None:
    assert engine.date_strings(15, 7, 1970) == ("150770", "15071970")
    assert engine.date_strings(1, 1, 2000) == ("010100", "01012000")
    assert engine.date_strings(29, 2, 2000) == ("290200", "29022000")
    assert engine.date_strings(3, 9, 5) == ("030905", "03090005")
    for day, month, year in ((29, 2, 1900), (31, 4, 2001), (0, 1, 2001), (1, 13, 2001), (1, 1, 0), (1, 1, 10_000)):
        with pytest.raises(ValueError):
            engine.date_strings(day, month, year)


def test_the_exhibits_date_stands_once_as_six_digits_and_not_at_all_as_eight() -> None:
    answer = engine.date_search(engine.EXHIBIT_DAY, engine.EXHIBIT_MONTH, engine.EXHIBIT_YEAR)
    assert answer.decimals == 1_000_000
    assert (answer.short.string, answer.short.first, answer.short.count) == ("150770", 142_782, 1)
    assert (answer.long.string, answer.long.first, answer.long.count) == ("15071970", None, 0)
    assert tuple(e.string for e in answer.examples) == engine.EXAMPLES


def test_the_tables_strings_stand_where_the_page_says_and_123456_not_at_all() -> None:
    first = {s: engine.search(s).first for s in engine.EXAMPLES}
    assert first == {
        "123456": None,
        "111111": 255_945,
        "121212": 241_987,
        "123123": 263_777,
        "999999": 762,
    }


# ── the chance ───────────────────────────────────────────────────────────────


def _by_hand(digits: int, string: str) -> Fraction:
    """Every row of ``digits`` decimal digits listed, each as likely: the share
    that holds ``string``."""
    rows = ["".join(r) for r in product("0123456789", repeat=digits)]
    return Fraction(sum(string in r for r in rows), len(rows))


@pytest.mark.parametrize(("digits", "string"), [(4, "12"), (5, "12"), (5, "123"), (6, "17"), (6, "305")])
def test_the_chance_is_what_every_row_of_a_few_digits_gives_within_its_approximation(digits: int, string: str) -> None:
    # The Poisson form treats the places as independent; for a string without
    # borders the rows say it within a few per cent of the chance this small.
    exact = float(_by_hand(digits, string))
    assert engine.found_chance(digits, len(string)) == pytest.approx(exact, rel=0.03)


def test_the_chance_rises_with_the_decimals_searched_and_is_nought_before_a_string_fits() -> None:
    assert engine.found_chance(5, 6) == 0.0
    assert engine.found_chance(6, 6) == pytest.approx(1e-6, rel=1e-6)
    curve = [engine.found_chance(10**e, 6) for e in range(2, 10)]
    assert curve == sorted(curve)
    for bad in ((-1, 6), (10, 0), (10, 13)):
        with pytest.raises(ValueError):
            engine.found_chance(*bad)


def test_the_chance_rises_steepest_on_a_log_axis_where_the_decimals_are_as_many_as_the_strings() -> None:
    # d P / d ln N = λ·e^(−λ), largest at λ = 1: a million decimals for six
    # digits, a hundred million for eight.
    for length in (6, 8):
        grid = [10 ** (e / 100) for e in range(100 * (length - 2), 100 * (length + 2))]
        slopes = [
            (engine.found_chance(round(b), length) - engine.found_chance(round(a), length)) / math.log(b / a)
            for a, b in pairwise(grid)
        ]
        steepest = grid[slopes.index(max(slopes))]
        assert steepest == pytest.approx(10**length, rel=0.03)


def test_a_date_as_six_digits_is_found_in_a_million_decimals_with_63_2_percent_as_eight_with_1_0() -> None:
    assert engine.found_chance(engine.DECIMALS, 6) == pytest.approx(0.63212, abs=5e-6)
    assert round(100 * engine.found_chance(engine.DECIMALS, 6), 1) == 63.2
    assert engine.found_chance(engine.DECIMALS, 8) == pytest.approx(0.00995, abs=5e-6)
    assert round(100 * engine.found_chance(engine.DECIMALS, 8), 1) == 1.0


def test_in_ten_million_decimals_six_digits_are_found_with_99_995_percent_some_45_strings_missing() -> None:
    p = engine.found_chance(engine.STATION_DECIMALS, 6)
    assert round(100 * p, 3) == 99.995
    assert round(10**6 * (1 - p)) == 45
    # And eight digits there: 9.5 %.
    assert round(100 * engine.found_chance(engine.STATION_DECIMALS, 8), 1) == 9.5


def test_six_given_digits_as_early_as_the_six_9s_have_a_chance_of_0_08_percent() -> None:
    # Wikipedia: "about 0.08%"; six digits ending by the 767th decimal.
    p = engine.found_chance(767, 6)
    assert round(100 * p, 2) == 0.08
    assert p == pytest.approx(762e-6, rel=1e-3)


def test_the_real_decimals_hold_63_15_percent_of_all_six_digit_strings_the_chance_says_63_21() -> None:
    share = engine.string_share(6)
    assert share == 0.631548
    assert round(100 * share, 2) == 63.15
    p = engine.found_chance(engine.DECIMALS, 6)
    assert round(100 * p, 2) == 63.21
    sigma = math.sqrt(p * (1 - p) / 10**6)
    assert abs(share - p) / sigma == pytest.approx(1.18, abs=0.01)
    # Five digits: all but 8 of the 100 000, where the chance leaves 4.5 out.
    assert round(10**5 * (1 - engine.string_share(5))) == 8
    for bad in (0, 7):
        with pytest.raises(ValueError):
            engine.string_share(bad)


def test_of_the_days_1925_to_2024_22_986_stand_as_six_digits_and_331_as_eight() -> None:
    found = pi_dates_found(engine.FIRST_YEAR, engine.LAST_YEAR)
    assert (found.days, found.short, found.long) == (36_525, 22_986, 331)
    assert round(100 * found.short / found.days, 1) == 62.9
    assert round(100 * found.long / found.days, 2) == 0.91
    for bad in ((2000, 1999), (1900, 2000), (0, 5)):
        with pytest.raises(ValueError):
            pi_dates_found(*bad)


def test_every_digit_stands_between_99_548_and_100_359_times() -> None:
    counts = engine.digit_counts()
    assert (min(counts), counts.index(min(counts))) == (99_548, 6)
    assert (max(counts), counts.index(max(counts))) == (100_359, 5)


# ── the wait ─────────────────────────────────────────────────────────────────


def _wait_by_chain(string: str) -> Fraction:
    """The expected digits until ``string`` first appears, by the chain of how
    many of its digits are matched: ``E_i = 1 + (1/10)·Σ_d E_next(i, d)``,
    ``E_k = 0``, solved exactly by elimination."""
    k = len(string)

    def step(i: int, d: str) -> int:
        seen = string[:i] + d
        for n in range(min(len(seen), k), 0, -1):
            if seen.endswith(string[:n]):
                return n
        return 0

    # Rows of (coefficients of E_0 … E_(k−1), right side).
    rows = []
    for i in range(k):
        row = [Fraction(0)] * k
        row[i] += 1
        for d in "0123456789":
            j = step(i, d)
            if j < k:
                row[j] -= Fraction(1, 10)
        rows.append([*row, Fraction(1)])
    for c in range(k):
        pivot = next(r for r in range(c, k) if rows[r][c] != 0)
        rows[c], rows[pivot] = rows[pivot], rows[c]
        for r in range(k):
            if r != c and rows[r][c] != 0:
                f = rows[r][c] / rows[c][c]
                rows[r] = [a - f * b for a, b in zip(rows[r], rows[c], strict=True)]
    return rows[0][k] / rows[0][0]


@pytest.mark.parametrize("string", ["7", "12", "11", "123", "121", "111", "1212", "1231", "9999", "12121"])
def test_the_wait_is_ten_to_the_length_plus_ten_to_each_border_as_the_chain_says(string: str) -> None:
    assert engine.expected_wait(string) == _wait_by_chain(string)


def test_111111_waits_1_111_110_digits_on_average_123456_a_million() -> None:
    waits = {s: engine.expected_wait(s) for s in engine.EXAMPLES}
    assert waits == {
        "123456": 1_000_000,
        "111111": 1_111_110,
        "121212": 1_010_100,
        "123123": 1_001_000,
        "999999": 1_111_110,
    }
    assert engine.borders("123456") == ()
    assert engine.borders("111111") == (1, 2, 3, 4, 5)
    assert engine.borders("121212") == (2, 4)
    assert engine.borders("123123") == (3,)
    # 111111 waits 11.1 % longer than 123456.
    assert round(100 * (waits["111111"] / waits["123456"] - 1), 1) == 11.1
