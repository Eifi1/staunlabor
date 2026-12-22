"""Why mountains have roots (``isostasy.py``): the block afloat, the slice off its top, the
ice sheet's dent and the land's rise, and every number the page's sentences state."""

import math
from dataclasses import replace

import pytest

from staunlabor.domain.experiments import isostasy as m

MOUNTAIN = m.Block()
SHEET = m.Sheet()


def test_the_pressure_under_the_block_is_the_pressure_beside_it() -> None:
    for b in (m.ICEBERG, MOUNTAIN, m.Block(5000.0, 2800.0, 3100.0)):
        assert m.whole_m(b) * b.density == pytest.approx(m.root_m(b) * b.under)
        assert m.whole_m(b) == pytest.approx(b.height_m + m.root_m(b))


def test_most_of_an_iceberg_is_under_water() -> None:
    f = m.block_figures(m.ICEBERG)
    assert m.ICEBERG.height_m == 50 and round(f.root_m) == 425 and round(f.whole_m) == 475
    assert round(f.below_percent, 1) == 89.5
    assert round(f.roots_per_height, 1) == 8.5
    lomonosov = m.block_figures(m.Block(50.0, 920.0, 1025.0))
    assert round(lomonosov.below_percent, 1) == 89.8
    lake = m.block_figures(replace(m.ICEBERG, under=1000.0))
    assert round(lake.below_percent, 1) == 91.7


def test_the_mountain_stands_on_a_root_five_times_as_deep_as_it_is_high() -> None:
    f = m.block_figures(MOUNTAIN)
    assert (f.root_m, f.whole_m) == (12_500, 15_000)
    assert f.roots_per_height == pytest.approx(5)
    assert round(f.below_percent, 1) == 83.3
    assert f.crust_foot_km == 42.5 and f.crust_km == 45
    # Twice the Alps: the root the earthquakes show below the Alps, 55 km less the 30 of flat land.
    assert m.block_figures(m.Block(5000.0)).crust_foot_km == 55
    assert m.root_m(m.Block(5000.0)) == 25_000
    # Tibet, as the lecture has it: 5·2800/300, and 82 km of crust.
    tibet = m.block_figures(m.Block(5000.0, 2800.0, 3100.0))
    assert round(tibet.root_m / 1000) == 47 and round(tibet.crust_km) == 82 and round(tibet.crust_km, 1) == 81.7
    # The raft of the trick: 1, 2 and 3 km out, 5, 10 and 15 below.
    assert [round(m.root_m(m.Block(1000.0 * k)) / 1000) for k in (1, 2, 3)] == [5, 10, 15]


def test_a_slice_off_the_top_costs_a_sixth_of_its_height() -> None:
    assert round(m.lift_m(MOUNTAIN, 1000.0)) == 833 and round(m.top_lower_m(MOUNTAIN, 1000.0)) == 167
    assert m.top_lower_m(MOUNTAIN, 6000.0) == pytest.approx(1000), "a kilometre lower costs six"
    assert m.lift_m(MOUNTAIN, 6000.0) == pytest.approx(5000), "and five come up from below"
    assert round(m.lift_m(m.ICEBERG, 10.0), 1) == 8.9 and round(m.top_lower_m(m.ICEBERG, 10.0), 1) == 1.1
    # What is left, at rest, floats as any block of its thickness does.
    for b, e in ((MOUNTAIN, 1000.0), (m.ICEBERG, 10.0), (MOUNTAIN, -1000.0)):
        after = replace(b, height_m=b.height_m - m.top_lower_m(b, e))
        assert m.whole_m(after) == pytest.approx(m.whole_m(b) - e)
        assert m.root_m(b) - m.root_m(after) == pytest.approx(m.lift_m(b, e))
    # The whole block has to go before nothing stands out.
    assert m.top_lower_m(MOUNTAIN, m.whole_m(MOUNTAIN)) == pytest.approx(MOUNTAIN.height_m)


def test_the_mantle_takes_thousands_of_years_and_erosion_far_longer() -> None:
    alps = m.relax_years(m.ALPS_VISCOSITY, m.ALPS_WIDTH_KM, m.MANTLE)
    assert round(alps, -2) == 8500 and round(alps) == 8457
    # A kilometre at half a millimetre a year: two million years, over 200 times as long.
    assert 1000 / 0.0005 == 2_000_000 and 2_000_000 / alps > 200
    assert m.relax_years(1e21, 1000.0, 3300.0) == pytest.approx(12_300, rel=1e-3)
    assert round(4 * math.pi * 1e21 / (3300 * 10 * 1e6) / m.YEAR_S) == 12_067, "with the source's g = 10"
    assert m.relax_years(5e20, 4000.0, 3300.0) == pytest.approx(m.relax_years(5e20, 2000.0, 3300.0) / 2)


def test_scandinavia_comes_up_after_the_ice() -> None:
    f = m.sheet_figures(SHEET, m.TODAY_YEARS)
    assert round(f.dent_m) == 834 and round(f.relax_years) == 3075
    assert round(f.risen_m) == 801 and round(f.left_m) == 32 and round(f.rate_mm_a, 1) == 10.5
    rates = [m.sheet_figures(replace(SHEET, viscosity=v), m.TODAY_YEARS).rate_mm_a for v in (3e20, 1e21)]
    assert [round(r) for r in rates] == [2, 27]
    # The rate is what the height left does in a year.
    later = m.sheet_figures(SHEET, m.TODAY_YEARS + 1)
    assert 1000 * (f.left_m - later.left_m) == pytest.approx(f.rate_mm_a, rel=1e-3)
    at_once = m.sheet_figures(SHEET, 0.0)
    assert at_once.risen_m == 0 and at_once.left_m == at_once.dent_m
    assert m.sheet_figures(replace(SHEET, ice_m=0.0), 0.0).rate_mm_a == 0


def test_the_way_to_rest_runs_down_like_e_to_the_minus_time() -> None:
    steps = 20_000
    w = 833.0
    for _ in range(steps):
        w -= w * (2.0 / steps)
    assert m.on_the_way(833.0, 0.0, 2.0) == pytest.approx(w, rel=1e-3)
    assert round(100 * m.on_the_way(1.0, 0.0, 1.0)) == 37, "the share left after one tau"
    assert m.on_the_way(5.0, 1.0, 0.0) == 5 and m.on_the_way(1.0, 0.0, m.RESTED) < 0.0025


def test_pratts_mountain_is_of_lighter_rock() -> None:
    assert round(m.CRUST * 30 / (30 + 2.5), -1) == 2540


@pytest.mark.parametrize(
    ("ask", "said"),
    [
        (lambda: m.Block(-1.0), "0 to 10000 m high"),
        (lambda: m.Block(math.nan), "0 to 10000 m high"),
        (lambda: m.Block(50.0, 1000.0, 1025.0), "50 more"),
        (lambda: m.Block(50.0, 200.0, 1025.0), "300 kg/m³ or more"),
        (lambda: m.Sheet(ice_m=5001.0), "0 to 5000 m thick"),
        (lambda: m.Sheet(width_km=99.0), "100 to 5000 km wide"),
        (lambda: m.Sheet(viscosity=1e18), "1e19 to 1e22"),
        (lambda: m.lift_m(MOUNTAIN, math.inf), "at most 100000 m"),
        (lambda: m.top_lower_m(MOUNTAIN, 1e6), "at most 100000 m"),
        (lambda: m.on_the_way(1.0, 0.0, -0.1), "0 or more"),
        (lambda: m.sheet_figures(SHEET, -1.0), "0 or more"),
    ],
)
def test_it_refuses_what_cannot_float(ask: object, said: str) -> None:
    with pytest.raises(ValueError, match=said):
        ask()  # type: ignore[operator]
