"""The one that is left (``drug_resistance.py``): every figure its page states, the
distribution against the dice, the two stories apart, experiment 23 beside the
model, the refusals and the check cases."""

from __future__ import annotations

import math
from dataclasses import fields

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import drug_resistance as dr
from staunlabor.domain.experiments import resistance_figures
from staunlabor.domain.schemas.experiments import ResistanceIn

PAGE = dr.Culture()
#: Experiment 23 as Holmes et al. (2017) draw it, by the least survivors of each of their bins.
HOLMES = {0: 29, 1: 17, 2: 4, 3: 3, 4: 3, 5: 2, 6: 5, 11: 6, 21: 7, 51: 5, 101: 2, 201: 4, 501: 0}


def test_the_page_starts_from_experiment_23():
    start = ResistanceIn()
    assert (start.rate, start.cells, start.seed) == (dr.EXHIBIT_RATE, dr.LD_CELLS, dr.EXHIBIT_SEED)
    assert start.story == "before"
    assert dr.EXHIBIT_SEED == 1943
    assert dr.CULTURES == sum(HOLMES.values()) == 87
    assert dr.LD_CELLS == 240e6
    assert dr.START_CELLS == 135


def test_experiment_23_s_bins_are_the_ones_read_off_the_figure():
    ends = (*dr.BINS[1:], math.inf)
    folded = tuple(sum(n for least, n in HOLMES.items() if a <= least < b) for a, b in zip(dr.BINS, ends, strict=True))
    assert folded == dr.LD_BINS
    # "29 of the 87 dishes had more than five survivors and 6 more than a hundred".
    assert sum(n for least, n in HOLMES.items() if least > 5) == 29
    assert sum(n for least, n in HOLMES.items() if least > 100) == 6


def test_the_rate_is_worked_out_from_the_empty_dishes():
    assert dr.LD_EMPTY * 3 == dr.CULTURES, "exactly a third"
    found = dr.rate_from_empty(dr.LD_EMPTY, dr.CULTURES, dr.LD_CELLS)
    assert found == pytest.approx(4.58e-9, abs=0.005e-9)
    assert dr.rate_from_empty(0, 87, 1e8) is None
    assert dr.rate_from_empty(87, 87, 1e8) is None


def test_the_figures_the_page_states_for_mutations_before_the_drug():
    f = resistance_figures(PAGE, True)
    assert f.mutations == pytest.approx(1.10, abs=0.005)
    assert f.empty == pytest.approx(1 / 3, abs=0.001)
    assert 1 - f.empty == pytest.approx(2 / 3, abs=0.001), "two in three dishes have a resistant one"
    assert f.mean == pytest.approx(15.8, abs=0.05)
    assert f.variance / f.mean == pytest.approx(247_000, abs=500)
    assert f.variance == pytest.approx(3.9e6, abs=0.05e6)
    assert f.median == 1, "half of the dishes have one survivor at most"
    # "About one in a million dishes" proof against two drugs at once.
    assert f.both * 1e6 == pytest.approx(1.04, abs=0.005)
    # "In 9.3 hours, with 28 doublings".
    assert round(f.refill) == 28
    assert f.refill_h == pytest.approx(9.3, abs=0.05)


def test_the_drug_s_own_mutations_have_variance_and_mean_alike():
    f = resistance_figures(PAGE, False)
    assert f.mean == f.variance == f.mutations == pytest.approx(1.1, abs=0.005)
    assert f.both == pytest.approx(PAGE.cells * PAGE.rate**2)


def test_a_mutation_mostly_leaves_one_and_one_in_101_more_than_a_hundred():
    q = [1 / (k * (k + 1)) for k in range(1, 101)]
    assert q[0] == 0.5
    assert 1 - sum(q) == pytest.approx(1 / 101)
    # The engine's thrown families have those chances: a hundred trays of the page's cultures.
    late = [dr.family(m, PAGE.doublings) for s in range(100) for culture in dr.grow(PAGE, s) for m in culture]
    assert len(late) > 9_000
    assert sum(k == 1 for k in late) / len(late) == pytest.approx(0.5, abs=0.02)
    assert sum(k > 100 for k in late) / len(late) == pytest.approx(1 / 101, abs=0.003)


def test_the_model_beside_experiment_23():
    before, drug = dr.distribution(PAGE, True), dr.distribution(PAGE, False)
    assert 87 * (1 - sum(before[:6])) == pytest.approx(18.3, abs=0.05)
    assert 87 * (1 - sum(before[:101])) == pytest.approx(1, abs=0.05)
    assert 87 * (1 - sum(drug[:6])) == pytest.approx(0.08, abs=0.005)
    # A dish of more than a hundred is ruled out where the drug makes them: adding up is exact to 1e-15.
    assert 87 * (1 - sum(drug[:101])) < 1e-12
    share = 1 - sum(before[:6])
    assert math.sqrt(87 * share * (1 - share)) == pytest.approx(3.8, abs=0.05)
    assert sum(before[:6]) == pytest.approx(0.789, abs=0.0005)


@pytest.mark.parametrize("before", [True, False])
def test_the_thrown_trays_average_to_the_distribution(before: bool):
    expected = dr.expected_bins(dr.distribution(PAGE, before))
    assert sum(expected) == pytest.approx(1)
    trays = 200
    counts = [0] * len(dr.BINS)
    for seed in range(trays):
        for i, n in enumerate(dr.tally(PAGE, dr.survivors(PAGE, dr.grow(PAGE, seed), before)).bins):
            counts[i] += n
    n = trays * dr.CULTURES
    for got, share in zip(counts, expected, strict=True):
        assert abs(got / n - share) < 4 * math.sqrt(share * (1 - share) / n) + 1e-4


def test_the_year_s_dice_and_the_other_story_from_the_same_throws():
    tray = dr.grow(PAGE, dr.EXHIBIT_SEED)
    before, drug = (dr.tally(PAGE, dr.survivors(PAGE, tray, b)) for b in (True, False))
    assert before.empty == drug.empty == 27, "an empty dish is empty in both stories"
    assert (before.most, drug.most) == (131, 4)
    assert before.spread is not None and drug.spread is not None
    assert before.spread > 30 and 0.5 < drug.spread < 1.5
    # "You mostly count fewer" than the 15.8 of the mean.
    means = [dr.tally(PAGE, dr.survivors(PAGE, dr.grow(PAGE, s), True)).mean for s in range(200)]
    assert sum(m < 15.8 for m in means) > 150


def test_a_family_never_shrinks_and_nothing_is_resistant_before_its_mutation():
    tray = dr.grow(PAGE, 5)
    steps = [PAGE.doublings * i / 60 for i in range(61)]
    for culture in tray:
        for m in culture:
            sizes = [dr.family(m, g) for g in steps]
            assert sizes == sorted(sizes)
            assert all((k == 0) == (g < m.born) for g, k in zip(steps, sizes, strict=True))
    assert dr.present(tray, 0) == (0,) * dr.CULTURES
    assert dr.present(tray, PAGE.doublings) == dr.survivors(PAGE, tray, True)


def test_the_trick_s_family_trees():
    # Four divisions make 16 cells: a mutation in the first has half of them, one in the last a single one.
    assert 2**4 == 16
    assert 16 // 2**1 == 8
    assert 16 // 2**4 == 1


def test_a_tray_without_a_survivor_has_no_spread_and_no_rate():
    c = dr.Culture(1e-11, 1e5)
    t = dr.tally(c, dr.survivors(c, dr.grow(c, 1), True))
    assert (t.empty, t.most, t.mean, t.spread, t.rate) == (87, 0, 0, None, None)


def test_far_out_the_median_is_not_given_past_a_thousand():
    assert resistance_figures(dr.Culture(1e-7, 9.9e8), True).median is not None
    assert resistance_figures(dr.Culture(6.25e-8, 2.4e8), True).median == 60


def test_it_refuses_what_the_page_cannot_set():
    for rate in (0, 1e-12, 1.1e-6, math.nan):
        with pytest.raises(ValueError, match="one cell in a million"):
            dr.Culture(rate, 1e6)
    for cells in (1e4, 2e10, math.inf):
        with pytest.raises(ValueError, match="a hundred thousand"):
            dr.Culture(1e-9, cells)
    with pytest.raises(ValueError, match="a hundred mutations at most"):
        dr.Culture(1e-6, 1e9)
    for seed in (-1, 2**32, 1.5, True):
        with pytest.raises(ValueError, match="32 bits"):
            dr.grow(PAGE, seed)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="no more cultures"):
        dr.rate_from_empty(3, 2, 1e8)
    for most in (0, 1001):
        with pytest.raises(ValueError, match="up to 1000"):
            dr.distribution(PAGE, True, most)
    with pytest.raises(ValueError, match="reach the last bin"):
        dr.expected_bins((1.0,))


def test_the_check_cases_hold():
    rows = {r.key: r for r in results("resistance")}
    assert set(rows) == {"rate", "up_to_five", "average", "variance", "median", "above_five"}
    assert all(r.deviation <= r.tolerance for r in rows.values())
    assert rows["rate"].measured == pytest.approx(4.578e-9, abs=0.0005e-9)
    assert rows["median"].expected == pytest.approx(59.2, abs=0.05)
    assert rows["above_five"].expected == 29


def test_the_schema_s_fields_are_the_engine_s():
    assert {f.name for f in fields(dr.Culture)} | {"seed", "story"} == set(ResistanceIn.model_fields)
