"""The wall against the slope's engine against the physics its page states.

Every figure in the page's prose is asserted here (CLAUDE.md: the prose states only what a test asserts), and the closed forms are held
to pressures summed strip by strip.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import retaining_wall as wall
from staunlabor.domain.experiments import retainingwall_figures

PAGE = wall.Setup()
FIGURES = retainingwall_figures(PAGE)

#: Koerner and Koerner 2018, abstract (10.1016/j.geotexmem.2018.07.013): failed walls of soil held by plastic, those that water felled,
#: those wrongly designed or built.
FAILED, BY_WATER, BY_PEOPLE = 320, 201, 317


def _summed(setup: wall.Setup, level: float, strips: int = 4000) -> tuple[float, float]:
    """The push, kN, and what it turns the wall with about its foot, kN·m, strip by strip."""
    share = math.tan(math.radians(45 - setup.friction_deg / 2)) ** 2
    push = turn = 0.0
    for top, bottom in ((0.0, setup.height_m - level), (setup.height_m - level, setup.height_m)):
        step = (bottom - top) / strips
        for i in range(strips):
            depth = top + (i + 0.5) * step
            under = max(0.0, depth - (setup.height_m - level))
            grains = setup.density * (depth - under) + (setup.density + 0.2 - 1) * under
            here = 9.81 * (share * grains + under) * step
            push += here
            turn += here * (setup.height_m - depth)
    return push, turn


def test_water_more_than_doubles_the_push() -> None:
    full = wall.moment(PAGE, 2.0)
    assert pytest.approx(1 / 3, rel=1e-12) == FIGURES.share
    assert f"{FIGURES.dry_kn:.1f}" == "11.8" and f"{FIGURES.full_kn:.1f}" == "26.2"
    assert f"{full.soil_kn:.1f}" == "6.5" and f"{full.water_kn:.1f}" == "19.6"
    assert f"{FIGURES.ratio:.2f}" == "2.22" and FIGURES.ratio > 2
    assert f"{100 * (FIGURES.heavier - 1):.0f}" == "11"


def test_in_loose_sand_water_always_more_than_doubles_the_push_in_other_soils_1_8_to_3_5_times() -> None:
    def ratios(angles: tuple[float, ...], densities: tuple[float, ...]) -> list[float]:
        return [
            retainingwall_figures(replace(PAGE, friction_deg=a, density=d)).ratio for a in angles for d in densities
        ]

    # Loose sand by the slider's hint, 30 to 35 degrees.
    assert min(ratios((30.0, 32.5, 35.0), (1.5, 1.8, 2.1))) > 2
    every = ratios((25.0, 28.0, 30.0, 35.0, 40.0), (1.5, 1.8, 2.1))
    assert (f"{min(every):.1f}", f"{max(every):.1f}") == ("1.8", "3.5")
    # The height does not matter.
    assert retainingwall_figures(replace(PAGE, height_m=4.0)).ratio == pytest.approx(FIGURES.ratio, rel=1e-12)


def test_a_larger_angle_of_friction_pushes_less() -> None:
    assert f"{retainingwall_figures(replace(PAGE, friction_deg=40.0)).share:.2f}" == "0.22"


def test_the_push_grows_with_the_square_of_the_height() -> None:
    assert retainingwall_figures(replace(PAGE, height_m=4.0)).dry_kn == pytest.approx(4 * FIGURES.dry_kn, rel=1e-12)


def test_the_wall_holds_without_water_and_slides_when_it_stands_half_way_up() -> None:
    dry = wall.moment(PAGE, 0.0)
    assert f"{dry.slide:.2f}" == "1.54" and dry.tip > dry.slide
    assert FIGURES.critical_m is not None and f"{FIGURES.critical_m:.2f}" == "1.01"
    there = wall.moment(PAGE, FIGURES.critical_m)
    assert there.slide == pytest.approx(1, abs=1e-12) and there.tip > 1.6
    # It would tip as well, later.
    assert wall.moment(PAGE, 2.0).tip < 1


def test_a_narrow_wall_on_rough_ground_tips_first() -> None:
    narrow = replace(PAGE, foot_m=0.7, grip=0.7)
    critical = retainingwall_figures(narrow).critical_m
    assert critical is not None and f"{critical:.2f}" == "1.03"
    there = wall.moment(narrow, critical)
    assert there.tip == pytest.approx(1, abs=1e-12) and there.slide > 1
    assert f"{wall.moment(narrow, 0.0).tip:.2f}" == "1.38"


def test_holes_save_more_than_a_metre_and_a_half_of_foot() -> None:
    assert FIGURES.foot_full_m is not None and f"{FIGURES.foot_full_m:.2f}" == "2.78"
    assert FIGURES.foot_full_m > PAGE.height_m
    assert FIGURES.foot_holes_m is not None and f"{FIGURES.foot_holes_m:.2f}" == "0.59"
    holed = wall.moment(PAGE, wall.HOLES_M)
    assert f"{holed.slide:.2f}" == "1.51" and holed.slide > 1.5
    # As wide as the slider sets it, it holds with water to the top; the page's button.
    wide = replace(PAGE, foot_m=2.78)
    assert retainingwall_figures(wide).critical_m is None and f"{wall.moment(wide, 2.0).slide:.2f}" == "1.00"


def test_the_lift_under_the_foot_and_the_imagined_liquid() -> None:
    assert f"{wall.moment(PAGE, 2.0).lift_kn:.1f}" == "9.8"
    assert f"{wall.WALL_DENSITY * wall.WATER_KN_M3 * 1.4:.1f}" == "33.0"
    assert f"{wall.WATER_KN_M3 * (1 - FIGURES.share * (1 - wall.SOAK)):.1f}" == "7.2"
    # A metre of water in pores that take 0.2 t of it a cubic metre.
    assert wall.SOAK * 1000 == 200


def test_the_collection_of_failed_walls() -> None:
    assert f"{100 * BY_WATER / FAILED:.0f}" == "63" and BY_PEOPLE / FAILED > 0.99


@pytest.mark.parametrize(
    "setup",
    [
        PAGE,
        wall.Setup(4.0, 3.0, 25.0, 2.1, 0.3),
        wall.Setup(1.0, 0.4, 40.0, 1.5, 0.7),
        wall.Setup(3.3, 0.7, 33.0, 1.7, 0.5),
    ],
)
@pytest.mark.parametrize("share", [0.0, 0.05, 0.5, 1.0])
def test_the_closed_forms_are_the_pressures_summed(setup: wall.Setup, share: float) -> None:
    level = share * setup.height_m
    now = wall.moment(setup, level)
    push, turn = _summed(setup, level)
    assert now.soil_kn + now.water_kn == pytest.approx(push, rel=1e-6)
    slab, wedge = 0.4 * setup.height_m, (setup.foot_m - 0.4) * setup.height_m / 2
    lift = 9.81 * level * setup.foot_m / 2
    assert now.lift_kn == pytest.approx(lift, rel=1e-12, abs=1e-12)
    weight = 2.4 * 9.81 * (slab + wedge)
    assert now.slide == pytest.approx(setup.grip * (weight - lift) / push, rel=1e-6)
    upright = 2.4 * 9.81 * (slab * (setup.foot_m - 0.2) + wedge * (setup.foot_m - 0.4) * 2 / 3)
    assert now.tip == pytest.approx(upright / (turn + lift * setup.foot_m * 2 / 3), rel=1e-6)


def test_more_water_never_helps_and_a_wider_foot_never_hurts() -> None:
    for foot in (0.4, 1.0, 3.0):
        run = [wall.moment(replace(PAGE, foot_m=foot), 0.1 * i) for i in range(21)]
        assert all(a.slide > b.slide and a.tip > b.tip for a, b in itertools.pairwise(run))
    for level in (0.0, 1.0, 2.0):
        wider = [wall.moment(replace(PAGE, foot_m=0.4 + 0.2 * i), level) for i in range(14)]
        assert all(b.slide > a.slide and b.tip > a.tip for a, b in itertools.pairwise(wider))


def test_walls_too_weak_or_strong_enough_from_the_start() -> None:
    light = replace(PAGE, grip=0.3)
    assert retainingwall_figures(light).critical_m == 0.0
    assert wall.moment(light, 0.0).slide < wall.moment(light, 0.0).tip
    slim = replace(PAGE, foot_m=0.5, grip=0.7)
    assert retainingwall_figures(slim).critical_m == 0.0
    assert wall.moment(slim, 0.0).tip < wall.moment(slim, 0.0).slide
    low = retainingwall_figures(wall.Setup(1.0, 3.0, 40.0, 1.5, 0.7))
    assert low.critical_m is None and low.foot_holes_m == wall.CREST_M
    # In water to the top a foot on ground as smooth as this still ends somewhere below 20 m.
    worst = retainingwall_figures(wall.Setup(4.0, 0.4, 25.0, 2.1, 0.3))
    assert worst.foot_full_m is not None and 13 < worst.foot_full_m < 14


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"height_m": 4.1}, "1 to 4 m high"),
        ({"foot_m": 0.3}, "0.4 to 3 m wide"),
        ({"friction_deg": 41.0}, "angle of friction"),
        ({"density": math.nan}, "1.5 to 2.1"),
        ({"grip": 0.0}, "0.3 to 0.7"),
    ],
)
def test_the_engine_refuses_what_it_cannot_answer(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_the_water_stands_behind_the_wall() -> None:
    for level in (-0.1, 2.1, math.inf):
        with pytest.raises(ValueError, match="between the foot and the top"):
            wall.moment(PAGE, level)


def test_the_page_s_checks_hold() -> None:
    found = {r.key: r for r in results("retainingwall")}
    assert list(found) == ["share", "pressure", "double", "slides", "half", "tips"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['pressure'].measured:.1f}" == "35.9"
    assert [r.key for r in found.values() if r.derived] == ["double", "half", "tips"]
