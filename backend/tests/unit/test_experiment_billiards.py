"""Coriolis at the billiard table: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import billiards as b
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

SHOT = b.Shot()


def _rolling(cut: float) -> float:
    return b.figures(b.Shot(cut_deg=cut, tip=b.ROLLING_TIP)).cue_deg


def test_the_page_starts_with_a_rolling_cue_ball_at_2_m_s_meeting_the_object_ball_half_full_on_a_cloth_of_0_2():
    assert (SHOT.cut_deg, SHOT.tip, SHOT.speed_m_s, SHOT.friction) == (30.0, 0.4, 2.0, 0.2)
    diameter = b.BALL_DIAMETER_M
    assert diameter == pytest.approx(2.25 * 0.0254, rel=1e-12)
    assert b.figures(SHOT).fraction == pytest.approx(0.5, rel=1e-12)


def test_the_cue_struck_two_fifths_of_the_radius_above_the_centre_makes_it_roll_and_below_it_draw():
    assert b.spin_ratio(0.4) == pytest.approx(1.0, rel=1e-15)
    assert b.spin_ratio(0.0) == 0.0
    assert b.spin_ratio(-0.4) == pytest.approx(-1.0, rel=1e-15)
    # J·h = (2/5)·m·R²·ω with J = m·v: R·ω/v = (5/2)·h/R.
    for tip in (-0.5, -0.2, 0.1, 0.5):
        assert b.spin_ratio(tip) == pytest.approx(tip / (2 / 5), rel=1e-15)


def test_the_hit_keeps_momentum_and_energy_and_gives_the_object_ball_the_part_along_the_centres():
    for cut in (0.0, 10.0, 30.0, 60.0, 85.0):
        h = b.hit(b.Shot(cut_deg=cut, tip=0.0))
        assert h.cue.vx_m_s + h.target.vx_m_s == pytest.approx(0.0, abs=1e-15)
        assert h.cue.vy_m_s + h.target.vy_m_s == pytest.approx(2.0, rel=1e-14)
        energy = h.cue.vx_m_s**2 + h.cue.vy_m_s**2 + h.target.vx_m_s**2 + h.target.vy_m_s**2
        assert energy == pytest.approx(4.0, rel=1e-14)
        phi = math.radians(cut)
        assert math.hypot(h.target.vx_m_s, h.target.vy_m_s) == pytest.approx(2 * math.cos(phi), abs=1e-15)
        # The cue ball's centre one diameter back along the line of centres.
        assert math.hypot(h.cue.x_m, h.cue.y_m) == pytest.approx(b.BALL_DIAMETER_M, rel=1e-14)


def test_struck_without_spin_the_two_balls_part_at_90_degrees_and_the_cue_ball_runs_straight_along_the_tangent():
    for cut in (5.0, 30.0, 40.0, 70.0):
        shot = b.Shot(cut_deg=cut, tip=0.0)
        f = b.figures(shot)
        assert f.between_deg == pytest.approx(90.0, abs=1e-12)
        assert f.cue_deg == pytest.approx(90.0 - cut, abs=1e-12)
        assert f.bend_deg == pytest.approx(0.0, abs=1e-12)
        # It slows to 5/7 of its speed along the tangent line, and rolls.
        assert f.cue_speed_m_s == pytest.approx(5 / 7 * 2.0 * math.sin(math.radians(cut)), rel=1e-14)


def test_rolling_after_a_half_ball_hit_the_cue_ball_leaves_at_33_7_degrees_and_bends_26_3_degrees():
    f = b.figures(SHOT)
    assert f.cue_deg == pytest.approx(33.67, abs=0.005)
    assert f.target_deg == pytest.approx(30.0, abs=1e-12)
    assert f.between_deg == pytest.approx(63.67, abs=0.005)
    assert f.bend_deg == pytest.approx(26.33, abs=0.005)
    # For a quarter's and three quarters' hit, 27.3° and 27.6°.
    assert _rolling(math.degrees(math.asin(0.75))) == pytest.approx(27.27, abs=0.005)
    assert _rolling(math.degrees(math.asin(0.25))) == pytest.approx(27.63, abs=0.005)


def test_the_rolling_cue_ball_leaves_at_most_33_7_degrees_at_a_cut_of_28_1_degrees():
    angles = {cut / 100: _rolling(cut / 100) for cut in range(0, 8501, 1)}
    top = max(angles, key=angles.__getitem__)
    assert angles[top] == pytest.approx(33.75, abs=0.005)
    assert top == pytest.approx(28.13, abs=0.01)
    # A full hit: it follows straight on; between a quarter and three quarters' hit, 27° to 34°.
    assert angles[0.0] == 0.0
    between = [a for cut, a in angles.items() if 14.48 <= cut <= 48.59]
    assert min(between) > 27.2 and max(between) < 33.75


def test_the_rolling_angle_is_wallace_and_schroeder_s_formula_for_every_cut():
    for cut in (1.0, 10.0, 25.0, 45.0, 60.0, 80.0):
        phi = math.radians(cut)
        hand = math.degrees(math.atan(math.sin(phi) * math.cos(phi) / (math.sin(phi) ** 2 + 2 / 5)))
        assert _rolling(cut) == pytest.approx(hand, rel=1e-12)


def test_drawn_after_a_half_ball_hit_the_cue_ball_comes_back_at_109_1_degrees():
    f = b.figures(b.Shot(tip=-0.4))
    assert f.cue_deg == pytest.approx(109.1, abs=0.05)
    assert f.bend_deg == pytest.approx(-49.1, abs=0.05)


def test_after_a_full_hit_the_cue_ball_stops_follows_at_2_7_of_its_speed_or_comes_back_as_fast():
    stop = b.figures(b.Shot(cut_deg=0.0, tip=0.0))
    assert stop.stopped and stop.cue_speed_m_s == 0.0 and stop.cue_slide_s == 0.0
    follow = b.figures(b.Shot(cut_deg=0.0, tip=0.4))
    assert not follow.stopped
    assert follow.cue_deg == 0.0 and follow.cue_speed_m_s == pytest.approx(2 / 7 * 2.0, rel=1e-14)
    draw = b.figures(b.Shot(cut_deg=0.0, tip=-0.4))
    assert draw.cue_deg == 180.0 and draw.cue_speed_m_s == pytest.approx(2 / 7 * 2.0, rel=1e-14)
    for f in (stop, follow, draw):
        assert f.bend_deg == 0.0
        assert f.target_speed_m_s == pytest.approx(5 / 7 * 2.0, rel=1e-14)


def test_the_final_velocity_is_five_sevenths_of_the_velocity_and_two_sevenths_of_the_spin_whatever_the_cloth():
    for tip in (-0.5, -0.4, 0.0, 0.2, 0.4, 0.5):
        shot = b.Shot(cut_deg=35.0, tip=tip)
        h = b.hit(shot)
        w = b.spin_ratio(tip) * shot.speed_m_s
        assert h.cue.fx_m_s == pytest.approx(5 / 7 * h.cue.vx_m_s, rel=1e-14)
        assert h.cue.fy_m_s == pytest.approx(5 / 7 * h.cue.vy_m_s + 2 / 7 * w, rel=1e-13, abs=1e-15)
        angle = b.figures(shot).cue_deg
        # Neither the speed nor the cloth changes where it goes.
        for speed, friction in ((0.5, 0.2), (4.0, 0.2), (2.0, 0.1), (2.0, 0.4)):
            other = b.figures(b.Shot(cut_deg=35.0, tip=tip, speed_m_s=speed, friction=friction))
            assert other.cue_deg == pytest.approx(angle, rel=1e-12, abs=1e-12)


def test_while_it_slides_the_cue_ball_runs_on_a_parabola_and_then_straight():
    cue = b.hit(SHOT).cue
    a = math.hypot(cue.ax_m_s2, cue.ay_m_s2)
    assert a == pytest.approx(0.2 * G, rel=1e-14)
    # The slip u₀ = v₀ − w₀ against which the cloth pulls: its direction is the acceleration's.
    ux, uy = cue.vx_m_s, cue.vy_m_s - 2.0
    assert cue.ax_m_s2 * uy == pytest.approx(cue.ay_m_s2 * ux, rel=1e-13)
    assert cue.slide_s == pytest.approx(2 * math.hypot(ux, uy) / (7 * 0.2 * G), rel=1e-14)
    h = 1e-3
    for t in (0.01, 0.1, 0.2, cue.slide_s - 2 * h):
        (x0, y0), (x1, y1), (x2, y2) = (b.position(cue, t + k * h) for k in range(3))
        assert ((x2 - 2 * x1 + x0) / h**2, (y2 - 2 * y1 + y0) / h**2) == pytest.approx(
            (cue.ax_m_s2, cue.ay_m_s2), rel=1e-6
        )
    for t in (cue.slide_s + 0.01, 1.0, 3.0):
        (x0, y0), (x1, y1) = b.position(cue, t), b.position(cue, t + h)
        assert ((x1 - x0) / h, (y1 - y0) / h) == pytest.approx((cue.fx_m_s, cue.fy_m_s), rel=1e-8)
    assert b.position(cue, 0.0) == (cue.x_m, cue.y_m)


def test_the_curve_lasts_a_quarter_second_and_it_rolls_26_cm_from_where_it_struck():
    f = b.figures(SHOT)
    assert f.cue_slide_s == pytest.approx(0.25, abs=0.005)
    assert f.cue_roll_m * 100 == pytest.approx(26.0, abs=0.05)
    assert f.cue_speed_m_s == pytest.approx(1.12, abs=0.005)
    # Twice as fast, four times as far; twice the friction, half.
    assert b.figures(b.Shot(speed_m_s=4.0)).cue_roll_m == pytest.approx(4 * f.cue_roll_m, rel=1e-12)
    assert b.figures(b.Shot(friction=0.4)).cue_roll_m == pytest.approx(f.cue_roll_m / 2, rel=1e-12)


def test_a_ball_sliding_without_spin_rolls_after_twelve_forty_ninths_of_v_squared_over_mu_g_50_cm_at_2_m_s():
    full = b.figures(b.Shot(cut_deg=0.0, tip=0.0))
    assert full.target_roll_m == pytest.approx(12 / 49 * 2.0**2 / (0.2 * G), rel=1e-14)
    assert full.target_roll_m * 100 == pytest.approx(50.0, abs=0.06)
    assert full.target_slide_s == pytest.approx(2 * 2.0 / (7 * 0.2 * G), rel=1e-14)
    # After a half-ball hit, the object ball at v·cos 30°: 37 cm.
    assert b.figures(SHOT).target_roll_m * 100 == pytest.approx(37.5, abs=0.05)


def test_the_shot_refuses_what_it_cannot_be():
    with pytest.raises(ValueError):
        b.Shot(cut_deg=-1.0)
    with pytest.raises(ValueError):
        b.Shot(cut_deg=89.0)
    with pytest.raises(ValueError):
        b.Shot(tip=0.6)
    with pytest.raises(ValueError):
        b.Shot(speed_m_s=0.0)
    with pytest.raises(ValueError):
        b.Shot(friction=1.0)
    with pytest.raises(ValueError):
        b.position(b.hit(SHOT).cue, -0.1)


def test_the_billiards_checks_hold_within_their_tolerances_and_state_what_their_words_say():
    found = {r.key: r for r in checks.results("billiards")}
    assert set(found) == {"stun", "half_ball", "widest", "draw", "roll", "bend"}
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert found["stun"].measured == pytest.approx(90.0, abs=1e-12)
    assert found["half_ball"].measured == pytest.approx(33.67, abs=0.005)
    assert found["widest"].measured == pytest.approx(33.749, abs=0.0005)
    assert found["widest"].setting["cut_deg"] == 28.13
    assert found["draw"].measured == pytest.approx(109.11, abs=0.005)
    assert found["roll"].measured == pytest.approx(0.4995, abs=0.00005)
    assert found["bend"].measured == pytest.approx(0.2523, abs=0.00005)
