"""Atoms that wander through solid metal: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: how deep gold and marked lead get in four years and in sixteen, how long either takes for a
millimetre, how long a lead atom stays in its place, what ten degrees do, the four slices of Roberts-Austen's rod and his rods of 1896; the pictures'
atoms, none lost and none two at a place; the refusals; the check cases.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import atomhop_figures as figures
from staunlabor.domain.experiments.vacancy_diffusion import (
    CELSIUS,
    COLUMNS,
    CORRELATION,
    CUTS_MM,
    GOLD,
    GOLD_ATOMS,
    LEAD,
    MOST_HOPS,
    NEIGHBOUR_CM,
    R_CAL,
    ROWS,
    Setup,
    picture,
    share,
)

pytestmark = pytest.mark.unit

PAGE = figures(Setup())
DAY_S = 86400
#: Gold in Roberts-Austen's first and fourth slice, pennyweights in a (long) ton of 2240 pounds of 7000 grains; a pennyweight is 24 grains.
FIRST_DWT, FOURTH_DWT = 26, 1.5
TON_DWT = 2240 * 7000 / 24
#: The gold of the first slice by the weight he also gives, g; the slice's width and thickness, cm; lead's density, g/cm³.
FIRST_GOLD_G, ROD_CM, FIRST_CM, LEAD_G_CM3 = 0.00005, 0.88, 0.075, 11.34
#: His rods of 1896 as Mehrer and Stolwijk evaluated them, cm²/s.
RODS_1896 = {251.0: 5.1e-7, 200.0: 1.0e-7}


def test_in_four_years_gold_gets_millimetres_deep_and_lead_a_ten_thousandth_of_one():
    assert PAGE.gold_mm == pytest.approx(5.6, abs=0.05)
    assert 1e6 * PAGE.lead_mm == pytest.approx(98, abs=0.5)
    assert 3.2e9 < PAGE.ratio < 3.3e9


def test_twice_as_deep_takes_four_times_as_long():
    assert figures(Setup(years=16.0)).gold_mm == pytest.approx(11.1, abs=0.05)
    assert figures(Setup(years=16.0)).gold_mm == pytest.approx(2 * PAGE.gold_mm)
    assert PAGE.gold_to_mm_s / DAY_S == pytest.approx(47, abs=0.5)
    # Lead's millimetre by the same law: so many times the four years as the square of the depths' ratio.
    assert 4 / PAGE.lead_mm**2 == pytest.approx(420e6, rel=0.01)


def test_a_lead_atom_waits_minutes_in_the_cold_and_microseconds_when_hot():
    assert PAGE.wait_s / 60 == pytest.approx(14, abs=0.5)
    assert 1e6 * figures(Setup(celsius=251.0)).wait_s == pytest.approx(7, abs=0.1)
    assert pytest.approx(0.35, abs=0.0005) == NEIGHBOUR_CM * 1e7


def test_ten_degrees_help_lead_more_than_gold():
    warmer = figures(Setup(celsius=28.0))
    assert warmer.gold_cm2_s / PAGE.gold_cm2_s == pytest.approx(1.7, abs=0.05)
    assert warmer.lead_cm2_s / PAGE.lead_cm2_s == pytest.approx(4.0, abs=0.05)


def test_the_constants_are_those_the_page_names():
    assert (GOLD, LEAD) == ((0.0052, 9230.0), (0.281, 24210.0))
    assert (round(R_CAL, 3), CORRELATION) == (1.987, 0.7815)
    # Lead melts at 327 °C: the slider ends below.
    assert CELSIUS[1] < 327


def test_a_sixth_of_the_edge_s_concentration_is_left_at_the_depth_named():
    assert share(0.0, 5.0) == 1.0
    assert share(5.0, 5.0) == pytest.approx(0.16, abs=0.005)
    assert share(20.0, 5.0) < 1e-7


def test_the_slices_are_the_curve_s_means():
    depth, steps = PAGE.gold_mm, 2000
    means = []
    for start, end in zip(CUTS_MM, CUTS_MM[1:], strict=False):  # noqa: RUF007
        width = (end - start) / steps
        means.append(sum(share(start + (i + 0.5) * width, depth) for i in range(steps)) / steps)
    assert PAGE.layers == pytest.approx([mean / means[0] for mean in means], rel=1e-6)


def test_the_fourth_slice_holds_twice_the_part_roberts_austen_found():
    assert [round(100 * part) for part in PAGE.layers] == [100, 69, 32, 11]
    assert pytest.approx(6, abs=0.3) == 100 * FOURTH_DWT / FIRST_DWT
    grams = [1e6 * dwt / TON_DWT for dwt in (FIRST_DWT, FOURTH_DWT)]
    assert grams == [pytest.approx(40, abs=0.5), pytest.approx(2.3, abs=0.05)]
    assert [round(end - start, 2) for start, end in ((0, CUTS_MM[1]), CUTS_MM[1:3], CUTS_MM[3:])] == [0.75, 2.3, 2.3]


def test_the_weight_he_gives_for_the_first_slice_s_gold_does_not_fit_his_grams_a_tonne():
    grams = 1e6 * FIRST_GOLD_G / (math.pi / 4 * ROD_CM**2 * FIRST_CM * LEAD_G_CM3)
    assert grams == pytest.approx(97, abs=0.5)
    assert 2 < grams / (1e6 * FIRST_DWT / TON_DWT) < 2.5
    part = 1e6 * FOURTH_DWT / TON_DWT / grams
    assert 100 * part == pytest.approx(2.4, abs=0.05)

    def fourth_to_first(depth: float) -> float:
        def mean(start: float, end: float) -> float:
            return sum(share(start + (i + 0.5) * (end - start) / 1000, depth) for i in range(1000)) / 1000

        return mean(*CUTS_MM[3:]) / mean(*CUTS_MM[:2])

    # The depth that would follow is 3.9 mm; the model lies 43 % above it.
    assert fourth_to_first(3.85) < part < fourth_to_first(3.9)
    assert PAGE.gold_mm / 3.88 == pytest.approx(1.43, abs=0.01)


def test_his_rods_of_1896_came_out_slower_than_the_model():
    model = {celsius: figures(Setup(celsius=celsius)).gold_cm2_s for celsius in RODS_1896}
    assert model[251.0] == pytest.approx(7.4e-7, rel=0.005)
    assert model[251.0] / RODS_1896[251.0] == pytest.approx(1.45, abs=0.01)
    assert 1 / 3 < RODS_1896[200.0] / model[200.0] < 0.37


def test_the_atoms_start_apart_with_one_place_empty():
    start = picture("lead", 1896, 0)
    assert len(start.marked) == COLUMNS // 2 * ROWS == 56
    assert (start.far, start.last, start.hole in start.marked) == (0, None, False)
    assert COLUMNS * ROWS == 112
    gold = picture("gold", 1896, 0)
    assert (gold.far, gold.hole, len(gold.marked), COLUMNS - 1) == (1, None, 7, 13)


@pytest.mark.parametrize("seed", [0, 1, 1896, 2**32 - 1])
def test_no_atom_is_lost_and_each_hop_goes_to_a_neighbour(seed: int):
    for hops in (1, 2, 50, 333, MOST_HOPS):
        lead, before = picture("lead", seed, hops), picture("lead", seed, hops - 1)
        assert len(set(lead.marked)) == 56 and lead.hole not in lead.marked
        assert lead.last == (lead.hole, before.hole)
        assert abs(lead.last[0] - lead.last[1]) in (1, COLUMNS)
        gold, before = picture("gold", seed, hops), picture("gold", seed, hops - 1)
        assert len(set(gold.marked)) == GOLD_ATOMS
        if gold.last is None:
            assert gold.marked == before.marked
        else:
            assert abs(gold.last[0] - gold.last[1]) in (1, COLUMNS - 1)
            assert set(before.marked) ^ set(gold.marked) == set(gold.last)


def test_the_border_blurs_with_every_draw():
    few, many = ([picture("lead", seed, hops).far for seed in range(60)] for hops in (200, MOST_HOPS))
    assert min(many) > 0
    assert sum(many) > 3 * sum(few)
    # Half of the 56 would be there if all were mixed: the picture ends well before.
    assert sum(many) / 60 < 14
    # Never more than two digits wide.
    assert MOST_HOPS == 2400 and max(many) < 56


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"way": "tin"}, "lead or gold"),
        ({"celsius": 320.5}, "0 to 320"),
        ({"celsius": math.nan}, "0 to 320"),
        ({"years": 0.0}, "0.01 to 100"),
        ({"seed": -1}, "whole number"),
        ({"seed": True}, "whole number"),
    ],
)
def test_a_setting_beyond_the_page_is_refused(change: dict, words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


def test_a_picture_or_a_place_that_is_none_is_refused():
    for hops in (-1, MOST_HOPS + 1, 1.5):
        with pytest.raises(ValueError, match="0 to 2400"):
            picture("lead", 1, hops)  # type: ignore[arg-type]
    for place in ((-1.0, 5.0), (1.0, 0.0)):
        with pytest.raises(ValueError, match="more than naught"):
            share(*place)


def test_the_checks_hold_and_state_what_the_page_prints():
    checked = {result.key: result for result in results("atomhop")}
    assert list(checked) == ["melt", "rod", "orders", "slices", "wait", "still"]
    assert all(result.deviation <= result.tolerance for result in checked.values())
    assert checked["melt"].expected == pytest.approx(2.06e-6, rel=0.005)
    assert checked["rod"].deviation == pytest.approx(0.45, abs=0.01)
    assert checked["slices"].expected == pytest.approx(4.6, abs=0.05)
    assert checked["slices"].deviation == pytest.approx(0.2, abs=0.01)
    assert checked["wait"].expected == pytest.approx(7.06, abs=0.005)
    assert checked["still"].expected == pytest.approx(97.6, abs=0.05)
