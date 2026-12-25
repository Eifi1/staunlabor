"""Getting up from a chair: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the person's 66 kg and 1.76 m, the centre of mass 15 cm
behind the heels with a straight back, the 46 degrees that are enough with the shins 20 degrees forward, 24 at 30, none
with the shins upright; 49 with other published mass shares; the 0.57 m/s without any lean; the joints' 110 N·m, all
in the knee when upright, 61 and 49 at 46 degrees; what a load, its place and a higher seat change; the studies' measured
figures beside the model's; the drawn way up; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rising_from_chair as chair
from staunlabor.domain.experiments import standup_figures

pytestmark = pytest.mark.unit

PAGE = chair.Setup()


def test_the_body_is_66_kg_and_1_76_m_tall():
    assert pytest.approx(chair.BODY_KG) == chair.FEET_KG + chair.SHANKS_KG + chair.THIGHS_KG + chair.TRUNK_KG
    # The published trunk with the head is 0.827 m long.
    tall = chair.ANKLE_HEIGHT_M + chair.SHANK_M + chair.THIGH_M + 0.827
    assert f"{tall:.2f}" == "1.76"
    assert f"{100 * chair.TRUNK_KG / chair.BODY_KG:.0f}" == "68"


def test_an_ordinary_chair_with_the_feet_about_under_the_knees_allows_no_slow_rise_with_a_straight_back():
    for shin, seat in itertools.product((0.0, 10.0, 20.0), (40.0, 45.0, 50.0)):
        assert standup_figures(chair.Setup(shin_deg=shin, seat_cm=seat)).verdict == "back"
    # The condition is needed: a high seat with the feet drawn well back lets it.
    assert standup_figures(chair.Setup(shin_deg=33.0, seat_cm=60.0)).verdict == "up"


def test_the_needed_speed_shown_is_rounded_up_so_that_typing_it_is_enough():
    """What the page does (``enoughSpeed``): 0.4426 m/s shown as 0.44 would still be too little."""
    s = replace(PAGE, shin_deg=25.0)
    assert f"{standup_figures(s).needed_m_s:.4f}" == "0.4426"
    assert standup_figures(replace(s, speed_m_s=0.44)).verdict == "back"
    assert standup_figures(replace(s, speed_m_s=0.45)).verdict == "up"


def test_with_a_straight_back_the_centre_lies_15_cm_behind_the_heels_and_nobody_gets_up():
    f = standup_figures(PAGE)
    assert (PAGE.lean_deg, PAGE.shin_deg, PAGE.seat_cm) == (0.0, 20.0, 40.0)
    assert f"{100 * f.ahead_m:.0f}" == "-15"
    assert f.verdict == "back" and f.reach_m == f.ahead_m
    assert f"{f.needed_m_s:.2f}" == "0.57" and f"{3.6 * f.needed_m_s:.0f}" == "2"


def test_46_degrees_are_enough_and_45_are_not():
    assert f"{standup_figures(PAGE).needed_deg:.1f}" == "45.8"
    assert standup_figures(replace(PAGE, lean_deg=46.0)).verdict == "up"
    assert standup_figures(replace(PAGE, lean_deg=45.0)).verdict == "back"
    exact = standup_figures(replace(PAGE, lean_deg=standup_figures(PAGE).needed_deg or 0.0))
    assert exact.ahead_m == pytest.approx(0, abs=1e-12) and exact.verdict == "up"


def test_the_feet_pulled_back_spare_half_the_lean_and_upright_shins_forbid_a_slow_rise():
    back = standup_figures(replace(PAGE, shin_deg=30.0))
    assert f"{back.needed_deg:.0f}" == "24"
    square = replace(PAGE, shin_deg=0.0)
    assert standup_figures(square).needed_deg is None
    assert f"{100 * standup_figures(square).ahead_m:.0f}" == "-29"
    assert f"{100 * standup_figures(replace(square, lean_deg=60.0)).ahead_m:.0f}" == "-11"
    # Somewhere between 15 and 16 degrees the 60 of the slider begin to be enough.
    assert standup_figures(replace(PAGE, shin_deg=15.0)).needed_deg is None
    assert standup_figures(replace(PAGE, shin_deg=16.0)).needed_deg is not None


def test_with_the_mass_shares_after_de_leva_it_were_49_degrees():
    """Feet 2.74, shanks 8.66, thighs 28.32 % and the rest (his men), at the same places, the thighs' centre at his 40.95 %
    from the hip."""
    knee = (0.05 + 0.433 * math.sin(math.radians(20)), math.cos(chair.thigh_angle(PAGE)))
    hip = knee[0] - 0.431 * knee[1]
    upright = 0.0274 * 0.13 + 0.0866 * (0.05 + 0.246 * math.sin(math.radians(20)))
    upright += 0.2832 * (knee[0] - 0.431 * (1 - 0.4095) * knee[1]) + 0.6028 * hip
    assert f"{math.degrees(math.asin(-upright / (0.6028 * 0.309))):.0f}" == "49"


def test_hip_and_knee_share_110_newton_metres_whatever_the_lean():
    upright = standup_figures(PAGE)
    assert upright.hip_nm == 0 and f"{upright.knee_nm:.0f}" == "110"
    enough = standup_figures(replace(PAGE, lean_deg=46.0))
    assert f"{enough.knee_nm:.0f}" == "61" and f"{enough.hip_nm:.0f}" == "49"
    for lean in (0.0, 10.0, 33.0, 60.0):
        assert standup_figures(replace(PAGE, lean_deg=lean)).sum_nm == pytest.approx(upright.sum_nm, rel=1e-12)


def test_a_load_adds_to_the_sum_the_same_on_the_back_and_in_the_hands():
    back = standup_figures(replace(PAGE, load_kg=10.0))
    hands = standup_figures(replace(PAGE, load_kg=10.0, load_at="hands"))
    assert f"{back.sum_nm:.0f}" == f"{hands.sum_nm:.0f}" == "131"
    assert back.sum_nm == pytest.approx(hands.sum_nm, rel=1e-12)
    assert f"{back.needed_deg:.0f}" == "55" and f"{hands.needed_deg:.0f}" == "19"


def test_a_higher_seat_needs_less_lean_and_less_moment():
    high = standup_figures(replace(PAGE, seat_cm=60.0))
    assert f"{high.needed_deg:.0f}" == "28" and f"{high.sum_nm:.0f}" == "93"


def test_the_moments_balance_the_weight_above_each_joint():
    """The floor's push under the centre, less the weight of what lies below the joint, turned about the joint."""
    s = replace(PAGE, lean_deg=40.0, load_kg=7.0, load_at="hands")
    p = chair.posture(s, 0)
    push = chair.BODY_KG + s.load_kg
    shin = math.radians(20)
    below = 1.91 * (p.knee[0] - 0.13) + 6.14 * (p.knee[0] - 0.05 - 0.246 * math.sin(shin))
    knee = (push * (p.knee[0] - p.centre[0]) - below) * chair.G0 / 2
    assert standup_figures(s).knee_nm == pytest.approx(knee, rel=1e-12)


def test_too_much_of_everything_carries_over_the_toes():
    assert standup_figures(chair.Setup(60.0, 35.0, 40.0, 0.0, 20.0, "hands")).verdict == "forward"
    assert standup_figures(chair.Setup(60.0, 35.0, 40.0, 0.8)).verdict == "forward"
    assert standup_figures(chair.Setup(60.0, 35.0)).verdict == "up"


def test_the_swing_is_what_a_falling_stick_needs_to_come_to_rest_upright():
    """``ẍ = (g/l)·x`` about the heels, stepped: from behind at the needed speed it creeps up and never passes."""
    f = standup_figures(replace(PAGE, lean_deg=30.0))
    assert f"{f.needed_m_s:.2f}" == "0.18" and f"{100 * f.ahead_m:.1f}" == "-4.5"
    x, v, dt = f.ahead_m, f.needed_m_s, 1e-5
    for _ in range(80_000):
        v += chair.G0 / f.height_m * x * dt / 2
        x += v * dt
        v += chair.G0 / f.height_m * x * dt / 2
    assert -0.003 < x < 0
    assert standup_figures(replace(PAGE, lean_deg=30.0, speed_m_s=0.17)).verdict == "back"
    assert standup_figures(replace(PAGE, lean_deg=30.0, speed_m_s=0.18)).verdict == "up"


def test_the_measured_people_beside_the_model():
    by_key = {r.key: r for r in results("standup")}
    assert f"{by_key['joints'].measured:.2f}" == "1.66" and by_key["joints"].expected == 1.53
    assert f"{by_key['young'].measured:.1f}" == "6.3" and by_key["young"].expected == 5.7
    assert f"{by_key['standing'].measured:.1f}" == "8.9" and by_key["standing"].expected == 10.0
    assert f"{by_key['enough'].measured:.1f}" == "45.8"
    assert f"{by_key['swing'].measured:.2f}" == "0.18"
    assert f"{by_key['anywhere'].measured:.0f}" == "131"
    assert all(r.deviation <= r.tolerance for r in by_key.values()) and len(by_key) == 6
    # Yoshioka's least hip moment with the knee's beside it, and the other way round: 1.52 and 1.49, "approximately 1.53".
    assert f"{0.24 + 1.28:.2f}" == "1.52" and f"{0.51 + 0.98:.2f}" == "1.49"


def test_the_drawn_way_up_starts_seated_ends_upright_and_stays_over_the_feet():
    for lean, shin, seat, load, at in itertools.product(
        (0.0, 20.0, 46.0, 60.0), (0.0, 20.0, 35.0), (30.0, 40.0, 60.0), (0.0, 10.0, 20.0), ("back", "hands")
    ):
        s = chair.Setup(lean, shin, seat, 0.0, load, at)
        assert chair.posture(s, 0).lean_deg == pytest.approx(lean, abs=1e-9)
        assert chair.posture(s, 0).centre[0] == pytest.approx(standup_figures(s).ahead_m, abs=1e-12)
        top = chair.posture(s, 1)
        assert top.lean_deg == pytest.approx(0, abs=1e-6)
        assert top.hip[0] == pytest.approx(top.knee[0]) and 0 <= top.centre[0] <= chair.FOOT_M
        if standup_figures(s).verdict == "up":
            ways = [chair.posture(s, k / 40).centre[0] for k in range(41)]
            assert min(ways) > -1e-9 and max(ways) <= chair.FOOT_M


@pytest.mark.parametrize(
    "bad",
    [
        {"lean_deg": -1.0},
        {"lean_deg": 61.0},
        {"shin_deg": 36.0},
        {"seat_cm": 29.0},
        {"speed_m_s": 0.9},
        {"load_kg": 21.0},
        {"load_at": "head"},
        {"lean_deg": math.nan},
    ],
)
def test_it_refuses_what_the_page_cannot_set(bad):
    with pytest.raises(ValueError, match=r"degrees|seat|speed|load"):
        replace(PAGE, **bad)


def test_it_refuses_to_rise_past_standing():
    with pytest.raises(ValueError, match="risen"):
        chair.posture(PAGE, 1.1)
