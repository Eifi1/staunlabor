"""The walking crank's engine against the geometry its page states.

Every figure in the page's catalogue sentences is asserted here: Jansen's
thirteen lengths; the foot's path 67.9 cm wide and 22.5 cm high, within a
centimetre of the ground for 43 % of the turn and over 57 cm; the hip at 91.8 cm,
rising and falling 0.8 mm on six legs, 1.4 cm on four, 2.2 cm on two and 22.5 cm
on one; 142 cm a turn, a wheel of 92 cm rolling 577; the rod k 1.2 cm longer,
which stops the crank at 186.5°, and 2.9 cm shorter; the body's pivot at 38 and
11°, which nearly doubles the lift; the ten printed angles of one position; the
preprint's leg with its upper joint folded down; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import strandbeest_leg, strider_figures

pytestmark = pytest.mark.unit

#: How Jansen bred the lengths: legs with random rods, and how many of them were copied and combined
#: ("Fifteen hundred legs … selected the best 100", strandbeest.com, "leg system", archived on 22 July 2018).
RANDOM_LEGS, BEST_LEGS = 1500, 100

PAGE = strandbeest_leg.Walker()
Point = tuple[float, float]


def whole_path(w: strandbeest_leg.Walker) -> list[Point]:
    path = [p for p in strandbeest_leg.foot_path(w) if p is not None]
    assert len(path) == strandbeest_leg.STEPS
    return path


def direction(p: Point, q: Point) -> float:
    return math.degrees(math.atan2(q[1] - p[1], q[0] - p[0])) % 360


def test_the_page_starts_with_jansen_s_thirteen_numbers_on_six_legs():
    assert [getattr(PAGE, part) for part in "abcdefghijklm"] == [
        38, 41.5, 39.3, 40.1, 55.8, 39.4, 36.7, 65.7, 49, 50, 61.9, 7.8, 15,
    ]  # fmt: skip
    assert PAGE.legs == 6 and strandbeest_leg.LEGS == (1, 2, 4, 6)


def test_one_random_leg_in_fifteen_was_allowed_to_reproduce():
    assert (RANDOM_LEGS, BEST_LEGS) == (1500, 100) and RANDOM_LEGS / BEST_LEGS == 15


def test_every_rod_keeps_its_length_wherever_the_crank_stands():
    ends = {
        "m": ("axle", "pin"),
        "j": ("pin", "upper"),
        "b": ("pivot", "upper"),
        "e": ("upper", "outer"),
        "d": ("pivot", "outer"),
        "k": ("pin", "knee"),
        "c": ("pivot", "knee"),
        "f": ("outer", "heel"),
        "g": ("knee", "heel"),
        "h": ("heel", "foot"),
        "i": ("knee", "foot"),
    }
    for turn in range(0, 360, 7):
        leg = strandbeest_leg.pose(PAGE, turn)
        assert leg is not None
        joints = {"axle": (0.0, 0.0), **{name: getattr(leg, name) for name in leg.__dataclass_fields__}}
        for part, (p, q) in ends.items():
            assert math.dist(joints[p], joints[q]) == pytest.approx(getattr(PAGE, part), rel=1e-12), part
        # Jansen's leg: the upper joint over the body, the foot the lowest of all.
        assert leg.upper[1] > 0 and leg.foot[1] == min(y for _, y in joints.values())


def test_the_foot_s_path_is_68_cm_wide_22_high_and_flat_for_43_percent_of_the_turn():
    f = strider_figures(PAGE)
    assert f.width is not None and f.lift is not None and f.ground is not None
    assert f"{f.width:.1f}" == "67.9" and f"{f.width:.0f}" == "68"
    assert f"{f.lift:.1f}" == "22.5"
    assert f"{100 * f.ground:.0f}" == "43"
    path = whole_path(PAGE)
    low = min(y for _, y in path)
    near = [k for k, (_, y) in enumerate(path) if y <= low + strandbeest_leg.NEAR]
    assert strandbeest_leg.NEAR == 1.0
    assert f"{max(path[k][0] for k in near) - min(path[k][0] for k in near):.0f}" == "57"
    # One stretch without a gap, more than a third of the turn.
    gaps = [k for k in near if (k + 1) % strandbeest_leg.STEPS not in near]
    assert len(gaps) == 1 and f.ground > 1 / 3
    # On the ground the foot moves one way, and it comes back in less than half the turn.
    back = [k for k in range(len(path)) if path[(k + 1) % len(path)][0] > path[k][0]]
    assert set(near[:-1]) - {near[-1], gaps[0]} <= set(back)
    assert f"{100 * len(back) / len(path):.0f}" == "61"


def test_six_legs_carry_the_hip_within_a_millimetre_and_one_leg_drops_it_22_cm():
    wobble = {n: strider_figures(strandbeest_leg.Walker(legs=n)).wobble for n in strandbeest_leg.LEGS}
    assert {n: f"{w:.2f}" for n, w in wobble.items()} == {1: "22.46", 2: "2.19", 4: "1.44", 6: "0.08"}
    f = strider_figures(PAGE)
    assert f.hip is not None and f"{f.hip:.1f}" == "91.8" and f"{f.hip:.0f}" == "92"
    assert f.down == 2
    downs = {n: strider_figures(strandbeest_leg.Walker(legs=n)).down for n in strandbeest_leg.LEGS}
    assert downs == {1: 1, 2: 1, 4: 2, 6: 2}


def test_a_turn_carries_the_walker_142_cm_a_quarter_of_what_a_wheel_as_high_would_roll():
    f = strider_figures(PAGE)
    assert f.advance is not None and f.hip is not None
    assert f"{f.advance:.0f}" == "142"
    wheel = 2 * math.pi * f.hip
    assert f"{wheel:.0f}" == "577" and f"{wheel / f.advance:.1f}" == "4.1"
    # As far as a wheel 22.6 cm in radius.
    assert f"{f.advance / (2 * math.pi):.1f}" == "22.6"
    # A single leg ends the turn where it began.
    alone = strider_figures(strandbeest_leg.Walker(legs=1)).advance
    assert alone == pytest.approx(0.0, abs=1e-9)
    # At an even crank the walk is not quite even: up to 9 % faster and 13 % slower than its mean.
    walk = strandbeest_leg.gait(whole_path(PAGE), 6)
    way = [*walk.way, walk.advance]
    pace = [(b - a) * strandbeest_leg.STEPS / walk.advance for a, b in itertools.pairwise(way)]
    assert f"{max(pace):.2f}" == "1.09" and f"{min(pace):.2f}" == "0.87"


def test_the_rod_k_two_percent_longer_stops_the_crank_and_five_shorter_drags_the_foot():
    longer = strider_figures(strandbeest_leg.Walker(k=63.1))
    assert f"{100 * (63.1 / 61.9 - 1):.0f}" == "2"
    assert not longer.goes and longer.last_deg == 186.5 and longer.width is None and longer.advance is None
    shorter = strider_figures(strandbeest_leg.Walker(k=59.0))
    assert f"{100 * (59 / 61.9 - 1):.0f}" == "-5"
    assert f"{shorter.lift:.0f}" == "9" and f"{shorter.advance:.0f}" == "92"
    # Too short a crank arm to the knee, and the rods do not even meet at the start.
    nowhere = strider_figures(strandbeest_leg.Walker(c=43.3))
    assert not nowhere.goes and nowhere.last_deg is None


def test_a_body_2_percent_shorter_nearly_doubles_the_lift():
    theirs = strandbeest_leg.Walker(a=38 * math.cos(math.radians(11)), l=38 * math.sin(math.radians(11)))
    assert f"{math.hypot(38, 7.8):.1f}" == "38.8" and f"{math.degrees(math.atan2(7.8, 38)):.1f}" == "11.6"
    assert f"{100 * (1 - 38 / math.hypot(38, 7.8)):.0f}" == "2"
    lift = strider_figures(theirs).lift
    assert lift is not None and f"{lift:.1f}" == "39.6"


def test_the_rods_stand_at_the_ten_printed_angles():
    """Sünkün and others' table 1, second set: the body's pivot 38 away at 11°, the crank at 272.16°."""
    body = {"a": 38 * math.cos(math.radians(11)), "l": 38 * math.sin(math.radians(11))}
    leg = strandbeest_leg.pose(strandbeest_leg.Walker(**body), 272.16)
    assert leg is not None
    printed = {
        (leg.knee, leg.pin): 26.25,
        (leg.foot, leg.knee): 70.71,
        (leg.foot, leg.heel): 104.18,
        (leg.heel, leg.outer): 68.26,
        # The table gives this one from the other end.
        (leg.knee, leg.heel): 151.61,
        (leg.pivot, leg.outer): 151.82,
        (leg.knee, leg.pivot): 63.31,
        (leg.outer, leg.upper): 19.74,
        (leg.pivot, leg.upper): 65.55,
        (leg.pin, leg.upper): 114.45,
    }
    for (start, end), angle in printed.items():
        assert direction(start, end) == pytest.approx(angle, abs=0.011)


def test_the_preprint_s_step_belongs_to_the_leg_folded_the_other_way():
    """Wang's 43.3 and 0.202: the same lengths, the upper joint under the body."""
    path = []
    for k in range(361):
        turn = math.radians(k)
        pivot, pin = (-38.0, -7.8), (15 * math.cos(turn), 15 * math.sin(turn))
        upper = strandbeest_leg.meet(pin, 50.0, pivot, 41.5, 1)
        knee = strandbeest_leg.meet(pin, 61.9, pivot, 39.3, 1)
        assert upper is not None and knee is not None and upper[1] < 0
        outer = strandbeest_leg.meet(upper, 55.8, pivot, 40.1, 1)
        assert outer is not None
        heel = strandbeest_leg.meet(outer, 39.4, knee, 36.7, -1)
        assert heel is not None
        foot = strandbeest_leg.meet(knee, 49.0, heel, 65.7, 1)
        assert foot is not None
        path.append(foot)
    ys = [y for _, y in path]
    stance = [x for x, y in path if y <= min(ys) + 0.15 * (max(ys) - min(ys))]
    assert f"{max(stance) - min(stance):.1f}" == "43.3"
    assert f"{len(stance) / 361:.3f}" == "0.202"


def test_seven_moving_parts_on_ten_joints_leave_one_freedom():
    assert 3 * (8 - 1) - 2 * 10 == 1


def test_the_engine_refuses_what_no_leg_can_be():
    with pytest.raises(ValueError, match="1 to 200 cm"):
        strandbeest_leg.Walker(k=0.0)
    with pytest.raises(ValueError, match="1 to 200 cm"):
        strandbeest_leg.Walker(m=math.nan)
    for legs in (0, 3, 8, True):
        with pytest.raises(ValueError, match="1, 2, 4 or 6 legs"):
            strandbeest_leg.Walker(legs=legs)
    with pytest.raises(ValueError, match="angle is a number"):
        strandbeest_leg.pose(PAGE, math.inf)
    assert strandbeest_leg.meet((0.0, 0.0), 1.0, (0.0, 0.0), 1.0, 1) is None
    assert strandbeest_leg.meet((0.0, 0.0), 1.0, (3.0, 0.0), 1.0, 1) is None
    assert strandbeest_leg.meet((0.0, 0.0), 5.0, (8.0, 0.0), 5.0, 1) == pytest.approx((4.0, 3.0))


def test_a_leg_stops_wherever_a_pair_of_rods_no_longer_meets():
    stuck = {
        "upper": strandbeest_leg.Walker(j=100.0),
        "knee": strandbeest_leg.Walker(k=120.0),
        "outer": strandbeest_leg.Walker(e=90.0),
        "heel": strandbeest_leg.Walker(f=120.0),
        "foot": strandbeest_leg.Walker(h=100.0),
    }
    for joint, w in stuck.items():
        assert strandbeest_leg.pose(w, 0.0) is None, joint
        assert strider_figures(w).last_deg is None, joint


def test_the_five_checks_hold():
    found = results("strider")
    assert [r.key for r in found] == ["first_rod", "last_rod", "step_height", "path_width", "quiet_hip"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("strider")}
    assert f"{found['path_width'].expected:.2f}" == "67.91"
    assert f"{found['quiet_hip'].expected:.3f}" == "0.078"
    assert f"{found['step_height'].measured:.2f}" == "39.63"
    assert found["first_rod"].setting["turn_deg"] == found["last_rod"].setting["turn_deg"] == 272.16
    assert found["quiet_hip"].setting["legs"] == 6.0 and found["path_width"].setting["legs"] == 1.0
    for r in found.values():
        assert set(r.setting) == {*strandbeest_leg.HOLY, "legs", "turn_deg"}
