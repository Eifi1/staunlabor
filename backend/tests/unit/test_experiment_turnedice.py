"""Which way up a block floats (`floating_block.py`): the shape of the hill, where a block rests, how it turns, and every figure the
page's text states."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import floating_block as e
from staunlabor.domain.experiments.constants import G

ICE, SEA_ICE = 0.917, 0.895
SHAPES = [(w, u) for w in (0.02, 0.05, 0.067, 0.10, 0.15) for u in (0.05, 0.2, 0.5, 0.8, 0.917, 0.95)]


def _by_strips(block: e.Block, tilt: float) -> tuple[float, float]:
    """The lift and how deep the middle lies, by brute force: small squares, the lowest share of them under water."""
    n = 300
    rows = []
    for i in range(n):
        for j in range(n):
            x, y = ((i + 0.5) / n - 0.5) * block.width_m, ((j + 0.5) / n - 0.5) * e.HEIGHT_M
            rows.append(-x * math.sin(tilt) + y * math.cos(tilt))
    rows.sort()
    wet = rows[: round(block.under * n * n)]
    return -sum(wet) / len(wet), wet[-1]


@pytest.mark.parametrize(("width", "under"), [(0.05, 0.917), (0.15, 0.3), (0.1, 0.5), (0.03, 0.95)])
@pytest.mark.parametrize("tilt", [0.0, 7.0, 40.0, 66.0, 90.0])
def test_the_middle_of_the_water_displaced_is_where_a_count_of_small_squares_puts_it(
    width: float, under: float, tilt: float
) -> None:
    block = e.Block(width, under)
    lift, line = _by_strips(block, math.radians(tilt))
    assert e.lift_m(block, math.radians(tilt)) == pytest.approx(lift, abs=2e-5)
    assert e.sunk_m(block, math.radians(tilt)) == pytest.approx(line, abs=4e-4)


@pytest.mark.parametrize(("width", "under"), SHAPES)
def test_the_arm_is_the_slope_of_the_hill_at_every_tilt(width: float, under: float) -> None:
    block, h = e.Block(width, under), 1e-6
    for deg in range(-200, 380, 7):
        tilt = math.radians(deg + 0.3)
        slope = (e.lift_m(block, tilt + h) - e.lift_m(block, tilt - h)) / (2 * h)
        assert e.arm_m(block, tilt) == pytest.approx(slope, abs=1e-7)


@pytest.mark.parametrize(("width", "under"), SHAPES)
def test_it_rests_in_hollows_of_the_hill(width: float, under: float) -> None:
    block = e.Block(width, under)
    shown = e.figures(block)
    assert shown.hollows_deg
    assert shown.rest_deg == shown.hollows_deg[0]
    for deg in shown.hollows_deg:
        here = e.lift_m(block, math.radians(deg))
        assert here < e.lift_m(block, math.radians(deg + 0.2))
        assert here < e.lift_m(block, math.radians(deg - 0.2))
    assert (shown.gm_m > 0) == (shown.rest_deg == 0)
    small = 1e-5
    assert e.arm_m(block, small) / small == pytest.approx(shown.gm_m, rel=1e-4)


def test_ice_needs_two_thirds_of_its_height_in_fresh_water_and_three_quarters_in_the_sea() -> None:
    assert 10 * e.critical_ratio(ICE) == pytest.approx(6.76, abs=0.005)
    assert 10 * e.critical_ratio(SEA_ICE) == pytest.approx(7.51, abs=0.005)
    assert pytest.approx(917 / 1000) == ICE
    assert abs(917 / 1025 - SEA_ICE) < 0.0005
    # Burton's 0.75 for ice in the sea, Wagner's 0.92 for an iceberg with snow in it.
    assert e.critical_ratio(SEA_ICE) == pytest.approx(0.75, abs=0.005)
    assert e.critical_ratio(850 / 1025) == pytest.approx(0.92, abs=0.005)


def test_a_block_7_cm_wide_stands_in_fresh_water_and_falls_in_the_sea() -> None:
    fresh, sea = e.figures(e.Block(0.07, ICE)), e.figures(e.Block(0.07, SEA_ICE))
    assert fresh.rest_deg == 0
    assert fresh.tip_deg == pytest.approx(21.5, abs=0.05)
    assert sea.rest_deg == 90
    assert sea.tip_deg is None


def test_the_page_starts_with_a_block_that_falls_by_itself() -> None:
    shown = e.figures(e.Block())
    assert e.Block() == e.Block(0.05, ICE)
    assert shown.rest_deg == 90
    assert 1000 * shown.upright_m == pytest.approx(4.15, abs=0.005)
    assert 1000 * shown.rest_m == pytest.approx(2.075, abs=0.001)
    # While its middle rises from 4.2 to 2.1 cm under the surface.
    assert 100 * e.sunk_m(e.Block(), 0) == pytest.approx(4.17, abs=0.005)
    assert 100 * shown.sunk_m == pytest.approx(2.085, abs=0.001)
    assert shown.turn_s == pytest.approx(2.2, abs=0.05)


def test_an_ice_cube_stands_on_any_face_and_goes_over_at_45_degrees() -> None:
    shown = e.figures(e.Block(0.10, ICE))
    assert shown.hollows_deg == (0.0, 90.0)
    assert shown.tip_deg == pytest.approx(45)


def test_a_block_9_cm_wide_stands_though_lying_would_be_lower() -> None:
    shown = e.figures(e.Block(0.09, ICE))
    assert shown.rest_deg == 0
    assert shown.tip_deg == pytest.approx(38.4, abs=0.05)
    assert e.lift_m(e.Block(0.09, ICE), math.pi / 2) < shown.upright_m


def test_just_too_narrow_it_leans_and_rests() -> None:
    shown = e.figures(e.Block(0.067, ICE))
    assert shown.rest_deg == pytest.approx(10.5, abs=0.05)
    assert shown.hollows_deg[1] == 90
    # Never by more than 14 degrees for ice in fresh water, as Burton's plastic blocks by 15 at most.
    narrow = [e.figures(e.Block(w / 100_000, ICE)).rest_deg for w in range(6640, 6758)]
    leaning = [deg for deg in narrow if deg < 90]
    assert 13.5 < max(leaning) < 14.5
    assert min(narrow[:10]) == 90


def test_so_close_to_the_limit_it_leans_very_slowly() -> None:
    at = (math.radians(1), 0.0)
    for _ in range(round(30 / e.STEP_S)):
        at = e.step(e.Block(0.067, ICE), *at)
    assert math.degrees(at[0]) == pytest.approx(7, abs=0.5)


def test_half_as_dense_as_water_a_square_beam_floats_with_a_corner_up() -> None:
    shown = e.figures(e.Block(0.10, 0.5))
    assert shown.hollows_deg == (pytest.approx(45),)
    # No flat side stands from 21 to 79 % under water.
    for under, flat in ((0.21, True), (0.22, False), (0.78, False), (0.79, True)):
        assert (0.0 in e.figures(e.Block(0.10, under)).hollows_deg) == flat
    # Its edge points straight up from 29 to 71 %; nearer the ends it floats at a slant.
    for percent in range(22, 79):
        hollows = e.figures(e.Block(0.10, percent / 100)).hollows_deg
        assert (hollows == (pytest.approx(45),)) == (29 <= percent <= 71), percent


@pytest.mark.parametrize("under", [ICE, SEA_ICE])
def test_ice_taller_than_wide_has_its_deepest_hollow_lying(under: float) -> None:
    for mm in range(20, 100):
        block = e.Block(mm / 1000, under)
        hollows = e.figures(block).hollows_deg
        assert hollows[-1] == 90
        assert min(hollows, key=lambda deg: e.lift_m(block, math.radians(deg))) == 90
    # Not so for a block half as dense as water, which does not lie at all.
    assert 90 not in e.figures(e.Block(0.09, 0.5)).hollows_deg


def test_wide_enough_it_comes_back_from_every_tilt() -> None:
    shown = e.figures(e.Block(0.15, SEA_ICE))
    assert shown.hollows_deg == (0.0,)
    assert shown.tip_deg is None


@pytest.mark.parametrize("under", [0.05, 0.083, 0.2, 0.4])
def test_a_block_and_its_counterpart_as_far_above_the_water_as_it_is_below_rest_alike(under: float) -> None:
    for width in (0.03, 0.08, 0.10, 0.13):
        light, heavy = e.figures(e.Block(width, under)), e.figures(e.Block(width, 1 - under))
        assert light.hollows_deg == pytest.approx(heavy.hollows_deg, abs=1e-6)


def test_the_drag_leaves_15_percent_of_the_energy_as_motion_as_measured_on_plastic() -> None:
    block = e.Block(0.05, 920 / 997)
    inertia = (block.width_m**2 + e.HEIGHT_M**2) / 12
    tilt, rate, most = math.radians(e.NUDGE_DEG), 0.0, 0.0
    for _ in range(2000):
        tilt, rate = e.step(block, tilt, rate)
        most = max(most, inertia * rate**2 / 2)
    freed = G * (e.lift_m(block, 0) - e.lift_m(block, math.pi / 2))
    assert most / freed == pytest.approx(0.15, abs=0.002)
    assert math.degrees(tilt) == pytest.approx(90, abs=0.1)


@pytest.mark.parametrize(
    ("width", "under"), [(0.05, ICE), (0.05, 0.5), (0.10, 0.5), (0.09, 0.5), (0.13, 0.2), (0.02, 0.95)]
)
def test_let_go_a_degree_from_upright_it_turns_to_where_the_hill_says(width: float, under: float) -> None:
    block = e.Block(width, under)
    tilt, rate = math.radians(e.NUDGE_DEG), 0.0
    for _ in range(6000):
        tilt, rate = e.step(block, tilt, rate)
    assert math.degrees(tilt) == pytest.approx(e.figures(block).rest_deg, abs=0.1)


def test_the_time_to_45_degrees_is_missing_where_it_does_not_get_there() -> None:
    assert e.figures(e.Block(0.10, ICE)).turn_s is None
    assert e.figures(e.Block(0.067, ICE)).turn_s is None


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"width_m": 0.019}, "2 to 15 cm"),
        ({"width_m": 0.151}, "2 to 15 cm"),
        ({"width_m": math.nan}, "2 to 15 cm"),
        ({"under": 0.04}, "5 to 95 %"),
        ({"under": 0.96}, "5 to 95 %"),
    ],
)
def test_it_refuses_what_it_does_not_model(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        e.Block(**change)


def test_its_checks_hold() -> None:
    from staunlabor.domain.checks import turnedice

    assert len(turnedice.CASES) == 6
    for case in turnedice.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    assert checks.Case is type(turnedice.CASES[0])
