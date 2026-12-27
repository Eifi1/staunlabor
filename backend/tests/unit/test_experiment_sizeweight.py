"""The small box that feels heavier (the page ``sizeweight``): the figures its texts state, the formula against the paper's
own words, the balance, the refusals and the check cases."""

import itertools
import math

import pytest

from staunlabor.domain.checks.sizeweight import _READ_ERROR_G, _READ_G, CASES
from staunlabor.domain.experiments import size_weight as engine
from staunlabor.domain.experiments.size_weight import Boxes, figures

PAGE = figures(Boxes())
GRID = [
    (small, large, grams)
    for small in (500.0, 600.0, 700.0)
    for large in (750.0, 875.0, 1000.0)
    for grams in (175.0, 300.0, 375.0, 475.0)
]


def test_of_two_boxes_of_375_g_the_small_one_feels_105_g_heavier() -> None:
    assert PAGE.true_g == 0
    assert round(PAGE.felt_g) == -105
    assert (round(PAGE.small_density, 2), round(PAGE.large_density, 2)) == (0.68, 0.39)


def test_the_people_measured_felt_111_g_give_or_take_16() -> None:
    assert (_READ_G, _READ_ERROR_G) == (111, 16)
    assert abs(-PAGE.felt_g - _READ_G) < _READ_ERROR_G


def test_the_large_box_takes_61_g_more_to_feel_alike_and_so_the_scale_disagrees() -> None:
    assert round(PAGE.balance_g) == 436
    assert round(PAGE.balance_g) - 375 == 61
    assert abs(figures(Boxes(large_g=436)).felt_g) < 0.5


def test_boxes_of_one_density_feel_a_tenth_further_apart_than_they_are() -> None:
    pair = figures(Boxes(small_g=275, large_g=475))
    assert pair.small_density == pair.large_density == 0.5
    assert pair.true_g == 200
    assert pair.felt_g == pytest.approx(220)


def test_a_smaller_difference_in_size_makes_a_smaller_illusion_but_not_none() -> None:
    assert round(-figures(Boxes(650, 850)).felt_g) == 50
    assert round(-figures(Boxes(700, 750)).felt_g) == 13


def test_a_tenth_of_a_gram_per_cubic_centimetre_feels_like_37_g_or_like_13() -> None:
    assert round(engine.density_pull(0) / 10) == 37
    assert round(engine.density_pull(300) / 10) == 13
    assert round(engine.density_pull(0) / engine.density_pull(300), 1) == 2.9
    assert (round(engine.density_pull(0)), round(engine.density_pull(1e6))) == (365, 126)
    assert engine.density_pull(-80) == engine.density_pull(80)


def test_the_boxes_edges_differ_by_a_fifth_only() -> None:
    small, large = 550 ** (1 / 3), 950 ** (1 / 3)
    assert (round(small, 1), round(large, 1)) == (8.2, 9.8)
    assert large / small == pytest.approx(1.2, abs=0.005)


def test_the_formula_is_the_papers_second_equation() -> None:
    b1, b2, b3, b4, b5, sigma = 1.23, 126.43, 0.13, 27814, -17919, 76.44
    for small, large, grams in GRID:
        for other in (175.0, 390.0, 575.0):
            w, d = other - grams, other / large - grams / small
            bell = math.exp(-(w**2) / (2 * sigma**2)) / (sigma * math.sqrt(2 * math.pi))
            by_hand = (b1 - b3) * w + b2 * d + (b4 - b5) * d * bell
            assert figures(Boxes(small, large, grams, other)).felt_g == pytest.approx(by_hand, abs=1e-9)


def test_the_bell_curve_covers_an_area_of_one() -> None:
    tail = engine.density_pull(1e6)
    area = sum(engine.density_pull(x) - tail for x in range(-1000, 1001)) / (engine.BETA_4 - engine.BETA_5)
    assert area == pytest.approx(1, abs=1e-9)


def test_with_equal_weights_the_small_box_always_feels_heavier() -> None:
    for small, large, grams in GRID:
        assert figures(Boxes(small, large, grams, grams)).felt_g < 0


def test_the_felt_difference_rises_with_the_large_boxs_weight_everywhere_so_one_balance_exists() -> None:
    for small, large, grams in GRID:
        boxes = Boxes(small, large, grams, 375)
        felt = [engine.felt_g(boxes, float(x)) for x in range(175, 576)]
        steps = [b - a for a, b in itertools.pairwise(felt)]
        # A gram more is felt by at most 2.2 g, so the balance to the gram is felt within 1.5 g of naught.
        assert min(steps) > 0
        assert max(steps) < 2.2
        balance = figures(boxes).balance_g
        assert grams < balance < grams * large / small
        assert balance <= engine.LARGE_G[1]
        assert abs(engine.felt_g(boxes, round(balance))) < 1.5


def test_it_says_when_a_box_is_denser_or_lighter_than_any_that_was_tried() -> None:
    assert PAGE.tested
    assert figures(Boxes(550, 950, 175, 575)).tested
    assert not figures(Boxes(500, 950, 375, 375)).tested
    assert not figures(Boxes(550, 1000, 375, 275)).tested


@pytest.mark.parametrize(
    "change",
    [
        {"small_cm3": 499},
        {"small_cm3": 701},
        {"large_cm3": 749},
        {"large_cm3": 1001},
        {"small_g": 174},
        {"small_g": 476},
        {"large_g": 576},
        {"large_g": math.nan},
    ],
)
def test_it_refuses_boxes_beyond_the_sliders(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        Boxes(**change)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    expected = case.expected()
    assert abs(case.measured() - expected) <= case.tolerance * abs(expected)


def test_the_paper_says_thirty_people_and_98_percent() -> None:
    quotes = " ".join(source.quote for case in CASES for source in case.sources)
    assert "Thirty naïve participants" in quotes
    assert "explains 98% of the variance" in quotes


def test_the_checks_values_as_the_docs_state_them() -> None:
    values = {case.key: case.measured() for case in CASES}
    assert round(values["densities"], 3) == 0.579
    assert round(values["thrice"], 2) == 2.89
    assert round(values["illusion"], 1) == 104.8
    assert round(values["alike"], 1) == 435.9
