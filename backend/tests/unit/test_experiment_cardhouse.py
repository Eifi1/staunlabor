"""The house of cards (``house_of_cards.py``): the balance of one pair against the forces themselves, the loads against the
whole house's weight, what holds at which lean, every figure the page's text states, and its checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import cardhouse as checks
from staunlabor.domain.experiments import house_of_cards as engine

PAGE = engine.Setup()
SLIPPERY = 0.2
GRIPPY = 0.6
STOREYS = range(1, engine.MOST_STOREYS + 1)


@pytest.mark.parametrize("lean", [5.0, 19.0, 25.0, 30.0, 40.0])
@pytest.mark.parametrize("load", [0.0, 1.5, 6.375, 1000.0])
def test_a_card_under_these_forces_neither_moves_nor_turns(lean: float, load: float) -> None:
    # One card of weight 1 and length 1, its foot at 0, its ridge at (sin θ, cos θ), half the load on the ridge.
    angle = math.radians(lean)
    press = 1 + load / 2
    push = engine.needed(lean, load) * press
    # About the foot: the weight at half the length and the load at the ridge turn it down, the other card holds it up.
    turning = 0.5 * math.sin(angle) + load / 2 * math.sin(angle) - push * math.cos(angle)
    assert abs(turning) < 1e-9 * press


@pytest.mark.parametrize("storeys", STOREYS)
def test_the_lowest_feet_carry_the_whole_house_and_no_more(storeys: int) -> None:
    loads = engine.ridge_loads(storeys)
    assert len(loads) == storeys
    assert sum(2 * (1 + load / 2) for load in loads) == pytest.approx(storeys * (3 * storeys + 1) / 2)
    assert loads == loads[::-1]


def test_the_need_is_between_half_the_slope_and_all_of_it_and_grows_with_the_load() -> None:
    needs = [engine.needed(25, load) for load in (0, 1.5, 4.5, 100, 1e9)]
    assert needs == sorted(needs)
    assert needs[0] == pytest.approx(engine.slope(25) / 2)
    assert needs[-1] == pytest.approx(engine.slope(25))
    assert all(need < engine.slope(25) for need in needs[:-1])


@pytest.mark.parametrize("lean", [5.0, 25.0, 30.0])
def test_a_higher_house_never_needs_less(lean: float) -> None:
    needs = [engine.figures(replace(PAGE, lean_deg=lean, storeys=n)).needed for n in STOREYS]
    assert needs == sorted(needs)
    assert needs[-1] < engine.slope(lean)


@pytest.mark.parametrize("table", [0.05, 0.2, 0.3, 0.35, 0.45, 0.6, 1.0])
@pytest.mark.parametrize("card", [0.05, 0.25, 0.4, 1.0])
@pytest.mark.parametrize("lean", [5.0, 20.0, 25.0, 30.0])
def test_the_tallest_is_the_last_that_holds(lean: float, table: float, card: float) -> None:
    holds = [engine.figures(engine.Setup(lean, table, card, n)).holds for n in STOREYS]
    at = engine.figures(engine.Setup(lean, table, card))
    assert at.tallest == sum(holds)
    assert holds == [True] * at.tallest + [False] * (8 - at.tallest)
    if at.any_height:
        assert at.tallest == 8


def test_the_page_starts_with_a_pair_that_stands() -> None:
    at = engine.figures(PAGE)
    assert (PAGE.lean_deg, PAGE.table, PAGE.card, PAGE.storeys) == (25.0, 0.35, 0.4, 1)
    assert at.holds and at.upstairs is None and at.gives is None
    assert f"{at.needed:.3f} {at.ceiling:.3f}" == "0.233 0.466"
    assert at.tallest == 2 and not at.any_height


def test_two_storeys_hold_and_the_third_slips_on_the_table() -> None:
    two, three, eight = (engine.figures(replace(PAGE, storeys=n)) for n in (2, 3, 8))
    assert two.holds and f"{two.needed:.3f}" == "0.333"
    assert f"{100 * (two.needed / two.bare - 1):.0f}" == "43"
    assert three.gives == "table" and f"{three.needed:.3f}" == "0.395"
    assert f"{eight.needed:.3f}" == "0.441" and eight.cards == 100 and f"{eight.height_cm:.0f}" == "64"
    # Under three storeys the busiest foot presses 3¼ times as hard as alone, and pushes out 5½ times as hard.
    assert three.press == pytest.approx(3.25)
    assert three.push / engine.figures(PAGE).push == pytest.approx(5.5)


def test_on_a_slippery_plate_not_even_a_pair_stands() -> None:
    at = engine.figures(replace(PAGE, table=SLIPPERY))
    assert at.gives == "table" and at.tallest == 0


def test_a_cloth_moves_the_weak_place_up_to_the_cards() -> None:
    four, five = (engine.figures(replace(PAGE, table=GRIPPY, storeys=n)) for n in (4, 5))
    assert four.holds and four.tallest == 4 and four.cards == 26
    assert five.gives == "card" and five.upstairs is not None and f"{five.upstairs:.3f}" == "0.411"


def test_steeper_than_the_angle_of_friction_every_height_holds() -> None:
    at = engine.figures(replace(PAGE, lean_deg=19.0, storeys=8))
    assert at.holds and at.any_height and f"{at.any_deg:.1f}" == "19.3"
    assert not engine.figures(replace(PAGE, lean_deg=19.5)).any_height


def test_the_smaller_of_the_two_frictions_decides() -> None:
    for table, card in ((0.6, 0.2), (0.2, 0.6)):
        at = engine.figures(replace(PAGE, lean_deg=11.0, table=table, card=card, storeys=8))
        assert at.any_height and f"{at.any_deg:.1f}" == "11.3"
    assert engine.figures(replace(PAGE, table=0.6, card=0.2, storeys=2)).gives == "card"


def test_a_laid_card_reaches_up_to_thirty_degrees() -> None:
    assert engine.span(engine.WIDEST_DEG) == pytest.approx(1)
    assert f"{engine.slope(engine.WIDEST_DEG):.3f}" == "0.577"
    rough = engine.Setup(lean_deg=30.0, table=0.6, card=0.6, storeys=8)
    assert engine.figures(rough).any_height and engine.figures(rough).any_deg == 30.0
    wide = engine.figures(engine.Setup(lean_deg=35.0, table=1.0, card=1.0))
    assert wide.holds and wide.tallest == 1 and not wide.any_height


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"lean_deg": 4.0}, "5 to 40"),
        ({"lean_deg": math.nan}, "5 to 40"),
        ({"table": 0.0}, "table is 0.05 to 1"),
        ({"card": 1.1}, "card is 0.05 to 1"),
        ({"storeys": 0}, "1 to 8"),
        ({"storeys": 9}, "1 to 8"),
        ({"storeys": 1.5}, "1 to 8"),
        ({"lean_deg": 31.0, "storeys": 2}, "up to 30 degrees"),
    ],
)
def test_it_refuses_what_is_no_house(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_its_checks_hold(case) -> None:
    expected = case.expected()
    assert abs(case.measured() - expected) <= case.tolerance * abs(expected)


def test_its_checks_say_what_the_text_says() -> None:
    found = {case.key: case.expected() for case in checks.CASES}
    assert list(found) == ["ladder", "ceiling", "count", "second", "reach", "tilt"]
    assert f"{found['ceiling']:.3f} {found['second']:.3f} {found['tilt']:.1f}" == "0.466 0.333 19.3"
