"""The giant at the end of the corridor: the drawing's heights against a projection worked out by hand, the law's two
ends, a setting read back, the rounds, and every figure the page says."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import corridor as checks
from staunlabor.domain.experiments import ponzo_corridor as e
from staunlabor.domain.experiments.size_illusions import TRIES_MAX, summary

START = e.Setup()


@pytest.mark.parametrize("far", [3, 4.5, 6, 9])
def test_the_giant_makes_the_same_picture_as_the_near_figure(far):
    f = e.figures(e.Setup(far_m=far))
    assert f.height_m / far == pytest.approx(e.FIGURE_M / e.NEAR_M)


@pytest.mark.parametrize("far", [3, 5, 9])
def test_the_two_ends_of_the_index(far):
    flat, real = e.figures(e.Setup(far, 0)), e.figures(e.Setup(far, 1))
    assert (flat.seen, flat.believed_m, flat.match_pct) == (1, 3, 100)
    assert real.seen == pytest.approx(far / 3)
    assert real.believed_m == pytest.approx(far)
    # Drawn to look equal, the far one is then drawn as a figure of 0.9 m back there.
    assert real.match_pct == pytest.approx(100 * 3 / far)


def test_the_law_is_the_power_law_of_the_source():
    # p = r·(t/d)^(1 − i) for both figures, whatever the plane's distance t.
    for index in (0, 0.14, 0.5, 1):
        for t in (1, 2.5):
            f = e.figures(e.Setup(7.5, index))
            near = e.FIGURE_M * (t / e.NEAR_M) ** (1 - index)
            far = f.height_m * (t / 7.5) ** (1 - index)
            assert far / near == pytest.approx(f.seen)


def test_a_setting_reads_back_as_the_index_that_made_it():
    for far, index in ((9, 0.14), (4, 1), (6.5, 0), (3.5, 0.6)):
        f = e.figures(e.Setup(far, index))
        r = e.reading(far, f.match_pct / 100)
        assert r.index == pytest.approx(index, abs=1e-12)
        assert r.larger_pct == pytest.approx(f.larger_pct, abs=1e-9)
    # Set taller than the near one: it had looked smaller.
    assert e.reading(9, 1.1).larger_pct < 0
    assert e.reading(9, 1.1).index < 0


def test_the_start_gives_what_was_measured_in_a_drawn_hallway():
    f = e.figures(START)
    assert (e.NEAR_M, e.FIGURE_M, START.far_m, START.index) == (3, 0.9, 9, 0.14)
    assert f.height_m == pytest.approx(2.7)
    assert f.larger_pct == pytest.approx(16.6, abs=0.05)
    assert round(f.larger_pct) == 17
    assert "at least 17% larger" in checks._HALLWAY.quote
    assert f.seen == pytest.approx(1.17, abs=0.005)
    assert f.believed_m == pytest.approx(3.5, abs=0.005)
    assert f.match_pct == pytest.approx(85.7, abs=0.05)
    # The drawing taken at its word: three times, 200 % taller.
    assert e.figures(e.Setup(9, 1)).larger_pct == pytest.approx(200)


def test_the_figure_looks_larger_the_farther_back_it_is_drawn():
    line = [seen for _, seen in e.by_distance(0.14)]
    assert line[0] == 1
    assert all(a < b for a, b in pairwise(line))
    assert (e.FARS_M[0], e.FARS_M[-1]) == (3, 9)
    assert 100 * (e.figures(e.Setup(6, 0.14)).seen - 1) == pytest.approx(10.2, abs=0.05)


def test_what_others_measured():
    assert (checks.BOTH, checks.EDGES, checks.TILES, checks.NOTHING) == (109.2, 107.2, 104.9, 101.3)
    # In the text: 9.2, 7.2, 4.9 and 1.3 per cent larger.
    told = [round(v - 100, 1) for v in (checks.BOTH, checks.EDGES, checks.TILES, checks.NOTHING)]
    assert told == [9.2, 7.2, 4.9, 1.3]
    assert "s.e.m. = 1.9%" in checks._HALLWAY.quote
    # The model's cues together: 11.0 and 32 per cent for the measured 9.2 and 30.
    found = {case.key: case.measured() for case in checks.CASES}
    assert found["cues"] == pytest.approx(111.0, abs=0.05)
    assert found["cues"] - checks.BOTH == pytest.approx(1.8, abs=0.05)
    assert found["earlier"] == pytest.approx(132)
    assert found["half"] == pytest.approx(1.73, abs=0.005)
    assert "N = 16" in checks._CUES.quote
    # The means' own errors at 95 %, Student's t for 16 people.
    own = [2.131 * scatter / math.sqrt(16) for scatter in (3.09, 4.48)]
    assert own == [pytest.approx(1.6, abs=0.05), pytest.approx(2.4, abs=0.05)]


def test_the_rounds_can_be_set_and_start_off_on_both_sides():
    assert len(e.ROUNDS) == TRIES_MAX == 10
    for k, (near, start) in enumerate(e.ROUNDS):
        # The slider runs from 30 to 100.
        assert 30 <= start <= 100
        assert 30 < near / 1.5 < near < 100
        assert start > 1.25 * near if k % 2 == 0 else start < near / 1.4


def test_two_tries_have_a_mean_and_a_range():
    # The page test's two: 55 for 66 and 64 for 72.
    larger = tuple(e.reading(9, share).larger_pct for share in (55 / 66, 64 / 72))
    assert larger == (pytest.approx(20), pytest.approx(12.5))
    both = summary(larger)
    assert both.mean == pytest.approx(16.25)
    assert both.band == pytest.approx(47.6, abs=0.05)


def test_refuses_what_it_cannot_draw():
    for far in (2.9, 9.1, math.nan):
        with pytest.raises(ValueError, match="3 to 9"):
            e.Setup(far_m=far)
        with pytest.raises(ValueError, match="3 to 9"):
            e.reading(far, 1)
    for index in (-0.01, 1.01, math.nan):
        with pytest.raises(ValueError, match="0 to 1"):
            e.Setup(index=index)
    with pytest.raises(ValueError, match="tells nothing"):
        e.reading(3, 0.9)
    for share in (0, -1, math.inf, math.nan):
        with pytest.raises(ValueError, match="above naught"):
            e.reading(9, share)


def test_every_check_case_holds():
    for case in checks.CASES:
        want, got = case.expected(), case.measured()
        assert abs(got - want) <= case.tolerance * abs(want), case.key
    values = {case.key: round(case.expected(), 3) for case in checks.CASES}
    assert values == {"word": 3, "index": 0.143, "half": 1.732, "bare": 101.3, "cues": 109.2, "earlier": 130}
