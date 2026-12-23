"""Caesar's last breath (`domain/experiments/caesars_breath.py`): the counts of molecules,
what comes back of a portion mixed into the whole, the chances and the draws, and every
figure the page's words state (`experiments.breath` in the catalogues)."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks.breath import CASES
from staunlabor.domain.experiments import caesars_breath as e

BREATH = e.Mix()
JEANS = e.Mix(poured_l=e.JEANS_L, taken_l=e.JEANS_L)
KELVIN = e.Mix("sea", e.GLASS_L, e.GLASS_L)

#: The prose's own sources: a nitrogen molecule across, m (Wikipedia, "Kinetic diameter"); nitrogen bound
#: a year, kg (Fowler et al. 2013, doi 10.1098/rstb.2013.0164); how long oxygen stays in the air, years
#: (Wikipedia, "Oxygen cycle"); from 15 March 44 BC (the year -43) to 2026.
NITROGEN_M = 364e-12
BOUND_KG_YEAR = 413e9
OXYGEN_STAYS_YEARS = 4500
YEARS = 2026 + 43
#: How long spreading takes, years: the air over the whole world, "about two" (Sam Kean, National Geographic); the
#: oldest waters in the deep, "approximately 1000" (Wikipedia, "Thermohaline circulation"); water's stay in Lake
#: Constance, 4.3 (Wikipedia, "Lake Constance").
AIR_SPREADS_YEARS = 2
DEEP_WATER_YEARS = 1000
LAKE_STAYS_YEARS = 4.3


def test_a_breath_of_half_a_litre_brings_back_one_and_a_half_molecules_of_caesars() -> None:
    f = e.figures(BREATH)
    assert f.poured == pytest.approx(1.25e22, rel=2e-3)
    assert f.whole == pytest.approx(1.07e44, rel=3e-3)
    assert f.portions == pytest.approx(8.5e21, rel=4e-3)
    assert f.expected == pytest.approx(1.5, abs=0.04)
    assert round(f.expected, 2) == 1.47
    assert (round(100 * f.chance), round(100 * math.exp(-f.expected))) == (77, 23)
    assert f.sure == 4
    # Of nitrogen alone still one.
    assert round(f.nitrogen or 0, 2) == 1.15


def test_a_molecule_is_to_a_breath_what_a_breath_is_to_the_air() -> None:
    f = e.figures(BREATH)
    # The two steps of the trick's upper ladder, in powers of ten: alike within a fifth of one.
    assert round(math.log10(f.poured), 1) == 22.1
    assert round(math.log10(f.portions), 1) == 21.9
    # The lower ladder's differ by three powers of ten: a glass has a thousand times more molecules
    # than the sea has glasses.
    sea = e.figures(KELVIN)
    assert round(math.log10(sea.poured), 1) == 24.8
    assert round(math.log10(sea.portions), 1) == 21.8


def test_jeans_smaller_breath_gives_his_one_and_his_five_in_the_lungs() -> None:
    assert round(e.expected(JEANS), 2) == 0.94
    assert round(100 * e.figures(JEANS).chance) == 61
    assert round(e.expected(e.Mix(poured_l=e.JEANS_L, taken_l=2.0))) == 5


def test_kelvins_glass_gives_a_thousand_and_a_hundred_takes_a_glass_of_63_ml() -> None:
    f = e.figures(KELVIN)
    assert round(f.expected, -1) == 1000
    assert round(f.spread) == 32
    assert f.nitrogen is None
    assert e.expected(e.Mix("sea", 0.0632, 0.0632)) == pytest.approx(100, rel=5e-3)


def test_a_drop_in_lake_constance_is_in_every_drop_of_it_1700_times_over() -> None:
    drop = e.figures(e.Mix("lake", e.DROP_L, e.DROP_L))
    assert e.water_molecules(e.GLASS_L) == pytest.approx(6.67e24, rel=1e-3)
    assert drop.poured == pytest.approx(1.67e21, rel=2e-3)
    assert round(drop.expected, -2) == 1700
    # In the sea a drop is found in one glass of four or five, and next to never in a drop.
    assert round(100 * e.figures(e.Mix("sea", e.DROP_L, e.GLASS_L)).chance) == 22
    assert e.expected(e.Mix("sea", e.DROP_L, e.DROP_L)) < 1e-4


def test_the_proses_side_figures() -> None:
    # Nitrogen molecules side by side in a centimetre, in millions.
    assert round(0.01 / NITROGEN_M / 1e6) == 27
    # Bound at today's pace since Caesar: 0.02 % of the air's nitrogen.
    nitrogen_kg = e.atmosphere_molecules() / e.AVOGADRO * e.NITROGEN * 0.0280134
    assert round(100 * YEARS * BOUND_KG_YEAR / nitrogen_kg, 2) == 0.02
    # Of the oxygen, drawn evenly, more than a third is gone.
    assert 1 - math.exp(-YEARS / OXYGEN_STAYS_YEARS) == pytest.approx(0.37, abs=0.005)
    # Warm (37 °C) and moist (water vapour at 6.28 kPa), a breath has a tenth fewer molecules of air.
    left = e.ROOM_K / 310.15 * (1 - 6.28 / 101.325)
    assert 1 - left == pytest.approx(0.11, abs=0.005)


def test_since_caesar_air_and_sea_had_time_to_mix_and_the_lake_did_not_keep_its_water() -> None:
    # "Two years" for the air and "1000 years" for the deep sea both fit into the time since; the lake's 4.3 many times.
    assert YEARS / AIR_SPREADS_YEARS > 1000
    assert 2 < YEARS / DEEP_WATER_YEARS < 2.1
    assert math.exp(-YEARS / LAKE_STAYS_YEARS) < 1e-200


def test_the_draws_the_page_describes() -> None:
    # "Above 25 on average a bell curve takes the place of Poisson's law."
    assert e.FEW == 25
    assert [e.tally(BREATH, e.EXHIBIT_SEED, n).last for n in range(1, 5)] == [1, 2, 1, 0]
    # A molecule count of 23 digits, a mole of water 18 g and of air 29 g.
    assert len(str(int(e.air_molecules(e.BREATH_L)))) == 23
    assert (round(1000 * e.WATER_KG_MOL), round(1000 * e.AIR_KG_MOL)) == (18, 29)
    assert round(100 * e.NITROGEN) == 78


def test_the_expected_number_grows_with_either_portion() -> None:
    assert e.expected(e.Mix(poured_l=1.0)) == pytest.approx(2 * e.expected(BREATH))
    assert e.expected(e.Mix(taken_l=1.0)) == pytest.approx(2 * e.expected(BREATH))


@pytest.mark.parametrize("mean", [6e-5, 0.25, 1.4675, 24.9, 25.1, 1000.0, 3e10])
def test_the_bars_hold_every_chance(mean: float) -> None:
    chances = e.bars(mean)
    assert all(p >= 0 for p in chances)
    assert sum(chances) == pytest.approx(1, abs=1e-4)
    if mean < e.FEW:
        assert chances[0] == pytest.approx(math.exp(-mean))


@pytest.mark.parametrize("mix", [BREATH, JEANS, KELVIN, e.Mix("lake", e.DROP_L, e.DROP_L), e.Mix("sea", e.DROP_L, 0.2)])
def test_many_draws_come_out_as_the_chances_say(mix: e.Mix) -> None:
    takes = e.MOST_TAKES
    f = e.figures(mix)
    drawn = e.tally(mix, 5, takes)
    assert sum(drawn.counts) == takes
    assert len(drawn.counts) == len(e.bars(f.expected))
    assert drawn.found / takes == pytest.approx(f.expected, abs=4 * f.spread / math.sqrt(takes))
    assert drawn.some / takes == pytest.approx(f.chance, abs=0.04)


def test_a_longer_row_begins_with_the_shorter_one() -> None:
    row = [e.tally(BREATH, 9, n) for n in range(6)]
    assert row[0] == e.Tally((0,) * len(e.bars(e.expected(BREATH))), 0, 0, 0)
    assert [b.found - a.found for a, b in pairwise(row)] == [t.last for t in row[1:]]


def test_the_engine_refuses_what_it_cannot_reckon() -> None:
    with pytest.raises(ValueError, match="the atmosphere, the lake or the sea"):
        e.Mix("bath")
    for litres in (0.0, 3.0, math.nan):
        with pytest.raises(ValueError, match="a portion is"):
            e.Mix(poured_l=litres)
        with pytest.raises(ValueError, match="a portion is"):
            e.Mix(taken_l=litres)
    with pytest.raises(ValueError, match="32 bits"):
        e.tally(BREATH, -1, 1)
    with pytest.raises(ValueError, match="portions are taken"):
        e.tally(BREATH, 1, e.MOST_TAKES + 1)


def test_the_checks_hold() -> None:
    assert [case.key for case in CASES] == ["jeans", "litre", "barometer", "chance", "drop", "glass"]
    for case in CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
