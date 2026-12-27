"""The dress of two colours (the page ``thedress``): the figures its texts state, the division by the lamp worked out another
way, the names, the refusals and the check cases."""

import itertools
import math

import pytest

from staunlabor.domain.checks.thedress import CASES
from staunlabor.domain.experiments import colour_constancy as engine
from staunlabor.domain.experiments.colour_constancy import Lamp, figures

COOL, WHITE, WARM = Lamp(12000, 0.55), Lamp(), Lamp(3500, 4)
#: How far the light varies over the photographed dress, cd/m², by the text of Rabin and others (2016): blue, black parts.
CLOTH_RANGE, LACE_RANGE = (51, 20), (25, 8)
GRID = [
    Lamp(float(kelvin), level)
    for kelvin in (2800, 3000, 3500, 4000, 4500, 5000, 6500, 8000, 10000, 12000, 15000, 20000)
    for level in (0.5, 0.55, 0.7, 0.8, 1.0, 1.3, 1.6, 2.0, 2.5, 3.0, 4.0, 5.0)
]


def names(lamp: Lamp) -> tuple[str, str]:
    now = figures(lamp)
    return now.cloth.name, now.lace.name


def test_a_dim_cool_lamp_leaves_white_and_gold_a_bright_warm_one_blue_and_black_white_light_blue_and_brown() -> None:
    assert names(COOL) == ("white", "gold")
    assert names(WARM) == ("blue", "black")
    assert names(WHITE) == ("blue", "brown")
    assert all(figures(lamp).possible for lamp in (COOL, WHITE, WARM))


def test_the_lightnesses_the_texts_state() -> None:
    cool, warm = figures(COOL), figures(WARM)
    assert (round(cool.cloth.lightness), round(cool.lace.lightness)) == (97, 80)
    assert (round(warm.cloth.lightness), round(warm.lace.lightness)) == (42, 34)


def test_the_cloth_looks_like_a_lamp_of_12000_k_and_the_lace_like_one_of_3800() -> None:
    assert round(engine.like_kelvin("cloth"), -2) == 12000
    assert round(engine.like_kelvin("lace"), -2) == 3800


def test_the_cloths_own_lamp_takes_its_colour_away_and_the_laces_lamp_the_laces() -> None:
    assert figures(COOL).cloth.chroma < 3
    assert figures(Lamp(engine.like_kelvin("lace"), 4)).lace.chroma < engine.PLAIN


def test_a_warm_lamp_must_be_three_times_as_bright_as_a_cool_one_to_be_possible() -> None:
    warm, cool = figures(WARM).least_level, figures(COOL).least_level
    assert (round(warm, 1), round(cool, 1)) == (1.6, 0.5)
    assert round(warm / cool) == 3
    assert not figures(Lamp(3500, 1.5)).possible
    assert figures(Lamp(3500, 1.6)).possible


def test_even_then_the_cloth_is_no_lighter_than_64_under_the_warm_lamp() -> None:
    assert round(figures(Lamp(3500, 1.5656)).cloth.lightness) == 64


def test_the_lace_is_called_black_from_2_2_screen_whites_on() -> None:
    assert figures(Lamp(3500, 2.1)).lace.name == "grey"
    assert figures(Lamp(3500, 2.2)).lace.name == "black"


def test_no_possible_lamp_makes_the_cloth_white_and_the_lace_black_or_the_cloth_blue_and_the_lace_gold() -> None:
    pairs = {names(lamp) for lamp in GRID if figures(lamp).possible}
    assert ("white", "black") not in pairs
    assert ("blue", "gold") not in pairs
    assert {("white", "gold"), ("blue", "black"), ("blue", "brown")} <= pairs


def test_the_shares_times_the_lamp_give_the_pixels_back_whatever_the_lamp() -> None:
    white = engine._cones(engine._xyz(*engine.WHITE_XY, 1.0))
    for lamp, part in itertools.product(GRID, engine.PIXELS):
        now = figures(lamp)
        shares = [seen / w for seen, w in zip(engine._cones(getattr(now, part).xyz), white, strict=True)]
        light = [share * got for share, got in zip(shares, engine._cones(now.lamp_xyz), strict=True)]
        assert light == pytest.approx(engine._cones(engine.pixel_xyz(part)), rel=1e-9)


def test_a_lamp_is_possible_exactly_from_its_least_level_on() -> None:
    for lamp in GRID:
        now = figures(lamp)
        assert now.possible == (lamp.level >= now.least_level)
        assert now.least_level == pytest.approx(figures(Lamp(lamp.kelvin, 5)).least_level)


def test_a_brighter_lamp_makes_the_dress_darker_and_changes_no_ratio_between_its_parts() -> None:
    dim, bright = figures(Lamp(5000, 1)), figures(Lamp(5000, 2))
    assert bright.cloth.lightness < dim.cloth.lightness
    assert bright.cloth.xyz == pytest.approx([v / 2 for v in dim.cloth.xyz])


def test_the_lightness_near_naught_is_cielabs_straight_piece() -> None:
    edge = 216 / 24389
    assert engine._curve(edge) == pytest.approx(edge ** (1 / 3), rel=1e-6)
    assert 116 * engine._curve(0) - 16 == pytest.approx(0)


@pytest.mark.parametrize(
    ("colour", "name"),
    [
        ((90, 0, 0), "white"),
        ((60, 0, 0), "grey"),
        ((20, 0, 0), "black"),
        ((80, 5, 50), "gold"),
        ((50, 5, 50), "brown"),
        ((70, -30, 10), "green"),
        ((60, 5, -40), "blue"),
    ],
)
def test_the_names(colour: tuple[float, float, float], name: str) -> None:
    assert engine.name_of(*colour) == name


@pytest.mark.parametrize("bad", [(2799, 1), (20001, 1), (6500, 0.49), (6500, 5.1), (math.nan, 1), (6500, math.nan)])
def test_it_refuses_lamps_beyond_the_sliders(bad: tuple[float, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        Lamp(*bad)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    expected = case.expected()
    assert abs(case.measured() - expected) <= case.tolerance * abs(expected)


def test_the_checks_values_as_the_texts_state_them() -> None:
    values = {case.key: case.measured() for case in CASES}
    assert round(values["bulb"], 4) == 0.4475
    assert round(values["contrast"], 1) == 23.5
    assert round(values["sky"], -1) == 12040
    assert round(values["lamplight"], -1) == 3830
    assert round(values["least"], 2) == 1.57
    assert round(values["blue"], 1) == -65.3


def test_the_pixels_are_the_middle_of_the_dress_and_brighter_than_the_papers_range_for_the_black_parts() -> None:
    (*_, cloth), (*_, lace) = engine.PIXELS["cloth"], engine.PIXELS["lace"]
    assert (cloth, lace) == (50.85, 31.48)
    assert (CLOTH_RANGE, LACE_RANGE) == ((51, 20), (25, 8))
    assert round(cloth) == CLOTH_RANGE[0] and lace > LACE_RANGE[0]


def test_how_many_people_saw_what_as_the_papers_count_them() -> None:
    # Wallisch 2017, run 1 (first view, as remembered), and Lafer-Sousa and Conway 2017 (figure 1D, all online subjects).
    assert (round(100 * 4780 / 8084), round(100 * 2198 / 8084)) == (59, 27)
    assert [round(100 * n / 2200) for n in (1184, 686, 272)] == [54, 31, 12]
