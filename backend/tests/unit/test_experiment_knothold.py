"""The rope that pins itself down: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.knothold import CASES
from staunlabor.domain.experiments import capstan, knothold_figures
from staunlabor.domain.experiments import hitch_friction as engine

PAGE = engine.Setup()
#: Practical Sailor, "Unwrapping the Revealing Capstan Equation": "The coefficient of friction for polyester on an aluminum drum is
#: about 0.20-0.22. For polyester on a wooden piling, the coefficent is about 0.4-0.42. The coefficient of friction for Dyneema
#: on an aluminum drum is about .085".
POLYESTER_WOOD, DYNEEMA_ALUMINIUM = 0.4, 0.085
#: Sano and others 2022: the friction of their rods, the posts' diameters, mm, and the thinnest ratio in their figure 4, about.
SANO_FRICTION, SANO_THINNEST = 0.32, 0.04


def at(**change: float | str) -> engine.KnotholdFigures:
    return knothold_figures(replace(PAGE, **change))  # type: ignore[arg-type]


def test_the_page_starts_with_a_hitch_that_holds_by_itself():
    f = at()
    assert f.locks and f.holds and f.tensions_n[0] == 0
    assert f"{f.turn:.1f} {f.pinch:.2f} {f.gain:.2f}" == "4.8 0.27 1.28"
    assert f"{f.press_n:.0f} {f.threshold:.3f} {f.post_most_mm:.0f}" == "210 0.226 191"


def test_the_start_s_friction_is_the_one_the_bollard_has_for_a_climbing_rope_on_steel():
    assert capstan.PAIRS["climbing"] == (PAGE.friction, 0.23)


def test_the_same_rope_only_wound_twice_needs_a_hand():
    f = at(way="turns")
    assert not f.locks and not f.holds and f"{f.tensions_n[0]:.0f}" == "43"
    assert at(way="turns", hand_n=44.0).holds
    assert f.threshold is None and f.post_most_mm is None and f.press_n == 0 and f.gain == 0
    # Never naught, at the roughest too: only smaller.
    rough = at(way="turns", friction=0.5)
    assert not rough.locks and rough.tensions_n[0] > 0


def test_on_a_post_three_times_as_thick_the_same_hitch_slips():
    f = at(post_mm=300.0)
    assert not f.locks and not f.holds and f"{f.gain:.2f} {f.tensions_n[0]:.1f}" == "0.82 7.3"
    assert at(post_mm=300.0, hand_n=8.0).holds


@pytest.mark.parametrize("load_n", [100.0, 1000.0, 5000.0])
def test_whether_it_holds_by_itself_does_not_depend_on_the_pull(load_n):
    assert at(load_n=load_n).locks and not at(load_n=load_n, post_mm=300.0).locks


def test_twice_the_pull_presses_twice_as_hard():
    assert at(load_n=2000.0).press_n == pytest.approx(2 * at().press_n)
    assert f"{at(load_n=2000.0).press_n:.0f}" == "420"


def test_smooth_dyneema_never_holds_and_polyester_on_wood_does_on_a_thick_post():
    thick = engine.ROPE_MM[1]
    thin = engine.POST_MM[0]
    smooth = at(friction=DYNEEMA_ALUMINIUM, rope_mm=thick, post_mm=thin)
    assert not smooth.locks and smooth.post_most_mm is None
    assert at(friction=POLYESTER_WOOD, post_mm=1000.0).locks
    # The trunk of a tree one metre thick needs 0.33, not the 0.23 of the thin post.
    assert f"{engine.threshold(0.01):.2f} {engine.threshold(0.1):.2f}" == "0.33 0.23"


def test_the_model_would_have_all_of_sano_s_rods_hold_under_any_load():
    assert f"{engine.threshold(SANO_THINNEST):.2f}" == "0.26"
    assert engine.threshold(SANO_THINNEST) < SANO_FRICTION - 0.02


@pytest.mark.parametrize("post_mm", [100.0, 300.0])
def test_a_turn_more_on_the_load_s_side_leaves_the_condition_as_it_is(post_mm):
    # Krauel on the rolling hitch: "Finding det A = 1 – ηε, we notice that when ηε ≥ 1, the hitch will hold." The turn more lies
    # outside the loop: it multiplies what the middle strand has, and adds nothing to what pins that strand down.
    f = at(post_mm=post_mm, hand_n=0.0)
    middle = [1.0]
    for _ in range(400):
        middle.append(f.turn * f.pinch * middle[-1])
    outer = f.turn**2 * middle[-1]
    assert (outer > 1e6) == f.locks and (outer < 1e-6) == (not f.locks)


def test_the_threshold_and_the_thinnest_rope_are_each_other_s_inverse():
    for ratio in (0.002, 0.01, 0.05, 0.1, 0.3, 0.5):
        assert engine.least_ratio(engine.threshold(ratio)) == pytest.approx(ratio, rel=1e-9)
    assert engine.least_ratio(engine.threshold(0.5) - 1e-6) is None
    thresholds = [engine.threshold(k / 1000) for k in range(2, 501)]
    assert thresholds == sorted(thresholds, reverse=True)
    assert engine.FRICTION[0] < thresholds[-1] and thresholds[0] < engine.FRICTION[1]


def test_the_press_is_the_taut_strand_s_own_geometry():
    for ratio in (0.002, 0.1, 0.5):
        beta = math.acos((1 + ratio) / (1 + 3 * ratio))
        assert engine.squeeze(ratio) == pytest.approx(2 * math.sin(beta), rel=1e-9)
    # Crowell's estimate, for thin ropes, is 19 per cent higher at one to ten.
    assert f"{4 * math.sqrt(0.1) / engine.squeeze(0.1):.2f}" == "1.19"


@pytest.mark.parametrize("way", engine.WAYS)
@pytest.mark.parametrize("friction", [0.05, 0.2, 0.25, 0.5])
@pytest.mark.parametrize("post_mm", [40.0, 100.0, 1000.0])
def test_the_tensions_keep_every_one_of_krauel_s_inequalities(way, friction, post_mm):
    f = at(way=way, friction=friction, post_mm=post_mm)
    t0, t1, t2, t3, t4 = f.tensions_n
    slack = 1e-9 * t4
    assert t1 <= t0 + f.pinch * t2 + slack
    assert t2 <= f.turn * t1 + slack and t3 <= f.turn * t2 + slack
    assert t4 <= t3 + f.pinch * t2 + slack
    assert 0 <= t0 <= t1 + slack and t1 <= t2 <= t3 <= t4 + slack
    # And no less than that would do at the free end: it is naught, or every inequality is used up.
    assert t0 == 0 or t0 == pytest.approx(t4 * (1 - f.gain) / (f.turn * (f.turn + f.pinch)))
    assert f.locks == (t0 == 0)


def test_the_engine_refuses_what_is_out_of_bounds():
    bad = (
        {"way": "glued"},
        {"friction": 0.04},
        {"friction": math.nan},
        {"rope_mm": 1.9},
        {"post_mm": 1001.0},
        {"load_n": 99.0},
        {"hand_n": -1.0},
    )
    for change in bad:
        with pytest.raises(ValueError):
            replace(PAGE, **change)  # type: ignore[arg-type]


def test_every_check_case_holds():
    assert len(CASES) == 6
    assert all(result.deviation <= result.tolerance for result in results("knothold"))
