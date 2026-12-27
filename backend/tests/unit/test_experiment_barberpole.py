"""The engine of the stripes behind a window against the geometry its page states.

Every figure in the page's sentences is asserted here: the page's sheet at 2.8 cm/s of which 2.0 show, the ends at 2.8 cm/s
on either kind of edge, 8.5 on the sides and 2.8 at top and bottom, their mean at 72°; the trick's 18°, 45° and 72°; the
26.6° predicted and 23.3° measured in nerve cells, 14 % apart, and the same for two other windows; the notches' quarter; the checks' own numbers. Three motions that look alike, the ends'
mean against ends counted and followed one by one, the round pole's own stripes, the refusals, and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import aperture_problem as engine
from staunlabor.domain.experiments import barberpole_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
#: Pack, Gartland and Born 2004: the window's length over its width, their prediction and the 51 cells' mean, degrees.
OTHER_WINDOWS = ((1.5, 11.3, 15.0), (5.0, 33.7, 37.5))
CELLS, CELLS_ELSEWHERE = 66, 51
#: Kooi 1993: notches from this share of the stripes' period on abolished the effect.
NOTCH_SHARE = 1 / 4
ROUND = engine.Setup(window="round", width_cm=10.0, slope_deg=60.0)
SETUPS = [
    PAGE,
    ROUND,
    engine.Setup(slope_deg=20.0, period_cm=1.5, across_cm_s=4.0, width_cm=20.0, height_cm=2.0),
    engine.Setup(slope_deg=70.0, period_cm=5.0, across_cm_s=0.5, width_cm=2.0, height_cm=20.0),
    engine.Setup(slope_deg=30.0, width_cm=12.0, height_cm=6.0),
]


def _parts(motion: engine.Motion) -> tuple[float, float]:
    along = math.radians(motion.deg)
    return motion.cm_s * math.cos(along), motion.cm_s * math.sin(along)


def test_the_page_starts_with_a_tall_window_and_a_sheet_that_goes_to_the_right():
    f = barberpole_figures(PAGE)
    assert (PAGE.width_cm, PAGE.height_cm, PAGE.slope_deg, PAGE.way) == (6.0, 18.0, 45.0, "side")
    assert (f"{f.sheet.cm_s:.1f}", f"{f.across.cm_s:.1f}", f.sheet.deg) == ("2.8", "2.0", 0.0)
    assert (f"{f.climb_cm_s:.1f}", f"{f.slide_cm_s:.1f}") == ("2.8", "2.8")
    assert (f"{f.upright:.1f}", f"{f.level:.1f}") == ("8.5", "2.8")
    assert f.number == pytest.approx(f.upright + f.level)
    assert (round(f.ends.deg), round(f.across.deg)) == (72, 45)


def test_three_ways_of_the_sheet_show_the_same_stripes():
    for setup in SETUPS:
        seen = [barberpole_figures(replace(setup, way=way)) for way in engine.WAYS]
        # Directions apart, everything the stripes and their ends do is the same.
        assert all((f.across, f.ends, f.number) == (seen[0].across, seen[0].ends, seen[0].number) for f in seen)
        for f in seen:
            beta = math.radians(f.sheet.deg - f.across.deg)
            assert f.sheet.cm_s * math.cos(beta) == pytest.approx(setup.across_cm_s)
        assert len({round(f.sheet.deg, 6) for f in seen}) == 3
        # And the picture after a second: the same lines.
        after = [
            engine.lines(replace(setup, way=way), *_parts(f.sheet)) for way, f in zip(engine.WAYS, seen, strict=True)
        ]
        assert after[1] == pytest.approx(after[0]) and after[2] == pytest.approx(after[0])


def test_the_ends_mean_is_one_of_the_motions_the_stripes_allow():
    for setup in SETUPS:
        f = barberpole_figures(setup)
        assert f.ends.cm_s * math.cos(math.radians(f.ends.deg - f.across.deg)) == pytest.approx(setup.across_cm_s)


def test_the_same_stripes_go_18_45_and_72_degrees_in_a_lying_a_round_and_a_standing_window():
    lying = barberpole_figures(engine.Setup(width_cm=18.0, height_cm=6.0))
    round_ = barberpole_figures(engine.Setup(width_cm=12.0, height_cm=12.0, window="round"))
    assert [round(f.ends.deg) for f in (lying, round_, barberpole_figures(PAGE))] == [18, 45, 72]


def test_the_slope_does_not_change_where_the_ends_go_in_a_rectangle_but_does_in_a_circle():
    slopes = (20.0, 45.0, 70.0)
    assert [barberpole_figures(replace(PAGE, slope_deg=s)).ends.deg for s in slopes] == pytest.approx([71.565051] * 3)
    assert [barberpole_figures(replace(ROUND, slope_deg=s)).ends.deg for s in slopes] == pytest.approx([70, 45, 20])


@pytest.mark.parametrize("setup", SETUPS)
def test_ends_followed_one_by_one_go_on_average_as_the_figures_say(setup):
    """The sheet drawn at many moments of one stripe's passing, each end's step to the next moment added up."""
    f = barberpole_figures(setup)
    moments = 6000
    nx = math.sin(math.radians(setup.slope_deg))
    step = setup.period_cm / nx / moments
    dt = step * nx / setup.across_cm_s
    count, way_x, way_y = 0, 0.0, 0.0
    for k in range(moments):
        here, there = (engine.ends(setup, (k + s) * step, 0.0) for s in (0.4, 0.6))
        count += len(here)
        if len(here) == len(there):  # none came in or left in between
            for a, b in zip(here, there, strict=True):
                if math.dist(a, b) < setup.period_cm / 4:
                    way_x += (b[0] - a[0]) / (0.2 * dt)
                    way_y += (b[1] - a[1]) / (0.2 * dt)
    assert count / moments == pytest.approx(f.number, rel=2e-3)
    x, y = _parts(f.ends)
    # A round window's ends race where the rim runs along the stripes: a coarser agreement there.
    rel = 0.03 if setup.window == "round" else 5e-3
    assert (way_x / count, way_y / count) == pytest.approx((x, y), rel=rel)


def test_the_ends_lie_on_the_windows_edge_and_on_a_stripe():
    for setup in SETUPS:
        slope = math.radians(setup.slope_deg)
        middles = engine.lines(setup, 7.3, 2.1)
        for x, y in engine.ends(setup, 7.3, 2.1):
            off = x * math.sin(slope) + y * math.cos(slope)
            assert min(abs(off - m) for m in middles) < 1e-9
            if setup.window == "round":
                assert math.hypot(x, y) == pytest.approx(setup.width_cm / 2)
            else:
                assert abs(x) == pytest.approx(setup.width_cm / 2) or abs(y) == pytest.approx(setup.height_cm / 2)


def test_crossed_stripes_allow_only_the_sheets_true_motion():
    for setup in SETUPS:
        for way in engine.WAYS:
            f = barberpole_figures(replace(setup, way=way, pattern="crossed"))
            assert _parts(f.shared) == pytest.approx(_parts(f.sheet), abs=1e-12)


def test_the_stripes_of_a_round_pole_climb_at_its_sides_as_fast_as_the_flat_sheets():
    """A helix on a cylinder, followed at the outline a quarter turn from the front."""
    radius, slope, turn = 5.0, math.radians(30), 2 * math.pi / 10
    height = [radius * (math.pi / 2 - turn * t) * -math.tan(slope) for t in (0.0, 1.0)]
    across = radius * turn * math.sin(slope)
    flat = barberpole_figures(engine.Setup(slope_deg=30.0, across_cm_s=across))
    assert height[1] - height[0] == pytest.approx(flat.climb_cm_s)
    assert flat.sheet.cm_s == pytest.approx(math.pi)


def test_no_spot_sees_three_stripes_a_second_pass():
    assert engine.ACROSS_CM_S[1] / engine.PERIOD_CM[0] < 3


def test_the_model_lies_14_percent_over_the_cells_and_within_their_scatter():
    f = barberpole_figures(PAGE)
    off = f.ends.deg - f.across.deg
    assert (round(off, 1), round(100 * (off / 23.3 - 1))) == (26.6, 14)
    # The paper's two circular standard deviations at 3:1, 17.9° and 16.6°.
    assert round((17.9 + 16.6) / 2) == 17 and off - 23.3 < 17


def test_in_two_other_windows_the_cells_turned_15_0_and_37_5_degrees_where_the_model_says_11_3_and_33_7():
    for ratio, predicted, measured in OTHER_WINDOWS:
        f = barberpole_figures(replace(PAGE, width_cm=4.0, height_cm=4.0 * ratio))
        off = f.ends.deg - f.across.deg
        assert round(off, 1) == predicted < measured
    assert (CELLS, CELLS_ELSEWHERE, NOTCH_SHARE) == (66, 51, 0.25)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"slope_deg": 10.0}, "20 to 70 degrees"),
        ({"period_cm": 1.0}, "1.5 to 5 cm"),
        ({"across_cm_s": math.nan}, "0.5 to 4 cm/s"),
        ({"width_cm": 21.0}, "2 to 20 cm wide"),
        ({"height_cm": 0.0}, "2 to 20 cm high"),
        ({"window": "star"}, "a window is one of slit, round"),
        ({"way": "down"}, "a way is one of side, up, across"),
        ({"pattern": "plain"}, "a pattern is one of stripes, dots, crossed"),
    ],
)
def test_a_setup_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_sheet_moved_to_nowhere_is_refused():
    with pytest.raises(ValueError, match="finite way"):
        engine.lines(PAGE, math.inf, 0.0)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("barberpole")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"high": "33.7", "cells": "23.3", "round": "30.0", "crossed": "60.0", "counted": "26.6"}
    assert {key: f"{checked[key].expected:.1f}" for key in said} == said
    assert f"{checked['pole'].expected:.2f}" == "1.81"
    round_the_pole = math.pi * 10
    assert (f"{round_the_pole:.1f}", f"{round_the_pole * math.tan(math.radians(30)):.1f}") == ("31.4", "18.1")
    assert f"{checked['pole'].setting['across_cm_s']:.2f}" == "1.57"
    assert f"{3 / math.tan(math.radians(60)):.2f}" == "1.73"
