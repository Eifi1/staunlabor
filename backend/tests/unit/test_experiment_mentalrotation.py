"""Turning in the head: the engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: Shepard and Metzler's 60° a second, 1 s and 4 to 6 s and
the 36 to 60° a second these stand for; Ganis and Kievit's four times, their line and its 105° a second; the page's 120°
in 3 s, two thirds of it turning, 17 ms a degree; the mirrored pair's second more and its 7 or 8 cubes of ten; the things
themselves, their drawing and that no cube of it is hidden; the visitor's run and its line; the refusals; the checks.
"""

from __future__ import annotations

import math
import statistics
from collections import Counter
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import mental_rotation as mr
from staunlabor.domain.experiments import (
    mentalrotation_faces,
    mentalrotation_figures,
    mentalrotation_fit,
    mentalrotation_session,
    mentalrotation_turned_back,
)

pytestmark = pytest.mark.unit

PAGE = mr.Pair()
THINGS = range(len(mr.SHAPES))


def _cubes(shape: int) -> list[tuple[int, int, int]]:
    """The thing's cubes, spelt out from its steps."""
    at = (0, 0, 0)
    row = [at]
    for step in mr.SHAPES[shape]:
        by = [int(step.lower() == axis) * (1 if step.islower() else -1) for axis in "xyz"]
        at = (at[0] + by[0], at[1] + by[1], at[2] + by[2])
        row.append(at)
    return row


def test_the_page_starts_with_shepard_and_metzler_s_rate_a_third_of_a_turn_apart():
    assert (PAGE.angle_deg, PAGE.rate_deg_s, PAGE.start_s) == (120.0, 60.0, 1.0)
    assert not PAGE.mirrored and PAGE.in_depth
    f = mentalrotation_figures(PAGE)
    assert (f.turn_s, f.answer_s, f.turn_share, f.half_turn_s) == (2.0, 3.0, pytest.approx(2 / 3), 4.0)
    assert f"{f.ms_a_degree:.0f}" == "17" and f.fitting == 10


def test_their_span_at_half_a_turn_stands_for_36_to_60_degrees_a_second():
    assert (mr.RATE_1971, mr.START_1971_S, mr.HALF_TURN_1971_S) == (60.0, 1.0, (4.0, 6.0))
    assert [180 / (end - mr.START_1971_S) for end in mr.HALF_TURN_1971_S] == [60.0, 36.0]


def test_the_later_measurement_gives_the_line_its_authors_print():
    assert mr.TIMES_2015_S == (1.801, 2.415, 3.026, 3.191) and mr.ANGLES_2015 == (0.0, 50.0, 100.0, 150.0)
    assert mr.SPREAD_2015_S == (0.077, 0.106, 0.120, 0.117)
    line = mr.line(list(zip(mr.ANGLES_2015, mr.TIMES_2015_S, strict=True)))
    assert f"{line.ms_a_degree:.2f}" == "9.56" and f"{line.rate:.0f}" == "105"
    # The last 50° cost only 165 ms, the first two 614 and 611: the line bends.
    steps = [round(1000 * (b - a)) for a, b in pairwise(mr.TIMES_2015_S)]
    assert steps == [614, 611, 165]


def test_a_mirrored_pair_takes_a_second_more_and_seven_or_eight_cubes_fit():
    assert mr.MIRROR_S == 1.0
    fitting = []
    for shape in THINGS:
        same, mirrored = (mentalrotation_figures(replace(PAGE, shape=shape, mirrored=m)) for m in (False, True))
        assert mirrored.answer_s - same.answer_s == 1.0 and mirrored.turn_s == same.turn_s
        assert same.fitting == 10
        fitting.append(mirrored.fitting)
    assert fitting == [8, 7, 8, 8, 7]


def test_the_time_does_not_ask_for_the_axis():
    assert mentalrotation_figures(PAGE) == mentalrotation_figures(replace(PAGE, in_depth=False))


def test_turning_back_begins_after_the_start_and_ends_with_the_angle():
    back = [mentalrotation_turned_back(PAGE, s) for s in (0.0, 1.0, 1.5, 2.0, 3.0, 9.0)]
    assert back == [0.0, 0.0, 30.0, 60.0, 120.0, 120.0]


def test_the_things_have_ten_cubes_three_elbows_and_no_twin():
    for shape in THINGS:
        cubes, steps = _cubes(shape), mr.SHAPES[shape]
        assert len(set(cubes)) == 10
        assert sum(a != b for a, b in pairwise(steps)) == 3
        for i, a in enumerate(cubes):
            for j, b in enumerate(cubes):
                near = sum(abs(p - q) for p, q in zip(a, b, strict=True)) == 1
                assert near == (abs(i - j) == 1)
    for a in THINGS:
        for b in THINGS:
            for mirrored in (False, True):
                same = mr._best_fit(mr._cubes(a, False), mr._cubes(b, mirrored)) == 10
                assert same == (a == b and not mirrored)


def test_the_model_s_own_turn_finds_as_many_cubes_as_any():
    for shape in THINGS:
        kept = set(mr._cubes(shape, False)) & set(mr._cubes(shape, True))
        assert len(kept) == mentalrotation_figures(replace(PAGE, shape=shape, mirrored=True)).fitting
        # They are the first ones of the thing: one end fits, the other does not.
        assert kept == set(_cubes(shape)[: len(kept)])


def _area(corners: tuple[tuple[float, float], ...]) -> float:
    pairs = zip(corners, (*corners[1:], corners[0]), strict=True)
    return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in pairs) / 2


def _inside(point: tuple[float, float], corners: tuple[tuple[float, float], ...]) -> bool:
    sides = [
        (x2 - x1) * (point[1] - y1) - (y2 - y1) * (point[0] - x1)
        for (x1, y1), (x2, y2) in zip(corners, (*corners[1:], corners[0]), strict=True)
    ]
    return all(s > 0 for s in sides) or all(s < 0 for s in sides)


def test_no_cube_is_hidden_in_any_drawing_of_the_run():
    assert tuple(range(15, 360, 30)) == mr.YAWS and all(
        (yaw + angle) % 360 in mr.YAWS for yaw in mr.YAWS for angle in mr.ANGLES
    )
    for shape in THINGS:
        for mirrored in (False, True):
            for yaw in mr.YAWS:
                drawn = mentalrotation_faces(shape, mirrored, yaw, 0.0, True)
                seen: Counter[int] = Counter()
                for x in range(-40, 41):
                    for y in range(-40, 41):
                        point = (x / 10 + 0.013, y / 10 + 0.017)
                        top = next((f.cube for f in reversed(drawn) if _inside(point, f.corners)), None)
                        if top is not None:
                            seen[top] += 1
                # A seventh of a cube's face at least, 15 of its 100 points.
                assert len(seen) == 10 and min(seen.values()) >= 15, (shape, mirrored, yaw, seen)


def test_the_drawing_turns_with_the_sheet_and_stays_in_its_circle():
    for shape in THINGS:
        flat = mentalrotation_faces(shape, True, 45.0, 0.0, False)
        turned = mentalrotation_faces(shape, True, 45.0, 90.0, False)
        for a, b in zip(flat, turned, strict=True):
            assert (a.light, a.cube) == (b.light, b.cube)
            for (x, y), (p, q) in zip(a.corners, b.corners, strict=True):
                assert (p, q) == (pytest.approx(-y, abs=1e-12), pytest.approx(x, abs=1e-12))
        for own, most in ((True, 3.7), (False, 5.8)):
            for yaw in range(0, 360, 5):
                for face in mentalrotation_faces(shape, True, yaw, 0.0, own):
                    assert max(math.hypot(*corner) for corner in face.corners) < most
                    assert 0 <= face.light <= 1
    # Seen from the front the top faces show as sin 25° of their size, the front ones as cos 25°.
    sizes = {round(abs(_area(f.corners)), 6) for f in mentalrotation_faces(0, False, 0.0, 0.0, True)}
    assert sizes == {round(math.sin(math.radians(25)), 6), round(math.cos(math.radians(25)), 6)}


def test_a_run_has_every_angle_as_often_the_same_as_mirrored():
    assert (mr.ANGLES, mr.REPEATS, mr.PRACTICE, mr.FEWEST) == ((0.0, 60.0, 120.0, 180.0), (3, 6), 4, 6)
    for repeats, count in zip(mr.REPEATS, (24, 48), strict=True):
        run = mentalrotation_session(3, repeats)
        assert len(run) == mr.PRACTICE + count
        assert [t.mirrored for t in run[: mr.PRACTICE]] == [False, True, False, True]
        kinds = Counter((t.angle_deg, t.mirrored) for t in run[mr.PRACTICE :])
        assert set(kinds.values()) == {repeats} and len(kinds) == 8
    drawn = [t for seed in range(200) for t in mentalrotation_session(seed, 3)]
    assert {t.shape for t in drawn} == set(THINGS) and {t.yaw_deg for t in drawn} == set(mr.YAWS)
    assert mentalrotation_session(3, 3) != mentalrotation_session(4, 3)


def test_the_line_is_the_textbook_s_and_takes_right_answers_to_same_pairs_only():
    times = [(0, 1.0), (0, 1.4), (60, 2.1), (60, 1.7), (120, 3.3), (180, 3.9)]
    answers = [mr.Answer(angle, False, True, s) for angle, s in times]
    others = [mr.Answer(0, True, True, 9.0), mr.Answer(180, False, False, 0.2)]
    line = mentalrotation_fit([*answers, *others])
    assert line is not None
    known = statistics.linear_regression([a for a, _ in times], [s for _, s in times])
    assert line.ms_a_degree == pytest.approx(1000 * known.slope, rel=1e-12)
    assert line.start_s == pytest.approx(known.intercept, rel=1e-12)
    assert line.rate == pytest.approx(1 / known.slope, rel=1e-12)
    low, high = (line.ms_a_degree + k * line.error_ms for k in (-2, 2))
    assert (line.fastest, line.slowest) == (pytest.approx(1000 / low), pytest.approx(1000 / high))
    assert mentalrotation_fit(answers[:5]) is None
    assert mentalrotation_fit([mr.Answer(60, False, True, 1.0 + i) for i in range(8)]) is None
    falling = mentalrotation_fit([mr.Answer(a, False, True, 5 - s) for a, s in times])
    assert falling is not None and (falling.rate, falling.fastest, falling.slowest) == (None, None, None)


def test_the_line_through_the_model_s_own_answers_gives_its_rate_back():
    for rate in (30.0, 60.0, 105.0):
        p = replace(PAGE, rate_deg_s=rate)
        answers = [
            mr.Answer(
                t.angle_deg,
                t.mirrored,
                True,
                mentalrotation_figures(replace(p, mirrored=t.mirrored, angle_deg=t.angle_deg)).answer_s,
            )
            for t in mentalrotation_session(9, 3)[mr.PRACTICE :]
        ]
        line = mentalrotation_fit(answers)
        assert line is not None and line.rate == pytest.approx(rate) and line.start_s == pytest.approx(1.0)


def test_the_engine_refuses_what_the_page_cannot_show():
    for shape in (-1, 5, 1.0, True):
        with pytest.raises(ValueError, match="things 0 to 4"):
            mr.Pair(shape=shape)  # type: ignore[arg-type]
    for angle in (-1.0, 181.0, math.nan):
        with pytest.raises(ValueError, match="0 to 180 degrees"):
            mr.Pair(angle_deg=angle)
    for rate in (19.0, 301.0, math.inf):
        with pytest.raises(ValueError, match="20 to 300 degrees"):
            mr.Pair(rate_deg_s=rate)
    for start in (0.2, 3.1, math.nan):
        with pytest.raises(ValueError, match=r"0.3 to 3 s"):
            mr.Pair(start_s=start)
    for seed in (-1, 2**32, 1.0, True):
        with pytest.raises(ValueError, match="32 bits"):
            mentalrotation_session(seed, 3)  # type: ignore[arg-type]
    for repeats in (0, 21, True):
        with pytest.raises(ValueError, match="1 to 20 times"):
            mentalrotation_session(1, repeats)


def test_the_six_checks_hold_and_are_the_figures_their_words_state():
    found = {r.key: r for r in results("mentalrotation")}
    assert list(found) == ["quickest", "slope", "start", "slowest", "mirrored", "fits"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    assert [r.expected for r in found.values()] == [4.0, 9.56, 1.8913, 6.0, 3.5, 8.0]
    assert f"{found['start'].measured:.4f}" == "1.8911"
