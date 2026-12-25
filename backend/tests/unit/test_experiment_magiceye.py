"""The picture in the pattern: every figure the page's prose states, and what the pattern has to keep.

The geometry is worked out a second way here, by crossing the two lines of sight; the pattern is read back
from its dots alone.
"""

from __future__ import annotations

import math
from collections import Counter
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.experiments import autostereogram as engine
from staunlabor.domain.experiments.autostereogram import Setup

PAGE = Setup()
#: A. Chopin, D. Bavelier, D. M. Levi, "The prevalence and diagnosis of 'stereoblindness' in adults less than 60 years
#: of age" (Ophthalmic Physiol. Opt. 39, 2019, 66–85, doi 10.1111/opo.12607), abstract: "four different approaches that
#: all converge toward a prevalence of stereoblindness of 7%".
STEREOBLIND_PCT = 7


def _meet(eye: float, distance: float, left_dot: float, right_dot: float) -> float:
    """How far behind the page the left eye's line through one dot meets the right eye's through the other."""
    # Each line's place across, z behind the page: dot + (dot - eye)·z/D.
    left, right = (left_dot + eye / 2) / distance, (right_dot - eye / 2) / distance
    return (right_dot - left_dot) / (left - right)


def test_the_background_lies_as_far_behind_the_page_as_the_eyes_are_before_it() -> None:
    f = engine.figures(PAGE)
    assert f.back_mm == pytest.approx(500)
    assert f.near_mm == pytest.approx(26)
    assert f.figure_mm == pytest.approx(333.3, abs=0.05)
    assert f.rise_mm == pytest.approx(166.7, abs=0.05)
    assert f.planes == 17
    assert not f.flat


def test_one_dot_makes_a_step_of_twelve_millimetres_and_each_further_one_a_smaller_one() -> None:
    f = engine.figures(PAGE)
    assert f"{f.step_mm:.1f}" == "12.3"
    # The page's formula for a small step, D·e/(e − s)²·p, gives 12.5.
    dot_mm = 32.5 / 80
    assert dot_mm == pytest.approx(0.41, abs=0.005)
    assert dot_mm * 500 * 65 / 32.5**2 == pytest.approx(12.5)
    depths = [engine.depth_mm(PAGE, 32.5 * dots / 80) or 0 for dots in range(80, 63, -1)]
    steps = [a - b for a, b in pairwise(depths)]
    assert steps == sorted(steps, reverse=True)


@pytest.mark.parametrize("repeat", [8.0, 20.0, 32.5, 47.0, 60.0])
@pytest.mark.parametrize("distance", [250.0, 500.0, 1000.0])
def test_the_lines_of_sight_meet_where_the_formula_says(repeat: float, distance: float) -> None:
    here = replace(PAGE, repeat_mm=repeat, distance_mm=distance)
    assert engine.depth_mm(here, repeat) == pytest.approx(_meet(65, distance, -repeat / 2, repeat / 2))
    # Crossed, the left eye takes the right dot: the lines meet before the page, a negative way behind it.
    crossed = replace(here, gaze="crossed")
    assert engine.depth_mm(crossed, repeat) == pytest.approx(-_meet(65, distance, repeat / 2, -repeat / 2))


def test_with_crossed_eyes_the_figure_sinks_in() -> None:
    f = engine.figures(replace(PAGE, gaze="crossed"))
    assert f.back_mm == pytest.approx(166.7, abs=0.05)
    assert f.figure_mm == pytest.approx(142.9, abs=0.05)
    # Nearer the page and so farther from the eyes than the background, by 24 mm.
    assert f.rise_mm == pytest.approx(23.8, abs=0.05)


def test_from_twice_as_far_everything_is_twice_as_deep() -> None:
    near, far = engine.figures(PAGE), engine.figures(replace(PAGE, distance_mm=1000))
    assert far.back_mm == pytest.approx(2 * (near.back_mm or 0))
    assert far.rise_mm == pytest.approx(2 * (near.rise_mm or 0))


def test_a_repeat_as_wide_as_the_eyes_has_no_depth_behind_the_page() -> None:
    wide = replace(PAGE, repeat_mm=60, eye_mm=60, raise_dots=1)
    f = engine.figures(wide)
    assert f.back_mm is None
    assert f.rise_mm is None
    assert f.step_mm is None
    assert f.figure_mm == pytest.approx(500 * 59.25 / 0.75)
    assert engine.figures(replace(wide, gaze="crossed")).back_mm == pytest.approx(250)


@pytest.mark.parametrize("shape", ["ring", "steps", "dome"])
def test_every_dot_is_like_the_one_a_repeat_to_its_left(shape: str) -> None:
    here = replace(PAGE, shape=shape)
    rows = engine.picture(here)
    assert (len(rows), {len(line) for line in rows}) == (240, {480})
    for row in (0, 60, 120, 200):
        back = engine.repeats(here, row)
        assert not any(back[:80])
        assert all(rows[row][x] == rows[row][x - back[x]] for x in range(480))
    # Four colours, each about as often as the others.
    counts = Counter(colour for line in rows for colour in line)
    assert set(counts) == {0, 1, 2, 3}
    assert max(counts.values()) < 1.1 * min(counts.values())


def test_the_slid_copy_agrees_wholly_in_the_figure_and_by_chance_beside_it() -> None:
    ring, ground = engine.comparison(PAGE, 64), engine.comparison(PAGE, 80)
    assert ring.same == 1
    assert ground.same == 1
    assert ring.other == pytest.approx(0.25, abs=0.03)
    # In the ring the 80-dot copy agrees no more than by chance either.
    assert ground.other == pytest.approx(0.25, abs=0.05)
    nothing = engine.comparison(PAGE, 72)
    assert nothing.same is None
    assert nothing.other == pytest.approx(0.25, abs=0.03)


def test_a_step_wrong_by_one_dot_would_leave_a_quarter_of_the_ring() -> None:
    line, back = engine.picture(PAGE), [engine.repeats(PAGE, row) for row in range(240)]
    ring = [(row, x) for row in range(240) for x in range(480) if back[row][x] == 64]
    met = sum(line[row][x] == line[row][x - 63] for row, x in ring)
    assert met / len(ring) == pytest.approx(0.25, abs=0.03)


def test_the_ball_shows_a_ring_at_every_slide_and_the_steps_one_step_each() -> None:
    dome = replace(PAGE, shape="dome")
    assert all(engine.comparison(dome, dots).same == 1 for dots in (64, 70, 76))
    heights = {engine.height_at(replace(PAGE, shape="steps"), c, 120) for c in range(400)}
    assert heights == {0, 0.25, 0.5, 0.75, 1}


def test_right_of_the_figure_the_dots_only_one_eye_sees_are_drawn_afresh() -> None:
    # The ring's row through the middle: raised from 105 to 150 and from 250 to 295, each followed by 16 new dots.
    back = engine.repeats(PAGE, 120)[80:]
    assert [c for c in range(400) if back[c] == 0] == [*range(150, 166), *range(295, 311)]
    assert [c for c in range(400) if back[c] == 64] == [*range(105, 150), *range(250, 295)]


def test_a_figure_stands_in_the_middle_of_the_page() -> None:
    for shape in ("ring", "steps", "dome"):
        here = replace(PAGE, shape=shape)
        raised = [x for x in range(80, 480) if 0 < engine.repeats(here, 120)[x] < 80]
        # Seen halfway between a dot and its like: the page's middle, but for half of what the ends differ.
        middle = (raised[0] + raised[-1]) / 2 - 40
        assert middle == pytest.approx(239.5, abs=8)


def test_an_own_figure_is_raised_cell_by_cell() -> None:
    face = replace(PAGE, shape="own")
    assert not engine.figures(face).flat
    assert {engine.height_at(face, c, r) for c in range(400) for r in range(240)} == {0, 0.5, 1}
    empty = replace(face, cells="0" * 240)
    assert engine.figures(empty).flat
    cells = "0" * 25 + "12" + "0" * 213
    here = replace(empty, cells=cells)
    assert not engine.figures(here).flat
    assert engine.height_at(here, 5 * 20, 20) == 0.5
    assert engine.height_at(here, 6 * 20 + 19, 39) == 1
    assert engine.height_at(here, 7 * 20, 20) == 0
    assert engine.repeats(here, 20)[80 + 5 * 20] == 72


def test_the_highest_part_of_a_drawing_of_half_high_cells_is_half_as_many_dots() -> None:
    here = replace(PAGE, shape="own", cells="0" * 239 + "1")
    f = engine.figures(here)
    assert (f.near_mm, f.planes) == (32.5 * 72 / 80, 9)
    assert f.figure_mm == pytest.approx(409.1, abs=0.05)
    assert f.rise_mm == pytest.approx(90.9, abs=0.05)


def test_the_paper_s_own_numbers_come_out_of_its_formula() -> None:
    # far = 90 and near = 72 pixels at E = 180: the page's 80 and 64 are the same share.
    def paper(z: float) -> float:
        return (1 - z / 3) * 180 / (2 - z / 3)

    assert (paper(0), paper(1)) == (pytest.approx(90), pytest.approx(72))
    assert 72 / 90 == 64 / 80
    assert math.floor(paper(0)) - math.floor(paper(1) + 0.5) + 1 == 19


def test_the_source_s_share_of_people_without_stereo_vision_is_the_page_s() -> None:
    assert STEREOBLIND_PCT == 7


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"shape": "cat"}, "one of ring"),
        ({"gaze": "shut"}, "behind the page or are crossed"),
        ({"raise_dots": 21}, "1 to 20 dots"),
        ({"raise_dots": 2.5}, "whole dots"),
        ({"repeat_mm": 61}, "8 to 60 mm"),
        ({"distance_mm": math.nan}, "25 cm to 1 m"),
        ({"eye_mm": 40}, "50 to 75 mm"),
        ({"cells": "012"}, "240 cells"),
        ({"cells": "3" * 240}, "240 cells"),
        ({"seed": -1}, "32 bits"),
    ],
)
def test_it_refuses_what_it_cannot_draw(change: dict[str, object], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


@pytest.mark.parametrize("dots", [59, 81, 64.0])
def test_a_copy_is_slid_by_a_repeat_the_page_can_have(dots: int) -> None:
    with pytest.raises(ValueError, match="60 to 80 dots"):
        engine.comparison(PAGE, dots)
