"""The tower the wind has drawn: Eiffel's rule and its one curve, the real tower's panels, and every figure the page states."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.towershape import CASES
from staunlabor.domain.experiments.tower_shape import (
    DEPTHS_M,
    HALVES_M,
    HEIGHT_M,
    STRETCHES,
    Tower,
    figures,
    half_width,
    lean,
    mean_share,
    profile,
    wind_bow,
)

START = Tower()
#: What the page's button sets: the exponential, with the missing part above the top.
DRAWN = replace(START, bow=wind_bow(START), tip=True)
REAL = replace(START, shape="eiffel")
REAL_GROWING = replace(REAL, wind="growing")
LEVELS = (0.0, 57.0, 100.0, 200.0, 260.0)


def test_only_the_exponential_leaves_the_diagonals_nothing_at_every_level() -> None:
    for level in LEVELS:
        f = figures(replace(DRAWN, level_m=level))
        assert f.lean_share == pytest.approx(1, abs=1e-9)
        assert f.centre_m == pytest.approx(f.apex_m, rel=1e-9)
        # The page: the wind acts 114 m above every cut, and the upright part of the force in a leg is as great
        # at every level. Along the leaning leg it grows towards the foot, by a tenth.
        assert round(f.centre_m) == 114
        assert f.leg_n / 1e6 == pytest.approx(38.1, abs=0.05)
    along = figures(replace(DRAWN, level_m=0)).leg_n * math.hypot(1, lean(DRAWN, HEIGHT_M))
    assert along / 1e6 == pytest.approx(42.1, abs=0.05)
    assert mean_share(DRAWN) == pytest.approx(0, abs=1e-9)
    curves = {bow / 10: mean_share(replace(DRAWN, bow=bow / 10)) for bow in range(-20, 61)}
    assert min(curves, key=curves.__getitem__) == 2.4


def test_the_exponential_widens_alike_on_every_metre() -> None:
    assert round(wind_bow(START), 2) == 2.37
    gamma = wind_bow(START) / HEIGHT_M
    # The page: the width doubles every 79 m; at the foot the legs lean 10.7 times as much as at the top.
    assert round(math.log(2) / gamma) == 79
    assert half_width(DRAWN, 200) / half_width(DRAWN, 200 - math.log(2) / gamma) == pytest.approx(2)
    assert lean(DRAWN, HEIGHT_M) / lean(DRAWN, 0) == pytest.approx(10.7)


def test_the_moment_turned_on_its_side_is_the_exponential_tower() -> None:
    for level in profile(DRAWN):
        assert level.turned_m == pytest.approx(level.width_m, rel=1e-9)
        assert level.lean_share == pytest.approx(1, abs=1e-9)


def test_straight_legs_leave_the_diagonals_two_thirds() -> None:
    f = figures(START)
    assert (round(f.force_n / 1e6, 1), round(100 * f.lean_share)) == (29.4, 33)
    assert round(f.trellis_n / 1e6, 1) == 19.9
    assert (round(f.centre_m), round(f.apex_m or 0)) == (77, 238)
    assert round(100 * f.mean_share) == 68
    assert f.trellis_n == pytest.approx(f.force_n * (1 - f.lean_share))


def test_a_pointed_straight_tower_carries_a_third_and_a_mast_nothing() -> None:
    # A triangle's wind acts at a third of its height, its legs meet at its tip: a narrow top comes close to it.
    assert figures(replace(START, top_m=1.0, base_m=160.0, level_m=0)).lean_share == pytest.approx(1 / 3, abs=1e-4)
    assert figures(replace(REAL, level_m=260)).apex_m is None
    assert figures(replace(REAL, level_m=260)).lean_share == 0


def test_the_curve_alone_is_not_enough_without_the_missing_part() -> None:
    bare = replace(DRAWN, tip=False)
    assert round(100 * mean_share(bare)) == 38
    curves = {bow / 10: mean_share(replace(START, bow=bow / 10)) for bow in range(-20, 61)}
    best = min(curves, key=curves.__getitem__)
    assert (best, round(100 * curves[best])) == (3.8, 20)


def test_the_legs_lean_too_much_in_the_growing_wind() -> None:
    f = figures(replace(DRAWN, wind="growing"))
    assert round(100 * f.lean_share) == 115
    assert f.trellis_n < 0


def test_the_real_tower_follows_the_wind_below_and_not_above() -> None:
    assert len(DEPTHS_M) == len(HALVES_M) == 30
    assert all(a < b for a, b in pairwise(DEPTHS_M))
    assert round(HEIGHT_M) == 270
    assert (2 * HALVES_M[0], round(2 * HALVES_M[-1])) == (10, 107)
    assert round(100 * mean_share(REAL)) == 27
    assert round(100 * mean_share(REAL_GROWING)) == 23
    # The page: in the growing wind the legs' lean carries about 80 to 115 % over the lowest 109 m, wherever one cuts, a
    # fifth in the upper part.
    low = [100 * figures(replace(REAL_GROWING, level_m=half / 2)).lean_share for half in range(2 * 109 + 1)]
    assert (round(min(low)), round(max(low))) == (80, 115)
    assert 2 * HALVES_M[18] == pytest.approx(31.6, abs=0.05)
    assert HEIGHT_M - DEPTHS_M[18] == pytest.approx(109, abs=0.5)
    assert round(100 * figures(replace(REAL_GROWING, level_m=200)).lean_share) == 20


def test_the_real_tower_beside_the_turned_moment() -> None:
    # The page: 60 m up the tower is 56 m wide and the turned curve 50; 200 m up 16 and 4.
    for level, wide, turned in ((60.0, 56, 50), (200.0, 16, 4)):
        f = figures(replace(REAL, level_m=level))
        foot = figures(replace(REAL, level_m=0))
        assert round(f.width_m) == wide
        assert round(f.moment_nm / foot.moment_nm * foot.width_m) == turned


def test_the_real_towers_corners_are_met_and_the_panels_straight_between() -> None:
    for depth, half in zip(DEPTHS_M, HALVES_M, strict=True):
        assert half_width(REAL, depth) == pytest.approx(half, abs=1e-12)
    middle = (DEPTHS_M[4] + DEPTHS_M[5]) / 2
    assert half_width(REAL, middle) == pytest.approx((HALVES_M[4] + HALVES_M[5]) / 2)


@pytest.mark.parametrize("tower", [START, DRAWN, REAL, REAL_GROWING, replace(START, bow=6.0, wind="growing")])
def test_the_figures_at_a_cut_agree_with_the_whole_profile(tower: Tower) -> None:
    levels = profile(tower)
    assert levels[0].level_m == HEIGHT_M
    assert levels[-1].level_m == 0
    assert levels[-1].turned_m == pytest.approx(levels[-1].width_m)
    foot = figures(replace(tower, level_m=0))
    # At the middles: at a corner the real tower's lean is the upper panel's, and rounding may pick the lower.
    for level in levels[9::8]:
        f = figures(replace(tower, level_m=level.level_m))
        assert f.lean_share == pytest.approx(level.lean_share, rel=1e-6)
        assert f.width_m == pytest.approx(level.width_m)
        assert f.moment_nm / foot.moment_nm * foot.width_m == pytest.approx(level.turned_m, rel=1e-6)
    assert len(profile(START)) == 2 * STRETCHES + 1


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"shape": "mast"}, "one's own or Eiffel's"),
        ({"wind": "none"}, "even or growing"),
        ({"top_m": 0.5}, "1 to 30 m"),
        ({"base_m": 161.0}, "40 to 160 m"),
        ({"bow": math.nan}, "-2 to 6"),
        ({"level_m": 261.0}, "0 to 260 m"),
    ],
)
def test_it_refuses_what_is_no_tower_here(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Tower(**change)  # type: ignore[arg-type]


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_every_check_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
    assert case.derived == (case.key in {"straight", "growing"})


def test_the_checks_values_are_the_pages() -> None:
    values = {case.key: case.expected() for case in CASES}
    assert values["scale"] / 1e9 == pytest.approx(4.078, abs=0.0005)
    assert values["meeting"] == pytest.approx(113.8, abs=0.05)
    assert values["panels"] == pytest.approx(106.92, abs=0.005)
    assert values["straight"] == pytest.approx(0.328, abs=0.0005)
    fit = next(case for case in CASES if case.key == "fit")
    assert round(100 * fit.expected(), 2) == 0.89
    assert round(100 * (1 - fit.measured() / fit.expected()), 1) == 1.5
    foot = figures(replace(START, level_m=0))
    assert (round(foot.centre_m, 1), round(foot.apex_m or 0, 1)) == (97.6, 297.6)
    assert values["growing"] / 1e6 == pytest.approx(42.2, abs=0.05)


def test_ten_panels_near_the_top_have_one_inclination() -> None:
    leans = [round(lean(REAL, (a + b) / 2), 3) for a, b in pairwise(DEPTHS_M)]
    assert leans[1:11] == [0.049] * 10
    assert leans[0] == 0
    assert leans[11] > 0.049
