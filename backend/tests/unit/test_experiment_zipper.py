"""The zip (the page ``zipper``): the figures its texts state, worked again by hand; the limits of the model; the refusals; the check cases."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import zipper_figures as figures
from staunlabor.domain.experiments import zipper_opening_mm as opening_mm
from staunlabor.domain.experiments import zipper_place as place
from staunlabor.domain.experiments import zipper_teeth as teeth
from staunlabor.domain.experiments.zip_fastener import (
    CLOSED_MM,
    FRICTION,
    KINDS,
    KNOB_MM,
    PITCH_MM,
    REACH_MM,
    SIZES,
    TOOTH_MM,
    WHOLE_MM,
    Setup,
)

pytestmark = pytest.mark.unit

PAGE = Setup()


def test_the_page_starts_with_ten_teeth_to_an_inch():
    assert math.isclose(PITCH_MM, 25.4 / 10)
    assert (TOOTH_MM, FRICTION, PAGE.knob_mm, PAGE.bend_mm, PAGE.angle_deg, PAGE.side_n) == (
        1.2,
        0.2,
        0.5,
        8.0,
        25.0,
        20.0,
    )


def test_a_straight_row_holds_every_tooth_and_the_bend_lets_one_through():
    shown = figures(PAGE)
    assert round(PITCH_MM - 2 * TOOTH_MM, 2) == 0.14
    assert 2 * PAGE.knob_mm > PITCH_MM - 2 * TOOTH_MM
    assert shown.passes
    assert round(PITCH_MM - TOOTH_MM, 2) == 1.34
    assert round(shown.opening_mm, 2) == 2.29
    assert math.isclose(shown.needed_mm, 1.7)


def test_the_gentlest_bend_is_21_millimetres_and_7_degrees():
    shown = figures(PAGE)
    assert round(shown.widest_mm, 1) == 21.2
    assert round(shown.needed_tilt_deg, 1) == 6.9
    assert math.isclose(math.degrees(PITCH_MM / shown.widest_mm), shown.needed_tilt_deg)
    # The angle comes from the knob, the play and the reach alone.
    play = PITCH_MM - 2 * TOOTH_MM
    assert math.isclose(math.radians(shown.needed_tilt_deg), (PAGE.knob_mm - play) / PAGE.reach_mm)
    assert figures(replace(PAGE, bend_mm=21.0)).passes
    assert not figures(replace(PAGE, bend_mm=21.5)).passes


def test_with_both_knobs_clear_at_once_the_radius_is_8_9_and_the_page_still_opens():
    slack = PITCH_MM - 2 * TOOTH_MM
    both = PITCH_MM * PAGE.reach_mm / (2 * PAGE.knob_mm - slack)
    assert round(both, 1) == 8.9
    assert PAGE.bend_mm < both


def test_a_straight_zip_would_have_to_stretch_by_34_per_cent_and_the_bend_needs_14():
    whole = figures(PAGE).whole_mm
    assert round(whole) == 68
    assert round(100 * whole / WHOLE_MM) == 34
    # Stretched so far, a tooth has room for a knob on either side; there is no more to it.
    assert math.isclose(PITCH_MM * (1 + whole / WHOLE_MM) - 2 * TOOTH_MM, 2 * PAGE.knob_mm)
    # At the slider one knob at a time is passed: the gentlest bend gives less than half of that, at the knobs.
    share = PAGE.reach_mm / figures(PAGE).widest_mm
    assert round(100 * share) == 14
    assert math.isclose(PITCH_MM * (1 + share) - 2 * TOOTH_MM, PAGE.knob_mm)


def test_every_setting_of_the_teeth_opens_on_some_bend_of_the_slider():
    for knob in (KNOB_MM[0], 0.5, KNOB_MM[1]):
        for reach in REACH_MM:
            assert figures(replace(PAGE, bend_mm=5.0, knob_mm=knob, reach_mm=reach)).passes


def test_the_lowest_knob_still_needs_a_bend_and_holds_the_straight_row():
    play = PITCH_MM - 2 * TOOTH_MM
    assert KNOB_MM[0] > play
    shown = figures(replace(PAGE, knob_mm=KNOB_MM[0]))
    assert shown.needed_tilt_deg > 0 and shown.whole_mm > 0
    # Even on the slider's gentlest bend such a tooth gets through.
    assert figures(replace(PAGE, knob_mm=KNOB_MM[0], bend_mm=60.0)).passes


def test_31_knobs_are_held_and_29_with_a_tooth_missing():
    least, most = CLOSED_MM
    assert figures(PAGE).all_hooks == figures(replace(PAGE, closed_mm=most)).hooks == 31
    assert figures(replace(PAGE, closed_mm=most, missing="one")).hooks == 29
    assert figures(replace(PAGE, closed_mm=least)).hooks == 0
    assert figures(PAGE).hooks == 15
    assert len(teeth(PAGE)) == 32
    assert len(teeth(replace(PAGE, missing="one"))) == 31


def test_brass_of_size_5_holds_52_times_what_its_slider_may_take():
    shown = figures(PAGE)
    assert round(shown.holds_n) == 578
    assert round(shown.holds_n / 9.80665) == 59
    assert round(shown.runs_n) == 11
    assert round(shown.times) == 52
    assert round(figures(replace(PAGE, kind="coil")).runs_n, 1) == 8.9
    ratios = [figures(replace(PAGE, size=size, kind=kind)).times for size in SIZES for kind in KINDS]
    assert min(ratios) >= 39.9 and max(ratios) <= 87.6


def test_the_slider_is_a_wedge_with_friction():
    shown = figures(PAGE)
    assert round(shown.close_n, 1) == 29.4
    assert round(shown.drift_n, 1) == 9.7
    assert round(math.degrees(math.atan(FRICTION)), 1) == 11.3
    assert figures(replace(PAGE, angle_deg=11.0)).drift_n == 0.0
    assert figures(replace(PAGE, angle_deg=12.0)).drift_n > 0.0
    assert figures(replace(PAGE, side_n=0.0)).close_n == 0.0
    # Two kilograms weigh as much as the mark on the slider.
    assert round(2 * 9.80665) == 20


def test_the_steps_of_the_checks_hold():
    turn = math.radians(25)
    press = 20 / (math.cos(turn) - 0.2 * math.sin(turn))
    eased = 20 / (math.cos(turn) + 0.2 * math.sin(turn))
    assert (round(press, 1), round(eased, 1)) == (24.3, 20.2)


def test_the_tape_keeps_its_length_and_the_knobs_spread():
    ways = [place(PAGE, 20.0 + 0.001 * i) for i in range(6000)]
    length = sum(math.hypot(b.along_mm - a.along_mm, b.out_mm - a.out_mm) for a, b in pairwise(ways))
    assert math.isclose(length, 5.999, rel_tol=1e-6)
    # Two knobs on the bend, a tenth of a millimetre of tape apart, are further apart by the share w/R.
    a, b = place(PAGE, 21.0), place(PAGE, 21.1)

    def knob(at):
        turn = math.radians(at.turn_deg)
        return at.along_mm + PAGE.reach_mm * math.sin(turn), at.out_mm - PAGE.reach_mm * math.cos(turn)

    spread = math.dist(knob(a), knob(b)) / 0.1
    assert math.isclose(spread, 1 + PAGE.reach_mm / PAGE.bend_mm, rel_tol=1e-4)
    assert math.isclose(opening_mm(8.0, 3.0), PITCH_MM * (1 + 3 / 8) - TOOTH_MM)


def test_closed_teeth_stand_straight_and_open_ones_at_the_sliders_angle():
    placed = teeth(PAGE)
    for tooth in placed:
        at = tooth.number * PITCH_MM / 2
        if at <= PAGE.closed_mm:
            assert (tooth.place.along_mm, tooth.place.out_mm, tooth.place.turn_deg) == (pytest.approx(at), 0.0, 0.0)
    assert placed[-1].place.turn_deg == pytest.approx(25.0)
    assert {tooth.row for tooth in placed} == {0, 1}


@pytest.mark.parametrize(
    "change",
    [
        {"bend_mm": 4.9},
        {"knob_mm": 1.1},
        {"knob_mm": 0.1},
        {"reach_mm": math.nan},
        {"angle_deg": 9},
        {"side_n": -1},
        {"closed_mm": 41},
        {"size": "4"},
        {"kind": "wood"},
        {"missing": "two"},
    ],
)
def test_refuses_what_is_out_of_bounds(change):
    with pytest.raises(ValueError, match="must be"):
        replace(PAGE, **change)


def test_the_check_cases_hold():
    found = results("zipper")
    assert [r.key for r in found] == ["pitch", "holds", "runs", "bend", "close", "drift"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["bend", "close", "drift"]
