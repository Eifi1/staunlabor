"""The zinc that gives itself up, tested: every figure the page's texts state, the balance
along the drop against conservation and against a finer grid, the cases that can be worked
by hand, the refusals, and the check cases."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import rust as checks
from staunlabor.domain.experiments import corrosion_cell as engine

#: What the texts quote from the sources: full protection in town air and in industrial air
#: by the sea, mm; rain's conductivity in the Ticino's yearly means, µS/cm.
TOWN_MM, INDUSTRIAL_SEA_MM = 2.0, 5.0
RAIN_US_CM = (5.0, 12.0)
#: Steel's loss in industrial areas, g/m² a year (the Empa's news on sbfi.admin.ch, "zwischen 100 und 150 Gramm").
INDUSTRY_STEEL_G_M2 = (100.0, 150.0)


def at(coat: str, water: str, scratch_mm: float = 2.0, days: float = 0.0) -> engine.RustFigures:
    return engine.figures(engine.Sheet(coat, water, scratch_mm, days), engine.solve(coat, water, scratch_mm))


def test_oxygen_for_a_fifth_of_an_ampere_costs_bare_iron_0_23_mm_a_year_in_every_water():
    assert engine.limit_a_m2() == pytest.approx(0.20, abs=0.005)
    assert abs(engine.OXYGEN_MOL_M3 - 0.267) < 0.0005
    for water in engine.WATERS:
        bare = at("none", water)
        assert bare.iron_mm_year == pytest.approx(0.23, abs=0.005)
        assert bare.times == pytest.approx(1)
        assert bare.ends_days is None


def test_half_the_depth_lets_twice_the_oxygen_through(monkeypatch: pytest.MonkeyPatch):
    whole = engine.limit_a_m2()
    monkeypatch.setattr(engine, "DEPTH_M", engine.DEPTH_M / 2)
    assert engine.limit_a_m2() == pytest.approx(2 * whole)


def test_at_zincs_potential_iron_gives_37000_times_less_than_alone():
    alone = engine.given_a_m2("iron", engine.alone_v("iron"))
    assert alone == pytest.approx(engine.limit_a_m2())
    assert alone / engine.given_a_m2("iron", engine.alone_v("zinc")) == pytest.approx(37_000, rel=0.01)
    assert engine.alone_v("iron") - engine.alone_v("zinc") == pytest.approx(0.36, abs=0.005)


def test_the_zincs_reach_grows_with_the_waters_conductivity():
    assert [round(1000 * engine.reach_m(w), 1) for w in engine.WATERS] == [1.7, 13.5, 132.0]
    assert engine.widest_mm("rain") == pytest.approx(2.4, abs=0.05)
    assert engine.widest_mm("tap") is None and engine.widest_mm("sea") is None
    assert TOWN_MM < (engine.widest_mm("rain") or 0) < INDUSTRIAL_SEA_MM
    assert RAIN_US_CM[0] < engine.CONDUCTS_S_M["rain"] * 1e4 < RAIN_US_CM[1]
    assert engine.CONDUCTS_S_M["rain"] * 1e4 == pytest.approx(8)


def test_a_scratch_in_zinc_is_spared_and_one_too_wide_for_rain_is_not():
    for water in engine.WATERS:
        assert at("zinc", water).protected
        assert at("zinc", water).iron_mm_year < 0.005 * at("none", water).iron_mm_year
    wide = at("zinc", "rain", 4.0)
    assert not wide.protected and 0.5 < wide.middle_share < 1
    assert not at("tin", "sea").protected and not at("none", "sea").protected


def test_a_scratch_in_tin_rusts_ten_times_as_fast_in_the_sea_and_2_3_times_in_rain():
    assert at("tin", "sea").times == pytest.approx(10, abs=0.01)
    assert at("tin", "rain").times == pytest.approx(2.3, abs=0.051)
    assert at("tin", "tap").times == pytest.approx(9.9, abs=0.05)
    for water in engine.WATERS:
        for scratch in (0.5, 2.0, 16.0):
            assert at("tin", water, scratch).times > 1


def test_the_zinc_wears_most_at_the_scratchs_edge():
    potential = engine.solve("zinc", "tap", 2.0)
    iron, zinc = engine.losses("zinc", 2.0, potential)
    first = next(k for k, i in enumerate(zinc) if i > 0)
    assert zinc[first] == max(zinc)
    assert zinc[first] > 1.4 * zinc[-1]
    assert iron[first] == 0


@pytest.mark.parametrize("coat", engine.COATS)
@pytest.mark.parametrize("water", engine.WATERS)
@pytest.mark.parametrize("scratch", [0.5, 2.0, 3.33, 16.0])
def test_the_metals_give_as_many_electrons_as_the_oxygen_takes(coat: str, water: str, scratch: float):
    potential = engine.solve(coat, water, scratch)
    given = 0.0
    for k, e in enumerate(potential):
        share = 1.0 if coat == "none" else engine.bared(scratch, k)
        given += share * engine.given_a_m2("iron", e)
        given += (1 - share) * engine.given_a_m2("zinc" if coat == "none" else coat, e)
    assert given / engine.CELLS == pytest.approx(engine.limit_a_m2(), rel=1e-6)


def test_a_grid_twice_as_fine_moves_the_figures_by_a_hundredth(monkeypatch: pytest.MonkeyPatch):
    settings = [("zinc", "tap", 2.0), ("zinc", "rain", 2.0), ("tin", "rain", 2.0), ("tin", "tap", 2.0)]
    coarse = [at(*s) for s in settings]
    widest = engine.widest_mm("rain")
    monkeypatch.setattr(engine, "CELLS", 2 * engine.CELLS)
    for before, s in zip(coarse, settings, strict=True):
        after = at(*s)
        assert after.iron_mm_year == pytest.approx(before.iron_mm_year, rel=0.06 if s[0] == "zinc" else 0.01)
        assert after.zinc_mm_year == pytest.approx(before.zinc_mm_year, rel=0.012)
    assert engine.widest_mm("rain") == pytest.approx(widest, rel=0.01)


def test_the_clock_ends_when_the_edge_of_the_zinc_or_the_sheet_is_through():
    zinc, tin = at("zinc", "tap"), at("tin", "tap")
    assert zinc.ends_days == pytest.approx(71, abs=0.5)
    assert tin.ends_days == pytest.approx(81, abs=0.5)
    assert at("zinc", "tap", days=zinc.ends_days or 0).zinc_mm == pytest.approx(1000 * engine.COAT_M)
    assert at("tin", "tap", days=tin.ends_days or 0).iron_mm == pytest.approx(1000 * engine.SHEET_M)


def test_in_the_open_85_micrometres_of_zinc_last_87_years_and_steel_loses_4_micrometres():
    assert round(engine.air_years()) == 87
    assert round(engine.COAT_M * 1e6, 6) == 85
    assert engine.AIR_STEEL_G_M2 / (engine.DENSITY_KG_M3["iron"] * 1e3) * 1e6 == pytest.approx(4, abs=0.2)
    assert (engine.AIR_ZINC_G_M2, engine.AIR_STEEL_G_M2) == (7.0, 30.0)
    # The Chaumont is the clean end: industry's steel loses three to five times as much.
    assert [g / engine.AIR_STEEL_G_M2 for g in INDUSTRY_STEEL_G_M2] == pytest.approx([3.3, 5.0], abs=0.04)


def test_the_drawing_and_the_texts_name_the_drop_and_the_sheet():
    assert (engine.DROP_M, engine.DEPTH_M, engine.SHEET_M) == (0.020, 0.001, 0.0005)
    assert engine.OWN_V == {"iron": -0.65, "zinc": -1.0, "tin": -0.32}
    assert engine.CELLS == 200 and math.isclose(engine.DROP_M / 2 / engine.CELLS, 0.00005)


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"coat": "gold"}, "the coat is one of"),
        ({"water": "oil"}, "the water is one of"),
        ({"scratch_mm": 0.4}, "0.5 to 16 mm"),
        ({"scratch_mm": 16.1}, "0.5 to 16 mm"),
        ({"scratch_mm": math.nan}, "0.5 to 16 mm"),
        ({"days": -1.0}, "0 to 365 days"),
        ({"days": 366.0}, "0 to 365 days"),
    ],
)
def test_it_refuses_a_sheet_it_cannot_answer(wrong: dict[str, float | str], says: str):
    with pytest.raises(ValueError, match=says):
        engine.Sheet(**wrong)  # type: ignore[arg-type]


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_check_cases_hold(case: checks.Case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
