"""The dune that walks: the engine, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import dunes as checks
from staunlabor.domain.experiments import sand_dunes as engine

PAGE = engine.Chase()
LATE = replace(PAGE, wind="hastenrath")


def _profile(height: float, x: float) -> float:
    """The dune's surface at ``x`` m from its foot, m, found by halving from the engine's back and its slip face."""
    brink = engine.length(height) - engine.slip(height)
    if x >= brink:
        return max(0.0, (engine.length(height) - x) * math.tan(math.radians(engine.SLIP_DEG)))
    low, high = 0.0, 1.0
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (middle, high) if engine.crossing(height, middle) < x else (low, middle)
    return height * low


def test_the_small_dune_of_the_start_is_three_and_a_half_times_as_fast_as_the_big_one() -> None:
    f = engine.figures(PAGE)
    assert f.rear_speed == pytest.approx(17.7, abs=0.05)
    assert f.front_speed == pytest.approx(5.1, abs=0.05)
    assert f.rear_speed / f.front_speed == pytest.approx(3.5)
    # The paper's ranges: "15 m/year to 60 m/year" for 3 m, "between 4 m/year and 15 m/year" for 15 m.
    assert 15 <= f.rear_speed <= 60
    assert 4 <= f.front_speed <= 15


def test_it_catches_up_after_4_7_years_and_in_the_windier_ones_after_4_2() -> None:
    assert engine.figures(PAGE).meets == pytest.approx(4.7, abs=0.05)
    f = engine.figures(LATE)
    assert f.meets == pytest.approx(4.2, abs=0.05)
    assert f.rear_speed == pytest.approx(30.6, abs=0.05)
    assert f.front_speed == pytest.approx(16.4, abs=0.05)
    assert engine.gap(PAGE, 0) == engine.GAP_M == 60
    met = engine.figures(PAGE).meets
    assert met is not None
    assert engine.gap(PAGE, met) == pytest.approx(0, abs=1e-9)
    assert engine.gap(PAGE, met + 1) == 0


def test_the_dune_goes_its_own_length_in_one_and_a_half_and_in_18_years() -> None:
    f = engine.figures(PAGE)
    assert f.rear_turnover == pytest.approx(1.5, abs=0.05)
    assert f.front_turnover == pytest.approx(18.4, abs=0.05)


def test_the_big_dune_moves_more_sand_and_still_is_slower() -> None:
    f = engine.figures(PAGE)
    assert f.rear_sand == pytest.approx(53, abs=0.5)
    assert f.front_sand == pytest.approx(76, abs=0.5)
    # "five times as high, one and a half times (1.43) the sand".
    assert f.front_sand / f.rear_sand == pytest.approx(1.43, abs=0.005)


def test_the_curves_meet_the_measured_points_as_the_text_says() -> None:
    assert max(abs(engine.speed("finkel", h) / c - 1) for h, c in engine.FINKEL) == pytest.approx(0.06, abs=0.005)
    assert max(abs(engine.speed("hastenrath", h) / c - 1) for h, c in engine.HASTENRATH) == pytest.approx(
        0.19, abs=0.005
    )
    # "The two counts reach up to 7 m and up to 5.5 m."
    assert max(h for h, _ in engine.FINKEL) == 7
    assert max(h for h, _ in engine.HASTENRATH) == 5.5


def test_hastenrath_s_own_count_of_finkel_s_years_was_lower() -> None:
    # The black triangle at 3 m in the paper's figure 8, 15.4 m a year; the page says "about 15", and Finkel's "17 to 18".
    assert round(15.4) == 15
    finkel = sorted(c for h, c in engine.FINKEL if h == 3)
    assert [round(c) for c in finkel] == [17, 18]
    assert [round(1 - 15.4 / c, 2) for c in finkel] == [0.09, 0.15]


def test_no_dune_is_lower_than_the_metre_below_which_none_lasts() -> None:
    # "They are never lower than, say, 1 m in mature dunes regions" (the paper, 2.2).
    assert min(h for h, _ in engine.FINKEL + engine.HASTENRATH) == 1
    assert engine.HEIGHT_M[0] > 1


def test_the_shapes_are_the_paper_s_averages() -> None:
    assert (engine.length(3), engine.width(3)) == (pytest.approx(27.3), pytest.approx(34.6))
    assert (engine.length(15), engine.width(15)) == (pytest.approx(93.3), pytest.approx(137.8))
    assert engine.HORNS == 9.1
    # "The back rises more gently, 7 degrees on average with the small dune, 12 with the big one."
    for height, degrees in ((3, 7), (15, 12)):
        back = engine.length(height) - engine.slip(height)
        assert math.degrees(math.atan(height / back)) == pytest.approx(degrees, abs=0.5)


def test_a_dune_moved_as_one_piece_loses_behind_what_it_gains_in_front() -> None:
    step, dx = 0.5, 0.01
    for height in (1.5, 3.0, 15.0):
        xs = [k * dx for k in range(int((engine.length(height) + step) / dx) + 1)]
        change = [_profile(height, x - step) - _profile(height, x) if x >= step else -_profile(height, x) for x in xs]
        lost, gained = -sum(c for c in change if c < 0) * dx, sum(c for c in change if c > 0) * dx
        assert lost == pytest.approx(gained, rel=2e-3)
        # A step's sand is the step times the height: from this the speed follows. (A finite step loses a little at the crest.)
        assert gained == pytest.approx(step * height, rel=0.06)


def test_the_back_rises_from_foot_to_crest() -> None:
    back = [engine.crossing(3.0, k / 20) for k in range(21)]
    assert back == sorted(back)
    assert back[0] == pytest.approx(0, abs=1e-9)
    assert back[-1] == pytest.approx(engine.length(3) - engine.slip(3))


def test_the_marked_grains_begin_under_the_crest_lie_still_and_come_round() -> None:
    height = 3.0
    brink = engine.length(height) - engine.slip(height)
    for level in (0.1, 0.5, 0.9):
        x0, _ = engine.grain(height, level, 0)
        assert x0 == pytest.approx(brink)
        # A metre on, the dune has gone over it: in the ground it has not moved.
        x1, _ = engine.grain(height, level, 1.0)
        assert x1 + 1.0 == pytest.approx(x0)
        # One round is the dune's length at that height.
        round_m = engine.length(height) - level * engine.slip(height) - engine.crossing(height, level)
        assert engine.grain(height, level, 0.3 + round_m) == pytest.approx(engine.grain(height, level, 0.3))
        assert engine.crossing(height, level) <= x1 <= engine.length(height)
    # The higher a grain lies, the shorter its round.
    rounds = [
        engine.length(height) - z * engine.slip(height) - engine.crossing(height, z) for z in (0.1, 0.3, 0.5, 0.7, 0.9)
    ]
    assert rounds == sorted(rounds, reverse=True)


def test_a_higher_or_equal_dune_behind_never_catches_up() -> None:
    for rear in (15.0, 14.0):
        f = engine.figures(replace(PAGE, rear_m=rear, front_m=14.0))
        assert f.meets is None
        assert f.outcome == "never"
    assert engine.gap(replace(PAGE, rear_m=15.0, front_m=14.0), 10) > engine.GAP_M
    assert engine.gap(replace(PAGE, rear_m=15.0), 10) == engine.GAP_M


def test_what_simulations_have_the_pair_do_goes_by_their_volumes() -> None:
    f = engine.figures(PAGE)
    assert f.volumes == pytest.approx(0.016, abs=0.0005)
    assert f.outcome == "merge"
    assert engine.figures(replace(PAGE, rear_m=7.0)).outcome == "shed"
    assert engine.figures(replace(PAGE, rear_m=10.0)).outcome == "swap"
    assert (engine.MERGES, engine.SWAPS) == (0.07, 0.25)


def test_the_cone_s_flanks_run_ahead_and_make_a_crescent() -> None:
    start, later = engine.slices(0), engine.slices(0.75)
    assert len(start) == engine.SLICES == 21
    middle = engine.SLICES // 2
    assert start[middle][1:] == (pytest.approx(-engine.slip(6)), pytest.approx(engine.slip(6)))
    leads = [after[2] - before[2] for before, after in zip(start, later, strict=True)]
    assert leads[: middle + 1] == sorted(leads[: middle + 1], reverse=True)
    assert leads == pytest.approx(leads[::-1])
    # "Half-way out, where the cone is half as high, a slice is 1.6 times as fast."
    assert engine.speed("finkel", 3) / engine.speed("finkel", 6) == pytest.approx(1.6, abs=0.05)
    # The front line is hollow downwind: the outermost slice is furthest ahead.
    assert later[0][2] == max(front for _, _, front in later) > later[middle][2] + 10


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_a_check_holds(case: checks.Case) -> None:
    expected, measured = case.expected(), case.measured()
    assert abs(measured - expected) <= case.tolerance * abs(expected)
    engine.Chase(**case.setting)  # type: ignore[arg-type]


@pytest.mark.parametrize(
    "change", [{"wind": "mistral"}, {"rear_m": 1.0}, {"front_m": 16.0}, {"front_m": math.nan}, {"rear_m": math.inf}]
)
def test_it_refuses_what_it_cannot_know(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_slices_refuse_a_time_before_the_start() -> None:
    for years in (-1.0, math.nan):
        with pytest.raises(ValueError):
            engine.slices(years)
