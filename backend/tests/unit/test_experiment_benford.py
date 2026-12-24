"""The one comes first most often: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: the law's
30.1 % ones down to 4.6 % nines, six and a half times fewer, its second digit's
12.0 % noughts and 8.5 % nines, Newcomb's table of 1881 to its four decimals;
Benford's Table I of 1938 as read, twenty rows of 100.0, 20,229 numbers, his
mean row against the rows' mean (12.3 and 4.8 where he printed 12.4 and 4.7),
his atomic weights' 47.2 % ones, his newspapers' χ² 0.2 and his populations'
118.6; the 237 countries, 72 ones (30.4 %) and 9 nines (3.8 %), χ² 10.33 under
the limit 15.51 (24 %), their second digits 18.05 over 16.92; the 355
constants, 126 ones (35.5 %), χ² 12.94 (11 %); 29 of the first 96 powers of two
and 301 of 1000; 111 of the house numbers to 200, 1/9 to 999 and 1111 to 1999;
a stick broken once, 1/9 for every digit and 5/9 ones in half metres, twice
24.1 %, thrice 30.07 %, ten times 30.10 %, the page's thousand sticks failing
the test once and three times broken (451 and 19.8) and passing four times
(8.2); the countries' ones between 22.8 and 37.1 % over a decade of units;
the χ² chance against its closed form; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math
from fractions import Fraction

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import benford as b
from staunlabor.domain.experiments import benford_lists as lists
from staunlabor.domain.experiments import benford_significand, benford_tally

pytestmark = pytest.mark.unit

#: Newcomb's table of 1881, first and second digit, as printed.
NEWCOMB_FIRST = ("0.3010", "0.1761", "0.1249", "0.0969", "0.0792", "0.0669", "0.0580", "0.0512", "0.0458")
NEWCOMB_SECOND = ("0.1197", "0.1139", "0.1088", "0.1043", "0.1003", "0.0967", "0.0934", "0.0904", "0.0876", "0.0850")
#: The trick's units: a decade in 180 steps.
STEPS = tuple(10 ** (i / 180) for i in range(181))


def _pct(x: float, digits: int = 1) -> str:
    return f"{100 * x:.{digits}f}"


def test_the_page_starts_with_the_countries_first_digits_in_their_own_unit():
    start = b.Setup()
    assert (start.data, start.position, start.factor, start.group) == ("countries", 1, 1.0, "mean")
    assert (start.powers, start.houses, start.breaks, start.seed) == (96, 200, 1, 1881)
    assert b.PIECES == 1000 and b.LEVEL == 0.05 and benford_tally is b.tally and benford_significand is b.significand


def test_the_law_gives_ones_thirty_per_cent_and_nines_six_and_a_half_times_fewer():
    first = b.law(1)
    assert [_pct(p) for p in first] == ["30.1", "17.6", "12.5", "9.7", "7.9", "6.7", "5.8", "5.1", "4.6"]
    assert f"{first[0] / first[8]:.1f}" == "6.6" and math.fsum(first) == pytest.approx(1.0, abs=1e-15)
    second = b.law(2)
    assert _pct(second[0]) == "12.0" and _pct(second[9]) == "8.5"
    assert math.fsum(second) == pytest.approx(1.0, abs=1e-15)
    assert all(second[i] > second[i + 1] for i in range(9))


def test_newcomb_s_table_of_1881_is_the_law_to_four_decimals():
    assert tuple(f"{p:.4f}" for p in b.law(1)) == NEWCOMB_FIRST
    assert tuple(f"{p:.4f}" for p in b.law(2)) == NEWCOMB_SECOND


def test_a_number_s_digits_are_read_from_its_written_form_not_its_logarithm():
    assert b.digit(1000.0) == 1 and b.digit(1000.0, 2) == 0
    assert b.digit(0.1 + 0.2) == 3 and b.digit(-0.0456, 2) == 5
    # Fifteen digits write 9.999999999999998 as 10.0000000000000: a reader sees a 1.
    assert b.digit(9.999999999999998) == 1 and b.significand(9.999999999999998) == 1.0
    assert math.log10(9.999999999999998) < 1.0
    assert b.significand(6.02214076e23) == 6.02214076
    for n in range(1000):
        assert b.digit(2.0**n) == int(str(2**n)[0]), n
        assert b.digit(2.0**n, 2) == int((str(2**n) + "0")[1]), n


def test_benford_s_table_was_read_twenty_rows_of_a_hundred_and_20229_numbers():
    rows = lists.BENFORD_TABLE
    assert list(rows) == [chr(c) for c in range(ord("A"), ord("T") + 1)]
    assert all(f"{math.fsum(p):.1f}" == "100.0" for p, _ in rows.values())
    assert sum(c for _, c in rows.values()) == 20_229 and lists.BENFORD_AVERAGE[1] == 1011
    mean = [math.fsum(p[i] for p, _ in rows.values()) / 20 for i in range(9)]
    printed = lists.BENFORD_AVERAGE[0]
    assert [f"{m:.1f}" for m in mean] == ["30.6", "18.5", "12.3", "9.4", "8.0", "6.4", "5.1", "4.9", "4.8"]
    assert printed[2] == 12.4 and printed[8] == 4.7
    assert [f"{m:.1f}" for i, m in enumerate(mean) if i not in (2, 8)] == [
        f"{p:.1f}" for i, p in enumerate(printed) if i not in (2, 8)
    ]


def test_benford_s_groups_against_the_law_newspapers_fit_populations_do_not():
    def group(g: str) -> b.Tally:
        return b.tally(b.Setup(data="benford", group=g))

    assert group("J").shares[0] == pytest.approx(0.472) and group("J").numbers == 91
    assert f"{group('D').chi2:.1f}" == "0.2" and group("D").p > 0.99
    population = group("B")
    assert population.numbers == 3259 and _pct(population.shares[0]) == "33.9"
    assert f"{population.chi2:.1f}" == "118.6" and population.p < 1e-15
    assert f"{group('K').chi2:.0f}" == "441" and group("K").numbers == 5000
    mean = group("mean")
    assert mean.chi2 is None and mean.p is None and mean.counts is None and _pct(mean.shares[0]) == "30.6"


def test_the_237_countries_follow_the_law_and_their_second_digits_fail_the_test_by_chance():
    assert len(lists.COUNTRIES) == 237 and len(set(lists.COUNTRIES)) == 237
    assert sum(lists.COUNTRIES) == 8_090_964_927 and lists.COUNTRIES[:2] == (1_438_069_596, 1_422_584_933)
    first = b.tally(b.Setup())
    assert first.numbers == 237 and first.counts == (72, 38, 37, 17, 28, 16, 9, 11, 9)
    assert _pct(first.shares[0]) == "30.4" and _pct(first.shares[8]) == "3.8"
    assert f"{first.chi2:.2f}" == "10.33" and f"{first.limit:.2f}" == "15.51" and f"{100 * first.p:.0f}" == "24"
    second = b.tally(b.Setup(position=2))
    assert f"{second.chi2:.2f}" == "18.05" and f"{second.limit:.2f}" == "16.92" and second.p < b.LEVEL


def test_the_355_constants_of_codata_2022_start_with_one_in_a_third():
    assert len(lists.CONSTANTS) == 355 and sum(1 for v in lists.CONSTANTS if v < 0) == 33
    assert lists.CONSTANTS[0] == 7294.29954171 and lists.CONSTANTS[-1] == 0.88145
    found = b.tally(b.Setup(data="constants"))
    assert found.counts[0] == 126 and _pct(found.shares[0]) == "35.5"
    assert f"{found.chi2:.2f}" == "12.94" and f"{100 * found.p:.0f}" == "11"


def test_29_of_the_first_96_powers_of_two_and_301_of_1000_start_with_one():
    assert b.counts(b.powers(96))[0] == 29 and b.counts(b.powers(1000))[0] == 301
    assert b.tally(b.Setup(data="powers")).chi2 < 0.3
    assert b.powers(1000)[-1] == 2.0**999


def test_house_numbers_start_with_one_in_a_ninth_to_five_ninths_of_the_street():
    assert b.counts(b.houses(200))[0] == 111 and _pct(111 / 200) == "55.5"
    assert Fraction(b.counts(b.houses(999))[0], 999) == Fraction(1, 9)
    assert b.counts(b.houses(1999))[0] == 1111 and _pct(1111 / 1999) == "55.6"
    assert b.tally(b.Setup(data="houses")).p < 1e-10


def test_a_stick_broken_once_is_flat_and_the_law_comes_with_every_break():
    once = b.broken_law(1)
    assert all(p == pytest.approx(1 / 9, abs=1e-14) for p in once)
    assert b.broken_law(1, 2.0)[0] == pytest.approx(5 / 9, abs=1e-14)
    assert _pct(b.broken_law(2)[0]) == "24.1" and _pct(b.broken_law(3)[0], 2) == "30.07"
    assert _pct(b.broken_law(10)[0], 2) == "30.10"
    for k in (1, 2, 5, 50):
        for c in (1.0, 2.0, 7.5):
            for position in (1, 2):
                assert math.fsum(b.broken_law(k, c, position)) == pytest.approx(1.0, abs=1e-13)
    assert max(abs(p - q) for p, q in zip(b.broken_law(20, 3.0), b.law(1), strict=True)) < 1e-6


def test_the_stick_s_exact_law_agrees_with_ten_thousand_sticks_counted():
    sticks = b.pieces(7, 3, 10_000)
    share = sum(1 for s in sticks if b.digit(s) == 1) / len(sticks)
    spread = math.sqrt(0.3 * 0.7 / len(sticks))
    assert abs(share - b.broken_law(3)[0]) < 4 * spread


def test_the_page_s_thousand_sticks_fail_the_test_until_the_fourth_break():
    def chi2(k: int) -> float:
        found = b.tally(b.Setup(data="stick", breaks=k))
        assert found.numbers == 1000 and found.exact == b.broken_law(k)
        return found.chi2

    assert f"{chi2(1):.0f}" == "451" and f"{chi2(3):.1f}" == "19.8" and f"{chi2(4):.1f}" == "8.2"
    assert chi2(3) > b.limit(8) > chi2(4)
    assert b.pieces(1881, 4)[:5] == tuple(
        p * (1 - b._draw(1881, r * b.MOST_BREAKS + 3)) for r, p in enumerate(b.pieces(1881, 3)[:5])
    )


def test_in_other_units_the_countries_ones_stay_near_the_law_and_a_flat_list_swings():
    ones = [b.counts(lists.COUNTRIES, 1, c)[0] / 237 for c in STEPS]
    assert _pct(min(ones)) == "22.8" and _pct(max(ones)) == "37.1"
    swing = [b.broken_law(1, c)[0] for c in STEPS]
    assert _pct(min(swing)) == "11.1" and max(swing) < 5 / 9
    assert all(p == pytest.approx(b.law(1)[0], abs=1e-12) for p in (b.broken_law(50, c)[0] for c in STEPS[::30]))


def test_the_chi_square_chance_is_its_closed_form_and_its_limits_are_the_tables():
    for x in (0.5, 3.0, 9.9, 15.51, 40.0, 450.9):
        half = x / 2
        closed = math.exp(-half) * (1 + half + half**2 / 2 + half**3 / 6)
        assert b.p_value(x, 8) == pytest.approx(closed, rel=1e-12, abs=1e-300)
    # One degree of freedom: the normal's two tails, erfc(√(x/2)).
    for x in (0.1, 1.0, 3.84, 10.0):
        assert b.p_value(x, 1) == pytest.approx(math.erfc(math.sqrt(x / 2)), rel=1e-12)
    assert f"{b.limit(8):.2f}" == "15.51" and f"{b.limit(9):.2f}" == "16.92"
    assert f"{b.limit(8, 0.01):.2f}" == "20.09" and b.p_value(0.0, 8) == 1.0


def test_the_engine_refuses_what_it_cannot_count():
    with pytest.raises(ValueError, match="finite and not naught"):
        b.digit(0.0)
    with pytest.raises(ValueError, match="the place"):
        b.law(3)
    with pytest.raises(ValueError, match="a change of unit"):
        b.counts((1.0,), 1, 0.0)
    with pytest.raises(ValueError, match="the powers"):
        b.powers(1001)
    with pytest.raises(ValueError, match="the houses"):
        b.houses(0)
    with pytest.raises(ValueError, match="the breaks"):
        b.pieces(0, 51)
    with pytest.raises(ValueError, match="a seed"):
        b.pieces(-1, 1)
    with pytest.raises(ValueError, match="first digits only"):
        b.tally(b.Setup(data="benford", position=2))
    with pytest.raises(ValueError, match="Benford's group"):
        b.tally(b.Setup(data="benford", group="U"))
    with pytest.raises(ValueError, match="a list is one of"):
        b.tally(b.Setup(data="rivers"))  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="naught or more"):
        b.p_value(-1.0, 8)
    with pytest.raises(ValueError, match="a share for every digit"):
        b.chi_square((0.5, 0.5), 10)
    assert b.counts((0.0, 1.0, 10.0)) == (2, 0, 0, 0, 0, 0, 0, 0, 0)


def test_the_six_checks_hold():
    found = results("benford")
    assert [r.key for r in found] == ["nine", "second", "powers", "houses", "two_breaks", "limit"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("benford")}
    assert f"{found['nine'].expected:.6f}" == "0.045757" and found["nine"].deviation < 1e-12
    assert f"{found['second'].expected:.6f}" == "0.119679"
    assert found["powers"].expected == 29.0 and found["powers"].setting["powers"] == 96.0
    assert found["houses"].expected == 5 / 9 and found["houses"].measured == 1111 / 1999
    assert Fraction(1111, 1999) - Fraction(5, 9) == Fraction(4, 17991)
    assert f"{100 * found['houses'].deviation:.2f}" == "0.04" and found["houses"].tolerance == 1e-3
    assert f"{found['two_breaks'].expected:.6f}" == "0.241348" and found["two_breaks"].setting["breaks"] == 2.0
    assert found["limit"].expected == 15.51 and f"{found['limit'].measured:.4f}" == "15.5073"
    assert f"{0.005 / 15.51:.1e}" == "3.2e-04" and found["limit"].tolerance == 3.3e-4


def test_the_page_s_words_on_units_places_and_draws_hold():
    # A metre is 1/0.3048 feet; a factor of ten leaves every digit as it was.
    assert f"{1 / 0.3048:.5f}" == "3.28084"
    for setup in (b.Setup(), b.Setup(data="constants"), b.Setup(data="stick", breaks=3)):
        found = b.values(setup)
        assert b.counts(found, 1, 3.28084) == b.counts(tuple(10 * v for v in found), 1, 3.28084), setup.data
        assert b.counts(found, 2, 2.0) == b.counts(found, 2, 20.0), setup.data
    # Fifteen significant digits, a stick's fifty draws, a sum stopped below 10⁻¹⁸.
    assert b.significand(1 / 3) == 3.33333333333333 and b.MOST_BREAKS == 50 and b._TAIL == 1e-18
    assert 1 + 10 + 100 + 1000 == 1111 and b.PIECES == 1000
