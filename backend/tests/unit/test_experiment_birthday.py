"""The birthday paradox's engine against the probability its page states.

Every figure in the page's catalogue sentences is asserted here: 365 days alike
and the first room's seed 1939; 47.57 % for 22 people and 50.73 % for 23, the
fewest for even odds; 97.04 % for 50 and 99.01 % for 57; 253 pairs, the
exponential's 50.00 % (Euler's 2.71828) and Diaconis & Mosteller's 22.9, 23
some 1.2 times √365; 6.1 % for your birthday among 23 others and 253 others for
even odds (49.91 % and 50.05 %); three on a day from 88 (51.11 %, 87: 49.95 %);
the births in the United States, 62,187,024 over 2000 to 2014, 12 September
12 % above an average day, 25 December 43 % below, 29 February a quarter, with
them 50.79 % for 23, still 23, three from 87 (50.15 %), yours still 253 and
lower than with even days from 420 others on; the first match at 24.62
on average, 365 others for yours; the first room's match, person 25 with
person 3 on 23 October; the thousand rooms' 25.02 and 48.7 %.

The second computations are written here: the product and the counting of
days with two in fractions, inclusion and exclusion for three people on
uneven days, Wikipedia's ``1 + Q(365)``, and a plain scan of a room's
birthdays for its first match.
"""

from __future__ import annotations

import math
from collections import Counter
from fractions import Fraction

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import birthday, birthday_chances, birthday_first_match, galton

pytestmark = pytest.mark.unit

#: A room where nobody of 2000 others shares yours (with even days).
_LONELY_SEED = 2430


def _percent(x: float, digits: int = 2) -> str:
    return f"{100 * x:.{digits}f}"


def _product(n: int) -> Fraction:
    """``∏_{k=1}^{n−1} (1 − k/365)`` in fractions."""
    out = Fraction(1)
    for k in range(1, n):
        out *= Fraction(365 - k, 365)
    return out


def _at_most_two(n: int) -> Fraction:
    """No day with three of ``n`` people, counted: ``j`` days with two, ``n − 2j``
    with one, ``365!·n!/(j!·(n − 2j)!·(365 − n + j)!·2^j)`` ways of ``365^n``."""
    ways = 0
    for j in range(n // 2 + 1):
        single = n - 2 * j
        if single + j > 365:
            continue
        days = math.factorial(365) // (math.factorial(j) * math.factorial(single) * math.factorial(365 - single - j))
        ways += days * math.factorial(n) // 2**j
    return Fraction(ways, 365**n)


def test_the_page_s_room_counts_365_days_alike_and_starts_from_the_seed_1939():
    even = birthday.weights("even")
    assert len(even) == 366 and sum(even) == 365 and even[birthday.LEAP_DAY] == 0
    assert birthday.date_of(birthday.LEAP_DAY) == (2, 29)
    assert (birthday.EXHIBIT_VARIANT, birthday.EXHIBIT_BIRTHS, birthday.EXHIBIT_SEED) == ("pair", "even", 1939)
    assert (birthday.MOST_PEOPLE, birthday.ROOMS_A_PRESS, birthday.MOST_ROOMS) == (2000, 1000, 10_000)


def test_twenty_three_are_the_fewest_for_even_odds():
    c = birthday_chances("pair", "even", 60)
    assert (_percent(c[22]), _percent(c[23])) == ("47.57", "50.73")
    assert birthday.even_odds("pair", "even") == 23
    assert (_percent(c[50]), _percent(c[57])) == ("97.04", "99.01")
    assert c[0] == c[1] == 0.0


def test_the_chances_built_day_by_day_are_the_product_for_even_days():
    c = birthday_chances("pair", "even", 400)
    for n in range(0, 366):
        assert c[n] == pytest.approx(float(1 - _product(n)), abs=1e-13), n
    assert c[366] == c[400] == 1.0


def test_the_pairs_make_it_253_of_them_and_the_exponential_says_50_00_per_cent():
    assert math.comb(23, 2) == 253
    assert _percent(1 - math.exp(-253 / 365)) == "50.00"
    assert f"{1.2 * math.sqrt(365):.1f}" == "22.9" and f"{23 / math.sqrt(365):.1f}" == "1.2"
    assert f"{math.e:.5f}" == "2.71828"


def test_someone_with_your_birthday_takes_253_others():
    c = birthday_chances("you", "even", 300)
    for n in (0, 1, 23, 100, 253, 300):
        assert c[n] == pytest.approx(1 - (364 / 365) ** n, abs=1e-14)
    assert f"{100 * c[23]:.1f}" == "6.1"
    assert birthday.even_odds("you", "even") == 253
    assert (_percent(c[252]), _percent(c[253])) == ("49.91", "50.05")


def test_three_on_one_day_take_88_people():
    c = birthday_chances("triple", "even", 90)
    for n in (3, 20, 87, 88):
        assert c[n] == pytest.approx(float(1 - _at_most_two(n)), abs=1e-13), n
    assert birthday.even_odds("triple", "even") == 88
    assert (_percent(c[88]), _percent(c[87])) == ("51.11", "49.95")
    assert c[2] == 0.0 and c[3] == pytest.approx(1 / 365**2, rel=1e-12)


def test_on_uneven_days_the_engine_agrees_with_inclusion_and_exclusion():
    p = [w / sum(birthday.US_BIRTHS) for w in birthday.US_BIRTHS]
    squares, cubes = sum(x * x for x in p), sum(x**3 for x in p)
    pair = birthday_chances("pair", "real", 3)
    assert pair[2] == pytest.approx(squares, rel=1e-12)
    # Three people, all on different days: 1 − 3·Σp² + 2·Σp³.
    assert pair[3] == pytest.approx(3 * squares - 2 * cubes, rel=1e-12)
    assert birthday_chances("triple", "real", 3)[3] == pytest.approx(cubes, rel=1e-12)


def test_uneven_days_make_two_or_three_on_a_day_likelier_and_yours_only_up_to_419_others():
    for variant, reach in (("pair", 368), ("triple", 734)):
        even = birthday_chances(variant, "even", reach)
        real = birthday_chances(variant, "real", reach)
        assert all(r >= e for e, r in zip(even, real, strict=True)), variant
    even = birthday_chances("you", "even", 2000)
    real = birthday_chances("you", "real", 2000)
    lower = [n for n in range(2001) if real[n] < even[n]]
    assert lower == list(range(420, 2001))


def test_the_births_in_the_united_states_2000_to_2014():
    w = birthday.US_BIRTHS
    assert len(w) == 366 and sum(w) == 62_187_024
    average = (sum(w) - w[birthday.LEAP_DAY]) / 365
    busiest = max(range(366), key=lambda d: w[d])
    quietest = min((d for d in range(366) if d != birthday.LEAP_DAY), key=lambda d: w[d])
    assert birthday.date_of(busiest) == (9, 12) and f"{100 * (w[busiest] / average - 1):.0f}" == "12"
    assert birthday.date_of(quietest) == (12, 25) and f"{100 * (1 - w[quietest] / average):.0f}" == "43"
    assert f"{w[birthday.LEAP_DAY] / average:.2f}" == "0.25"
    assert birthday.weights("real") == w


def test_with_real_births_23_still_and_three_from_87():
    pair = birthday_chances("pair", "real", 23)
    assert _percent(pair[23]) == "50.79"
    assert birthday.even_odds("pair", "real") == 23
    triple = birthday_chances("triple", "real", 87)
    assert birthday.even_odds("triple", "real") == 87 and _percent(triple[87]) == "50.15"
    assert birthday.even_odds("you", "real") == 253


def test_the_first_match_comes_with_24_62_people_on_average():
    mean = birthday.mean_first("pair", "even")
    by_hand = 1 + sum(_product(k) for k in range(1, 366))
    assert mean == pytest.approx(float(by_hand), rel=1e-14)
    assert f"{mean:.2f}" == "24.62" and f"{mean:.5f}" == "24.61659"
    assert birthday.mean_first("you", "even") == 365.0 and birthday.mean_first("you", "real") == 366.0
    no_match = [1 - c for c in birthday_chances("triple", "even", 731)]
    assert birthday.mean_first("triple", "even") == pytest.approx(sum(no_match), rel=1e-12)


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it_any_draw_at_once():
    assert [birthday._draw(birthday.EXHIBIT_SEED, i) for i in range(60)] == list(galton.uniforms(1939, 60))
    assert [birthday._draw(2**32 - 1, i) for i in range(8)] == list(galton.uniforms(2**32 - 1, 8))


def test_birthdays_fall_on_days_by_their_weights():
    even = Counter(birthday.birthdays("even", 7, 2001))
    assert birthday.LEAP_DAY not in even and max(even) <= 365
    many = Counter(d for seed in range(30) for d in birthday.birthdays("real", seed, 2001))
    total = sum(many.values())
    # 60,030 draws: 29 February's share is 0.0673 %, some 40 of them.
    assert many[birthday.LEAP_DAY] == pytest.approx(total * birthday.US_BIRTHS[59] / 62_187_024, rel=0.35)
    assert birthday.birthdays("even", 0, 0) == ()


def _scan(variant: str, births: str, seed: int) -> tuple[int, int, tuple[int, ...]] | None:
    days = birthday.birthdays(births, seed, birthday.MOST_PEOPLE + 1)
    if variant == "you":
        hit = next((i for i in range(1, len(days)) if days[i] == days[0]), None)
        return None if hit is None else (hit, days[0], (0,))
    need = 3 if variant == "triple" else 2
    for i, day in enumerate(days[: birthday.MOST_PEOPLE]):
        before = tuple(k for k in range(i) if days[k] == day)
        if len(before) == need - 1:
            return i + 1, day, before
    return None


def test_the_first_match_is_the_first_repeat_of_a_room_s_birthdays():
    for variant in birthday.VARIANTS:
        for births in birthday.BIRTHS:
            for seed in (0, 1939, 1940, 2**32 - 1):
                found = birthday_first_match(variant, births, seed)
                expected = _scan(variant, births, seed)
                assert (found.people, found.day, found.earlier) == expected, (variant, births, seed)
    first = birthday_first_match("pair", "even", 1939)
    assert (first.people, first.earlier, birthday.date_of(first.day)) == (25, (2,), (10, 23))
    assert birthday_first_match("you", "even", _LONELY_SEED) is None


def test_a_thousand_rooms_from_the_first_seed():
    found = birthday.rooms("pair", "even", 1939, 1000)
    assert found[0] == 25 and found[1] == birthday_first_match("pair", "even", 1940).people
    assert f"{sum(found) / 1000:.2f}" == "25.02"
    assert f"{100 * sum(1 for n in found if n <= 23) / 1000:.1f}" == "48.7"
    assert birthday.rooms("you", "even", _LONELY_SEED, 1) == (None,)
    assert birthday.rooms("pair", "even", 2**32 - 1, 2)[1] == birthday_first_match("pair", "even", 0).people


def test_the_calendar_s_days():
    assert birthday.date_of(0) == (1, 1) and birthday.date_of(365) == (12, 31)
    assert [birthday.date_of(sum(birthday.MONTH_DAYS[:m]))[0] for m in range(12)] == list(range(1, 13))


def test_the_engine_refuses_what_the_page_never_asks():
    refused = (
        lambda: birthday_chances("four", "even", 3),
        lambda: birthday_chances("pair", "leap", 3),
        lambda: birthday_chances("pair", "even", 2001),
        lambda: birthday_chances("pair", "even", True),
        lambda: birthday.birthdays("even", -1, 3),
        lambda: birthday.birthdays("even", 2**32, 3),
        lambda: birthday.birthdays("even", 1, 2002),
        lambda: birthday.rooms("pair", "even", 1, 10_001),
        lambda: birthday.date_of(366),
        lambda: birthday.mean_first("pair", "odd"),
    )
    for ask in refused:
        with pytest.raises(ValueError):
            ask()


def test_the_six_checks_hold():
    found = results("birthday")
    assert [r.key for r in found] == ["even_odds", "mean_first", "yours", "three", "real_births", "rooms"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("birthday")}
    assert f"{found['even_odds'].expected:.6f}" == "0.507297"
    assert f"{found['mean_first'].expected:.5f}" == "24.61659"
    assert (found["yours"].expected, found["three"].expected, found["real_births"].expected) == (253.0, 88.0, 23.0)
    assert f"{(364 / 365) ** 252:.4f}" == "0.5009" and f"{(364 / 365) ** 253:.4f}" == "0.4995"
    assert f"{found['rooms'].measured:.2f}" == "25.02" and f"{100 * found['rooms'].deviation:.1f}" == "1.6"
    no_match = [1 - c for c in birthday_chances("pair", "even", 366)]
    spread = math.sqrt(sum((2 * n + 1) * q for n, q in enumerate(no_match)) - found["mean_first"].expected ** 2)
    assert f"{spread:.2f}" == "12.19" and f"{spread / math.sqrt(1000):.2f}" == "0.39"
    assert f"{100 * 3 * spread / math.sqrt(1000) / found['mean_first'].expected:.1f}" == "4.7"
    assert found["rooms"].tolerance == 0.05 and found["rooms"].setting["rooms"] == 1000.0
    for r in found.values():
        assert r.setting["seed"] == 1939.0
