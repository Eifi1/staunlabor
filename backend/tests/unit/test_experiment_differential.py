"""The differential's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the bend of
20 degrees and 7.4 m with its 10 per cent more and less, the front wheels'
18 and 22 degrees, 2.36 m further in a quarter bend and 9.42 m in a full circle
whatever the radius, 11.7 m across at full lock; the small gears; the wheel on
ice that turns twice as fast, 5 per cent against 25 and 45; the pushes and the
torques in newtons; every wheel's circle about one centre by geometry; the
planet's kinematics and its balance by the teeth's own speeds and forces; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import car_differential as e

pytestmark = pytest.mark.unit

PAGE = e.Drive()


def test_the_page_s_bend_is_7_4_m_and_the_wheels_run_a_tenth_more_and_less():
    b = e.bend(PAGE)
    assert (PAGE.steer_deg, PAGE.track_m, PAGE.axle, PAGE.ice, PAGE.mu_ice, PAGE.slope) == (
        20.0,
        1.5,
        "open",
        "left",
        0.1,
        0.1,
    )
    assert f"{b.radius_m:.1f}" == "7.4"
    # For ten metres of the axle's middle.
    assert f"{10 * b.left_way:.1f}" == "11.0" and f"{10 * b.right_way:.1f}" == "9.0"
    assert f"{b.front_left_deg:.0f}" == "18" and f"{b.front_right_deg:.0f}" == "22"
    assert b.scrub == 0.0
    # The page's car, as its text gives it.
    assert (e.WHEELBASE_M, e.TYRE_RADIUS_M, e.TYRE_WIDTH_M, e.MASS_KG, e.DRIVEN_SHARE) == (2.7, 0.3, 0.2, 1400.0, 0.5)
    assert (e.SIDE_TEETH, e.SMALL_TEETH, e.PACE_M_S, e.MU_DRY) == (16, 10, 1.0, 0.9)


def test_the_outer_wheel_runs_2_36_m_further_in_a_quarter_bend_whatever_the_radius():
    for steer in (1.0, 7.0, 20.0, 32.0, -32.0):
        b = e.bend(replace(PAGE, steer_deg=steer))
        assert b.radius_m is not None
        quarter = abs(b.left_way - b.right_way) * math.pi / 2 * b.radius_m
        assert quarter == pytest.approx(b.quarter_m, rel=1e-12)
        assert 4 * quarter == pytest.approx(b.full_m, rel=1e-12)
    assert f"{e.bend(PAGE).quarter_m:.2f}" == "2.36" and f"{e.bend(PAGE).full_m:.2f}" == "9.42"
    # Only the track counts.
    assert e.bend(replace(PAGE, track_m=2.0)).full_m == pytest.approx(4 * math.pi, rel=1e-15)


def test_every_wheel_stands_square_to_the_line_from_the_one_centre():
    """The centre on the rear axle's line, ``R`` to the right; a front wheel at
    ``(±w/2, L)`` points along the tangent of its circle."""
    for steer in (3.0, 20.0, 32.0, -20.0):
        d = replace(PAGE, steer_deg=steer)
        b = e.bend(d)
        centre = 1 / b.curvature
        for x, angle in ((-d.track_m / 2, b.front_left_deg), (d.track_m / 2, b.front_right_deg)):
            a = math.radians(angle)
            along = (x - centre) * math.sin(a) + e.WHEELBASE_M * math.cos(a)
            assert along == pytest.approx(0, abs=1e-12)
        assert b.circle_m is not None
        far = max(math.hypot(x - centre, e.WHEELBASE_M) for x in (-d.track_m / 2, d.track_m / 2))
        assert b.circle_m == pytest.approx(2 * far + e.TYRE_WIDTH_M, rel=1e-12)


def test_at_full_lock_the_circle_is_11_7_m_across():
    b = e.bend(replace(PAGE, steer_deg=32.0))
    assert f"{b.circle_m:.1f}" == "11.7" and f"{b.radius_m:.1f}" == "4.3"
    assert e.MOST_STEER_DEG == 32.0


def test_the_cage_turns_at_the_wheels_average_and_the_small_gears_make_up_the_difference():
    for steer in (-32.0, 0.0, 20.0):
        b = e.bend(replace(PAGE, steer_deg=steer))
        assert b.left_rad_s + b.right_rad_s == pytest.approx(2 * b.cage_rad_s, rel=1e-15)
        # At the teeth: a side gear's rim runs as fast as the pin carries the small gear
        # plus, on one side, and minus, on the other, what the small gear turns on it.
        left_rim = b.left_rad_s * e.SIDE_TEETH
        right_rim = b.right_rad_s * e.SIDE_TEETH
        pin = b.cage_rad_s * e.SIDE_TEETH
        assert left_rim == pytest.approx(pin + b.small_rad_s * e.SMALL_TEETH, rel=1e-12)
        assert right_rim == pytest.approx(pin - b.small_rad_s * e.SMALL_TEETH, rel=1e-12)
    straight = e.bend(replace(PAGE, steer_deg=0.0))
    assert straight.small_rad_s == 0.0 and straight.radius_m is None and straight.circle_m is None
    assert straight.left_rad_s == straight.right_rad_s == straight.cage_rad_s
    assert straight.front_left_deg == straight.front_right_deg == 0.0


def test_a_right_bend_is_the_mirror_of_a_left_one():
    right, left = e.bend(replace(PAGE, steer_deg=17.0)), e.bend(replace(PAGE, steer_deg=-17.0))
    assert right.left_way == left.right_way and right.front_right_deg == -left.front_left_deg
    assert right.circle_m == left.circle_m and right.small_rad_s == -left.small_rad_s


def test_locked_the_tyres_scrub_a_tenth_of_the_way_on_the_page_s_bend():
    b = e.bend(replace(PAGE, axle="locked"))
    assert b.left_rad_s == b.right_rad_s == b.cage_rad_s and b.small_rad_s == 0.0
    assert f"{100 * b.scrub:.0f}" == "10"
    # Both together: the same 2.36 m in a quarter bend.
    assert b.radius_m is not None
    assert 2 * b.scrub * math.pi / 2 * b.radius_m == pytest.approx(b.quarter_m, rel=1e-12)
    assert e.bend(replace(PAGE, axle="locked", steer_deg=0.0)).scrub == 0.0


def test_with_one_wheel_on_ice_the_open_axle_climbs_5_per_cent_the_locked_one_25():
    s = e.start(PAGE)
    assert (s.mu_left, s.mu_right) == (0.1, 0.9)
    assert s.steepest_open == pytest.approx(0.05, rel=1e-12) and s.steepest_locked == pytest.approx(0.25, rel=1e-12)
    assert e.start(replace(PAGE, ice="none")).steepest_open == pytest.approx(0.45, rel=1e-12)
    assert e.start(replace(PAGE, ice="both")).steepest_locked == pytest.approx(0.05, rel=1e-12)
    assert e.start(replace(PAGE, slope=0.05)).climbs and not e.start(replace(PAGE, slope=0.051)).climbs
    assert e.start(replace(PAGE, slope=0.25, axle="locked")).climbs
    assert not e.start(replace(PAGE, slope=0.251, axle="locked")).climbs


def test_the_steepest_slope_is_where_the_push_equals_the_weight_s_share_whatever_the_mass():
    for ice in e.ICES:
        for axle in e.AXLES:
            s = e.start(replace(PAGE, ice=ice, axle=axle))
            limit = s.steepest_locked if axle == "locked" else s.steepest_open
            at = e.start(replace(PAGE, ice=ice, axle=axle, slope=limit))
            assert at.most_n == pytest.approx(at.need_n, rel=1e-12)


def test_on_the_page_s_slope_the_car_needs_1366_n_and_gets_683():
    s = e.start(PAGE)
    assert f"{s.need_n:.0f}" == "1366" and f"{s.most_n:.0f}" == "683"
    assert f"{s.left_n:.0f}" == f"{s.right_n:.0f}" == "342"
    assert f"{s.left_nm:.0f}" == f"{s.right_nm:.0f}" == "102"
    assert not s.climbs
    # The slippery wheel twice as fast as the cage, the other stands.
    assert s.left_rad_s == 2 * s.cage_rad_s and s.right_rad_s == 0.0
    mirrored = e.start(replace(PAGE, ice="right"))
    assert mirrored.left_rad_s == 0.0 and mirrored.right_rad_s == 2 * s.cage_rad_s
    locked = e.start(replace(PAGE, axle="locked"))
    assert locked.climbs and f"{locked.left_n:.0f}" == "342" and f"{locked.right_n:.0f}" == "1025"
    assert f"{locked.most_n:.0f}" == "3415"


def test_the_pushes_carry_the_slope_or_all_the_ground_can_take():
    for axle in e.AXLES:
        for ice in e.ICES:
            for slope in (0.0, 0.03, 0.1, 0.2, 0.3, 0.6):
                s = e.start(replace(PAGE, axle=axle, ice=ice, slope=slope))
                assert s.left_n <= s.mu_left * s.load_n * (1 + 1e-12)
                assert s.right_n <= s.mu_right * s.load_n * (1 + 1e-12)
                assert s.left_n + s.right_n == pytest.approx(s.need_n if s.climbs else s.most_n, rel=1e-12, abs=1e-9)
                assert s.left_rad_s + s.right_rad_s == pytest.approx(2 * s.cage_rad_s, rel=1e-15)
                if axle == "open":
                    assert s.left_nm == s.right_nm


def test_the_engine_refuses_what_no_car_does():
    for steer in (-33.0, 40.0, math.nan):
        with pytest.raises(ValueError, match="32 degrees"):
            e.Drive(steer_deg=steer)
    with pytest.raises(ValueError, match="1 to 2 m"):
        e.Drive(track_m=0.5)
    with pytest.raises(ValueError, match="open or locked"):
        e.Drive(axle="half")
    with pytest.raises(ValueError, match="under none"):
        e.Drive(ice="front")
    with pytest.raises(ValueError, match=r"0\.01 to 0\.9"):
        e.Drive(mu_ice=0.0)
    with pytest.raises(ValueError, match="60 per cent"):
        e.Drive(slope=0.7)


def test_the_six_checks_hold_and_are_the_figures_their_words_state():
    found = {r.key: r for r in results("differential")}
    assert list(found) == ["twice", "inner", "circle", "extra", "seventy", "locked"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, False, True]
    assert f"{found['twice'].expected:.2f}" == "6.67" and f"{1 / 0.3:.2f}" == "3.33"
    assert f"{found['inner'].expected:.1f}" == "32.4" and f"{found['inner'].setting['steer_deg']:.1f}" == "28.4"
    assert f"{found['circle'].expected:.1f}" == "11.7"
    r32 = 2.7 / math.tan(math.radians(32))
    assert f"{r32:.2f}" == "4.32" and f"{math.degrees(math.atan(2.7 / (r32 + 0.75))):.1f}" == "28.0"
    assert f"{found['extra'].expected:.2f}" == "9.42"
    r20 = 2.7 / math.tan(math.radians(20))
    assert f"{r20 + 0.75:.2f}" == "8.17" and f"{r20 - 0.75:.2f}" == "6.67"
    assert found["seventy"].expected == 70.0 and f"{found['seventy'].setting['mu_ice']:.3f}" == "0.068"
    assert found["locked"].expected == 25.0 and found["locked"].setting["slope"] == 0.25
