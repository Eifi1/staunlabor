"""The engine of the telescope that turns by turning a wheel, against what its page states.

Every figure in the page's sentences is asserted here: 103,415 turns of the wheel for one of the telescope and 25,854
for a quarter, however fast; the quarter turn in 14.1 minutes at full torque, 19.5 at half and 27.5 at a quarter of it,
beside NASA's 15; 5.5 minutes to the wheel's limit and 10.4 degrees a minute there; 264 N·m·s in a full wheel;
17.6 minutes until a steady 0.25 N·m has filled it, 48.9 until the rods have emptied it; ten minutes after the wheel is
full the telescope 30 degrees off its star; what a wheel that is already turning can and cannot do; the refusals; and
the closed forms against the two equations of motion stepped by hand.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import reactionwheel as page_checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import reaction_wheel as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
HOLD = e.Setup(scene="hold")


def _minutes(seconds: float | None) -> str:
    assert seconds is not None
    return f"{seconds / 60:.1f}"


def test_a_full_turn_costs_the_wheel_over_a_hundred_thousand_a_quarter_25854():
    f = e.figures(PAGE)
    assert f"{f.turns_per_turn:.0f}" == "103415" and f"{f.wheel_turns:.0f}" == "25854"
    # Rounded in the prose: over a hundred thousand, and some 26,000.
    assert 100_000 < f.turns_per_turn < 105_000 and round(f.wheel_turns, -3) == 26_000


def test_the_quarter_turn_takes_14_1_minutes_near_nasa_s_quarter_of_an_hour():
    f = e.figures(PAGE)
    assert _minutes(f.turn_s) == "14.1" and f"{f.turn_s:.0f}" == "847"
    assert "approximately 90 degrees in 15 minutes" in page_checks._MINUTE_HAND.quote
    assert f"{f.peak_deg_min:.1f}" == "10.4" and f.peak_rpm == pytest.approx(-3000.0, rel=1e-12)
    plan = e.turn(PAGE)
    assert plan is not None and _minutes(plan.ramp_s) == "5.5" and _minutes(plan.coast_s) == "3.1"


def test_only_the_duration_is_nasa_s_at_its_quickest_the_model_s_telescope_beats_the_minute_hand():
    f = e.figures(PAGE)
    minute_hand = 360 / 60
    assert f"{minute_hand:.0f}" == "6" and f"{f.peak_deg_min:.1f}" == "10.4"
    assert "at its fastest, Hubble only moves as quickly as the minute hand" in page_checks._MINUTE_HAND.quote


def test_gently_or_hard_the_wheel_turns_as_often():
    full, half, quarter = (e.figures(replace(PAGE, torque_nm=t)) for t in (0.8, 0.4, 0.2))
    assert full.wheel_turns == half.wheel_turns == quarter.wheel_turns
    assert [_minutes(f.turn_s) for f in (full, half, quarter)] == ["14.1", "19.5", "27.5"]
    assert [f"{abs(f.peak_rpm):.0f}" for f in (full, half, quarter)] == ["3000", "2656", "1878"]


@pytest.mark.parametrize("torque", [0.8, 0.4, 0.2])
def test_the_area_under_the_wheel_s_speed_is_its_turns(torque: float):
    s = replace(PAGE, torque_nm=torque)
    total, steps = e.figures(s).turn_s, 20_000
    assert total is not None
    step = total / steps
    turned = sum(e.moment(s, (k + 0.5) * step).wheel_rpm / 60 * step for k in range(steps))
    assert -turned == pytest.approx(e.figures(s).wheel_turns, rel=1e-7)


@pytest.mark.parametrize(
    "s",
    [
        PAGE,
        replace(PAGE, angle_deg=-120.0, torque_nm=0.3, start_rpm=1500.0),
        replace(PAGE, start_rpm=3000.0, wheel_kg_m2=3.0, craft_kg_m2=10_000.0),
    ],
)
def test_the_closed_form_is_the_two_equations_of_motion_stepped(s: e.Setup):
    """``I·dω/dt = τ`` and ``J·d(ω + Ω)/dt = −τ`` with the motor on, off and on the other way, and the angular momentum
    of telescope and wheel together what it was."""
    plan = e.turn(s)
    assert plan is not None
    way = math.copysign(1.0, s.angle_deg)
    omega, wheel, angle = 0.0, s.start_rpm * e.RPM, 0.0
    held = s.wheel_kg_m2 * wheel
    clock = 0.0
    for seconds, torque in ((plan.ramp_s, 1), (plan.coast_s, 0), (plan.ramp_s, -1)):
        steps = 2000
        dt = seconds / steps
        for _ in range(steps):
            push = way * torque * s.torque_nm
            speeds_up = push / s.craft_kg_m2
            angle += omega * dt + speeds_up * dt * dt / 2
            omega += speeds_up * dt
            wheel += (-push / s.wheel_kg_m2 - speeds_up) * dt
        clock += seconds
        now = e.moment(s, clock * (1 - 1e-12))
        assert now.angle_rad == pytest.approx(angle, rel=1e-8)
        assert now.wheel_rpm * e.RPM == pytest.approx(wheel, abs=1e-6)
        assert abs(now.wheel_rpm) <= e.MOST_RPM * (1 + 1e-9)
        together = s.craft_kg_m2 * now.rate_rad_s + s.wheel_kg_m2 * (now.rate_rad_s + now.wheel_rpm * e.RPM)
        assert together == pytest.approx(held, abs=1e-6)
    end = e.moment(s, clock + 1)
    assert end.phase == "done" and end.rate_rad_s == 0.0 and end.wheel_rpm == s.start_rpm
    assert math.degrees(end.angle_rad) == pytest.approx(s.angle_deg, rel=1e-12)


def test_a_wheel_at_its_limit_turns_the_telescope_one_way_only():
    stuck = replace(PAGE, start_rpm=-3000.0)
    assert e.turn(stuck) is None and e.figures(stuck).turn_s is None
    assert e.moment(stuck, 100.0) == e.Moment("blocked", 0.0, 0.0, -3000.0)
    assert e.lasts_s(stuck) == 0.0
    # The other way it has twice the room, and is a little quicker than a wheel at rest.
    other = e.figures(replace(stuck, angle_deg=-90.0)).turn_s
    assert _minutes(other) == "13.8"
    # Turning at 2000 already, it has a third of the room left: 27.7 minutes.
    assert _minutes(e.figures(replace(PAGE, start_rpm=-2000.0)).turn_s) == "27.7"


def test_no_angle_is_no_turn():
    still = replace(PAGE, angle_deg=0.0)
    assert e.moment(still, 5.0) == e.Moment("still", 0.0, 0.0, 0.0)
    assert e.figures(still).turn_s == 0.0 and e.figures(still).wheel_turns == 0.0


def test_held_against_a_quarter_newton_metre_the_wheel_is_full_after_17_6_minutes():
    f = e.figures(HOLD)
    assert f"{e.MOST_RPM * e.RPM:.0f}" == "314"
    assert f"{f.most_nms:.0f}" == "264" and _minutes(f.full_s) == "17.6" and f.empty_s is None
    before = e.moment(HOLD, 1055.0)
    assert before.phase == "loading" and before.angle_rad == 0.0 and before.wheel_rpm == pytest.approx(2998.4, abs=0.1)
    after = e.moment(HOLD, (f.full_s or 0) + 600)
    assert after.phase == "lost" and after.wheel_rpm == e.MOST_RPM
    assert f"{math.degrees(after.angle_rad):.0f}" == "30"
    assert math.degrees(e.moment(HOLD, e.lasts_s(HOLD)).angle_rad) == pytest.approx(90.0, rel=1e-9)


def test_the_lost_telescope_and_its_wheel_turn_as_one_body():
    full = e.figures(HOLD).full_s or 0.0
    now = e.moment(HOLD, full + 300)
    body = (HOLD.craft_kg_m2 + HOLD.wheel_kg_m2) * now.rate_rad_s
    assert body == pytest.approx(HOLD.load_nm * 300, rel=1e-12)


def test_the_rods_empty_a_full_wheel_in_48_9_minutes_and_hold_from_then_on():
    s = replace(HOLD, start_rpm=3000.0, rods=True)
    f = e.figures(s)
    assert _minutes(f.empty_s) == "48.9" and f.full_s is None
    assert e.moment(s, 1000.0).phase == "unloading" and 0 < e.moment(s, 1000.0).wheel_rpm < 3000
    assert e.moment(s, 3000.0) == e.Moment("empty", 0.0, 0.0, 0.0)
    assert e.lasts_s(s) == (f.empty_s or 0) + e.WATCH_S


def test_a_push_stronger_than_the_rods_fills_the_wheel_all_the_same():
    s = replace(HOLD, load_nm=0.4, rods=True)
    assert e.figures(s).full_s == pytest.approx(s.wheel_kg_m2 * e.MOST_RPM * e.RPM / 0.06, rel=1e-12)
    # From the other side the rods and the push both work towards naught first.
    back = replace(s, start_rpm=-1000.0)
    empty = e.figures(back).empty_s
    assert empty == pytest.approx(s.wheel_kg_m2 * 1000 * e.RPM / 0.74, rel=1e-12)
    assert e.moment(back, (empty or 0) + 1).phase == "loading"


def test_with_nothing_pushing_or_a_push_the_rods_just_match_the_wheel_goes_on_as_it_was():
    assert e.moment(replace(HOLD, load_nm=0.0, start_rpm=500.0), 1e4) == e.Moment(
        "level", 0.0, 0.0, pytest.approx(500.0)
    )
    matched = e.moment(replace(HOLD, load_nm=0.34, rods=True, start_rpm=500.0), 1e4)
    assert matched.phase == "level" and matched.wheel_rpm == pytest.approx(500.0)
    assert e.moment(replace(HOLD, rods=True), 10.0).phase == "empty"


def test_the_sources_say_what_the_page_says_of_hubble():
    assert "four 100-pound (45 kg) reaction wheel assemblies" in page_checks._WHEELS.quote
    # Two feet are the page's "about 60 cm".
    assert "approximately two feet wide" in page_checks._MINUTE_HAND.quote and round(2 * 30.48, -1) == 60
    assert "up to 3000 rpm" in page_checks._FLYWHEEL.quote
    assert "could contaminate" in page_checks._NO_PROPELLANT.quote
    assert "0-0.25 Nm" in page_checks._OUTSIDE.quote and PAGE.load_nm == 0.25
    assert "0.34 N-m" in page_checks._BARS.quote and e.RODS_NM == 0.34
    assert "86868" in page_checks._INERTIA.quote and PAGE.craft_kg_m2 == 86_868.0
    assert "0.8 Nm" in page_checks._WHEEL.quote and "0.84 kgm2" in page_checks._WHEEL.quote
    assert (PAGE.torque_nm, PAGE.wheel_kg_m2, e.MOST_RPM) == (0.8, 0.84, 3000.0)


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"scene": "roll"}, "turns or holds"),
        ({"angle_deg": 181.0}, "the angle"),
        ({"torque_nm": 0.05}, "the motor's torque"),
        ({"start_rpm": -3001.0}, "the wheel's speed"),
        ({"load_nm": math.nan}, "the torque from outside"),
        ({"wheel_kg_m2": 0.1}, "the wheel's moment"),
        ({"craft_kg_m2": 1e6}, "the telescope's moment"),
    ],
)
def test_what_cannot_be_is_refused(wrong: dict[str, object], says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**wrong)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="naught or later"):
        e.moment(PAGE, -1.0)


def test_the_checks_hold_and_say_their_figures():
    told = {r.key: r for r in results("reactionwheel")}
    assert all(r.deviation <= r.tolerance for r in told.values())
    assert {k: f"{r.measured:.0f}" for k, r in told.items()} == {
        "momentum": "264",
        "turns": "25854",
        "minute_hand": "847",
        "gentle": "1652",
        "saturation": "1056",
        "unloading": "2932",
    }
    assert f"{100 * told['minute_hand'].deviation:.1f}" == "5.9"
