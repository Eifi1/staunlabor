"""The lockstitch: the engine against what its page states.

Every figure in the page's sentences is asserted here: 3.5 mm of each thread in the start's
stitch and 2.8 times the seam, wherever the threads cross; the crossing at the surface with
half as much pull more or less; each piece of thread 33 times down through the eye; 50 m of
bobbin for 35.7 m of seam in 14,286 stitches; the hook's two turns and its 30 ms; the thread
taken at 200° and the loop off at 380°; half the bobbin through the loop when the hook
stands at its foot; one passage a stitch, none on an axle; the refusals; the six checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import cases, results
from staunlabor.domain.experiments import lockstitch as engine
from staunlabor.domain.experiments import sewing_figures
from staunlabor.domain.experiments.lockstitch import Seam

pytestmark = pytest.mark.unit

PAGE = Seam()
DEGREE = 1 / 360


def test_the_start_s_stitch_takes_3_5_mm_of_each_thread():
    f = sewing_figures(PAGE)
    assert (PAGE.stitch, PAGE.cloth, PAGE.pull, PAGE.rate, PAGE.bobbin) == (2.5, 1.0, 1.0, 1000.0, 50.0)
    assert f.depth == 0.5
    assert f.needle_thread == f.bobbin_thread == 3.5
    assert f.ratio == pytest.approx(2.8)


def test_the_two_threads_together_do_not_depend_on_where_they_cross():
    ratios = [sewing_figures(replace(PAGE, pull=pull)).ratio for pull in (0.25, 0.6, 1.0, 1.3, 1.75)]
    assert ratios == pytest.approx([2.8] * 5)


def test_half_as_much_pull_more_or_less_brings_the_crossing_to_a_surface():
    top, foot = sewing_figures(replace(PAGE, pull=1.5)), sewing_figures(replace(PAGE, pull=0.5))
    assert (top.depth, foot.depth) == (0.0, 1.0)
    # The thread that lies straight takes the seam's length, the other goes to and fro through the cloth.
    assert (top.needle_thread, top.bobbin_thread) == (2.5, 4.5)
    assert (foot.needle_thread, foot.bobbin_thread) == (4.5, 2.5)
    assert engine.crossing(1.75) == 0 and engine.crossing(0.25) == 1


def test_a_piece_of_thread_goes_33_times_down_through_the_eye():
    assert pytest.approx(4.5 * 25.4) == engine.DRAWN
    assert round(engine.DRAWN / 10) == 11
    assert round(sewing_figures(PAGE).passes) == 33
    # Longer stitches wear the thread less.
    assert sewing_figures(replace(PAGE, stitch=5.0)).passes < sewing_figures(PAGE).passes


def test_fifty_metres_of_bobbin_last_35_7_m_and_14286_stitches():
    f = sewing_figures(PAGE)
    assert round(f.seam, 1) == 35.7
    assert round(f.stitches) == 14_286
    assert round(60 / PAGE.rate * 1000) == 60
    assert f.hook_turn == 30.0


def test_the_hook_takes_the_thread_at_200_degrees_and_the_loop_is_off_at_380():
    assert not engine.moment(199.9 * DEGREE, True).holds
    caught = engine.moment(200.1 * DEGREE, True)
    assert caught.holds and caught.hook < 0.001 and caught.out < 0.001
    assert engine.moment(379.9 * DEGREE, True).holds
    off = engine.moment(380.1 * DEGREE, True)
    assert not off.holds and off.passed == 1
    # The hook has gone twice round when the needle has gone once down and up.
    assert engine.HOOK_TURNS == 2
    # The needle is already on its way up when the thread is taken.
    assert engine.moment(180 * DEGREE, True).needle == 0
    assert 0.02 < caught.needle < 0.04


def test_at_the_foot_half_the_bobbin_has_gone_through_and_the_loop_is_longest():
    foot = engine.moment(engine.CATCH + 0.25, True)
    assert foot.hook == pytest.approx(0.5)
    assert foot.out == pytest.approx(1) and foot.through == pytest.approx(0.5)
    assert pytest.approx(290 * DEGREE) == engine.CATCH + 0.25
    shares = [engine.gone_through(k / 200) for k in range(200)]
    assert shares == sorted(shares) and shares[0] == 0 and shares[-1] == 1
    # Mirrored: what is left before the foot has gone through as long after it.
    assert engine.gone_through(0.3) + engine.gone_through(0.7) == pytest.approx(1)


def test_the_share_gone_through_is_the_area_beyond_the_line():
    for hook in (0.2, 0.35, 0.6, 0.8):
        at = 2 * math.pi * hook
        px, py, n, beyond, inside = math.sin(at), math.cos(at), 400, 0, 0
        for i in range(n):
            for k in range(n):
                x, y = (2 * i + 1) / n - 1, (2 * k + 1) / n - 1
                if x * x + y * y < 1:
                    inside += 1
                    # Which side of the line from the hole (0, HOLE) to the hook's point.
                    beyond += px * (y - engine.HOLE) - (py - engine.HOLE) * x > 0
        assert engine.gone_through(hook) == pytest.approx(beyond / inside, abs=0.005)


def test_the_loop_is_two_strands_from_the_hole_to_the_hook():
    assert engine.drawn_out(0) == pytest.approx(0) and engine.drawn_out(0.5) == pytest.approx(1)
    far = math.dist((0, engine.HOLE), (1, 0))
    assert engine.drawn_out(0.25) == pytest.approx((far - 0.7) / 2)


def test_each_stitch_passes_the_bobbin_once_and_the_cloth_follows():
    for n in range(1, 30):
        done = engine.moment(n + 0.3, True)
        assert (done.passed, done.fed, done.tight) == (n, n, 1)
    # First tight, then on: the cloth stands while the stitch is pulled up.
    half = engine.moment(400 * DEGREE, True)
    assert 0 < half.tight < 1 and half.fed == 0
    # And it has moved on before the needle is halfway down again.
    assert engine.moment(441 * DEGREE, True).fed == 1


def test_on_an_axle_no_stitch_comes_about():
    stuck = engine.moment(50.0, False)
    assert stuck.passed == 0 and stuck.holds and stuck.hook == pytest.approx(engine.BLOCKED)
    assert stuck == engine.moment(1.0, False)
    # The strand in front lies a tenth of the case's radius from its middle.
    at = 2 * math.pi * engine.BLOCKED
    away = engine.HOLE * math.sin(at) / math.dist((0, engine.HOLE), (math.sin(at), math.cos(at)))
    assert away == pytest.approx(0.12, abs=0.005)


def test_the_docstring_names_the_patent_the_page_dates():
    assert "Allen B. Wilson's, US patent 9,041 of\n1 June 1852" in (engine.__doc__ or "")


def test_it_refuses_what_is_no_seam():
    for change in (
        {"stitch": 0.9},
        {"stitch": math.nan},
        {"cloth": 6.1},
        {"pull": 0.2},
        {"rate": 6001.0},
        {"bobbin": 9.0},
    ):
        with pytest.raises(ValueError, match="lies between"):
            replace(PAGE, **change)
    for turns in (-0.1, math.nan, math.inf):
        with pytest.raises(ValueError, match="handwheel"):
            engine.moment(turns, True)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("sewing")}
    assert list(found) == ["passes", "eye_speed", "hook_turn", "ratio", "twist", "axle"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert round(found["passes"].measured, 1) == 54.8
    assert round(found["eye_speed"].measured, 2) == 19.05
    assert round(found["hook_turn"].measured, 2) == 8.82
    assert round(found["ratio"].measured, 3) == 2.504
    # What the first check's step says one stitch keeps: s + h.
    assert sewing_figures(Seam(stitch=25.4 / 16, cloth=0.5)).needle_thread == pytest.approx(2.09, abs=0.005)
    # The setting is the engine's own, so "Set it up" shows what was computed.
    first = cases("sewing")[0].setting
    assert first["stitch"] == pytest.approx(1.5875) and first["loose"] == "yes"
    # The thicknesses the first check would hold with as well.
    for cloth in (0.45, 1.1):
        assert abs(sewing_figures(Seam(stitch=25.4 / 16, cloth=cloth)).passes - 50) / 50 < 0.15
