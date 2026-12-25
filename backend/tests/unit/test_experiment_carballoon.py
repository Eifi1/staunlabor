"""The balloon that leans forwards (``balloon_in_car.py``): every figure the page's prose states, the slanted line against
the forces added up, the swing against its energy and against finer steps, and the refusals."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import carballoon as checks
from staunlabor.domain.experiments import balloon_in_car as engine
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

G = 9.80665
PAGE = engine.Drive()
#: The page's sliders at their ends and between.
DRIVES = [
    engine.Drive(a, push, string, across)
    for a, push, string, across in itertools.product((-6.0, 1.2, 6.0), (1.0, 2.5, 10.0), (0.4, 0.7), (0.24, 0.4))
]


def _volume(across: float) -> float:
    return math.pi / 6 * across**3


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_start_leans_17_degrees_and_swings_past_it() -> None:
    assert (PAGE.accel_ms2, PAGE.push_s, PAGE.string_m, PAGE.diameter_m) == (3.0, 5.0, 0.6, 0.28)
    f = engine.figures(PAGE)
    assert f"{f.lean_deg:.1f}" == "17.0"
    assert f"{f.slope_percent:.0f}" == "31"
    assert f"{f.pressure_pa:.1f}" == "9.0"
    assert f"{f.lift_g:.1f}" == "8.9"
    assert f"{f.period_s:.2f}" == "1.75"
    assert f"{f.balloon_peak_deg:.1f}" == "29.6"
    assert f"{f.ball_peak_deg:.1f}" == "34.0"
    assert f"{f.bend_m:.0f}" == "64"
    assert f"{engine.figures(replace(PAGE, accel_ms2=6.0)).lean_deg:.1f}" == "31.5"
    # From 0 to 100 km/h at 3 m/s²; the same speed round the bend gives the same acceleration.
    assert f"{100 / 3.6 / 3:.0f}" == "9"
    assert f"{(50 / 3.6) ** 2 / 64:.1f}" == "3.0"
    # Weight and inertia together, against the weight alone on the slope.
    assert f"{math.hypot(G, 3) / G:.2f}" == "1.05"


def test_the_air_s_pressure_falls_by_the_figures_the_page_and_its_lines_use() -> None:
    assert f"{engine.AIR_KG_M3 * G:.1f}" == "11.8"
    # The drawing's lines stand 0.1694 m apart: 2 Pa.
    assert pytest.approx(2, rel=5e-4) == engine.AIR_KG_M3 * G * 0.1694


def test_what_the_balloon_weighs_displaces_and_takes_along() -> None:
    displaced = engine.AIR_KG_M3 * _volume(0.28)
    mass = engine.SKIN_KG + engine.HELIUM_KG_M3 * _volume(0.28)
    assert [f"{1000 * m:.1f}" for m in (mass, displaced, displaced / 2)] == ["4.9", "13.8", "6.9"]
    assert f"{(displaced - mass) / (mass + displaced / 2):.2f}" == "0.75"
    air = engine.AIR_KG_M3 * _volume(engine.BALL_M)
    assert (engine.BALL_KG - air) / (engine.BALL_KG + air / 2) > 0.99
    assert (engine.SKIN_KG, engine.BALL_KG, engine.BALL_M, engine.DRAG) == (0.003, 0.08, 0.06, 0.47)
    # The ball is wood: some 700 kg to the cubic metre.
    assert 600 < engine.BALL_KG / _volume(engine.BALL_M) < 800


def _turns(leans: list[float]) -> list[tuple[float, float]]:
    """When, s, and how far from the slanted line, degrees, each swing of the page's push turns round."""
    lean, pushed = engine.figures(PAGE).lean_deg, leans[: round(100 * PAGE.push_s) + 1]
    return [
        (k / 100, abs(here - lean))
        for k, (before, here, after) in enumerate(zip(pushed, pushed[1:], pushed[2:], strict=False), start=1)
        if (here - before) * (after - here) < 0
    ]


def test_after_a_good_four_seconds_the_balloon_swings_half_as_wide_and_the_ball_almost_as_wide() -> None:
    swung = engine.track(PAGE)
    balloon, ball = _turns(swung.balloon_deg), _turns(swung.ball_deg)
    assert f"{balloon[0][1]:.1f}" == "12.6" and f"{balloon[-1][0]:.1f} {balloon[-1][1]:.1f}" == "4.4 6.2"
    assert balloon[-1][1] / balloon[0][1] == pytest.approx(0.5, abs=0.02)
    assert ball[-1][0] > 4.4 and ball[-1][1] > 0.98 * ball[0][1]


def test_after_the_push_both_swing_about_the_vertical() -> None:
    swung, pushed = engine.track(PAGE), round(100 * PAGE.push_s)
    for leans in (swung.balloon_deg, swung.ball_deg):
        assert min(leans[pushed:]) < -5 and max(leans[pushed:]) > 5


@pytest.mark.parametrize("drive", DRIVES, ids=str)
def test_balloon_and_ball_stay_on_their_sides_while_the_push_lasts(drive) -> None:
    swung, side = engine.track(drive), math.copysign(1, drive.accel_ms2)
    pushed = round(100 * drive.push_s) + 1
    for leans in (swung.balloon_deg, swung.ball_deg):
        assert min(side * x for x in leans[:pushed]) >= 0
        # Under a right angle, so the string stays taut; and never past twice the slanted line.
        assert max(abs(x) for x in leans) < 65
    f = engine.figures(drive)
    assert abs(f.balloon_peak_deg) < 2 * abs(f.lean_deg) and abs(f.ball_peak_deg) < 2 * abs(f.lean_deg)
    # The balloon never sinks to the floor.
    assert drive.string_m * math.cos(math.radians(max(map(abs, swung.balloon_deg)))) > drive.diameter_m / 2


@pytest.mark.parametrize("across", [0.24, 0.28, 0.4])
def test_neither_size_nor_string_changes_the_line_it_swings_about(across) -> None:
    drive = engine.Drive(3.0, 20.0, 0.4, across)
    assert engine.figures(drive).lean_deg == engine.figures(PAGE).lean_deg
    # After twenty seconds the balloon is all but there.
    assert engine.track(drive).balloon_deg[2000] == pytest.approx(17.0, abs=3.0)


def test_along_the_line_no_force_is_left_across_the_string() -> None:
    # In the open: the pressure's push and the weight give the balloon what it needs to keep up with the car.
    lean = math.radians(engine.figures(PAGE).lean_deg)
    air = engine.AIR_KG_M3 * _volume(0.28)
    mass = engine.SKIN_KG + engine.HELIUM_KG_M3 * _volume(0.28)
    forwards, up = (air - mass) * 3.0, (air - mass) * G
    assert forwards * math.cos(lean) - up * math.sin(lean) == pytest.approx(0, abs=1e-15)


def test_the_swing_follows_its_equation() -> None:
    # The balloon's, by the plain midpoint rule in steps ten times finer.
    air = 1.2041 * _volume(0.28)
    mass = 0.003 + 0.1786 * 273.15 / 293.15 * _volume(0.28)
    moved = mass + air / 2
    pull, drag = (air - mass) / moved / 0.6, 1.2041 * 0.47 * math.pi / 4 * 0.28**2 * 0.6 / 2 / moved
    swung = engine.track(PAGE).balloon_deg
    lean, turn, h = 0.0, 0.0, 1e-3

    def rate(at: float, speed: float, a: float) -> float:
        return pull * (a * math.cos(at) - G * math.sin(at)) - drag * abs(speed) * speed

    for i in range(11_000):
        a = 3.0 if i < 5000 else 0.0
        half_lean, half_turn = lean + h / 2 * turn, turn + h / 2 * rate(lean, turn, a)
        lean, turn = lean + h * half_turn, turn + h * rate(half_lean, half_turn, a)
        if (i + 1) % 500 == 0:
            assert swung[(i + 1) // 10] == pytest.approx(math.degrees(lean), abs=1e-3)


def test_braking_is_the_mirror_image_and_steady_speed_leaves_both_upright() -> None:
    faster, slower = engine.track(replace(PAGE, accel_ms2=6.0)), engine.track(replace(PAGE, accel_ms2=-6.0))
    assert slower.balloon_deg == pytest.approx([-x for x in faster.balloon_deg])
    steady = replace(PAGE, accel_ms2=0.0)
    assert set(engine.track(steady).balloon_deg + engine.track(steady).ball_deg) == {0.0}
    assert engine.figures(steady).bend_m is None


def test_it_refuses_what_makes_no_drive() -> None:
    for change, words in (
        ({"accel_ms2": 8.1}, "speeds up"),
        ({"push_s": math.nan}, "push lasts"),
        ({"string_m": 0.2}, "string is"),
        ({"diameter_m": 0.2}, "m across"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_words_state_these_figures() -> None:
    all_words = words_of("en")["experiments"]
    words, cases = all_words["carballoon"], all_words["checks"]["cases"]["carballoon"]
    for figure in ("9.0 Pa", "2.5 m", "11.8 Pa"):
        assert figure in words["model"]["pressure_numbers"]
    for figure in ("17.0°", "31.5°", "in 9 s"):
        assert figure in words["model"]["slant_numbers"]
    for figure in ("50 km/h", "64 m", "3 m/s²", "17.0°"):
        assert figure in words["model"]["bend_numbers"]
    for figure in ("4.9 g", "13.8 g", "6.9 g", "0.75", "29.6°", "four seconds", "half as wide", "34.0°"):
        assert figure in words["computed"]["numbers"]
    for figure in ("3 g", "80 g", "6 cm", "0.47"):
        assert figure in words["computed"]["left_out"]
    assert "31%" in words["sweet"]["caption"] and "1.05 times" in words["sweet"]["same"]
    assert "2 Pa" in words["play"]["caption"]
    for key, title in (("slant", "17.0°"), ("pressure", "18.1 Pa"), ("lift", "8.9 g"), ("bend", "161 m")):
        assert title in cases[key]["title"]
    assert "1.75 s" in cases["period"]["title"]
