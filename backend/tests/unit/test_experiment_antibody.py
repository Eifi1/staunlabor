"""The antibodies' keys: the engine against what its page states."""

from __future__ import annotations

import dataclasses
import math
from collections import Counter

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import clonal_selection as c
from staunlabor.domain.experiments.clonal_selection import GERM, Setup, figures, moment

PAGE = Setup()
#: Altan-Bonnet, Mora and Walczak 2020: "B-cells increase their affinity to the antigen by ∼ 1000 fold".
AFFINITY_GAIN = 1000
#: Georgiou and others 2014: "∼2–4 × 10^9 B cells in the blood alone".
BLOOD = (2e9, 4e9)
#: Pape and others 2003: "the cell division time of 4–8 h".
DIVISION_H = (4.0, 8.0)


def test_a_few_pieces_make_millions_of_pairs() -> None:
    assert sum(c.HEAVY) + sum(c.KAPPA) + sum(c.LAMBDA) == 162
    assert (c.HEAVY_CHAINS, c.LIGHT_CHAINS, c.COMBINATIONS) == (7650, 324, 2_478_600)
    assert f"{c.COMBINATIONS / 1e6:.1f}" == "2.5"


def test_a_key_fits_once_in_a_hundred_thousand_and_the_blood_holds_thousands_that_do() -> None:
    f = figures(PAGE)
    assert f.chance == pytest.approx(1e-5) and f.keys == 100_000
    assert BLOOD[0] == c.BLOOD_CELLS and f.blood_fits == pytest.approx(20_000)
    assert (f.half_cells, f.sure_cells) == (69_315, 460_515)
    assert f"{100 * (1 - c.none_chance(5, 100_000)):.0f}" == "63"
    for cells, chance in ((f.half_cells, 0.5), (f.sure_cells, 0.99)):
        assert 1 - c.none_chance(5, cells) >= chance > 1 - c.none_chance(5, cells - 1)


def test_a_cut_more_makes_the_search_ten_times_as_long() -> None:
    for cuts in (3, 4, 5):
        assert figures(Setup(cuts=cuts + 1)).keys == 10 * figures(Setup(cuts=cuts)).keys
        ratio = c.cells_for(cuts + 1, 0.5) / c.cells_for(cuts, 0.5)
        assert ratio == pytest.approx(10, rel=1e-2)


def test_the_pages_first_germ_is_met_by_cell_70_914() -> None:
    assert c.lock(5, GERM) == [7, 5, 2, 6, 1]
    assert c.first_fit(5, GERM) == 70_914 and c.first_fit(5, GERM + 1) == 15_065
    found = moment(PAGE, GERM, 70_914, 0.0)
    assert found.cell is not None and found.cell.fits and found.cell.key == c.lock(5, GERM) and found.fits == 1
    before = moment(PAGE, GERM, 70_913, 0.0)
    assert before.cell is not None and not before.cell.fits and before.fits == 0
    assert moment(PAGE, GERM, 0, 0.0).cell is None


def test_the_draws_find_as_many_as_chance_asks() -> None:
    # 200 germs of three cuts: the first fit after a thousand cells in the mean, give or take 1000/√200 = 71.
    firsts = [c.first_fit(3, germ) for germ in range(1000, 1200)]
    assert None not in firsts
    assert sum(k for k in firsts if k is not None) / 200 == pytest.approx(1000, abs=3 * 71)


def test_every_piece_is_drawn_and_as_often_as_the_others() -> None:
    cells = [c.cell(3, 5, k) for k in range(1, 30_001)]
    for place, most in enumerate(c.HEAVY):
        seen = Counter(cell.heavy[place] for cell in cells)
        assert set(seen) == set(range(1, most + 1))
        assert max(seen.values()) < 1.35 * 30_000 / most and min(seen.values()) > 0.7 * 30_000 / most
    kappas = [cell.light_pieces for cell in cells if cell.light == "kappa"]
    lambdas = [cell.light_pieces for cell in cells if cell.light == "lambda"]
    assert len(kappas) / 30_000 == pytest.approx(200 / 324, abs=0.02)
    for sort, (v, j) in ((kappas, c.KAPPA), (lambdas, c.LAMBDA)):
        assert {a for a, _ in sort} == set(range(1, v + 1)) and {b for _, b in sort} == set(range(1, j + 1))
    assert all(cell.same == sum(a == b for a, b in zip(cell.key, c.lock(3, 5), strict=True)) for cell in cells[:500])


def test_a_million_from_one_cell_takes_a_week_and_the_second_time_is_quicker() -> None:
    f = figures(PAGE)
    assert f"{f.doublings:.0f}" == "20" and 2**19 < 1e6 < 2**20
    assert (f"{f.first_days:.1f}", f"{f.second_days:.1f}", f"{f.saved_days:.1f}") == ("6.6", "4.4", "2.2")
    end = moment(PAGE, GERM, 1, f.first_days)
    assert end.first == pytest.approx(1e6) and end.second == pytest.approx(1e8)
    fast = figures(dataclasses.replace(PAGE, division_h=DIVISION_H[0]))
    assert f"{fast.first_days:.1f}" == "3.3" and DIVISION_H[1] == PAGE.division_h
    # Ten times as many needed cost little more than a day.
    more = figures(dataclasses.replace(PAGE, needed=1e7))
    assert f"{more.first_days - f.first_days:.1f}" == "1.1"
    assert more.saved_days == pytest.approx(f.saved_days)


def test_without_memory_the_second_time_is_the_first_again() -> None:
    f = figures(Setup(memory=1.0))
    assert f.saved_days == 0 and f.second_days == f.first_days
    assert figures(Setup(memory=1000.0, needed=1e4)).second_days > 0


def test_what_the_page_quotes_and_does_not_model() -> None:
    assert AFFINITY_GAIN == 1000 and BLOOD == (2e9, 4e9)


def test_what_the_engine_refuses() -> None:
    for bad in (2, 7, 5.0, True):
        with pytest.raises(ValueError, match="3 to 6 cuts"):
            Setup(cuts=bad)  # type: ignore[arg-type]
    for hours in (3.9, 25.0, math.nan):
        with pytest.raises(ValueError, match="4 to 24 hours"):
            Setup(division_h=hours)
    for needed in (9e3, 2e9, math.nan):
        with pytest.raises(ValueError, match="thousand million"):
            Setup(needed=needed)
    for memory in (0.5, 1001.0, math.nan):
        with pytest.raises(ValueError, match="1 to 1000 times"):
            Setup(memory=memory)
    for germ in (-1, 2**32, 0.5):
        with pytest.raises(ValueError, match="32 bits"):
            c.first_fit(5, germ)  # type: ignore[arg-type]
    for cells in (-1, 20_000_001, 1.5):
        with pytest.raises(ValueError, match="whole cells"):
            c.fits_among(5, GERM, cells)  # type: ignore[arg-type]
    for days in (-0.1, math.inf):
        with pytest.raises(ValueError, match="or more days"):
            c.clone(PAGE, 1.0, days)
    with pytest.raises(ValueError, match="naught or more cells"):
        c.none_chance(5, -1.0)
    for chance in (0.0, 1.0):
        with pytest.raises(ValueError, match="between naught and one"):
            c.cells_for(5, chance)


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("antibody")}
    assert list(found) == ["pieces", "none", "enough", "draws", "doubling", "saved"]
    assert [key for key, r in found.items() if r.deviation > r.tolerance] == []
    assert found["pieces"].measured == 2_478_600 and f"{found['none'].measured:.4f}" == "0.0498"
    assert found["enough"].measured == 46_052 and found["doubling"].measured == pytest.approx(64)
    assert f"{found['saved'].measured:.4f}" == "2.2146"
    # A hundred are expected; chance spreads the count by about ten.
    assert found["draws"].measured == 91
