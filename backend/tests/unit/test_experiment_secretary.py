"""When to take it: the engine against the mathematics its page states.

Every figure in the page's catalogue sentences is asserted here: a hundred
applicants, ten only looked at, 23.5 %; 37 looked at, 37.1 %, the best rule,
with the last reached in 37.4 % (37 of 99) and one of the best two in 51.0 %;
anything from 25 to 49 looked at above 35 %, from a quarter to a half above
German Wikipedia's ln 2/2; Ferguson's table to eight and Wikipedia's to ten,
three applicants' 1/2, eight's 3 looked at and 41.0 %, Kepler's eleven taken
from the fifth, twenty's 7 and 38.4 %, a thousand's 368 and 36.82 %, every
best chance above 1/e; one of the best two among a hundred, 34 looked at and
from the 67th a second best too, 57.96 %, the limit 57.36 % with Ferguson's
y = 2/3 and x = 0.3470; the classic rule's second best near 1/e²; the
stage-by-stage chance against Ferguson's sums and against every order of up to
six applicants; the backward induction against eq. 4; the page's first round
and its thousand rounds; the generator; the refusals; and the checks' figures
held to their words.
"""

from __future__ import annotations

import itertools
import math
from fractions import Fraction

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import birthday, secretary, secretary_figures

pytestmark = pytest.mark.unit


def _rule(n: int, look: int, look_two: int | None = None) -> secretary.Rule:
    return secretary.Rule(applicants=n, look=look, look_two=n if look_two is None else look_two)


def _percent(x: float, digits: int = 1) -> str:
    return f"{100 * x:.{digits}f}"


def _ferguson(n: int, r: int) -> Fraction:
    """Ferguson's eq. 3, ``((r − 1)/n)·Σ_{k=r}^{n} 1/(k − 1)``, ``1/n`` for ``r = 1``."""
    return Fraction(1, n) if r == 1 else Fraction(r - 1, n) * sum(Fraction(1, k - 1) for k in range(r, n + 1))


def test_the_page_s_hundred_applicants_start_with_ten_looked_at_and_23_5_percent():
    rule = secretary.Rule()
    assert (rule.applicants, rule.look, rule.look_two) == (100, 10, 100)
    assert secretary.EXHIBIT_GOAL == "best" and secretary.EXHIBIT_SEED == 1960
    f = secretary_figures(rule, "best")
    assert _percent(f.chance) == "23.5" and f.looked_share == 0.1
    assert f.chance == f.chance_best and f.best_look == 37 and f.best_look_two == 100


def test_37_looked_at_win_the_best_in_37_1_percent_the_last_reached_in_37_4():
    f = secretary_figures(_rule(100, 37), "best")
    assert _percent(f.chance) == "37.1" and f"{f.chance:.6f}" == "0.371043"
    # The summary's "the first 37 %, the best in 37 % of cases".
    assert f.looked_share == 0.37 and _percent(f.chance, 0) == "37"
    assert _percent(f.best_chance) == "37.1" and f.best_chance == pytest.approx(f.chance, rel=1e-14)
    assert f.reach_last == pytest.approx(37 / 99, rel=1e-14) and _percent(f.reach_last) == "37.4"
    # The same rule ends with one of the best two in 51.0 %.
    assert _percent(f.chance_two) == "51.0"


def test_the_peak_is_flat_25_to_49_looked_at_keep_35_percent_a_quarter_to_a_half_over_ln_2_over_2():
    chances = [secretary.chance(_rule(100, look), "best") for look in range(100)]
    above = [look for look, c in enumerate(chances) if c >= 0.35]
    assert (above[0], above[-1]) == (25, 49) and above == list(range(25, 50))
    assert min(chances[25:51]) > math.log(2) / 2 and _percent(math.log(2) / 2) == "34.7"
    assert max(chances) == chances[37]


def test_the_stage_by_stage_chance_is_ferguson_s_sum_for_the_best():
    for n in (1, 2, 3, 7, 11, 40, 100):
        for r in range(1, n + 1):
            assert secretary.chance(_rule(n, r - 1), "best") == pytest.approx(float(_ferguson(n, r)), rel=1e-12)


def test_the_chances_are_every_order_counted_for_up_to_six_applicants():
    """Every rule of up to six applicants played on each of the ``n!`` orders."""
    for n in range(1, 7):
        orders = list(itertools.permutations(range(1, n + 1)))
        for look in range(n):
            for look_two in range(look, n + 1):
                rule = _rule(n, look, look_two)
                taken = [o[secretary.play(rule, o) - 1] for o in orders]
                for goal, places in (("best", 1), ("two", 2)):
                    counted = Fraction(sum(1 for p in taken if p <= places), len(orders))
                    assert secretary.chance(rule, goal) == pytest.approx(float(counted), rel=1e-12, abs=1e-15)


def test_ferguson_s_table_to_eight_wikipedia_s_to_ten_and_three_s_one_half():
    table = {1: (1, "1.000"), 2: (1, "0.500"), 3: (2, "0.500"), 4: (2, "0.458"), 5: (3, "0.433")}
    table |= {6: (3, "0.428"), 7: (3, "0.414"), 8: (4, "0.410"), 9: (4, "0.406"), 10: (4, "0.399")}
    for n, (r, p) in table.items():
        rule, value = secretary.best_rule(n, "best")
        assert (rule.look + 1, f"{value:.3f}") == (r, p), n
    assert secretary.best_rule(3, "best")[1] == pytest.approx(0.5, rel=1e-15)
    rule, value = secretary.best_rule(8, "best")
    assert rule.look == 3 and _percent(value) == "41.0"


def test_the_backward_induction_is_ferguson_s_eq_4_and_its_value_the_rule_s_chance():
    for n in range(1, 201):
        # Eq. 4's tail sums, Σ_{k=r+1}^{n} 1/(k − 1), from r = n down, in fractions.
        tails = {n: Fraction(0)}
        for r in range(n - 1, 0, -1):
            tails[r] = tails[r + 1] + Fraction(1, r)
        r1 = min(r for r, tail in tails.items() if tail <= 1)
        rule, value = secretary.best_rule(n, "best")
        assert rule.look == r1 - 1 and rule.look_two == n, n
        assert value == pytest.approx(secretary.chance(rule, "best"), rel=1e-12)
        if n % 25 == 0 or n < 12:
            assert value == pytest.approx(max(float(_ferguson(n, r)) for r in range(1, n + 1)), rel=1e-12)


def test_kepler_s_eleven_are_taken_from_the_fifth_twenty_from_the_eighth():
    rule, value = secretary.best_rule(11, "best")
    assert rule.look + 1 == 5 and _percent(value) == "39.8"
    rule, value = secretary.best_rule(20, "best")
    assert rule.look == 7 and _percent(value) == "38.4"


def test_a_thousand_look_at_368_and_win_36_82_percent_every_best_chance_above_1_over_e():
    rule, value = secretary.best_rule(1000, "best")
    assert rule.look == 368 and _percent(value, 2) == "36.82"
    assert _percent(secretary.limit("best"), 2) == "36.79" and secretary.limit("best") == math.exp(-1)
    assert f"{math.e:.5f}" == "2.71828"
    assert all(secretary.best_rule(n, "best")[1] > math.exp(-1) for n in range(1, 1001))
    rule, value = secretary.best_rule(10_000, "best")
    assert rule.look == 3679 and value - math.exp(-1) < 1e-4


def test_one_of_the_best_two_34_looked_at_from_the_67th_a_second_best_too_57_96_percent():
    rule, value = secretary.best_rule(100, "two")
    assert (rule.look, rule.look_two) == (34, 66) and _percent(value, 2) == "57.96"
    assert value == pytest.approx(secretary.chance(rule, "two"), rel=1e-12)
    # Ferguson's exercise 3(a) and 3(b) at that pair.
    r, s, n = 35, 67, 100
    tail = (s - 2) * sum(Fraction(1, (k - 1) * (k - 2)) for k in range(s, n + 1))
    best = Fraction(r - 1, n) * (sum(Fraction(1, k - 1) for k in range(r, s)) + tail)
    second = Fraction(r - 1, n) * (Fraction(1, n - 1) * sum(Fraction(n - k, k - 1) for k in range(r, s)) + tail)
    assert value == pytest.approx(float(best + second), rel=1e-12)
    assert secretary.chance(rule, "best") == pytest.approx(float(best), rel=1e-12)


def test_the_limit_of_one_of_the_best_two_is_57_36_percent_at_x_0_3470_and_y_two_thirds():
    x, y = secretary.two_limit_shares()
    assert y == 2 / 3 and f"{x:.4f}" == "0.3470" and f"{x:.5f}" == "0.34698"
    assert math.log(x) == pytest.approx(x - 1 + math.log(y), rel=1e-14)
    # Ferguson's "x = .3475" does not solve his own equation; its chance hardly differs.
    assert abs(math.log(0.3475) - (0.3475 - 1 + math.log(y))) > 5e-4
    assert _percent(secretary.limit("two"), 2) == "57.36" and f"{secretary.limit('two'):.3f}" == "0.574"
    for n in (100, 1000, 10_000):
        rule, value = secretary.best_rule(n, "two")
        assert value > secretary.limit("two")
        assert rule.look_two / n == pytest.approx(y, abs=1.5 / n) and rule.look / n == pytest.approx(x, abs=1.5 / n)


def test_the_classic_rule_s_second_best_tends_to_1_over_e_squared():
    for n, digits in ((1000, "13.6"), (10_000, "13.5")):
        rule, _ = secretary.best_rule(n, "best")
        assert _percent(secretary.chance(rule, "two") - secretary.chance(rule, "best")) == digits
    assert _percent(math.exp(-2)) == "13.5"


def test_the_generator_is_mulberry32_and_a_round_a_shuffle_of_every_place():
    # Mulberry32 as the birthdays' generator draws it, any draw at once.
    for seed in (0, 1960, 2**32 - 1):
        assert [secretary._draw(seed, i) for i in range(50)] == [birthday._draw(seed, i) for i in range(50)]
    for n, seed in ((1, 0), (2, 7), (100, 1960), (1000, 2**32 - 1)):
        assert sorted(secretary.order(n, seed)) == list(range(1, n + 1))


def test_the_places_so_far_are_each_applicant_s_rank_among_those_come():
    places = secretary.order(40, 3)
    so_far = secretary.places_so_far(places)
    for k in range(1, 41):
        assert so_far[k - 1] == 1 + sum(1 for p in places[: k - 1] if p < places[k - 1])


def test_the_page_s_first_round_ends_with_the_best_the_54th():
    places = secretary.order(100, 1960)
    assert places.index(1) + 1 == 54 and places[1] == 3 and min(places[:37]) == 3
    assert secretary.play(_rule(100, 10), places) == 54 and secretary.play(_rule(100, 37), places) == 54


def test_a_thousand_rounds_37_looked_at_372_end_with_the_best_386_with_the_last():
    found = secretary.rounds(_rule(100, 37), 1960, 1000)
    assert sum(1 for _, p in found if p == 1) == 372
    assert sum(1 for k, _ in found if k == 100) == 386
    assert sum(1 for _, p in found if p <= 2) == 494
    assert found[0] == (54, 1)
    # A round i of many is the round of the seed seed + i, past 2³² − 1 from naught.
    assert secretary.rounds(_rule(100, 37), 2**32 - 1, 2)[1] == secretary.rounds(_rule(100, 37), 0, 1)[0]


def test_the_rule_takes_by_its_thresholds_and_always_the_last():
    rule = _rule(10, 3, 6)
    assert [secretary.accepted(rule, k) for k in range(1, 11)] == [0, 0, 0, 1, 1, 1, 2, 2, 2, 10]
    assert secretary.takes(rule, 10, 10) and not secretary.takes(rule, 9, 3) and secretary.takes(rule, 7, 2)
    assert secretary.worth(10, 4, 1, "best") == 0.4 and secretary.worth(10, 4, 2, "best") == 0.0
    assert secretary.worth(10, 4, 2, "two") == pytest.approx(12 / 90) and secretary.worth(1, 1, 1, "two") == 1.0


def test_the_engine_refuses_what_the_page_never_asks():
    with pytest.raises(ValueError, match="applicants"):
        secretary.Rule(applicants=0)
    with pytest.raises(ValueError, match="applicants"):
        secretary.Rule(applicants=10_001, look=0, look_two=10_001)
    with pytest.raises(ValueError, match="only looked at"):
        secretary.Rule(applicants=10, look=10, look_two=10)
    with pytest.raises(ValueError, match="second best"):
        secretary.Rule(applicants=10, look=5, look_two=4)
    with pytest.raises(ValueError, match="whole number"):
        secretary.Rule(applicants=10, look=True, look_two=10)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="goal"):
        secretary.chance(secretary.Rule(), "worst")
    with pytest.raises(ValueError, match="seed"):
        secretary.order(10, -1)
    with pytest.raises(ValueError, match="rounds"):
        secretary.rounds(secretary.Rule(), 0, 10_001)
    with pytest.raises(ValueError, match="as many places"):
        secretary.play(secretary.Rule(), (1, 2, 3))
    with pytest.raises(ValueError, match="place so far"):
        secretary.takes(secretary.Rule(), 3, 4)


def test_the_six_checks_hold():
    found = results("secretary")
    assert [r.key for r in found] == ["three", "kepler", "hundred", "limit", "two_best", "rounds"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("secretary")}
    assert found["three"].expected == 0.5 and found["kepler"].expected == 5.0
    assert f"{found['hundred'].expected:.6f}" == "0.371043"
    assert f"{found['limit'].expected:.6f}" == "0.367879" and f"{found['limit'].measured:.6f}" == "0.368196"
    assert f"{100 * found['limit'].deviation:.3f}" == "0.086"
    assert f"{found['two_best'].expected:.6f}" == "0.579561"
    assert found["rounds"].measured == 0.372 and f"{100 * found['rounds'].deviation:.2f}" == "0.26"
    spread = math.sqrt(found["rounds"].expected * (1 - found["rounds"].expected) / 1000)
    assert f"{spread:.4f}" == "0.0153" and f"{100 * 3 * spread / found['rounds'].expected:.1f}" == "12.4"
    kepler = [sum(Fraction(1, k - 1) for k in range(r + 1, 12)) for r in (4, 5)]
    assert [f"{float(s):.4f}" for s in kepler] == ["1.0956", "0.8456"]
    assert found["two_best"].setting["look"] == 34.0 and found["two_best"].setting["look_two"] == 66.0
    for r in found.values():
        assert r.setting["seed"] == 1960.0
