"""The ball that turns late: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: the page's throw, 2.3° of its
7.0° turned over 12.2 m of oil and the rest over the next 3.8 m, 6.6 cm right of the middle at
4.3°; the same throw on a dry lane, rolling after 6.2 m and over the left edge at
12.8 m, and on a lane all oil, 33 cm right of the middle; oil 1.5 m shorter; a ball
without side spin; the simulation of a real ball that hooks more; the closed forms
against small steps of the equations of motion; and the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bowling_hook as b
from staunlabor.domain.experiments import bowlinghook_figures

pytestmark = pytest.mark.unit

PAGE = b.Throw()


def throw(**changes: float) -> b.Throw:
    return replace(PAGE, **changes)


def test_the_page_s_throw_turns_late_and_comes_into_the_pocket():
    assert (PAGE.speed_m_s, PAGE.revs_rpm, PAGE.rotation_deg, PAGE.oil_m, PAGE.aim_deg) == (8, 350, 45, 12.2, 2.75)
    f = bowlinghook_figures(PAGE)
    assert f.outcome == "pocket" and f"{100 * f.side_m:.1f}" == "-6.6"
    assert f"{f.entry_deg:.1f}" == "4.3" and f"{f.end_s:.1f}" == "2.5"
    assert f.oil_turned_deg and f.roll_m
    assert f"{f.turned_deg:.1f}" == "7.0" and f"{f.oil_turned_deg:.1f}" == "2.3"
    # The rest of the turn over the next 3.8 m.
    assert f.turned_deg == pytest.approx(f.turn_deg) and f"{f.roll_m - 12.2:.1f}" == "3.8"
    assert f"{f.roll_m:.1f}" == "16.0" and f"{f.slip_m_s:.1f}" == "5.9"
    # The oil is two thirds of the lane.
    assert pytest.approx(2 / 3, abs=1e-3) == 12.2 / b.LANE_M


def test_the_turn_is_the_throw_s_and_the_oil_only_says_where():
    dry, oiled = bowlinghook_figures(throw(oil_m=0.0)), bowlinghook_figures(throw(oil_m=b.LANE_M))
    assert dry.outcome == "gutter" and dry.side_m == pytest.approx(b.HALF_M) and f"{dry.end_m:.1f}" == "12.8"
    assert dry.roll_m and f"{dry.roll_m:.1f}" == "6.2" and f"{dry.turned_deg:.1f}" == "7.0"
    # All oil: still sliding at the pins, half the turn done.
    assert oiled.roll_m is None and f"{oiled.turned_deg:.1f}" == "3.6" and f"{100 * oiled.side_m:.0f}" == "-33"
    for oil, revs, axis, speed in itertools.product((0.0, 3.0, 9.0, 12.2), (100, 350, 600), (20, 70), (5, 8)):
        t = throw(oil_m=oil, revs_rpm=revs, rotation_deg=axis, speed_m_s=speed)
        f = bowlinghook_figures(t)
        if f.roll_m is not None:
            assert f.turned_deg == pytest.approx(f.turn_deg, abs=1e-9)


def test_oil_a_metre_and_a_half_shorter_brings_the_ball_in_10_cm_farther_left_at_the_same_angle():
    f, short = bowlinghook_figures(PAGE), bowlinghook_figures(throw(oil_m=10.7))
    assert f"{100 * (short.side_m - f.side_m):.0f}" == "10" and short.outcome == "beside"
    assert short.entry_deg == pytest.approx(f.entry_deg, abs=1e-9)


def test_without_side_spin_nothing_turns():
    for change in ({"revs_rpm": 0.0}, {"rotation_deg": 0.0}):
        f = bowlinghook_figures(throw(**change))
        assert f.turn_deg == 0 and f.turned_deg == pytest.approx(0, abs=1e-9) and f.outcome == "gutter"
    # Sent all but straight ahead it comes to the pocket as it was sent, at a fifth of a degree.
    straight = bowlinghook_figures(throw(revs_rpm=0.0, aim_deg=0.2))
    assert straight.outcome == "pocket" and straight.entry_deg == pytest.approx(-0.2)


def test_more_than_two_degrees_into_the_pocket_take_spin():
    """Hooper (Physics Today 78 (10), 54): angles greater than 2° can be achieved only by spinning the ball. A straight
    ball's steepest way in from the lane's edge: 1.6° to the pocket's near side, 2.1° to its far side across the lane."""
    near, far = (math.degrees(math.atan((b.HALF_M + side) / b.LANE_M)) for side in (-b.POCKET_M[0], b.POCKET_M[1]))
    assert f"{near:.1f}" == "1.6" and f"{far:.1f}" == "2.1" and f"{far:.0f}" == "2"
    assert bowlinghook_figures(PAGE).entry_deg > far


def test_the_spin_s_slider_goes_as_far_as_the_bowlers_its_hint_names():
    """S. Ji et al. (arXiv:2210.06753): some 300 to 400 turns a minute for skilled players, up to 600 for two-handed ones."""
    skilled, two_handed = (300, 400), 600
    assert skilled[0] < PAGE.revs_rpm < skilled[1] < two_handed
    assert two_handed == b.REVS_RPM[1]


def test_a_faster_ball_turns_less_and_later():
    slow, fast = bowlinghook_figures(throw(speed_m_s=7.0)), bowlinghook_figures(throw(speed_m_s=9.0))
    assert slow.turn_deg > bowlinghook_figures(PAGE).turn_deg > fast.turn_deg
    assert slow.roll_m and fast.roll_m and slow.roll_m < 16 < fast.roll_m
    assert slow.side_m > 0 > fast.side_m


def test_a_real_ball_s_core_hooks_more_than_this_one():
    """real-world-physics-problems.com, Friction Case 3: 15 m, 37 cm, 3.3°, with a weight block and its centre of
    mass 1 mm beside the middle."""
    f = bowlinghook_figures(b.Throw(8.0, 30 * 60 / (2 * math.pi), 15.0, 12.0, 0.0))
    assert f.roll_m and f"{f.roll_m:.1f}" == "14.8"
    assert f"{f.entry_deg:.1f}" == "2.1" and f"{100 * f.side_m:.1f}" == "27.7"
    # What the page quotes of the other: more to the side and steeper.
    source = {"slides_m": 15, "side_cm": 37, "entry_deg": 3.3}
    assert source["side_cm"] > 28 and source["entry_deg"] > f.entry_deg


def test_a_ball_let_go_rolling_goes_straight_and_never_slides():
    # The rim exactly as fast as the ball, straight ahead.
    rpm = 6.0 / b.RADIUS_M * 60 / (2 * math.pi)
    legs = b.course(b.Throw(6.0, rpm, 0.0, 12.2, 0.0))
    assert [k.surface for k in legs] == ["rolling"] and b.figures(b.Throw(6.0, rpm, 0.0, 12.2, 0.0)).side_m == 0


@pytest.mark.parametrize(
    "t",
    [
        PAGE,
        throw(oil_m=0.0),
        throw(oil_m=b.LANE_M),
        throw(aim_deg=4.0),
        b.Throw(5.0, 600.0, 90.0, 6.0, 5.0),
        b.Throw(5.0, 600.0, 0.0, 6.0, 1.0),
        b.Throw(11.0, 600.0, 90.0, 12.2, 5.0),
    ],
)
def test_the_closed_forms_are_the_equations_of_motion_stepped(t: b.Throw):
    legs = b.course(t)
    over = legs[-1].start_s + legs[-1].lasts_s
    rim = 0.1085 * t.revs_rpm * 2 * math.pi / 60
    aim, axis = math.radians(-t.aim_deg), math.radians(t.rotation_deg - t.aim_deg)
    x, y = 0.0, 0.0
    vx, vy = t.speed_m_s * math.cos(aim), t.speed_m_s * math.sin(aim)
    wx, wy = rim * math.cos(axis), rim * math.sin(axis)
    dt = 1e-4
    for n in range(int(over / dt)):
        if n % 500 == 0:
            at = b.place(legs, n * dt)
            assert at.x_m == pytest.approx(x, abs=5e-3) and at.y_m == pytest.approx(y, abs=5e-3)
            assert at.vx_m_s == pytest.approx(vx, abs=5e-3) and at.vy_m_s == pytest.approx(vy, abs=5e-3)
            assert at.slip_m_s == pytest.approx(math.hypot(vx - wx, vy - wy), abs=5e-3)
        sx, sy = vx - wx, vy - wy
        slip = math.hypot(sx, sy)
        if slip > 3.5 * 0.2 * 9.80665 * dt:
            push = (0.04 if x < t.oil_m else 0.2) * 9.80665 * dt / slip
            vx, vy, wx, wy = vx - push * sx, vy - push * sy, wx + 2.5 * push * sx, wy + 2.5 * push * sy
        x, y = x + vx * dt, y + vy * dt
    assert abs(y) < b.HALF_M + 0.01 and x < b.LANE_M + 0.01


def test_every_throw_ends_at_the_pins_or_over_an_edge():
    ends = (b.SPEEDS_M_S, b.REVS_RPM, b.ROTATIONS_DEG, (0.0, 6.0, 12.2, b.LANE_M), b.AIMS_DEG)
    for v, revs, axis, oil, aim in itertools.product(*ends):
        f = bowlinghook_figures(b.Throw(v, revs, axis, oil, aim))
        if f.outcome == "gutter":
            assert abs(f.side_m) == pytest.approx(b.HALF_M) and f.end_m < b.LANE_M
        else:
            assert f.end_m == pytest.approx(b.LANE_M) and abs(f.side_m) <= b.HALF_M


def test_the_lane_and_the_ball_are_the_sources():
    assert pytest.approx(60 * 0.3048) == b.LANE_M and pytest.approx(1.0686 / 2) == b.HALF_M
    assert (b.OIL, b.DRY, b.RADIUS_M) == (0.04, 0.2, 0.1085) and b.POCKET_M == (0.013, 0.14)


def test_the_engine_refuses_what_the_page_does_not_offer():
    for change, words in (
        ({"speed_m_s": 4.0}, r"speed, m/s, is 5 to 11"),
        ({"revs_rpm": 601.0}, r"turns a minute is 0 to 600"),
        ({"rotation_deg": -1.0}, r"rotation, degrees, is 0 to 90"),
        ({"oil_m": 19.0}, r"oil's length, m, is 0 to 18\.288"),
        ({"aim_deg": 6.0}, r"aim, degrees, is 0 to 5"),
        ({"speed_m_s": math.nan}, "speed"),
    ):
        with pytest.raises(ValueError, match=words):
            throw(**change)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("bowlinghook")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [k for k, r in found.items() if r.derived] == ["turn"]
    said = {
        "slip": "5.754",
        "slides": "0.860",
        "oiled": "-0.335",
        "turn": "7.027",
        "stepped": "4.276",
        "real": "15.000",
    }
    assert {k: f"{r.expected:.3f}" for k, r in found.items()} == said


def test_the_sums_by_hand_in_the_checks_words_come_out():
    rim = 0.1085 * 350 * 2 * math.pi / 60
    part = rim * math.sqrt(0.5)
    assert f"{rim:.3f}" == "3.977" and f"{part:.3f}" == "2.812" and f"{0.1085 * 30:.3f}" == "3.255"
    slip = math.hypot(8 - part, part)
    assert f"{slip:.3f}" == "5.901" and f"{7 * 0.2 * 9.80665:.3f}" == "13.729"
    assert f"{2 * part:.3f}" == "5.624" and f"{2 * part / (40 + 2 * part):.4f}" == "0.1233"
    # All oil: the ball's speed ahead and to the left, the push that way, and the time to the pins.
    aim, axis = math.radians(2.75), math.radians(42.25)
    ahead, aside = 8 * math.cos(aim), -8 * math.sin(aim)
    slows = 0.04 * 9.80665 * (ahead - rim * math.cos(axis)) / slip
    pushes = 0.04 * 9.80665 * (rim * math.sin(axis) - aside) / slip
    t = (ahead - math.sqrt(ahead**2 - 2 * slows * 18.288)) / slows
    assert (f"{ahead:.3f}", f"{aside:.3f}", f"{slows:.3f}", f"{pushes:.3f}") == ("7.991", "-0.384", "0.336", "0.203")
    assert f"{t:.3f}" == "2.411" and f"{aside * t:.4f}" == "-0.9253" and f"{pushes * t * t / 2:.4f}" == "0.5906"
    assert f"{aside * t + pushes * t * t / 2:.4f}" == "-0.3347"
    # The settings in the sliders' units: the source's bowler, the other simulation's ball, the start's speed.
    spin = 60 / (2 * math.pi)
    assert f"{math.hypot(30, 30) * spin:.0f}" == "405" and f"{30 * spin:.0f}" == "286" and f"{8 * 3.6:.0f}" == "29"


def test_the_strike_s_zone_is_half_as_wide_at_two_degrees():
    """C. Hooper, "The perfect strike in tenpin bowling", Physics Today 78 (10), 54 (2025), from a study by the US
    Bowling Congress (2018): over 95 % within 5.0 to 7.6 cm of the head pin's middle at 6°, 5.7 to 7.0 cm at 2°."""
    at_six, at_two = (5.0, 7.6), (5.7, 7.0)
    assert (at_two[1] - at_two[0]) / (at_six[1] - at_six[0]) == pytest.approx(0.5)
    # The page's throw comes in within both, at an angle between.
    f = bowlinghook_figures(PAGE)
    assert at_two[0] < -100 * f.side_m < at_two[1] and 2 < f.entry_deg < 6
