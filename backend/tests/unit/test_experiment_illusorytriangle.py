"""The triangle nobody drew (`illusory_contours.py`): every figure its page states, and its closed forms against the
geometry they come from."""

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import illusorytriangle as checks
from staunlabor.domain.experiments import illusory_contours as engine

PAGE = engine.Discs()


def _ends(discs: engine.Discs) -> tuple[complex, complex, complex, complex]:
    """The two drawn edges' ends on one side, in sides, and the ways a joining curve leaves the first and meets the second."""
    lean = math.radians(discs.notch_deg - 60) / 2
    turn = math.radians(discs.turn_deg)
    first = complex(math.cos(lean + turn), math.sin(lean + turn))
    second = complex(math.cos(lean - turn), -math.sin(lean - turn))
    return discs.share / 2 * first, 1 - discs.share / 2 * second, first, second


def _cross(a: complex, b: complex) -> float:
    return a.real * b.imag - a.imag * b.real


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_each_check_case_holds_to_its_source(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_aligned_the_page_draws_six_tenths_of_every_side():
    f = engine.figures(PAGE)
    assert (f.state, f.support, f.miss_arcmin, f.free_deg) == ("joins", pytest.approx(0.6), 0.0, 0.0)
    assert f.gap_cm == pytest.approx(3.2)
    assert f.picture_deg == pytest.approx(7.6, abs=0.05)


def test_turned_the_edges_miss_each_other_and_two_degrees_are_too_many():
    assert engine.figures(PAGE).limit_deg == pytest.approx(1.9, abs=0.05)
    assert engine.figures(replace(PAGE, turn_deg=1.5)).state == "close"
    assert engine.figures(replace(PAGE, turn_deg=1.5)).miss_arcmin == pytest.approx(12, abs=0.05)
    assert engine.figures(replace(PAGE, turn_deg=2.0)).state == "apart"
    turned = engine.figures(replace(PAGE, turn_deg=5.0))
    assert (turned.state, turned.support) == ("apart", None)
    assert turned.miss_arcmin == pytest.approx(40, abs=0.1)
    away = engine.figures(replace(PAGE, turn_deg=180.0))
    assert (away.state, away.miss_arcmin, away.gap_cm) == ("away", None, None)


def test_opened_wedges_leave_nine_degrees_of_leeway_and_larger_discs_less():
    open_ = replace(PAGE, notch_deg=100.0)
    assert engine.figures(open_).free_deg == pytest.approx(8.9, abs=0.05)
    assert engine.figures(open_).support == pytest.approx(0.574, abs=0.0005)
    assert engine.figures(replace(open_, share=0.3)).free_deg == pytest.approx(14.5, abs=0.05)
    assert engine.figures(replace(open_, share=0.9)).free_deg == pytest.approx(3.2, abs=0.05)
    assert engine.figures(replace(open_, turn_deg=8.5)).state == "joins"
    assert engine.figures(replace(open_, turn_deg=9.0)).state == "close"


def test_beyond_a_wedge_of_150_degrees_the_curve_would_bend_too_far():
    assert engine.figures(replace(PAGE, notch_deg=150.0)).state == "joins"
    sharp = engine.figures(replace(PAGE, notch_deg=151.0))
    assert (sharp.state, sharp.free_deg, sharp.limit_deg, sharp.support) == ("sharp", None, None, None)


def test_twice_as_far_away_twice_the_turn_is_within_the_tolerance():
    near = engine.figures(PAGE).limit_deg
    far = engine.figures(replace(PAGE, distance_cm=120.0)).limit_deg
    assert far == pytest.approx(3.8, abs=0.05)
    assert far / near == pytest.approx(2, rel=0.002)


@pytest.mark.parametrize("share", [0.1, 0.45, 0.6, 0.95])
@pytest.mark.parametrize("notch", [10.0, 30.0, 59.0, 61.0, 100.0, 149.0])
def test_joined_edges_are_those_whose_lines_meet_ahead_of_both(share, notch):
    """The closed limit against the geometry: with ``p`` and ``q`` along the two edges to where their lines cross, a curve
    that bends one way exists if both are ahead, which is ``R cos(theta) <= r`` written with the tangents."""
    for turn in (0.0, 0.5, 2.0, 5.0, 8.0, 15.0, 25.0, 40.0, 60.0, 90.0, 140.0, 180.0):
        discs = engine.Discs(share=share, notch_deg=notch, turn_deg=turn)
        start, end, first, second = _ends(discs)
        p = _cross(end - start, second) / _cross(first, second)
        q = _cross(first, end - start) / _cross(first, second)
        assert (engine.figures(discs).state == "joins") == (p >= 0 and q >= 0), turn


@pytest.mark.parametrize("notch", [10.0, 40.0, 60.0, 75.0, 100.0, 140.0])
def test_out_of_line_is_the_nearer_of_the_two_ends_misses(notch):
    for turn in (1.0, 6.0, 12.0, 20.0, 30.0):
        discs = replace(PAGE, notch_deg=notch, turn_deg=turn)
        f = engine.figures(discs)
        if f.state not in ("close", "apart"):
            continue
        start, end, first, second = _ends(discs)
        nearer = min(abs(_cross(end - start, first)), abs(_cross(end - start, second))) * discs.side_cm
        assert f.miss_arcmin == pytest.approx(60 * math.degrees(math.atan(nearer / discs.distance_cm)))
        assert (f.state == "close") == (f.miss_arcmin <= 15)


@pytest.mark.parametrize(
    "notch,turn", [(60.0, 0.0), (100.0, 0.0), (100.0, 6.0), (30.0, 4.0), (150.0, 20.0), (61.0, 0.1)]
)
def test_the_curve_touches_both_edges_bends_one_way_and_is_as_long_as_the_gap(notch, turn):
    discs = replace(PAGE, notch_deg=notch, turn_deg=turn)
    points = [complex(*at) for at in engine.bridge(discs)]
    start, end, first, second = _ends(discs)
    assert abs(points[0] - start) < 1e-12
    assert abs(points[-1] - end) < 1e-12
    steps = [b - a for a, b in pairwise(points) if abs(b - a) > 1e-9]
    bends = [_cross(a, b) for a, b in pairwise(steps)]
    assert all(b <= 1e-9 for b in bends) or all(b >= -1e-9 for b in bends)
    # The chords of the arc's 24 pieces run half a piece off its tangents, at most.
    piece = math.radians(abs(notch - 60)) / engine.ARC_PIECES
    assert abs(_cross(first, steps[0])) / abs(steps[0]) <= piece / 2 + 1e-9
    assert abs(_cross(steps[-1], second)) / abs(steps[-1]) <= piece / 2 + 1e-9
    length = sum(abs(s) for s in steps) * discs.side_cm
    assert length == pytest.approx(engine.figures(discs).gap_cm, rel=2e-4)


def test_no_curve_where_nothing_is_joined():
    assert engine.bridge(replace(PAGE, turn_deg=1.0)) == []
    assert engine.bridge(replace(PAGE, notch_deg=170.0)) == []


@pytest.mark.parametrize(
    "change",
    [
        {"side_cm": 1.0},
        {"share": 1.0},
        {"notch_deg": 0.0},
        {"turn_deg": -1.0},
        {"distance_cm": math.nan},
    ],
)
def test_settings_outside_the_bounds_are_refused(change):
    with pytest.raises(ValueError):
        engine.figures(replace(PAGE, **change))
    with pytest.raises(ValueError):
        engine.bridge(replace(PAGE, **change))
