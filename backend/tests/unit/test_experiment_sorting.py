"""Who sorts faster?: the engine against the mathematics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
twenty cards from 1945, 190 questions for bubble sort, 106 for insertion sort,
61 for merge sort, 80 for quicksort, 88 pairs the wrong way round and the 2 at
the end; 20! = 2.43·10¹⁸ orders, 61.1 bits, 62 questions for the worst deck,
and English Wikipedia's table of ``⌈log₂ n!⌉`` to 22 and for a thousand, ten
thousand, a hundred thousand and a million cards; the means 181.0, 111.4, 63.5
and 71.1 against at most 190, 190, 69 and 190; every mean and worst against all
orders of up to seven cards; merge sort against German Wikipedia's table,
quicksort against English Wikipedia's recurrence and its leading term, insertion
sort's 95 swaps and its questions; a sorted and a reversed deck; the bits a
question tells, 0.34, 0.55, 0.96 and 0.86 for twenty cards, 0.99 for merge sort
and 0.75 for quicksort with a million, quicksort towards 1/(2 ln 2); a million
cards at a hundred million a second and by hand; the series where they take
over from the sums; the generator; every step; the refusals; and the checks'
figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from fractions import Fraction

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import secretary, sorting, sorting_figures

pytestmark = pytest.mark.unit

_BUBBLE, _INSERTION, _MERGE, _QUICK = range(4)


def _apply(cards: tuple[int, ...], steps: tuple[sorting.Event, ...]) -> list[int]:
    """The deck after ``steps``, each checked to be a step a deck can take."""
    deck = list(cards)
    for kind, i, j in steps:
        assert 0 <= i < len(deck) and 0 <= j < len(deck) and i != j
        if kind == "compare":
            assert i < j
        elif kind == "swap":
            deck[i], deck[j] = deck[j], deck[i]
        else:
            assert kind == "move" and j < i
            deck.insert(j, deck.pop(i))
    return deck


def test_the_page_s_first_deck_of_twenty_from_1945_takes_190_106_61_and_80_questions():
    cards = sorting.deal(sorting.Deck())
    assert len(cards) == 20 and sorted(cards) == list(range(1, 21))
    # The 2 lies last: eighteen larger cards to its left, so bubble sort needs all its passes.
    assert cards[-1] == 2 and cards[10] == 1
    f = sorting_figures(sorting.Deck())
    assert f.counts == (190, 106, 61, 80)
    assert f.inversions == 88
    # One deck can be sorted with fewer than the worst deck's 62: merge sort's 61 here.
    assert f.counts[_MERGE] < f.bound == 62
    # The question's "three times as many": 190 against 61.
    assert round(f.counts[_BUBBLE] / f.counts[_MERGE]) == 3


def test_twenty_cards_have_2_43e18_orders_61_1_bits_and_need_62_questions_at_worst():
    f = sorting_figures(sorting.Deck())
    assert math.factorial(20) == 2_432_902_008_176_640_000
    assert f"{10 ** (f.orders_log10 - 18):.2f}" == "2.43" and math.floor(f.orders_log10) == 18
    assert f"{f.bits:.1f}" == "61.1" and f.bound == 62
    # English Wikipedia's table, "Comparison sort": ⌈log₂(n!)⌉ for one to 22 cards.
    table = [0, 1, 3, 5, 7, 10, 13, 16, 19, 22, 26, 29, 33, 37, 41, 45, 49, 53, 57, 62, 66, 70]
    assert [sorting.bound(n) for n in range(1, 23)] == table
    assert [sorting.bound(n) for n in (10, 100, 1_000)] == [22, 525, 8530]
    assert [sorting.bound(n) for n in (10_000, 100_000, 1_000_000)] == [118_459, 1_516_705, 18_488_885]
    for n in range(2, sorting.SUMMED + 1):
        assert sorting.bound(n) == (math.factorial(n) - 1).bit_length(), n


def test_on_average_bubble_181_0_insertion_111_4_merge_63_5_quick_71_1_at_most_190_190_69_190():
    f = sorting_figures(sorting.Deck())
    assert [f"{m:.1f}" for m in f.means] == ["181.0", "111.4", "63.5", "71.1"]
    assert f"{f.means[_BUBBLE]:.0f}" == "181"
    assert f.worst == (190, 190, 69, 190)
    # No method asks fewer than 61.1 on average.
    assert min(f.means) > f.bits


def test_every_mean_and_worst_is_every_order_counted_for_up_to_seven_cards():
    for n in range(1, 8):
        orders = list(itertools.permutations(range(1, n + 1)))
        for method in sorting.METHODS:
            asked = [sorting.count(method, order) for order in orders]
            assert sorting.mean(method, n) == pytest.approx(Fraction(sum(asked), len(orders)), rel=1e-12, abs=1e-12)
            assert sorting.worst(method, n) == max(asked), (method, n)
        assert sum(map(sorting.inversions, orders)) == Fraction(n * (n - 1), 4) * len(orders)


def test_merge_sort_s_mean_is_german_wikipedia_s_table_and_its_worst_the_sorting_numbers():
    # German Wikipedia, "Mergesort": S_∅(n) to five digits and S_m(n) = n·l − 2^l + 1.
    table = {2: (1.0, 1), 3: (2.6667, 3), 4: (4.6667, 5), 6: (9.8333, 11), 8: (15.733, 17), 12: (29.952, 33)}
    table |= {16: (45.689, 49), 24: (82.059, 89), 32: (121.50, 129), 48: (210.20, 225)}
    for n, (mean, worst) in table.items():
        digits = 5 - len(str(int(mean)))
        assert f"{sorting.mean('merge', n):.{digits}f}" == f"{mean:.{digits}f}", n
        assert sorting.worst("merge", n) == worst
    # Equal halves: 2·l₀²/(l₀ + 1); halves one apart: that less one.
    for a in range(1, 30):
        assert sorting.merge_mean(a, a) == pytest.approx(2 * a * a / (a + 1), rel=1e-14)
        assert sorting.merge_mean(a, a - 1) == pytest.approx(2 * a * a / (a + 1) - 1, rel=1e-14, abs=1e-14)
    # The worst is the sum of the merges' n − 1, level by level, and between n·lg n − n + 1 and n·lg n + n.
    worst = {1: 0}
    for n in range(2, 2_001):
        worst[n] = worst[n // 2] + worst[n - n // 2] + n - 1
        assert sorting.worst("merge", n) == worst[n]
        assert n * math.log2(n) - n + 1 <= worst[n] <= n * math.log2(n) + n
    assert sorting.worst("merge", 20) == 20 * 5 - 32 + 1 == 69


def test_quicksort_s_mean_is_the_recurrence_solved_with_2_n_ln_n_its_leading_term():
    c = [Fraction(0)]
    for m in range(1, 201):
        c.append(m - 1 + Fraction(2, m) * sum(c))
        assert sorting.mean("quick", m) == pytest.approx(c[m], rel=1e-12)
    # 2n ln n ≈ 1.39·n·log₂ n leads; the next term is (2γ − 4)·n.
    assert f"{2 * math.log(2):.2f}" == "1.39"
    n = sorting.MOST_MANY
    assert (sorting.mean("quick", n) - 2 * n * math.log(n)) / n == pytest.approx(2 * sorting.EULER_GAMMA - 4, rel=1e-6)
    # So a billion cards take 1.29·n·log₂ n on average, not yet 1.39.
    assert f"{sorting.mean('quick', n) / (n * math.log2(n)):.2f}" == "1.29"


def test_insertion_sort_swaps_each_wrong_pair_95_on_average_and_asks_n_n_1_4_plus_n_minus_h_n():
    assert 20 * 19 / 4 == 95
    cards = sorting.deal(sorting.Deck())
    swaps = sum(1 for kind, _, _ in sorting.events("insertion", cards) if kind == "swap")
    assert swaps == sorting.inversions(cards) == 88
    assert sum(1 for kind, _, _ in sorting.events("bubble", cards) if kind == "swap") == 88
    # Each card's walk asks once more unless it walked to the start, as the 1 does (the smallest so far).
    starts = sum(1 for k, card in enumerate(cards) if k > 0 and card < min(cards[:k]))
    assert starts == 1
    assert sorting.count("insertion", cards) == 88 + 19 - starts == 106
    assert sorting.mean("insertion", 20) == pytest.approx(95 + 20 - sorting.harmonic(20), rel=1e-14)


def test_a_sorted_deck_takes_19_19_40_190_a_reversed_one_190_190_48_190():
    assert sorting_figures(sorting.Deck(order="sorted")).counts == (19, 19, 40, 190)
    assert sorting_figures(sorting.Deck(order="reversed")).counts == (190, 190, 48, 190)
    assert sorting.deal(sorting.Deck(order="reversed"))[:3] == (20, 19, 18)


def test_each_question_tells_0_34_0_55_0_96_0_86_bits_for_twenty_and_merge_sort_nearly_one_for_a_million():
    twenty = [sorting.bits_per_question(m, 20) for m in sorting.METHODS]
    assert [f"{b:.2f}" for b in twenty] == ["0.34", "0.55", "0.96", "0.86"]
    million = sorting.many(1_000_000, sorting.START_SPEED).bits_per_question
    assert f"{million[_BUBBLE]:.6f}" == "0.000037" and f"{million[_INSERTION]:.6f}" == "0.000074"
    assert f"{million[_MERGE]:.2f}" == "0.99" and f"{million[_QUICK]:.2f}" == "0.75"
    # Quicksort towards 1/(2 ln 2) = 0.72, merge sort towards one.
    assert f"{1 / (2 * math.log(2)):.2f}" == "0.72"
    far = [sorting.bits_per_question(m, sorting.MOST_MANY) for m in ("merge", "quick")]
    assert 0.99 < far[0] < 1 and 0.7213 < far[1] < 0.74
    assert sorting.bits_per_question("merge", 1) == 1.0
    assert all(sorting.bits_per_question(m, 2) == 1.0 for m in sorting.METHODS)


def test_a_million_cards_at_a_hundred_million_a_second_take_83_minutes_by_bubble_sort_a_fifth_of_one_by_merge_sort():
    m = sorting.many(sorting.START_MANY, sorting.START_SPEED)
    assert (m.cards, m.speed) == (1_000_000, 1e8)
    assert f"{m.times_s[_BUBBLE] / 60:.1f}" == "83.3" and f"{m.times_s[_INSERTION] / 60:.1f}" == "41.7"
    assert f"{m.times_s[_MERGE]:.3f}" == "0.187" and f"{m.times_s[_QUICK]:.3f}" == "0.248"
    assert m.bound == 18_488_885 and f"{m.bound_s:.3f}" == "0.185"
    assert f"{m.means[_BUBBLE]:.4g}" == "5e+11" and f"{m.means[_MERGE]:.3g}" == "1.87e+07"


def test_by_hand_at_one_a_second_twenty_cards_take_three_minutes_a_million_15800_years():
    twenty = sorting.many(20, sorting.HAND_SPEED)
    assert f"{twenty.times_s[_BUBBLE] / 60:.1f}" == "3.0" and f"{twenty.times_s[_MERGE]:.0f}" == "64"
    million = sorting.many(1_000_000, sorting.HAND_SPEED)
    year = 365.25 * 86_400
    assert f"{million.times_s[_BUBBLE] / year:,.0f}" == "15,844" and f"{million.times_s[_MERGE] / 86_400:.0f}" == "216"


def test_the_series_take_over_from_the_sums_where_they_agree_to_the_last_bits():
    for n in (sorting.SUMMED + 1, 2_000, 5_000):
        summed = sum(math.log2(k) for k in range(2, n + 1))
        assert sorting.log2_factorial(n) == pytest.approx(summed, rel=1e-13)
        assert sorting.log2_factorial(n) == pytest.approx(math.lgamma(n + 1) / math.log(2), rel=1e-13)
        assert sorting.harmonic(n) == pytest.approx(math.fsum(1 / k for k in range(1, n + 1)), rel=1e-14)
    assert sorting.harmonic(1) == 1.0 and sorting.log2_factorial(1) == 0.0


def test_bubble_sort_s_mean_saves_the_passes_its_deck_does_not_need():
    # Twenty cards: B the most larger cards left of any card; the passes B + 1, the questions 190 − D(D − 1)/2.
    cards = sorting.deal(sorting.Deck())
    most = max(sum(1 for b in cards[:k] if b > card) for k, card in enumerate(cards))
    assert most == 18 and 190 - (19 - most) * (18 - most) // 2 == 190
    # P(B ≤ k) = k!·(k + 1)^(n − k)/n!, the left counts independent and even.
    n = 7
    orders = list(itertools.permutations(range(1, n + 1)))
    for k in range(n):
        left = [max(sum(1 for b in o[:i] if b > c) for i, c in enumerate(o)) for o in orders]
        share = Fraction(sum(1 for b in left if b <= k), len(orders))
        assert share == Fraction(math.factorial(k) * (k + 1) ** (n - k), math.factorial(n))
    assert sorting.mean("bubble", sorting.MOST_MANY) == pytest.approx(sorting.MOST_MANY**2 / 2, rel=1e-8)


def test_the_generator_is_mulberry32_and_a_deck_a_shuffle_of_every_card():
    for seed, index in ((0, 0), (1945, 7), (2**32 - 1, 3)):
        assert sorting._draw(seed, index) == secretary._draw(seed, index)
    for seed in (0, 1, 1945, 2**32 - 1):
        cards = sorting.deal(sorting.Deck(cards=50, seed=seed))
        assert sorted(cards) == list(range(1, 51))
    assert sorting.deal(sorting.Deck(cards=1)) == (1,)
    assert sorting.deal(sorting.Deck(seed=1946)) != sorting.deal(sorting.Deck())


def test_every_step_keeps_the_deck_a_deck_and_the_last_leaves_it_sorted():
    for deck in (sorting.Deck(), sorting.Deck(cards=37, seed=7), sorting.Deck(cards=2, order="reversed")):
        cards = sorting.deal(deck)
        for method in sorting.METHODS:
            steps = sorting.events(method, cards)
            assert _apply(cards, steps) == list(range(1, deck.cards + 1)), method
    # Merge sort's merges move a right card before the left half; quicksort swaps across.
    kinds = {k for k, _, _ in sorting.events("merge", sorting.deal(sorting.Deck()))}
    assert kinds == {"compare", "move"}
    assert {k for k, _, _ in sorting.events("quick", sorting.deal(sorting.Deck()))} == {"compare", "swap"}
    # The dearest deck: two hundred reversed cards, 19,900 questions for bubble sort.
    assert sorting.count("bubble", tuple(range(sorting.MOST_CARDS, 0, -1))) == 19_900


def test_the_engine_refuses_what_the_page_never_asks():
    with pytest.raises(ValueError, match="the cards is a whole number from 1 to 200"):
        sorting.Deck(cards=201)
    with pytest.raises(ValueError, match="a deck is one of"):
        sorting.Deck(order="halved")
    with pytest.raises(ValueError, match="a seed"):
        sorting.Deck(seed=-1)
    with pytest.raises(ValueError, match="a method is one of"):
        sorting.mean("bogo", 5)
    with pytest.raises(ValueError, match="the cards is a whole number from 1 to 1000000000"):
        sorting.mean("merge", 0)
    with pytest.raises(ValueError, match="the cards 1 to n"):
        sorting.events("bubble", (1, 1, 2))
    with pytest.raises(ValueError, match="a speed is"):
        sorting.seconds(10.0, 1e11)
    with pytest.raises(ValueError, match="questions are naught or more"):
        sorting.seconds(-1.0, 1.0)


def test_the_six_checks_hold():
    found = results("sorting")
    assert [r.key for r in found] == ["reversed", "sorted", "merge_mean", "quick_mean", "twenty", "million"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["sorted"]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("sorting")}
    assert found["reversed"].expected == 190 == found["sorted"].expected
    assert f"{found['merge_mean'].expected:.5f}" == "45.68889" and f"{found['merge_mean'].expected:.3f}" == "45.689"
    assert f"{found['quick_mean'].expected:.6f}" == "71.105066"
    assert found["twenty"].expected == 62 and found["million"].expected == 18_488_885
    assert 2**61 < math.factorial(20) < 2**62
    assert found["merge_mean"].setting["cards"] == 16.0 and found["reversed"].setting["order"] == "reversed"
    for r in found.values():
        assert r.setting["seed"] == 1945.0 and r.setting["many"] == 1e6
