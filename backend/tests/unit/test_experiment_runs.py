"""Thrown or made up?: the engine against the chance its page states.

Every figure in the page's catalogue sentences is asserted here: rows of a
hundred tosses from the seed 1990, up to two hundred as in Varga's class, the
rule's run of six; Schilling's 208 of 256 rows of eight tosses (0.8125) and
his counts 1, 2, 4 … 208; in a hundred tosses the longest run 6.98 on average,
most often 6 (26.4 %), six or more in 80.7 % and none in 19.3 % (0.193179); in
two hundred 7.98 exactly against his 7.97 (7.969, a thousandth off), six or more
in 96.5 %, a spread near his 1.873; the switches 49.5 with a spread of 4.97,
some fifty runs, a person switching six times in ten 59.4 times, a run of six
in 45.6 % of their rows of a hundred and 71.2 % of two hundred, their longest
run 5.60; the recursion within 10⁻¹³ of Schilling's whole numbers; Schilling's
printed rows, eight heads twice and five, 81 and 103 switches; the page's first
row, longest run 8 and 51 switches; a thousand rows, 807 with a run of six;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from fractions import Fraction

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import coin_runs as c
from staunlabor.domain.experiments import runs_longest_below

pytestmark = pytest.mark.unit


def _heads_rows(n: int, x: int) -> int:
    """Schilling's A_n(x) in whole numbers, written again here."""
    a: list[int] = []
    for k in range(n + 1):
        a.append(2**k if k <= x else sum(a[k - 1 - j] for j in range(x + 1)))
    return a[n]


def _pct(p: float, digits: int = 1) -> str:
    return f"{100 * p:.{digits}f}"


def test_the_page_starts_with_a_hundred_tosses_from_the_seed_1990_and_reaches_two_hundred():
    assert c.EXHIBIT_TOSSES == 100 and c.EXHIBIT_SEED == 1990
    assert c.PAGE_TOSSES == (4, 200) and c.RULE_RUN == 6 and c.PEOPLE_SWITCH == 0.6
    assert c.ROWS_A_PRESS == 1000 and c.TAIL == 1e-15
    assert runs_longest_below is c.longest_below


def test_schilling_s_eight_tosses_208_of_256_rows_keep_their_heads_to_three():
    assert [_heads_rows(n, 3) for n in range(9)] == [1, 2, 4, 8, 15, 29, 56, 108, 208]
    assert Fraction(_heads_rows(8, 3), 2**8) == Fraction(208, 256) and 208 / 256 == 0.8125
    # Either face in nine tosses is heads in eight, by his (2).
    assert c.longest_below(9, 4) == pytest.approx(0.8125, abs=1e-15)


def test_the_recursion_keeps_within_a_ten_trillionth_of_schilling_s_whole_numbers():
    worst = 0.0
    for n in (2, 9, 37, 100, 200, 1000):
        for x in range(1, min(n, 60) + 1):
            exact = Fraction(_heads_rows(n - 1, x - 1), 2 ** (n - 1))
            worst = max(worst, abs(c.longest_below(n, x) - float(exact)))
    assert worst < 1e-13


def test_a_hundred_thrown_tosses_hold_a_run_of_six_or_more_four_times_in_five():
    p = c.longest_chances(100)
    assert sum(p) == pytest.approx(1.0, abs=1e-14)
    assert f"{c.mean_longest(100):.2f}" == "6.98"
    assert max(range(101), key=lambda x: p[x]) == 6 and _pct(p[6]) == "26.4"
    six = 1 - c.longest_below(100, 5)
    assert _pct(six) == "80.7" and _pct(1 - six) == "19.3" and f"{1 - six:.6f}" == "0.193179"
    assert 0.75 < six < 0.85, "four in five"


def test_two_hundred_tosses_hold_one_nearly_always_their_longest_run_about_eight():
    assert _pct(1 - c.longest_below(200, 5)) == "96.5"
    exact = c.mean_longest(200)
    approx = math.log2(199 / 2) + 0.5772156649015329 / math.log(2) - 0.5 + 1
    assert f"{exact:.2f}" == "7.98" and f"{approx:.2f}" == "7.97"
    assert f"{exact:.3f}" == "7.977" and f"{approx:.3f}" == "7.969"
    assert abs(exact - approx) / exact == pytest.approx(0.001, abs=0.0002), "a thousandth"
    # Schilling's spread, π²/(6 ln²2) + 1/12 under the root, and the engine's.
    assert f"{math.sqrt(math.pi**2 / (6 * math.log(2) ** 2) + 1 / 12):.3f}" == "1.873"
    p = c.longest_chances(200)
    spread = math.sqrt(sum((x - exact) ** 2 * q for x, q in enumerate(p)))
    assert abs(spread - 1.873) < 0.05


def test_the_switches_of_a_hundred_thrown_tosses_are_49_5_spread_by_4_97():
    p = c.switch_chances(100)
    mean = sum(s * q for s, q in enumerate(p))
    spread = math.sqrt(sum((s - mean) ** 2 * q for s, q in enumerate(p)))
    assert f"{mean:.1f}" == "49.5" and f"{spread:.2f}" == "4.97"
    assert spread == pytest.approx(math.sqrt(99) / 2, rel=1e-12)
    # Runs are switches plus one: some fifty begin in a hundred tosses.
    assert f"{mean + 1:.1f}" == "50.5"
    for s in (0, 30, 49, 50, 70, 99):
        assert p[s] == pytest.approx(math.comb(99, s) / 2**99, rel=1e-12)


def test_a_person_who_switches_six_times_in_ten_writes_a_run_of_six_in_45_6_percent():
    p = c.switch_chances(100, c.PEOPLE_SWITCH)
    assert f"{sum(s * q for s, q in enumerate(p)):.1f}" == "59.4"
    assert _pct(1 - c.longest_below(100, 5, 0.6)) == "45.6"
    assert _pct(1 - c.longest_below(200, 5, 0.6)) == "71.2"
    assert f"{c.mean_longest(100, 0.6):.2f}" == "5.60"


def test_schilling_s_printed_rows_eight_heads_twice_and_five():
    thrown, made = c.measure(c.SCHILLING_THROWN), c.measure(c.SCHILLING_MADE_UP)
    assert thrown.tosses == made.tosses == 200
    assert thrown.longest == 8 and c.SCHILLING_THROWN.count("H" * 8) == 2 and "T" * 7 not in c.SCHILLING_THROWN
    assert made.longest == 5 and "H" * 5 in c.SCHILLING_MADE_UP and "T" * 6 not in c.SCHILLING_MADE_UP
    assert thrown.switches == 81 and made.switches == 103
    assert f"{100 * made.switches / 199:.1f}" == "51.8"


def test_the_page_s_first_thrown_row_runs_eight_and_switches_51_times():
    row = c.throw(c.EXHIBIT_SEED, 100)
    m = c.measure(row)
    assert m.longest == 8 and m.switches == 51
    assert c.throw(c.EXHIBIT_SEED, 200)[:100] == row, "a longer row goes on from the same tosses"


def test_a_row_s_measures_and_where_it_stands():
    m = c.measure("THHHHHHHHHTT")
    assert (m.tosses, m.heads, m.longest, m.start, m.switches) == (12, 9, 9, 1, 2)
    assert c.measure("") == c.Measures(tosses=0, heads=0, longest=0, start=0, switches=0)
    s = c.standing(100, 4, 48)
    assert _pct(s.longer) == "97.2" and 0.5 < s.as_many < 0.7
    assert c.standing(100, 100, 0).longer == 0.0 and c.standing(100, 1, 99).as_many == pytest.approx(2.0**-99)


def test_a_thousand_rows_from_the_page_s_seed_807_with_a_run_of_six():
    t = c.tally(c.EXHIBIT_SEED, 1000, 100)
    assert t.rows == 1000 and sum(t.longest) == sum(t.switches) == 1000
    assert sum(t.longest[6:]) == 807


def test_the_engine_refuses_what_no_row_can_be():
    with pytest.raises(ValueError, match="a row's length"):
        c.longest_chances(1001)
    with pytest.raises(ValueError, match="a share of switches"):
        c.switch_chances(10, 0.8)
    with pytest.raises(ValueError, match="a share of switches"):
        c.switch_chances(10, math.nan)
    with pytest.raises(ValueError, match="each H or T"):
        c.measure("HTX")
    with pytest.raises(ValueError, match="a run"):
        c.standing(10, 11, 0)
    with pytest.raises(ValueError, match="the switches"):
        c.standing(10, 3, 10)
    with pytest.raises(ValueError, match="a seed"):
        c.throw(-1, 3)
    with pytest.raises(ValueError, match="the rows"):
        c.tally(0, 10_001, 3)
    with pytest.raises(ValueError, match="a row's length"):
        c.longest_below(True, 3)  # type: ignore[arg-type]


def test_the_six_checks_hold():
    found = results("runs")
    assert [r.key for r in found] == ["eight", "no_six", "typical", "schilling", "person", "thousand"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("runs")}
    assert found["eight"].expected == 0.8125 and found["eight"].setting["tosses"] == 9.0
    assert f"{found['no_six'].expected:.6f}" == "0.193179" and found["no_six"].deviation < 1e-15
    assert f"{found['typical'].expected:.3f}" == "7.969" and f"{found['typical'].measured:.3f}" == "7.977"
    assert found["schilling"].expected == 8.0 and found["schilling"].setting["tosses"] == 200.0
    assert f"{found['person'].expected:.6f}" == "0.455621"
    assert f"{found['thousand'].expected:.5f}" == "0.80682" and found["thousand"].measured == 0.807
    spread = math.sqrt(0.807 * 0.193 / 1000)
    assert f"{spread:.4f}" == "0.0125" and f"{100 * 3 * spread / 0.807:.1f}" == "4.6"
    assert found["thousand"].tolerance == 0.05 and found["thousand"].setting["rows"] == 1000.0
