"""The engine of eleven dots, one person against what its page states.

Every figure in the page's sentences is asserted here: the joints' angles and the sources they come from; 55 pairs on a
still picture, 13 left after a fifth of a second and 11 after a whole step cycle, the eight bones' and the trunk's three;
none left among wrists and ankles; every distance as before upside down, and the ankles' loops turned about; three pairs left
when the paths are scattered; the body's 5 cm up and down; the two chosen numbers. Then the refusals, and the checks with
what their sources say.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import pointwalker as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import biological_motion as engine
from staunlabor.domain.experiments import pointwalker_figures

pytestmark = pytest.mark.unit

PAGE = engine.Show()
CYCLE = [engine.pose(k / 400) for k in range(400)]
#: The two ends of each bone, in the order of `pose`.
BONES = {
    (1, 2): engine.UPPER_ARM,
    (2, 3): engine.FOREARM,
    (1, 4): engine.UPPER_ARM,
    (4, 5): engine.FOREARM,
    (6, 7): engine.THIGH,
    (7, 8): engine.SHANK,
    (6, 9): engine.THIGH,
    (9, 10): engine.SHANK,
}


def _forward(top, low) -> float:
    return math.degrees(math.atan2(low[0] - top[0], top[1] - low[1]))


def _swing(top: int, low: int) -> list[float]:
    return [_forward(dots[top], dots[low]) for dots in CYCLE]


def _apart(dots, a: int, b: int) -> float:
    return math.dist(dots[a], dots[b])


def test_the_page_starts_with_all_dots_upright_and_a_cycle_a_second():
    assert (PAGE.dots, PAGE.upside_down, PAGE.scattered, PAGE.cycle_s) == ("all", False, False, 1.0)


def test_every_bone_keeps_its_length_and_every_limb_hangs_where_it_belongs():
    for dots in CYCLE:
        for (a, b), length in BONES.items():
            assert _apart(dots, a, b) == pytest.approx(length)
        assert _apart(dots, 0, 1) == pytest.approx(0.052 + 0.065) and _apart(dots, 1, 6) == pytest.approx(0.288)


def test_the_lengths_make_a_whole_person():
    foot = 0.039
    whole = foot + engine.SHANK + engine.THIGH + engine.TRUNK + engine.NECK + engine.HEAD
    assert whole == pytest.approx(1.0)


def test_the_hip_goes_from_30_degrees_forward_at_the_heel_s_touch_to_10_back_half_a_cycle_later():
    hip = _swing(6, 7)
    assert hip[0] == max(hip) == pytest.approx(30.0)
    assert hip[200] == min(hip) == pytest.approx(-10.0)


def test_the_knee_bends_10_degrees_in_the_stance_and_60_in_the_swing():
    knee = [a - b for a, b in zip(_swing(6, 7), _swing(7, 8), strict=True)]
    assert max(knee) == pytest.approx(60.0) and knee.index(max(knee)) / 400 == engine.KNEE_AT == 0.72
    assert max(knee[40:140]) == pytest.approx(10.0)
    assert min(knee) > 0


def test_the_arm_swings_as_the_healthy_adults_and_with_the_opposite_leg():
    first, second = _swing(1, 2), _swing(1, 4)
    assert max(first) == pytest.approx(16.7) and min(first) == pytest.approx(-7.7)
    elbow = [b - a for a, b in zip(first, _swing(2, 3), strict=True)]
    assert max(elbow) == pytest.approx(27.4) and min(elbow) == pytest.approx(-0.6)
    # The first leg is farthest forward at 0: so is the second arm, and the first arm farthest back.
    assert second[0] == max(second) and first[0] == min(first)


def test_the_body_rises_and_sinks_5_cm_twice_a_cycle_highest_as_the_legs_pass():
    up = [dots[6][1] for dots in CYCLE]
    assert f"{175 * (max(up) - min(up)):.0f}" == "5"
    assert up[100] == pytest.approx(max(up)) and up[300] == pytest.approx(max(up))
    assert CYCLE[100][7][0] == pytest.approx(engine.THIGH * math.sin(math.radians(10)))
    # The lowest an ankle gets is the height of a standing foot.
    assert min(dots[8][1] for dots in CYCLE) == pytest.approx(0.039, abs=0.0005)
    assert engine.START_AT == 0.25
    # So at the start elbows, wrists and knees lie one behind the other, as the page says; the ankles do not.
    start = engine.pose(engine.START_AT)
    for left, right in ((2, 4), (3, 5), (7, 9)):
        assert start[left] == pytest.approx(start[right])
    assert math.dist(start[8], start[10]) > 0.05


def test_of_55_pairs_13_are_left_after_a_fifth_of_a_second_and_11_after_a_cycle():
    left = engine.pairs_left(PAGE)
    f = pointwalker_figures(PAGE)
    assert (f.dots, f.pairs, left[0]) == (11, 55, 55)
    assert (f.after_look, f.after_cycle) == (13, 11)
    assert engine.LOOK_S == 0.2 and left[40] == 13
    # What has moved apart never comes back.
    assert all(a >= b for a, b in itertools.pairwise(left))


def test_the_eleven_are_the_eight_bones_and_the_trunk_s_three():
    kept = set()
    for a in range(11):
        for b in range(a + 1, 11):
            lengths = [_apart(dots, a, b) for dots in CYCLE]
            if max(lengths) - min(lengths) <= engine.GIVE:
                kept.add((a, b))
    assert kept == set(BONES) | {(0, 1), (0, 6), (1, 6)}


def test_the_measure_is_two_thousandths_of_the_body_s_height_3_5_mm():
    assert engine.GIVE == 0.002 and round(1750 * engine.GIVE, 6) == 3.5


def test_a_slower_walker_shows_less_in_the_same_time():
    assert [pointwalker_figures(replace(PAGE, cycle_s=c)).after_look for c in (0.6, 1.0, 1.5, 3.0)] == [12, 13, 17, 20]


def test_fewer_dots_keep_fewer_pairs_and_wrists_and_ankles_none():
    seen = {name: pointwalker_figures(replace(PAGE, dots=name)) for name in ("inner", "ends", "ankles")}
    assert [(f.dots, f.pairs, f.after_cycle) for f in seen.values()] == [(7, 21, 7), (4, 6, 0), (2, 1, 0)]
    assert [f.turn for f in seen.values()] == [0, 1, 1]


def test_upside_down_every_distance_stays_and_the_ankles_go_round_the_other_way():
    for choice in engine.CHOICES:
        here = replace(PAGE, dots=choice)
        there = replace(here, upside_down=True)
        assert engine.pairs_left(there) == engine.pairs_left(here)
        assert engine.turn(there) == -engine.turn(here)
    still = engine.shifts(PAGE)
    for up, down in zip(
        engine.places(PAGE, still, 0.3), engine.places(replace(PAGE, upside_down=True), still, 0.3), strict=True
    ):
        assert down == pytest.approx((up[0], 1 - up[1]))


def test_scattered_every_dot_keeps_its_own_motion_and_mostly_only_the_trunk_s_three_pairs_are_left():
    loose = replace(PAGE, scattered=True)
    moved = engine.shifts(loose)
    for t in (0.0, 0.3, 0.8):
        for here, there, by in zip(engine.places(PAGE, moved, t), engine.pose(0.25 + t), moved, strict=True):
            assert (here[0] - there[0], here[1] - there[1]) == pytest.approx(by)
    assert pointwalker_figures(loose).after_cycle == 3 and pointwalker_figures(loose).turn == 1
    counts = [pointwalker_figures(replace(loose, seed=seed)).after_cycle for seed in range(1, 41)]
    assert min(counts) == 3 and max(counts) <= 4 and counts.count(3) >= 38


def test_the_scattered_dots_stay_in_the_drawing():
    for seed in range(1, 60):
        loose = replace(PAGE, scattered=True, seed=seed)
        moved = engine.shifts(loose)
        for k in range(20):
            for x, y in engine.places(loose, moved, k / 20):
                assert abs(x) < 0.56 and 0 < y < 1.02


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"dots": "none"}, "all, inner, ends or ankles"),
        ({"seed": 0}, "1 to 9999"),
        ({"seed": 1.5}, "1 to 9999"),
        ({"cycle_s": 0.5}, "0.6 to 3 seconds"),
        ({"cycle_s": math.nan}, "0.6 to 3 seconds"),
    ],
)
def test_what_cannot_be_shown_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_moment_that_is_no_number_is_refused():
    with pytest.raises(ValueError, match="is a number"):
        engine.pose(math.nan)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("pointwalker")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"hip": "30.0", "knee": "60.0", "arm": "16.7", "turn": "1.0", "bones": "11.0", "mirror": "-1.0"}
    assert {key: f"{r.expected:.1f}" for key, r in checked.items()} == said


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "30 degrees" in said["hip"] and "60 degrees" in said["knee"] and "16.7" in said["arm"]
    assert "clockwise" in said["turn"] and "Eleven" in said["bones"] and "impaired" in said["mirror"]
