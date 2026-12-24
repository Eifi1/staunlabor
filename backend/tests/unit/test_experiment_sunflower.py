"""The engine of the sunflower's spirals against what its page states.

Every figure in the page's catalogue sentences is asserted here: the golden angle,
137.508°, and a turn in 2.618 florets; 34 and 55 spirals at the rim from 226 to 569
florets, 21 and 34 from 92 on, 55 and 89 after that; the narrowest place, 84 % of a
honeycomb's distance on the golden angle, 58 % at 137.3° and 52 % at 137.6° with 21
and 34 arms, and three arms at 120°; the golden angle the best of all hundredths of
a degree, the Lucas angle the second; 137.49° to 137.52° for 55 and 89 round 1000
florets; the 206 and 538 florets of the formula, 223 and 566 reckoned exactly, and
the 88 %; the elements that find 137.45° by themselves; the 768 counts on real heads; the search for the narrowest
place against every pair; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import phyllotaxis as p
from staunlabor.domain.experiments import sunflower_figures

pytestmark = pytest.mark.unit

GOLDEN = p.GOLDEN_DEG


def _pair(angle: float, florets: int) -> tuple[int, ...]:
    """The numbers of spirals seen at the rim, the smaller first."""
    f = p.figures(p.Head(angle, florets))
    return tuple(sorted(s.count for s in (f.first, f.second) if s))


def _room(angle: float, florets: int = 500) -> float:
    return 100 * p.nearest(p.Head(angle, florets)).apart / p.HONEYCOMB


def test_the_golden_angle_is_137_508_degrees_a_turn_in_2_618_florets():
    phi = (1 + math.sqrt(5)) / 2
    assert pytest.approx(360 * (1 - 1 / phi), rel=1e-14) == GOLDEN
    assert f"{GOLDEN:.3f}" == "137.508" and f"{GOLDEN:.1f}" == "137.5" and f"{phi:.3f}" == "1.618"
    assert f"{360 / GOLDEN:.3f}" == "2.618"
    # The small arc is to the large one as the large one is to the whole circle.
    assert pytest.approx((360 - GOLDEN) / 360, rel=1e-14) == GOLDEN / (360 - GOLDEN)
    assert p.Head() == p.Head(GOLDEN, 500)


def test_a_floret_stands_where_vogel_s_formula_puts_it():
    n, m, angle = 40, 13, 137.5
    x, y = math.sqrt(n) * math.cos(math.radians(n * angle)), math.sqrt(n) * math.sin(math.radians(n * angle))
    k = n - m
    u, v = math.sqrt(k) * math.cos(math.radians(k * angle)), math.sqrt(k) * math.sin(math.radians(k * angle))
    assert p.apart(n, m, angle) == pytest.approx(math.hypot(x - u, y - v), rel=1e-12)


def test_the_rim_shows_34_and_55_spirals_from_226_to_569_florets():
    seen = {n: _pair(GOLDEN, n) for n in range(10, 1501)}
    assert [n for n in seen if seen[n] == (21, 34)] == list(range(92, 226))
    assert [n for n in seen if seen[n] == (34, 55)] == list(range(226, 570))
    assert [n for n in seen if seen[n] == (55, 89)] == list(range(570, 1461))
    fibonacci = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144]
    assert all(b == fibonacci[fibonacci.index(a) + 1] for a, b in seen.values()), "always two neighbours of the series"
    assert all(a + b == c for a, b, c in zip(fibonacci, fibonacci[1:], fibonacci[2:], strict=False))


def test_the_34_wind_to_the_right_and_the_55_to_the_left_as_on_the_book_s_sunflower():
    f = sunflower_figures(p.Head())
    assert f.second is not None
    assert (f.first.count, f.second.count) == (55, 34)
    assert f.second.turn < 0 < f.first.turn, "positive is anticlockwise on the way out"


def test_the_narrowest_place_keeps_84_percent_on_the_golden_angle_and_58_and_52_beside_it():
    golden = p.figures(p.Head())
    assert f"{100 * golden.room:.0f}" == "84"
    assert (golden.nearest.floret, golden.nearest.back) == (4, 3), "florets 1 and 4"
    assert f"{_room(GOLDEN, 1500):.0f}" == "84"
    assert f"{_room(137.3):.0f}" == "58" and f"{_room(137.6):.0f}" == "52"


def test_at_137_3_degrees_21_arms_stand_out_and_at_137_6_there_are_34():
    less = p.figures(p.Head(137.3))
    assert less.first.count == 21 and less.nearest.back == 21
    assert less.second is not None and less.second.apart > 1.7 * less.first.apart, "the other set far looser"
    assert p.figures(p.Head(137.3, 300)).second is None
    more = p.figures(p.Head(137.6))
    assert more.first.count == 34 and more.second is None


def test_a_third_of_a_turn_gives_three_straight_arms():
    f = p.figures(p.Head(120.0))
    assert f.first.count == 3 and f.first.turn == 0.0 and f.second is None
    assert p.figures(p.Head(144.0)).first.count == 5, "two fifths of a turn"
    assert f.room < 0.04


def test_of_all_hundredths_of_a_degree_the_golden_one_keeps_the_most_room():
    rooms = {k / 100: _room(k / 100) for k in range(9000, 18001)}
    assert max(rooms, key=lambda a: rooms[a]) == 137.51
    elsewhere = {a: r for a, r in rooms.items() if not 137 < a < 138}
    assert max(elsewhere, key=lambda a: elsewhere[a]) == 99.51, "the second peak is the Lucas numbers'"
    assert abs(p.LUCAS_DEG - 99.51) < 0.01
    assert sum(r < 60 for r in rooms.values()) > 0.8 * len(rooms), "almost everywhere florets crowd"


def test_55_and_89_round_a_thousand_florets_need_137_49_to_137_52_degrees():
    seen = [k / 100 for k in range(13700, 13801) if _pair(k / 100, 1000) == (55, 89)]
    assert seen == [137.49, 137.5, 137.51, 137.52]


def test_a_set_sits_closest_at_about_206_florets_for_34_and_538_for_55_at_88_percent():
    def best(m: int) -> float:
        return math.sqrt(5) * m**2 / (4 * math.pi)

    assert f"{best(34):.0f}" == "206" and f"{best(55):.0f}" == "538"
    assert f"{0.6**0.25:.2f}" == "0.88" and f"{p.HONEYCOMB:.3f}" == "1.905"
    # Reckoned exactly it is a little later, where the distance hardly differs.
    for m, exact in ((34, 223), (55, 566)):
        assert min(range(m + 1, 1501), key=lambda n: p.apart(n, m, GOLDEN)) == exact
        assert p.apart(round(best(m)), m, GOLDEN) == pytest.approx(p.apart(exact, m, GOLDEN), rel=0.002)
    for m in (13, 21, 34, 55, 89):
        least = min(p.apart(n, m, GOLDEN) for n in range(m + 1, 1501)) / p.HONEYCOMB
        assert least == pytest.approx(0.6**0.25, rel=0.004), m
        turns = m * GOLDEN / 360
        assert abs(turns - round(turns)) == pytest.approx(1 / (math.sqrt(5) * m), rel=0.003), m


def test_the_page_s_distance_formula_holds_at_the_rim():
    n, m = 1000, 34
    turns = m * GOLDEN / 360
    middle = n - m / 2
    formula = math.sqrt(m**2 / (4 * middle) + 4 * math.pi**2 * middle * (turns - round(turns)) ** 2)
    assert p.apart(n, m, GOLDEN) == pytest.approx(formula, rel=1e-3)


@pytest.mark.parametrize("angle", [GOLDEN, p.LUCAS_DEG, 137.3, 137.6, 120.0, 130.0, 97.53, 180.0, 90.0])
def test_the_search_for_the_narrowest_place_misses_no_pair(angle: float):
    head = p.Head(angle, 160)
    every = min(p.apart(n, m, angle) for n in range(2, 161) for m in range(1, n))
    assert p.nearest(head).apart == pytest.approx(every, rel=1e-12)


def test_the_elements_find_the_angle_by_themselves():
    turns = p.settle(100)
    assert len(turns) == 99
    assert f"{turns[0]:.1f}" == "180.0", "the second sits opposite the first"
    late = turns[60:]
    mean = sum(late) / len(late)
    assert len(late) == 39 and f"{mean:.2f}" == "137.45"
    sway = max(abs(t - mean) for t in late)
    assert 0.215 < sway < 0.23
    assert all(abs(t - GOLDEN) < 2.2 for t in turns[12:]), "within two degrees or so after a dozen"


def test_of_768_counts_on_real_heads_565_were_fibonacci_numbers():
    fibonacci, doubled, lucas, f4, less, more, other = p.COUNTED
    assert sum(p.COUNTED) == 768 and fibonacci == 565 and lucas == 41
    assert f"{100 * fibonacci / 768:.0f}" == "74"
    assert doubled + lucas + f4 == 67
    assert less + more + other == 136
    assert less > 2 * more, "one less far more often than one more"


def test_it_refuses_what_is_no_head():
    with pytest.raises(ValueError, match="90 to 180 degrees"):
        p.Head(89.0)
    with pytest.raises(ValueError, match="90 to 180 degrees"):
        p.Head(math.nan)
    with pytest.raises(ValueError, match="10 to 1500 florets"):
        p.Head(florets=1501)
    with pytest.raises(ValueError, match="stands further in"):
        p.apart(5, 5, 137.5)
    with pytest.raises(ValueError, match="2 to 200 elements"):
        p.settle(201)


def test_the_checks_hold_and_say_the_figures_of_their_words():
    checks = {r.key: r for r in results("sunflower")}
    assert list(checks) == ["golden", "rim", "lucas", "even", "spokes", "found"]
    for r in checks.values():
        assert abs(r.measured / r.expected - 1) <= r.tolerance, r.key
    assert checks["rim"].expected == 89 and checks["lucas"].expected == 123
    assert _pair(99.502, 500) == (47, 76)
    assert f"{checks['even'].expected:.0f}" == "88" and f"{checks['spokes'].expected:.0f}" == "58"
    assert f"{checks['found'].measured:.2f}" == "137.45" and checks["found"].expected == 137.47
    # 21 · 137.3° is eight turns and 3.3°.
    assert pytest.approx(3.3) == 21 * 137.3 - 8 * 360
    # The set of 89 sits closest at 1454 florets.
    assert min(range(90, 1501), key=lambda n: p.apart(n, 89, GOLDEN)) == 1454
