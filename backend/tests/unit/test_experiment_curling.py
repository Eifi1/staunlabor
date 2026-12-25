"""The curling stone's engine (``curling_stone.py``) against the physics its page states.

Every figure in the page's sentences is asserted here: the shot of 28 m in 25 s, its 2.24 m/s and friction of 0.0091,
the 2½ turns; the glass that drifts 5.9 cm against its turn and the stone that would drift 13, 25 and 42 cm with it,
where real ones go 70 to 130; the 4 mm to the wrong side that leaning alone would give; the bound of half the rim's
way, 51 cm for 2½ turns, for any split of the friction, and lower still if friction grows as the stone slows; left
against right, which does nothing; the ring's forces against closed integrals; the refusals; and the checks held to
their words.
"""

from __future__ import annotations

import math
import random
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import curling_figures, curling_track
from staunlabor.domain.experiments import curling_stone as engine

pytestmark = pytest.mark.unit

STONE = engine.Setup()
GLASS = engine.Setup(thing="glass", rpm=200.0)


def run(setup: engine.Setup = STONE, **change: float | str) -> engine.CurlingFigures:
    s = replace(setup, **change)  # type: ignore[arg-type]
    return curling_figures(s, curling_track(s))


def test_the_page_s_stone_needs_25_seconds_for_28_metres_and_turns_two_and_a_half_times():
    f = run()
    assert engine.SHOT_M == 28 and engine.SHOT_S == 25 and STONE.rpm == 7.5
    assert f"{f.speed_ms:.2f}" == "2.24" and f"{f.friction:.4f}" == "0.0091"
    assert f"{f.time_s:.0f}" == "25" and f"{f.turns:.1f}" == "2.5"
    assert curling_track(STONE)[-1].forward_m == pytest.approx(28, rel=1e-3)
    assert engine.STONE_R_M * 2 == 0.13 and f"{engine.STONE_INERTIA:.2f}" == "1.92"


def test_the_glass_drifts_against_its_turn_the_stone_gripped_at_the_back_with_it():
    glass = run(GLASS)
    assert f"{100 * glass.right_m:.1f}" == "-5.9" and f"{glass.turns:.1f}" == "2.2"
    assert f"{100 * glass.lean:.0f}" == "53" and f"{glass.speed_ms:.1f}" == "2.0" and f"{glass.time_s:.1f}" == "1.1"
    assert engine.GLASS_R_M == 0.03 and engine.GLASS_FRICTION == 0.2 and engine.GLASS_WAY_M == 1.0
    assert run(GLASS, way="ccw").right_m == pytest.approx(-glass.right_m, rel=1e-12)
    assert abs(run(GLASS, height_mm=0.0).right_m) < 1e-12
    assert run(GLASS, height_mm=50.0).right_m < glass.right_m
    assert f"{100 * run().right_m:.0f}" == "13" and run(way="ccw").right_m == pytest.approx(-run().right_m, rel=1e-12)
    assert run(back=-0.5).right_m < 0 < run(back=0.5).right_m


def test_half_of_the_stone_s_drift_comes_on_the_last_3_to_4_metres():
    def left_m(**change: float | str) -> float:
        track = curling_track(replace(STONE, **change))  # type: ignore[arg-type]
        end = track[-1]
        return end.forward_m - next(m.forward_m for m in track if m.right_m >= end.right_m / 2)

    # The track's moments lie some 0.3 m apart there.
    assert left_m() == pytest.approx(3.1, abs=0.15) and left_m(back=1.0) == pytest.approx(3.1, abs=0.15)
    assert left_m(grip="point") == pytest.approx(3.9, abs=0.15)


def test_how_far_the_glass_drifts_hangs_on_the_turning_too():
    slow, fast = run(GLASS, rpm=100.0), run(GLASS, rpm=300.0)
    assert slow.lean == fast.lean == run(GLASS).lean
    assert f"{100 * slow.right_m:.1f} {100 * fast.right_m:.1f}" == "-2.8 -9.4"


def test_the_stone_leans_so_little_that_it_would_miss_by_4_millimetres_the_wrong_way():
    lean = run().lean
    assert f"{100 * lean:.1f}" == "1.6"
    assert f"{1000 * run(back=-lean).right_m:.0f}" == "-4"


def test_all_the_grip_at_the_back_is_too_little_for_a_real_stone():
    ring, point = run(back=1.0), run(grip="point")
    assert f"{100 * ring.right_m:.0f}" == "25" and f"{100 * point.right_m:.0f}" == "42"
    assert f"{point.turns:.1f}" == "2.1"
    assert engine.CURL_M == (0.7, 1.3) and engine.CURL_TURNS == 12
    assert point.right_m < engine.CURL_M[0]
    # From some seven turns on the ring reaches the measured drift, and at ten it is a metre, where real ones stay put.
    seven, ten = run(back=1.0, rpm=20.5), run(back=1.0, rpm=30.0)
    assert f"{seven.turns:.0f}" == "7" and f"{seven.right_m:.1f}" == "0.7"
    assert f"{ten.turns:.0f}" == "10" and f"{ten.right_m:.1f}" == "1.1"
    # Every setting of the stone stays within the turns measured.
    assert max(run(rpm=30.0, back=1.0).turns, run(rpm=30.0, back=-1.0).turns) < engine.CURL_TURNS


def test_the_drift_is_a_quarter_or_half_of_the_rim_s_way():
    rim = 2 * math.pi * engine.STONE_R_M * 2.5
    assert f"{rim:.2f}" == "1.02" and f"{100 * rim / 2:.0f}" == "51" and f"{100 * rim / 4:.0f}" == "26"
    for rpm in (1.0, 7.5, 15.0, 30.0):
        assert run(back=1.0, rpm=rpm).rim_share == pytest.approx(0.25, rel=0.03)
        assert run(grip="point", rpm=rpm).rim_share == pytest.approx(0.5, rel=0.006)
        assert run(back=0.5, rpm=rpm).rim_share == pytest.approx(0.125, rel=0.06)


def test_no_split_of_the_friction_gives_more_than_the_rearmost_point():
    """Turning slowly, the push to the side is ``A·rω/v`` of the friction with ``A`` at most 1, for any shares."""
    chance = random.Random(2013)
    slow = 1e-4
    for _ in range(200):
        weights = [chance.random() ** 4 for _ in range(engine.POINTS)]
        angles = [2 * math.pi * k / engine.POINTS for k in range(engine.POINTS)]
        ring = [(w / sum(weights), math.cos(t), math.sin(t)) for w, t in zip(weights, angles, strict=True)]
        assert abs(engine.friction(ring, slow, 1.0)[1]) <= slow * (1 + 1e-3)
    assert engine.friction([(1.0, -1.0, 0.0)], slow, 1.0)[1] == pytest.approx(slow, rel=1e-6)


def test_left_against_right_pushes_nothing_aside():
    angles = [(k + 0.5) * 2 * math.pi / 24 for k in range(24)]
    ring = [((1 + 0.9 * math.sin(t)) / 24, math.cos(t), math.sin(t)) for t in angles]
    for rim in (0.05, 0.5, 2.0):
        assert abs(engine.friction(ring, rim, 1.0)[1]) < 1e-12


def test_friction_that_grows_as_the_stone_slows_lowers_the_bound():
    """``μ ~ v^(−1/2)``, all at the rearmost point, turning slowly: a fifth less than half the rim's way."""
    v, w, heading, x_side, angle, dt = 1.0, 1e-4, 0.0, 0.0, 0.0, 1e-4
    while v > 1e-3:
        mu = v**-0.5
        v_next = v - mu * dt
        heading += mu * w / v**2 * dt
        x_side += v * heading * dt
        angle += w * dt
        w -= mu * w / v / engine.STONE_INERTIA * dt
        v = v_next
    assert x_side / angle == pytest.approx(1 / 2.5, rel=0.02)


def test_the_ring_s_forces_are_the_closed_integrals_where_rim_and_slide_are_equally_fast():
    """At ``rω = v`` the friction against the motion is ``2/π`` and the push aside ``4a/(3π)``."""
    against, side, torque = engine.friction(engine.shares(replace(STONE, back=1.0)), 1.0, 1.0)
    assert against == pytest.approx(2 / math.pi, rel=3e-3) and torque == pytest.approx(2 / math.pi, rel=3e-3)
    assert side == pytest.approx(4 / (3 * math.pi), rel=3e-3)
    assert sum(share for share, _, _ in engine.shares(GLASS)) == pytest.approx(1, rel=1e-12)
    # The load's own moment about the middle carries the friction's: Σ w·cos θ·r = μ·h.
    moment = sum(share * cos for share, cos, _ in engine.shares(GLASS)) * engine.GLASS_R_M
    assert moment == pytest.approx(engine.GLASS_FRICTION * 0.040, rel=1e-12)


def test_without_turning_it_goes_straight_and_smaller_steps_change_nothing(monkeypatch: pytest.MonkeyPatch):
    still = run(rpm=0.0)
    assert abs(still.right_m) < 1e-12 and still.turns < 1e-12 and still.rim_share == 0
    coarse = run(back=1.0).right_m
    monkeypatch.setattr(engine, "STEP", 0.01)
    monkeypatch.setattr(engine, "POINTS", 96)
    assert run(back=1.0).right_m == pytest.approx(coarse, rel=1e-3)


def test_the_engine_refuses_what_the_page_cannot_set():
    for change, words in (
        ({"thing": "puck"}, "a stone or a glass"),
        ({"way": "left"}, "cw or ccw"),
        ({"grip": "half"}, "the ring or a point"),
        ({"rpm": 31.0}, "turns a minute: 0 to 30"),
        ({"thing": "glass", "rpm": 301.0}, "turns a minute: 0 to 300"),
        ({"rpm": math.nan}, "turns a minute"),
        ({"back": 1.1}, "shift to the back"),
        ({"height_mm": 51.0}, "in millimetres: 0 to 50"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(STONE, **change)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("curling")}
    assert list(found) == ["speed", "ice", "even", "leaning", "quarter", "half"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [True, False, False, True, True, True]
    assert f"{found['speed'].expected:.2f}" == "2.24" and found["ice"].expected == 0.01
    assert found["leaning"].expected == pytest.approx(0.4, rel=1e-12)
    assert f"{100 * found['quarter'].expected:.2f}" == "3.37" and f"{100 * found['half'].expected:.2f}" == "5.59"
    # Their steps' figures: the angle turned, rad, and the ring's way.
    k, turned = engine.STONE_INERTIA, 2 * math.pi / 60 * 25
    assert f"{turned:.2f}" == "2.62"
    assert f"{turned / (1 + 0.5 / k):.2f}" == "2.08" and f"{turned / (1 + 1 / k):.2f}" == "1.72"
