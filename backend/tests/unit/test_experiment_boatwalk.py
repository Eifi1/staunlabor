"""The engine of walking in a boat (``walk_in_boat.py``) against the physics its page states.

Every figure in the page's sentences is asserted here: three steps of 70 cm that shift the boat 98 cm and bring the
walker 1.12 m closer, however fast; the centre of mass that stays; the drag that gives 3.6 or 3.8 kg·m/s; the boat that
creeps back to exactly its start under linear drag, 3.8 cm from it after two minutes; the towed hull's, back after 40 s
and at the jetty after 63, counted from the walk's end; the tank's table; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import product

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import boatwalk_figures, boatwalk_run
from staunlabor.domain.experiments import walk_in_boat as engine

pytestmark = pytest.mark.unit

START = engine.Setup()


def walked(setup: engine.Setup = START, **change: float | str) -> engine.WalkFigures:
    s = replace(setup, **change)  # type: ignore[arg-type]
    return boatwalk_figures(s, boatwalk_run(s))


def test_three_steps_shift_the_boat_by_98_centimetres_and_bring_the_walker_1_12_metres_closer():
    f = walked()
    assert START.way_m == pytest.approx(3 * 0.7) and START.walker_kg == 70 and START.boat_kg == 80
    assert f"{f.walk_s:.1f}" == "3.0"
    assert f"{-100 * f.boat_m:.1f}" == "98.0" and f"{f.ground_m:.2f}" == "1.12"
    assert f"{engine.GAP_M - f.boat_m:.2f}" == "1.48"
    assert f.last_m == pytest.approx(f.boat_m, rel=1e-12) and abs(f.momentum) < 1e-9 and f.back_s is None
    # The boat takes 70 of 150 parts of the way: 47 %, a little less than half.
    assert f"{-100 * f.boat_m / START.way_m:.0f}" == "47"


def test_without_drag_the_shift_is_the_walkers_share_of_the_mass_whatever_the_pace():
    for walker, boat, way, pace in product((30, 70, 120), (40, 200, 500), (0.5, 3.0), (0.2, 1.5)):
        f = walked(walker_kg=float(walker), boat_kg=float(boat), way_m=way, pace_ms=pace)
        assert f.boat_m == pytest.approx(-walker * way / (walker + boat), rel=1e-9)
        assert abs(f.centre_m) < 1e-9
    # A boat of half a tonne hardly slides: 26 cm.
    assert f"{-100 * walked(boat_kg=500.0).boat_m:.0f}" == "26"


def test_linear_drag_brings_the_boat_back_to_exactly_where_it_began():
    f = walked(water="linear")
    assert f"{-100 * f.boat_m:.0f}" == "94" and f"{-100 * f.last_m:.1f}" == "3.8" and f"{f.momentum:.1f}" == "3.8"
    b = START.drag_n / engine.REF_MS
    assert (START.walker_kg + START.boat_kg) / b == 37.5
    # P + b·X is naught at every moment, so where nothing moves any more X is too.
    s = replace(START, water="linear")
    for m in boatwalk_run(s)[::50]:
        u = engine.walk(s, m.t_s)[1]
        assert 150 * m.speed_ms + 70 * u + b * m.boat_m == pytest.approx(0, abs=1e-9)
    # The stronger the drag, the less far the boat slides and the less is left after two minutes.
    runs = [walked(water="linear", drag_n=drag) for drag in (0.2, 2.0, 20.0)]
    assert [f"{-100 * r.boat_m:.0f}" for r in runs] == ["98", "94", "66"]
    assert -runs[0].last_m > -runs[1].last_m > -runs[2].last_m
    # Any strength brings it back; it never comes past the start.
    for drag in (0.2, 2.0, 20.0):
        path = boatwalk_run(replace(s, drag_n=drag))
        assert max(m.boat_m for m in path) < 1e-12
        assert abs(path[-1].boat_m) < 0.75 * abs(path[engine.WALK_STEPS].boat_m)
    assert abs(walked(water="linear", drag_n=20.0).last_m) < 1e-9


def test_a_towed_hulls_drag_brings_the_boat_past_its_start_and_to_the_jetty():
    f = walked(water="towed")
    assert f"{-100 * f.boat_m:.0f}" == "94" and f"{f.momentum:.1f}" == "3.6" and f"{100 * f.centre_m:.1f}" == "3.7"
    assert f.back_s is not None and f"{f.back_s - f.walk_s:.0f}" == "40"
    assert f.touched and f.last_m == engine.GAP_M == 0.5 and f"{f.last_s:.0f}" == "63"
    # Walked slowly, two minutes are not enough.
    slow = walked(water="towed", pace_ms=0.2)
    assert not slow.touched and slow.back_s is None and f.boat_m < slow.last_m < 0
    # Out and back the water takes and gives the same push: out against a fast boat, back against a slow one.
    path = boatwalk_run(replace(START, water="towed"))
    out, home = min(m.speed_ms for m in path), max(m.speed_ms for m in path)
    assert f"{-100 * out:.0f}" == "64" and f"{100 * home:.1f}" == "2.4"


def test_a_law_between_the_two_also_brings_it_past(monkeypatch: pytest.MonkeyPatch):
    # Water round a creeping hull was not measured; a power of 1.5, a smooth flow's, is tried in the same model.
    monkeypatch.setitem(engine.POWER, "towed", 1.5)
    f = walked(water="towed", drag_n=5.0)
    assert f.back_s is not None and f.last_m > 0


def test_the_run_holds_when_its_steps_are_halved(monkeypatch: pytest.MonkeyPatch):
    coarse = walked(water="towed")
    monkeypatch.setattr(engine, "WALK_STEPS", 400)
    monkeypatch.setattr(engine, "REST_STEP_S", 0.05)
    fine = walked(water="towed")
    assert fine.boat_m == pytest.approx(coarse.boat_m, rel=1e-6)
    assert fine.last_s == pytest.approx(coarse.last_s, rel=1e-4) and fine.back_s == pytest.approx(
        coarse.back_s, rel=1e-4
    )


def test_the_drag_is_the_towed_models():
    # The table: m/s and N; the hull 4.459 m long, 3.489 m² wet.
    slow, fast = (0.555, 2.501), (1.277, 12.336)
    assert f"{math.log(fast[1] / slow[1]) / math.log(fast[0] / slow[0]):.2f}" == "1.92"
    assert engine.POWER["towed"] == 1.9
    assert f"{slow[1] * (0.5 / slow[0]) ** 2:.1f}" == "2.0" and START.drag_n == 2.0 and engine.REF_MS == 0.5
    towed = replace(START, water="towed")
    assert engine.drag(towed, 0.5) == -2 and engine.drag(towed, -0.5) == 2 and engine.drag(START, 3.0) == 0
    # Half the speed: half the drag by the one law, a little more than a quarter by the other.
    assert engine.drag(replace(START, water="linear"), 0.25) == -1
    assert f"{-engine.drag(towed, 0.25) / 2:.2f}" == "0.27"


def test_every_status_the_page_tells_is_reached_and_none_contradicts_the_run():
    kinds = set()
    grid = product(
        (30.0, 70.0, 120.0), (40.0, 80.0, 500.0), (0.5, 3.0), (0.2, 1.5), ("linear", "towed"), (0.2, 2.0, 20.0)
    )
    for walker, boat, way, pace, water, drag in grid:
        s = engine.Setup(walker, boat, way, pace, water, drag)  # type: ignore[arg-type]
        path = boatwalk_run(s)
        assert len(path) > engine.WALK_STEPS + 1, "the bow never touches the jetty before the walk is over"
        f = boatwalk_figures(s, path)
        assert f.boat_m < 0 and f.momentum > 0 and f.centre_m > 0
        assert (f.back_s is not None) == (water == "towed" and f.last_m >= 0)
        kinds.add((water, f.touched, f.back_s is not None, abs(f.last_m) < 0.005))
    assert {k[:3] for k in kinds} >= {("linear", False, False), ("towed", False, False), ("towed", False, True)}
    assert ("towed", True, True, False) in kinds and ("linear", False, False, True) in kinds


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"water": "ice"}, "towed hull"),
        ({"walker_kg": 121.0}, "walker's mass"),
        ({"boat_kg": 39.0}, "boat's mass"),
        ({"way_m": 3.1}, "way along"),
        ({"pace_ms": 0.0}, "walking speed"),
        ({"drag_n": math.nan}, "half a metre"),
    ],
)
def test_it_refuses_what_makes_no_walk(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        replace(START, **change)  # type: ignore[arg-type]


def test_the_checks_hold():
    got = {r.key: r for r in results("boatwalk")}
    assert list(got) == ["canoe", "twice", "centre", "closed", "back", "towed"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    assert [r.derived for r in got.values()] == [False, False, False, True, False, False]
    assert f"{got['canoe'].measured:.3f}" == "1.146" and f"{got['closed'].expected:.3f}" == "0.942"
    assert f"{got['towed'].expected:.2f}" == "4.93" and f"{got['towed'].measured:.2f}" == "4.87"


def test_the_sentences_round_figures():
    # Twice as fast is almost four times the drag; the tank's two speeds are 2.3 times apart.
    assert f"{2 ** engine.POWER['towed']:.1f}" == "3.7" and f"{1.277 / 0.555:.1f}" == "2.3"
    # The walker's mass is a little under the boat's; after one time constant a third of the speed is left, or so.
    assert START.walker_kg < START.boat_kg and f"{math.exp(-1):.2f}" == "0.37"
    assert engine.BOAT_M == 4.0 and engine.WATCH_S == 120.0
