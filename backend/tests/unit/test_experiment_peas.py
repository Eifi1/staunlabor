"""Mendel's peas: a pod of eight from two grandparents and the peas of the child that is
sown, by the dice and in the mean; Punnett's square and the backcross against the four
cases counted one by one; how far chance throws a harvest off; the refusals; the checks,
and every figure the page's words name, Mendel's, Fisher's and Hartl and Fairbanks'."""

from __future__ import annotations

import math
from collections import Counter
from dataclasses import replace
from fractions import Fraction
from itertools import product

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import mendel_peas as e

BED = e.Bed()
#: What a pea of each kind carries, as its two copies: 1 for ``r``.
COPIES = {0: (0, 0), 1: (0, 1), 2: (1, 1)}
#: The gene of the wrinkled form: found by Bhattacharyya and others, Cell 60 (1990); the piece stuck in it,
#: thousands of letters, "a 0.8-kb insertion" (Reid and Ross, Genetics 189 (2011), PMC3176118).
GENE_FOUND, INSERTION_KB = 1990, 0.8


def _by_counting(mother: int, father: int) -> tuple[Fraction, ...]:
    """Punnett's square: each copy of the one with each of the other, all four alike."""
    met = Counter(a + b for a, b in product(COPIES[mother], COPIES[father]))
    return tuple(Fraction(met[k], 4) for k in range(3))


def _binomial_up_to(most: int, peas: int, chance: float) -> float:
    return sum(math.comb(peas, k) * chance**k * (1 - chance) ** (peas - k) for k in range(most + 1))


def _chi2_beyond(value: float, freedom: int) -> float:
    """How often chance gives a χ² above ``value``; closed for an even number of degrees."""
    term = total = 1.0
    for k in range(1, freedom // 2):
        term *= value / 2 / k
        total += term
    return math.exp(-value / 2) * total


def test_the_page_opens_with_a_round_and_a_wrinkled_grandparent_and_the_first_pod() -> None:
    assert replace(BED) == e.Bed(mother=0, father=2, child=1, partner="self", seeds=8, seed=1866)
    # All eight children round, each with a hidden copy, and one wrinkled grandchild in the pod.
    assert e.children(BED) == (1,) * 8
    assert e.crop(BED) == (1, 1, 1, 1, 1, 2, 1, 1)
    shown = e.figures(BED)
    assert (shown.round, shown.wrinkled, shown.hidden) == (7, 1, 7)


@pytest.mark.parametrize("mother", (0, 1, 2))
@pytest.mark.parametrize("father", (0, 1, 2))
def test_the_chances_are_punnetts_square_counted_field_by_field(mother: int, father: int) -> None:
    assert e.chances(mother, father) == tuple(float(x) for x in _by_counting(mother, father))
    assert sum(e.chances(mother, father)) == 1


def test_the_dice_come_near_the_chances_for_every_pair_of_parents() -> None:
    # Every child of every pair of grandparents, sown and harvested to the end, both ways.
    for mother, father, partner in product((0, 1, 2), (0, 1, 2), e.PARTNERS):
        for child in (1, 8):
            bed = e.Bed(mother, father, child, partner, e.MOST_SEEDS)
            plant = e.children(bed)[child - 1]
            chances = e.chances(plant, plant if partner == "self" else 2)
            met = Counter(e.crop(bed))
            for kind, chance in enumerate(chances):
                assert abs(met[kind] / bed.seeds - chance) <= 4 * e.scatter(chance, bed.seeds)
            assert e.figures(bed).expected == chances[2]


def test_a_harvest_only_grows_and_another_child_or_other_dice_bring_another() -> None:
    whole = e.crop(replace(BED, seeds=e.MOST_SEEDS))
    assert len(whole) == e.MOST_SEEDS
    for seeds in (1, 8, 29, 1000):
        assert e.crop(replace(BED, seeds=seeds)) == whole[:seeds]
    assert e.crop(replace(BED, seeds=100, child=2)) != whole[:100]
    assert e.crop(replace(BED, seeds=100, seed=1867)) != whole[:100]


def test_what_is_wrinkled_breeds_true_and_two_round_copies_never_show_it() -> None:
    wrinkled = e.Bed(mother=2, father=2, seeds=1000)
    assert set(e.children(wrinkled)) == set(e.crop(wrinkled)) == {2}
    assert set(e.crop(e.Bed(mother=0, father=0, seeds=1000))) == {0}
    # Dusted by a wrinkled one, they are all round, and all hide a copy.
    assert set(e.crop(e.Bed(mother=0, father=0, partner="wrinkled", seeds=1000))) == {1}


def test_the_riddle_has_children_with_and_without_a_hidden_copy_and_none_is_wrinkled() -> None:
    children = e.children(e.Bed(mother=0, father=1))
    assert set(children) == {0, 1}
    # A thirtieth pea that is round leaves next to no doubt.
    assert e.unseen(0.25, 30) < 0.0002


def test_what_does_not_exist_is_refused() -> None:
    for wrong, words in (
        ({"mother": 3}, "0, 1 or 2 wrinkled"),
        ({"father": -1}, "0, 1 or 2 wrinkled"),
        ({"mother": True}, "0, 1 or 2 wrinkled"),
        ({"child": 0}, "one of the 8 children"),
        ({"child": 9}, "one of the 8 children"),
        ({"seeds": 0}, "1 to 7324 peas"),
        ({"seeds": 7325}, "1 to 7324 peas"),
        ({"seeds": 8.0}, "1 to 7324 peas"),
        ({"seed": -1}, "32 bits"),
        ({"seed": 2**32}, "32 bits"),
        ({"partner": "wind"}, "its own or a wrinkled"),
    ):
        with pytest.raises(ValueError, match=words):
            e.Bed(**wrong)
    with pytest.raises(ValueError, match="0, 1 or 2 wrinkled"):
        e.chances(1, 3)
    with pytest.raises(ValueError, match="its own or a wrinkled"):
        e.if_hidden("wind")


def test_the_checks_agree_with_mendel_punnett_and_fisher() -> None:
    results = {r.key: r for r in checks.results("peas")}
    assert list(results) == ["children", "quarter", "harvest", "hiding", "back", "ten"]
    assert all(r.deviation <= r.tolerance and not r.derived for r in results.values())
    assert {key: round(r.measured, 2) for key, r in results.items()} == {
        "children": 100,
        "quarter": 25,
        "harvest": 1831,
        "hiding": 66.67,
        "back": 104,
        "ten": 5.63,
    }


def test_mendels_harvest_in_the_words_the_page_uses() -> None:
    # 7324 peas of 253 plants, 29 a plant, 2.96 round ones for each wrinkled one.
    assert e.MOST_SEEDS == 5474 + 1850 == 7324
    assert round(7324 / 253) == 29
    assert round(5474 / 1850, 2) == 2.96
    # 1831 in the mean, give or take 37; 19 more, half a usual deviation.
    sway = 7324 * e.scatter(0.25, 7324)
    assert (7324 * 0.25, round(sway)) == (1831, 37)
    assert 1850 - 1831 == 19
    assert (1850 - 1831) / sway == pytest.approx(0.5, abs=0.02)
    # Twice the scatter is the check's 4 per cent.
    assert 2 * sway / 1831 == pytest.approx(0.04, abs=0.001)


def test_the_ten_plants_and_the_two_extremes_lie_as_the_page_says() -> None:
    assert (sum(r for r, _ in e.MENDEL_PLANTS), sum(w for _, w in e.MENDEL_PLANTS)) == (336, 101)
    peas = [r + w for r, w in e.MENDEL_PLANTS]
    shares = [100 * w / (r + w) for r, w in e.MENDEL_PLANTS]
    assert (len(peas), min(peas), max(peas)) == (10, 29, 112)
    # 18 to 34 per cent wrinkled (34.48), all within the band of twice the scatter.
    assert (round(min(shares)), round(max(shares))) == (18, 34)
    away = [(w / (r + w) - 0.25) / e.scatter(0.25, r + w) for r, w in e.MENDEL_PLANTS]
    assert max(abs(x) for x in away) < 2
    # The extremes, picked out of 253, lie outside it.
    extremes = [(w / (r + w) - 0.25) / e.scatter(0.25, r + w) for r, w in e.MENDEL_EXTREMES]
    assert [round(x, 1) for x in extremes] == [-3.2, 3.3]


def test_a_pod_holds_none_to_four_wrinkled_peas_on_any_day() -> None:
    assert 8 * 0.25 == 2
    assert round(8 * e.scatter(0.25, 8), 1) == 1.2
    assert _binomial_up_to(4, 8, 0.25) > 0.97
    # About 19 of 20 harvests lie in the band, whatever their size.
    for peas in (8, 29, 112, 565, 1000):
        reach = 2 * peas * e.scatter(0.25, peas)
        low, high = math.ceil(peas / 4 - reach), math.floor(peas / 4 + reach)
        inside = _binomial_up_to(high, peas, 0.25) - _binomial_up_to(low - 1, peas, 0.25)
        assert 0.94 < inside < 0.98


def test_two_of_three_round_ones_hide_a_copy_and_mendel_found_as_many() -> None:
    true, hidden, _ = _by_counting(1, 1)
    assert hidden / (true + hidden) == Fraction(2, 3)
    assert 193 + 372 == 565
    assert round(100 * 372 / 565, 1) == 65.8
    assert round(100 * 2 / 3, 1) == 66.7
    # Chance scatters that share by 2 points; twice as much is the check's 6 per cent.
    assert round(100 * e.scatter(2 / 3, 565)) == 2
    assert 2 * e.scatter(2 / 3, 565) / (2 / 3) == pytest.approx(0.06, abs=0.001)


def test_the_backcross_is_half_and_half() -> None:
    assert _by_counting(1, 2) == (0, Fraction(1, 2), Fraction(1, 2))
    # Mendel's seeds: round yellow, round green, wrinkled yellow, wrinkled green, both ways.
    one, other = (31, 26, 27, 26), (24, 25, 22, 27)
    assert (sum(one), sum(other)) == (110, 98)
    assert (sum(one[:2]) + sum(other[:2]), sum(one[2:]) + sum(other[2:])) == (106, 102)
    assert round(208 * e.scatter(0.5, 208), 1) == 7.2
    assert 2 * e.scatter(0.5, 208) / 0.5 == pytest.approx(0.14, abs=0.002)


def test_two_traits_at_once_come_nine_to_three_to_three_to_one() -> None:
    shown, hidden = Fraction(3, 4), Fraction(1, 4)
    parts = [shown * shown, hidden * shown, shown * hidden, hidden * hidden]
    assert [int(16 * part) for part in parts] == [9, 3, 3, 1]
    assert 315 + 101 + 108 + 32 == 556
    assert [round(float(556 * part)) for part in parts] == [313, 104, 104, 35]


def test_the_gene_was_found_in_1990_with_800_letters_too_many() -> None:
    assert (GENE_FOUND, 1000 * INSERTION_KB) == (1990, 800)


def test_a_hidden_copy_stays_unseen_as_often_as_the_page_says() -> None:
    assert round(100 * e.unseen(0.25, 8)) == 10
    assert round(100 * e.unseen(0.25, 10), 1) == 5.6
    assert round(100 * e.unseen(0.25, 30), 2) == 0.02
    # Fisher: with ten progeny, 1.7 to 1 instead of 2 to 1.
    missed = e.unseen(0.25, 10)
    assert round(2 * (1 - missed) / (1 + 2 * missed), 1) == 1.7


def test_mendels_399_to_201_lies_within_chance_and_all_his_counts_strangely_near() -> None:
    # Hartl and Fairbanks: P = 0.069 for 399 of 600 against Fisher's expectation.
    chance = 2 * (1 - e.unseen(0.25, 10)) / 3
    beyond = (399 / 600 - chance) / e.scatter(chance, 600)
    assert math.erfc(abs(beyond) / math.sqrt(2)) == pytest.approx(0.069, abs=0.002)
    # Fisher's Table V: χ² = 41.6056 on 84 degrees of freedom, so near by chance in 7 of
    # 100,000 cases by his approximation, in 3 by the closed sum; the page says fewer than
    # one of 10,000, which holds for both.
    fisher = math.erfc((math.sqrt(2 * 84 - 1) - math.sqrt(2 * 41.6056)) / math.sqrt(2)) / 2
    exact = 1 - _chi2_beyond(41.6056, 84)
    assert (round(1e5 * fisher), round(1e5 * exact)) == (7, 3)
    assert max(fisher, exact) < 1 / 10_000
