"""The thrower who leans back (``hammer_throw.py``): every figure the page's prose states, the common centre against a balance and
against the wire's pull, the turns against the force stepped along the path, the flight against a parabola followed to the ground,
and the refusals.

What was measured on real throwers (Brice's table 4.1, Huang and others' table 4) stands here as its source prints it.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import hammerthrow as checks
from staunlabor.domain.experiments import hammer_throw as engine
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

G = 9.80665
PAGE = engine.Throw()
#: Huang and others 2024: how many women were filmed; table 4, long throws: the ball from the middle of the shoulders, m.
FILMED_WOMEN, SHOULDERS_M = 26, (1.710, 1.804)
#: Castaldi and others 2022: "for throws around 75 m, the presence of air decreases the range by about 3%".
AIR_THROW_M, AIR_PERCENT = 75, 3
THROWS = [
    PAGE,
    engine.Throw("women", 60.0, 2.0, 31.0, 5, 50.0),
    engine.Throw("men", 150.0, 1.4, 15.0, 3, 30.0),
    engine.Throw("women", 102.0, 1.7, 24.1, 4, 42.0),
]


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_let_go_at_28_the_wire_pulls_three_times_the_throwers_weight() -> None:
    end = engine.figures(PAGE, 4)
    assert end.speed_ms == 28.0
    assert round(28.0 * 3.6) == 101
    assert round(end.pull_n) == 3348
    assert f"{end.weights:.1f}" == "3.1"
    assert round(end.pull_n / G, -1) == 340
    assert f"{end.turns_s:.1f}" == "2.6"
    assert f"{end.range_m:.1f}" == "81.4"
    assert f"{end.total_s:.1f}" == "2.0"
    assert f"{end.centre_ms:.1f}" == "1.8"


def test_the_turns_begin_at_14_with_837_newtons_and_each_adds_as_much() -> None:
    pulls = [engine.figures(PAGE, k).pull_n for k in range(5)]
    assert engine.WINDS_MS == 14.0
    assert round(pulls[0]) == 837
    assert {round(b - a) for a, b in itertools.pairwise(pulls)} == {628}
    # Twice the speed, four times the pull.
    assert pulls[4] == pytest.approx(4 * pulls[0], rel=1e-12)
    speeds = [f"{engine.figures(PAGE, k).speed_ms:.1f}" for k in range(5)]
    assert speeds == ["14.0", "18.5", "22.1", "25.2", "28.0"]


def test_the_centre_of_mass_is_11_cm_behind_the_axis_at_every_speed() -> None:
    backs = {
        f"{100 * engine.figures(replace(PAGE, release_ms=v), k).back_m:.1f}" for v in (15, 28, 31) for k in range(5)
    }
    assert backs == {"11.2"}
    # Half the mass, twice the distance; the women's hammer needs less.
    assert f"{100 * engine.figures(replace(PAGE, thrower_kg=55), 4).back_m:.1f}" == "22.4"
    assert f"{100 * engine.figures(replace(PAGE, hammer='women'), 4).back_m:.1f}" == "6.2"


def test_standing_the_same_pull_would_need_72_degrees_and_the_turning_thrower_leans_6() -> None:
    end = engine.figures(PAGE, 4)
    assert (round(end.stand_deg), round(end.lean_deg)) == (72, 6)
    assert round(engine.figures(PAGE, 0).stand_deg) == 38
    assert engine.CENTRE_UP_M == 1.0


@pytest.mark.parametrize("throw", THROWS)
def test_ball_and_thrower_balance_about_the_axis_and_pull_each_other_as_hard(throw) -> None:
    ball = engine.HAMMER_KG[throw.hammer]
    for turned in (0, 1.3, throw.turns):
        now = engine.figures(throw, turned)
        assert ball * throw.radius_m == pytest.approx(throw.thrower_kg * now.back_m, rel=1e-12)
        assert throw.thrower_kg * now.centre_ms**2 / now.back_m == pytest.approx(now.pull_n, rel=1e-12)
        # Standing: the pull and the weight turn the body about its feet as much, whatever its length.
        lean = math.radians(now.stand_deg)
        assert now.pull_n * math.cos(lean) == pytest.approx(throw.thrower_kg * G * math.sin(lean), rel=1e-12)


@pytest.mark.parametrize("throw", THROWS)
def test_the_turns_are_a_steady_force_stepped_along_the_path(throw) -> None:
    whole = 2 * math.pi * throw.radius_m * throw.turns
    gain = (throw.release_ms**2 - engine.WINDS_MS**2) / (2 * whole)
    path, v, t, step = 0.0, engine.WINDS_MS, 0.0, 1e-4
    while path < whole:
        path += v * step + gain * step * step / 2
        v += gain * step
        t += step
    end = engine.figures(throw, throw.turns)
    assert end.time_s == end.total_s == pytest.approx(t, abs=2e-4)
    assert v == pytest.approx(throw.release_ms, abs=0.01)


@pytest.mark.parametrize("throw", THROWS)
def test_the_flight_is_a_parabola_to_the_ground(throw) -> None:
    up = math.radians(throw.angle_deg)
    far = engine.figures(throw, 0).range_m
    t = far / (throw.release_ms * math.cos(up))
    assert engine.RELEASE_UP_M + throw.release_ms * math.sin(up) * t - G * t * t / 2 == pytest.approx(0, abs=1e-9)


def test_the_measured_pulls_and_radii_as_the_page_tells_them() -> None:
    men = engine.figures(engine.Throw(release_ms=23.7, thrower_kg=106.0), 4).pull_n
    women = engine.figures(engine.Throw("women", 102.0, release_ms=24.1), 4).pull_n
    # Brice 2014, table 4.1: 2399 and 1376 N.
    assert (round(men), round(women)) == (2399, 1367)
    for model, measured in ((men, 2399), (women, 1376)):
        assert abs(model / measured - 1) < 0.01
    # The axis is a little before the shoulders' middle.
    assert PAGE.radius_m < SHOULDERS_M[0]


def test_the_page_states_the_papers_women_radii_and_air() -> None:
    words = {
        key: text.replace("\u00a0", " ")
        for key, text in words_of("en")["experiments"]["hammerthrow"]["computed"].items()
    }
    low, high = SHOULDERS_M
    assert f"on {FILMED_WOMEN} women were {low:.2f} to {high:.2f} m" in words["assumed"]
    assert f"by {FILMED_WOMEN} women, 62.4 m" in words["time"]
    assert f"a throw of {AIR_THROW_M} m about {AIR_PERCENT} %" in words["flight"]


def test_huangs_turns_grow_shorter_as_the_model_s_do() -> None:
    throw = engine.Throw("women", 102.0, release_ms=24.4)
    marks = [engine.figures(throw, k).time_s for k in range(5)]
    assert f"{marks[4]:.2f}" == "2.23"
    assert f"{sum(checks._TURNS_S):.2f}" == "2.12"
    # The longer throws there went 62.4 m; the model's flies as far.
    assert round(engine.figures(throw, 4).range_m) == 62


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"hammer": "sledge"}, "men's or the women's"),
        ({"thrower_kg": 39.0}, "40 to 200"),
        ({"thrower_kg": math.nan}, "40 to 200"),
        ({"radius_m": 2.6}, "2.5 m"),
        ({"release_ms": 14.0}, "faster than 14"),
        ({"release_ms": 41.0}, "faster than 14"),
        ({"turns": 6}, "three, four or five"),
        ({"angle_deg": 81.0}, "80 degrees"),
    ],
)
def test_refuses_a_throw_out_of_bounds(change, says) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("turned", [-0.1, 4.1, math.nan])
def test_refuses_a_moment_outside_the_turns(turned) -> None:
    with pytest.raises(ValueError, match="from the start to the release"):
        engine.figures(PAGE, turned)
