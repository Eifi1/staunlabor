"""What a mirror swaps (``mirror_reversal.py``): every statement of the page ``mirrorswap``, the matrices against simpler
reckonings, and what the engine refuses."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.mirror_reversal import Matrix, Pose, PoseFigures, Vector, figures

ROUND = {"turn": "round", "angle_deg": 180.0}
OVER = {"turn": "over", "angle_deg": 180.0}


def angles(f: PoseFigures) -> list[float]:
    """Head, nose, hand."""
    return [round(value, 9) for value in (f.head_deg, f.nose_deg, f.hand_deg)]


def flat(matrix: Matrix | Vector) -> list[float]:
    return [round(value, 9) + 0.0 for row in matrix for value in (row if isinstance(row, tuple) else (row,))]


def times(a: Matrix, b: Matrix) -> list[float]:
    return [round(sum(a[i][k] * b[k][j] for k in range(3)), 9) + 0.0 for i in range(3) for j in range(3)]


def test_the_wall_mirror_turns_round_the_nose_alone():
    f = figures(Pose())
    assert angles(f) == [0, 180, 0]
    assert flat(f.image) == [1, 0, 0, 0, 1, 0, 0, 0, -1]
    assert f.sight_deg == pytest.approx(0, abs=1e-9)


def test_after_walking_round_the_right_hand_is_on_the_other_side():
    assert angles(figures(Pose(**ROUND))) == [0, 0, 180]


def test_after_going_over_it_is_the_head_and_no_longer_the_hand():
    assert angles(figures(Pose(**OVER))) == [180, 0, 0]


def test_the_mirror_on_the_floor_turns_round_the_head_and_the_one_at_the_side_the_hand():
    assert angles(figures(Pose("floor"))) == [180, 0, 0]
    assert angles(figures(Pose("side"))) == [0, 0, 180]


def test_a_turn_can_leave_every_direction_reversed():
    for f in (figures(Pose("floor", **ROUND)), figures(Pose("side", **OVER))):
        assert angles(f) == [180, 180, 180]
        assert f.swapped is None and f.sight_deg is None


@pytest.mark.parametrize("mirror", ["wall", "floor", "side"])
@pytest.mark.parametrize("turn", ["round", "over"])
def test_behind_one_mirror_some_direction_is_always_reversed(mirror, turn):
    for angle in range(0, 180, 7):
        f = figures(Pose(mirror, turn=turn, angle_deg=angle))
        assert f.determinant == pytest.approx(-1)
        assert max(angles(f)) > 0
        # What the turned you has along that direction, the image has against it.
        assert f.swapped is not None
        own = [sum(f.turned[i][k] * f.swapped[i] for i in range(3)) for k in range(3)]
        seen = [sum(f.image[i][k] * f.swapped[i] for i in range(3)) for k in range(3)]
        assert seen == pytest.approx([-value for value in own], abs=1e-9)


@pytest.mark.parametrize("turn", ["round", "over"])
def test_the_reversed_direction_turns_half_as_far_as_you(turn):
    for angle in (0, 1, 60, 90, 137, 180):
        assert figures(Pose(turn=turn, angle_deg=angle)).sight_deg == pytest.approx(angle / 2, abs=1e-9)


def test_two_mirrors_with_an_upright_joint_show_you_as_others_see_you():
    before, after = figures(Pose("corner")), figures(Pose("corner", **ROUND))
    assert before.determinant == pytest.approx(1)
    assert flat(before.image) == [-1, 0, 0, 0, 1, 0, 0, 0, -1]
    assert angles(before) == [0, 180, 180]
    assert angles(after) == [0, 0, 0]


def test_with_a_level_joint_the_image_stands_on_its_head_and_going_over_matches_it():
    level = {"mirror": "corner", "joint_deg": 90.0}
    assert angles(figures(Pose(**level))) == [180, 180, 0]
    assert angles(figures(Pose(**level, **OVER))) == [0, 0, 0]


def test_the_image_in_the_corner_rolls_twice_as_far_as_the_joint():
    for joint in (0, 10, 30, 45, 90):
        f = figures(Pose("corner", joint_deg=joint, **ROUND))
        assert angles(f) == [2 * joint, 0, 2 * joint]


def test_two_reflections_are_half_a_turn_round_the_joint():
    for joint in (0.0, 25.0, 90.0):
        axis = (math.sin(math.radians(joint)), math.cos(math.radians(joint)), 0.0)
        half_turn = [round(2 * axis[i] * axis[j] - (i == j), 9) + 0.0 for i in range(3) for j in range(3)]
        assert flat(figures(Pose("corner", joint_deg=joint)).image) == half_turn


def test_a_sheet_turned_to_the_mirror_reads_backwards_or_upside_down_and_a_foil_as_it_is():
    held, walked, over = (figures(Pose(**turn)) for turn in ({}, ROUND, OVER))
    assert times(held.image, held.turned) == [1, 0, 0, 0, 1, 0, 0, 0, -1]
    assert times(walked.image, walked.turned) == [-1, 0, 0, 0, 1, 0, 0, 0, 1]
    assert times(over.image, over.turned) == [1, 0, 0, 0, -1, 0, 0, 0, 1]


def test_every_matrix_keeps_lengths_and_right_angles():
    for pose in (Pose("corner", 33.0, "over", 71.0), Pose("side", turn="round", angle_deg=140.0)):
        for matrix in (figures(pose).image, figures(pose).turned):
            columns: Matrix = tuple(zip(*matrix, strict=True))  # type: ignore[assignment]
            assert times(columns, matrix) == [1, 0, 0, 0, 1, 0, 0, 0, 1]


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"mirror": "ceiling"}, "on the wall"),
        ({"turn": "sideways"}, "walk round or go over"),
        ({"joint_deg": 91.0}, "0 to 90"),
        ({"angle_deg": -1.0}, "0 to 180"),
        ({"angle_deg": math.nan}, "0 to 180"),
    ],
)
def test_it_refuses_what_the_page_cannot_ask(change, says):
    with pytest.raises(ValueError, match=says):
        Pose(**change)


def test_every_check_holds():
    checked = {r.key: r for r in results("mirrorswap")}
    assert list(checked) == ["front", "lake", "round", "hands", "rolled", "half"]
    for r in checked.values():
        assert r.deviation <= r.tolerance, r.key
