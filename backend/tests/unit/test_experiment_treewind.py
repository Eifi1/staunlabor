"""The tree in the wind: the engine, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import treewind as checks
from staunlabor.domain.experiments import tree_in_wind as engine

PAGE = engine.Tree()
SPRUCE = replace(PAGE, species="spruce")


def _kmh(ms: float) -> float:
    return 3.6 * ms


def test_the_stiff_pine_goes_down_at_85_and_the_yielding_one_at_120() -> None:
    f = engine.figures(PAGE)
    assert _kmh(f.stiff_stands_ms) == pytest.approx(85.2, abs=0.05)
    assert _kmh(f.stands_ms) == pytest.approx(120.1, abs=0.05)
    assert not f.snaps
    # "about 40 % more wind", and never more than that for this pine.
    assert f.stands_ms / f.stiff_stands_ms == pytest.approx(1.41, abs=0.005)
    assert (25 / engine.FOLDS_MS[0]) ** (0.75 / 2) == pytest.approx(1.41, abs=0.005)


def test_the_spruce_yields_less_and_goes_down_earlier() -> None:
    f = engine.figures(SPRUCE)
    assert _kmh(f.stiff_stands_ms) == pytest.approx(68.4, abs=0.05)
    assert _kmh(f.stands_ms) == pytest.approx(85.2, abs=0.05)
    assert (25 / engine.FOLDS_MS[0]) ** -0.51 == pytest.approx(0.63, abs=0.005)


def test_the_spruce_wears_the_sitka_spruce_s_drag() -> None:
    quote = checks._DRAG.quote
    assert "C = 2.35 and n = 0.51 for Sitka spruce" in quote
    assert engine.SPECIES["spruce"].drag == (2.35, 0.51)


def test_at_90_km_h_the_folded_crown_carries_half_the_stiff_one_s_load() -> None:
    f = engine.figures(replace(PAGE, wind_ms=25.0))
    assert f.load_nm / f.stiff_load_nm == pytest.approx(0.50, abs=0.005)
    # "as hard as the weight of a good 210 kg" pushes on it, and 420 on the stiff one.
    assert f.push_n / 9.80665 == pytest.approx(212, abs=0.5)
    assert f.push_n * f.stiff_drag / f.drag / 9.80665 == pytest.approx(422, abs=0.5)
    # Between the two limits: the stiff one lies, the yielding one stands.
    assert f.stiff_load_nm > f.uproot_nm > f.load_nm


def test_twice_the_wind_is_four_times_the_load_when_stiff_and_well_over_twice_when_folding() -> None:
    assert engine.load(PAGE, 24.0, True) / engine.load(PAGE, 12.0, True) == pytest.approx(4.0)
    assert engine.load(PAGE, 24.0, False) / engine.load(PAGE, 12.0, False) == pytest.approx(2.4, abs=0.05)
    # Above 25 m/s the crown folds no further in this model: four times again.
    assert engine.load(PAGE, 50.0, False) / engine.load(PAGE, 25.0, False) == pytest.approx(4.0)


def test_below_36_km_h_both_crowns_carry_the_same() -> None:
    for wind in (0.0, 4.0, 10.0):
        assert engine.load(PAGE, wind, False) == engine.load(PAGE, wind, True)


@pytest.mark.parametrize(("species", "between"), [("pine", (24.0, 26.0)), ("spruce", (28.0, 29.0))])
def test_a_thin_tree_of_25_m_snaps_and_a_thick_one_is_uprooted(species: str, between: tuple[float, float]) -> None:
    thin, thick = (engine.figures(replace(PAGE, species=species, diameter_cm=d)) for d in between)
    assert thin.snaps and not thick.snaps


def test_deep_roots_let_the_pine_stand_nine_km_h_more() -> None:
    deep = engine.figures(replace(PAGE, roots="deep"))
    assert _kmh(deep.stands_ms) == pytest.approx(129.5, abs=0.05)
    assert deep.uproot_nm / engine.figures(PAGE).uproot_nm == pytest.approx(1.16, abs=0.005)
    assert deep.snap_nm == engine.figures(PAGE).snap_nm


def test_35_m_on_15_cm_falls_in_a_light_wind() -> None:
    falls = [engine.figures(engine.Tree(s, "shallow", 35.0, 15.0)) for s in ("pine", "spruce")]
    assert all(f.snaps for f in falls)
    assert _kmh(falls[1].stands_ms) == pytest.approx(23, abs=0.05)
    assert falls[1].stands_ms == falls[1].stiff_stands_ms
    assert _kmh(falls[0].stands_ms) < 36


def test_the_tree_of_the_start_in_the_text_s_figures() -> None:
    f = engine.figures(PAGE)
    assert (f.width_m, f.depth_m) == (pytest.approx(4.3, abs=0.05), pytest.approx(9.2, abs=0.05))
    assert f.area_m2 == pytest.approx(20, abs=0.5)
    assert f.lever_m == pytest.approx(20, abs=0.5)
    assert f.stem_kg == pytest.approx(612, abs=0.5)
    assert f.uproot_nm / 1000 == pytest.approx(86, abs=0.5)
    assert f.snap_nm / 1000 == pytest.approx(111, abs=0.5)
    assert engine.WEIGHT == 1.136


@pytest.mark.parametrize("species", ["pine", "spruce"])
@pytest.mark.parametrize("roots", ["shallow", "deep"])
def test_the_wind_a_tree_stands_loads_it_to_its_limit(species: str, roots: str) -> None:
    for height in (10.0, 17.0, 25.0, 35.0):
        for diameter in (15.0, 22.0, 30.0, 44.0, 60.0):
            tree = engine.Tree(species, roots, height, diameter)
            f = engine.figures(tree)
            assert f.limit_nm == min(f.snap_nm, f.uproot_nm)
            assert engine.load(tree, f.stands_ms, False) == pytest.approx(f.limit_nm)
            assert engine.load(tree, f.stiff_stands_ms, True) == pytest.approx(f.limit_nm)
            assert f.stiff_stands_ms <= f.stands_ms


def test_the_limits_of_the_storm_klaus_enclose_the_page_s_pine() -> None:
    # Virot and others (2016): no damage below 20 m/s, most trees broken above 42 m/s, gusts of a second.
    assert (_kmh(20), _kmh(42)) == (pytest.approx(72), pytest.approx(151, abs=0.5))
    assert 20 < engine.figures(PAGE).stands_ms < 42


def test_the_crowns_in_the_tunnel_showed_36_to_54_per_cent_less_area_at_72_km_h() -> None:
    quote = checks.CASES[0].sources[2].quote
    assert "At 20 m/s" in quote
    assert all(f"{lost}%" in quote for lost in (54, 39, 36))


def test_the_foot_is_thicker_so_that_the_stress_is_even() -> None:
    f = engine.figures(PAGE)
    foot = (f.snap_nm * 32 / math.pi / (0.85 * 46e6)) ** (1 / 3)
    assert foot == pytest.approx(0.3067, abs=5e-5)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_a_check_holds(case: checks.Case) -> None:
    expected, measured = case.expected(), case.measured()
    assert abs(measured - expected) <= case.tolerance * abs(expected)
    engine.Tree(**case.setting)  # type: ignore[arg-type]


@pytest.mark.parametrize(
    "change",
    [
        {"species": "oak"},
        {"roots": "none"},
        {"height_m": 9.0},
        {"diameter_cm": 61.0},
        {"wind_ms": 51.0},
        {"wind_ms": math.nan},
    ],
)
def test_it_refuses_what_it_cannot_know(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)  # type: ignore[arg-type]
