"""The pulled reel's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's reel (rims of 10 cm, 1 kg, a hub of
5 cm), which turns round at 60°, comes at 20° and goes at 80°, over 40 cm in 1.7 and 1.9 s at 1 N; the hubs of
2 and 9 cm with 78.5° and 25.8°; 10 cm of thread for 20 cm of way at a flat pull; the rims' slip from 5.0 N at
20°, and at 70° from 4.8 N, going away at 4 N and coming at 6 N; the thread's line on the floor. The equations
of motion are put together again from the forces, and the port's refusals and the checks are held.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pulled_reel as reel
from staunlabor.domain.experiments import yoyo_figures

pytestmark = pytest.mark.unit


def at(angle_deg: float, hub_m: float = 0.05, pull_n: float = 1.0, grip: float = 0.4) -> reel.YoyoFigures:
    return yoyo_figures(reel.Setup(angle_deg, hub_m, pull_n, grip))


def test_the_page_s_reel_comes_at_20_degrees_stays_at_60_and_goes_at_80():
    assert reel.Setup() == reel.Setup(20.0, 0.05, 1.0, 0.4)
    assert reel.RIM_M == 0.1 and reel.MASS_KG == 1.0 and reel.INERTIA == 0.5 and reel.REACH_M == 0.4
    assert f"{reel.MASS_KG * reel.G:.1f}" == "9.8"
    assert (at(20).way, at(60).way, at(80).way) == ("toward", "still", "away")
    assert f"{at(20).turning_deg:.1f}" == "60.0"
    assert f"{at(20).accel_m_s2:.2f}" == "0.29" and f"{at(80).accel_m_s2:.2f}" == "-0.22"
    assert f"{at(20).reach_s:.1f}" == "1.7" and f"{at(80).reach_s:.1f}" == "1.9"
    still = at(60)
    assert still.accel_m_s2 == still.spin_rad_s2 == still.meets_m == 0.0
    assert still.reach_s is still.end_m_s is still.per_pull is None


def test_a_thin_hub_turns_round_at_a_steep_angle_and_a_thick_one_at_a_flat_one():
    assert f"{at(20, 0.02).turning_deg:.1f}" == "78.5"
    assert f"{at(20, 0.09).turning_deg:.1f}" == "25.8"


def test_the_turning_angle_knows_neither_pull_nor_friction():
    for pull in (0.5, 1.0, 1.2):
        for grip in (0.2, 0.4, 1.0):
            assert (at(59, pull_n=pull, grip=grip).way, at(61, pull_n=pull, grip=grip).way) == ("toward", "away")


def test_the_reel_is_faster_than_the_hand_twice_at_a_flat_pull():
    assert at(0).per_pull == pytest.approx(2.0, rel=1e-12)
    assert f"{at(20).per_pull:.1f}" == "2.3"
    assert at(80).per_pull < 0
    for angle in (0, 20, 45, 70, 90):
        f = at(angle)
        # The hand's work, 1 N along the thread it draws, is all the reel's motion, rolling and turning.
        work = 1.0 * reel.REACH_M / abs(f.per_pull)
        assert work == pytest.approx(0.5 * (1 + 0.5) * f.end_m_s**2, rel=1e-12)
        # Rolling 40 cm, it winds up (coming) or lets out (going) half as much: the hub is half the rim.
        assert f.spin_rad_s2 * 0.05 == pytest.approx(-f.accel_m_s2 / 2, rel=1e-12)


def test_the_thread_s_line_meets_the_floor_behind_the_foot_on_it_or_before_it():
    assert at(0).meets_m is None
    assert at(30).meets_m < 0 == at(60).meets_m < at(80).meets_m
    assert f"{100 * at(30).meets_m:.1f}" == "-7.3" and f"{100 * at(80).meets_m:.1f}" == "3.3"
    # From the hub's edge, where the thread leaves, down along the thread to the floor.
    for angle in (10, 45, 85):
        a = math.radians(angle)
        x, y = 0.05 * math.sin(a), 0.1 - 0.05 * math.cos(a)
        assert at(angle).meets_m == pytest.approx(x - y / math.tan(a), rel=1e-12)


def test_a_hard_pull_makes_the_rims_slip_and_brings_the_reel_at_70_degrees_too():
    assert f"{at(20).slip_pull_n:.1f}" == "5.0"
    assert f"{at(70).slip_pull_n:.1f}" == "4.8"
    gentle, hard = at(70, pull_n=4.0), at(70, pull_n=6.0)
    assert (gentle.way, gentle.slips) == ("away", False)
    assert (hard.way, hard.slips) == ("toward", True)
    assert hard.spin_rad_s2 > 0, "it comes with its rims spinning backwards, letting the thread out"
    # So the thread's line decides only while the rims hold: the page's steep pull, 80 degrees, comes at 8 N.
    assert (at(80, pull_n=8.0).way, at(80, pull_n=8.0).slips) == ("toward", True)
    # Straight up nothing draws it to the hand, however hard the pull.
    assert at(90, pull_n=8.0).way == "away"
    # At the turning angle it spins on the spot at the limit, and comes beyond it.
    assert at(60, pull_n=4.6).way == "still" and at(60, pull_n=4.7).way == "toward"


def test_the_motion_is_newton_s_from_the_forces_and_jumps_nowhere():
    for angle in (0, 20, 45, 60, 75, 90):
        a = math.radians(angle)
        for pull in (0.5, 3.0, 8.0):
            for grip in (0.1, 0.4, 1.0):
                f = at(angle, pull_n=pull, grip=grip)
                friction = pull * math.cos(a) - f.accel_m_s2
                push = 9.81 - pull * math.sin(a)
                assert push > 0
                assert -1e-12 <= friction <= grip * push + 1e-12
                assert pull * 0.05 - friction * 0.1 == pytest.approx(0.5 * 0.01 * f.spin_rad_s2, abs=1e-12)
                # The foot of the reel slips away from the hand's pull only where the rims slip.
                assert (f.accel_m_s2 + f.spin_rad_s2 * 0.1 > 1e-9) == f.slips
        limit = at(angle).slip_pull_n
        if limit < 8:
            assert at(angle, pull_n=limit * (1 - 1e-9)).accel_m_s2 == pytest.approx(
                at(angle, pull_n=limit * (1 + 1e-9)).accel_m_s2, abs=1e-6
            )


def test_the_engine_refuses_what_the_page_cannot_pull():
    with pytest.raises(ValueError, match="0 to 90 degrees"):
        reel.Setup(angle_deg=-1.0)
    with pytest.raises(ValueError, match="0 to 90 degrees"):
        reel.Setup(angle_deg=math.nan)
    with pytest.raises(ValueError, match="1 to 9 cm"):
        reel.Setup(hub_m=0.1)
    with pytest.raises(ValueError, match=r"0\.5 to 8 newtons"):
        reel.Setup(pull_n=9.9)
    with pytest.raises(ValueError, match=r"0\.1 to 1"):
        reel.Setup(grip=0.0)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("yoyo")}
    assert list(found) == ["flat", "steep", "turning", "slip", "slick", "work"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    said = {"flat": "0.586", "steep": "-0.435", "turning": "78.463", "slip": "5.009", "slick": "2.576", "work": "0.516"}
    assert {key: f"{r.expected:.3f}" for key, r in found.items()} == said
    assert f"{100 * found['slick'].setting['hub_m']:.2f}" == "6.02"
    # Allain's angle, read off his film, and the floor assumed for it.
    assert (found["slick"].setting["angle_deg"], found["slick"].setting["grip"]) == (53.0, 0.2)
    assert f"{found['turning'].expected:.2f}" == "78.46"
