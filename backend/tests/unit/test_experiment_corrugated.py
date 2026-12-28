"""A sheet of paper carries a book: every figure the page's prose states, the folds' stiffness against a cut into thin strips, the three ways
a sheet gives way, and what the engine refuses."""

from __future__ import annotations

import math
from dataclasses import replace
from statistics import mean

import pytest

from staunlabor.domain.experiments import folded_paper as engine

PAGE = engine.Setup()
FLAT = replace(PAGE, angle_deg=0.0, load_g=0.0)
#: The five packaging papers' compressive strengths, MPa (Pełczyński and others 2023, table 1).
PACKAGING = (21.8, 18.1, 20.4, 16.2, 22.0)
#: The C flute (Wikipedia, "Corrugated fiberboard"): its height, mm, and its waves on a metre.
C_FLUTE = (4.0, 128)


def carries(walls: int) -> float:
    return engine.figures(replace(PAGE, walls=walls)).carries_g


def test_the_sheet_at_the_start_holds_500_g_and_carries_115_times_its_weight():
    f = engine.figures(PAGE)
    assert f"{f.thick_mm:.2f} {f.wall_mm:.1f} {f.height_mm:.1f}" == "0.10 10.5 9.1"
    assert f"{f.sheet_g:.1f} {f.carries_g:.0f} {f.times:.0f}" == "5.0 575 115"
    assert f.holds and f.limit == "buckle"
    assert f"{f.own_sag_mm + f.load_sag_mm:.1f}" == "0.8"


def test_folding_makes_it_about_7600_times_as_stiff_with_the_same_paper():
    folded, flat = engine.figures(PAGE), engine.figures(FLAT)
    assert f"{flat.inertia_mm4:.3f} {folded.inertia_mm4:.0f}" == "0.020 151"
    assert round(folded.stiffer, -2) == 7600
    assert folded.stiffer == pytest.approx(folded.inertia_mm4 / flat.inertia_mm4)
    assert folded.sheet_g == flat.sheet_g


def test_flat_the_sheet_sags_through_under_its_own_weight():
    f = engine.figures(FLAT)
    assert f"{f.own_sag_mm:.0f}" == "26" and f.own_sag_mm > PAGE.span_mm / 10
    assert f.carries_g == 0 and not f.holds and f.stress_mpa is None and f.buckle_g is None


def test_folds_twice_as_high_are_four_times_as_stiff():
    # The same slope with half as many walls.
    low, high = (engine.figures(replace(PAGE, walls=walls)) for walls in (40, 20))
    assert high.height_mm == pytest.approx(2 * low.height_mm)
    assert high.inertia_mm4 / low.inertia_mm4 == pytest.approx(4, rel=1e-3)


@pytest.mark.parametrize("angle", [0.0, 7.0, 60.0, 80.0])
def test_the_second_moment_is_that_of_a_wall_cut_into_small_squares(angle: float):
    f = engine.figures(replace(PAGE, angle_deg=angle))
    lean, many = math.radians(angle), 400
    along = [f.wall_mm * ((k + 0.5) / many - 0.5) * math.sin(lean) for k in range(many)]
    across = [f.thick_mm * ((k + 0.5) / 40 - 0.5) * math.cos(lean) for k in range(40)]
    strip = f.wall_mm * f.thick_mm / many / 40
    total = PAGE.walls * strip * sum((a + b) ** 2 for a in along for b in across)
    assert total == pytest.approx(f.inertia_mm4, rel=1e-3)


def test_the_wall_buckles_at_8_5_mpa_and_paper_stands_about_20():
    f = engine.figures(PAGE)
    assert f"{f.buckle_mpa:.1f}" == "8.5"
    assert pytest.approx(mean(PACKAGING)) == engine.CRUSH_PA / 1e6 and round(engine.CRUSH_PA / 1e6, -1) == 20
    assert (min(PACKAGING), max(PACKAGING)) == (16.2, 22.0)
    assert engine.buckling_pa(1e-4, 0.02) == pytest.approx(engine.buckling_pa(1e-4, 0.01) / 4)
    assert f"{engine.POISSON[0] * engine.POISSON[1]:.3f}" == "0.049"


def test_thirty_walls_carry_the_most_and_few_deep_or_many_fine_ones_less():
    assert engine.best_walls(PAGE) == 30
    best = engine.figures(replace(PAGE, walls=30))
    assert f"{best.wall_mm:.0f} {best.carries_g:.0f} {best.times:.0f}" == "7 863 173"
    assert best.limit == "buckle" and f"{best.crush_g:.0f}" == "882"
    more = engine.figures(replace(PAGE, walls=31))
    assert more.limit == "crush" and f"{more.buckle_g:.0f} {more.crush_g:.0f}" == "892 853"
    assert f"{carries(6):.0f} {carries(80):.0f}" == "171 325"
    assert engine.figures(replace(PAGE, walls=6)).limit == "buckle"
    assert engine.figures(replace(PAGE, walls=80)).limit == "crush"


@pytest.mark.parametrize(("strength", "walls"), [(min(PACKAGING), 28), (max(PACKAGING), 32)])
def test_with_the_weakest_or_strongest_packaging_paper_the_best_number_moves_by_two(
    strength: float, walls: int, monkeypatch: pytest.MonkeyPatch
):
    monkeypatch.setattr(engine, "CRUSH_PA", strength * 1e6)
    assert engine.best_walls(PAGE) == walls


def test_the_best_wall_is_6_9_mm_and_grows_with_the_papers_thickness():
    f = engine.figures(PAGE)
    assert f"{f.best_wall_mm:.1f}" == "6.9"
    assert engine.buckling_pa(f.thick_mm, f.best_wall_mm) == pytest.approx(engine.CRUSH_PA)
    assert engine.figures(replace(PAGE, grammage=160.0)).best_wall_mm == pytest.approx(2 * f.best_wall_mm)


def test_corrugated_boards_c_flute_as_a_zigzag_has_walls_of_5_6_mm():
    high, waves = C_FLUTE
    assert f"{math.hypot(1000 / waves / 2, high):.1f}" == "5.6"


@pytest.mark.parametrize("walls", [6, 20, 30, 40, 80])
@pytest.mark.parametrize("angle", [0.0, 2.0, 60.0])
@pytest.mark.parametrize("span", [100.0, 200.0, 280.0])
def test_a_sheet_holds_just_under_what_it_carries_and_gives_way_just_over(walls: int, angle: float, span: float):
    setup = engine.Setup(walls=walls, angle_deg=angle, span_mm=span, load_g=0.0)
    f = engine.figures(setup)
    if f.carries_g == 0:
        assert not f.holds
        return
    assert engine.figures(replace(setup, load_g=min(2000.0, f.carries_g * 0.999))).holds
    if f.carries_g * 1.001 <= 2000:
        over = engine.figures(replace(setup, load_g=f.carries_g * 1.001))
        assert not over.holds and over.limit == f.limit


def test_at_the_limit_the_stress_is_the_one_that_ends_it():
    crushed = engine.figures(replace(PAGE, walls=80, load_g=carries(80)))
    assert crushed.stress_mpa == pytest.approx(engine.CRUSH_PA / 1e6)
    buckled = engine.figures(replace(PAGE, load_g=carries(20)))
    # The buckling stress stands in the middle of the paper, the one shown at its outer face, half a thickness higher.
    assert buckled.stress_mpa == pytest.approx(buckled.buckle_mpa, rel=0.01)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"walls": 5}, "6 to 80 whole"),
        ({"walls": 81}, "6 to 80 whole"),
        ({"angle_deg": 81.0}, "0 to 80 degrees"),
        ({"angle_deg": math.nan}, "0 to 80 degrees"),
        ({"span_mm": 99.0}, "100 to 280 mm"),
        ({"load_g": 2001.0}, "0 to 2000 g"),
        ({"grammage": 59.0}, "60 to 160 g"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)
