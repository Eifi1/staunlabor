"""Speeding up or climbing (``somatogravic_illusion.py``): every figure the page's prose states, the pull against the
two arrows added up, the delay against small steps of its equation, the three flights that feel alike, and the refusals.

What people reported in experiments and what investigators found stands here as the sources print it; the model does not
produce it.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import falseclimb as checks
from staunlabor.domain.experiments import somatogravic_illusion as engine
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

G = 9.80665
PAGE = engine.Flight()
#: The page's other three flights, as its buttons set them.
CLIMB = engine.Flight(accel_ms2=0.0, pitch_deg=11.8)
DIVE = engine.Flight(accel_ms2=3.7, pitch_deg=-10.0)
BRAKE = engine.Flight(accel_ms2=-2.8)
#: Eriksson and others, Aviat. Space Environ. Med. 2008, abstract: 0.57 g, a pull 30 degrees back, and what was felt in
#: the dark: 12.4 ± 1.4 with the display dark (experiment 1), 14.5 ± 2.3 without it (experiment 2).
ERIKSSON_G, ERIKSSON_PULL_DEG, ERIKSSON_FELT_DEG = 0.57, 30, (12.4, 14.5)
#: Clément and others, Exp. Brain Res. 2001, abstract: four astronauts, half a g, 27 degrees of pull, 20 felt.
CLEMENT_FELT_DEG = 20
#: NTSB press release of 14 July 2020 on Atlas Air 3591: "The accident happened Feb. 23, 2019"; the captain, the first
#: officer and a jumpseat pilot died.
ACCIDENT = ("23 February 2019", "three people died")
FLIGHTS = [
    engine.Flight(accel, pitch, 7.0, tau)
    for accel, pitch, tau in itertools.product((-5.0, -0.1, 0.0, 2.0, 10.0), (-20.0, 0.0, 11.8), (0.5, 2.0, 20.0))
]


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_start_s_push_feels_like_a_nose_11_degrees_up() -> None:
    assert (PAGE.accel_ms2, PAGE.pitch_deg, PAGE.push_s, PAGE.tau_s, PAGE.view) == (2.0, 0.0, 10.0, 2.0, "none")
    f = engine.figures(PAGE)
    assert f"{f.vector_deg:.1f}" == "11.5"
    assert f"{f.felt_end_deg:.1f}" == "11.4"
    assert f"{f.strength_g:.2f}" == "1.02"
    assert f"{f.climb_deg:.1f}" == "11.8"
    assert f"{f.fades_s:.1f}" == "4.9"
    assert f.gained_ms * 3.6 == pytest.approx(72)
    assert f"{engine.lean_at_deg(PAGE, 2.0):.1f}" == "7.3"


def test_the_same_surplus_feels_nearly_alike_level_climbing_and_diving() -> None:
    level, climb, dive = (engine.figures(f) for f in (PAGE, CLIMB, DIVE))
    for f in (level, climb, dive):
        assert f"{f.surplus_ms2:.1f}" == "2.0"
    assert [f"{f.vector_deg:.1f}" for f in (level, climb, dive)] == ["11.5", "11.8", "11.7"]
    # The climb is the only one that feels as it is.
    assert climb.felt_end_deg == pytest.approx(CLIMB.pitch_deg, abs=1e-12)
    # Of the dive's 3.7 m/s², 1.7 are the weight's.
    assert f"{-G * math.sin(math.radians(-10)):.1f}" == "1.7"
    # Within the drawing's thirty degrees either way it stays between 11.5 and 13.3 degrees.
    felt = [engine.vector_deg(2.0, nose) for nose in range(-30, 31)]
    assert min(felt) > 11.5 and max(felt) < 13.3


def test_the_pull_is_stronger_than_weight_in_level_flight_and_may_be_weaker_nose_down() -> None:
    for accel in (-20.0, -0.5, 0.5, 2.0, 45.0):
        assert engine.figures(engine.Flight(accel_ms2=accel)).strength_g > 1
    assert f"{engine.figures(engine.Flight(accel_ms2=2.0, pitch_deg=-10.0)).strength_g:.3f}" == "0.985"


def test_slowing_down_feels_nose_down_and_a_catapult_nearly_upright() -> None:
    assert f"{engine.figures(BRAKE).vector_deg:.1f}" == "-15.9"
    catapult = engine.figures(engine.Flight(accel_ms2=40.0))
    assert f"{catapult.vector_deg:.0f}" == "76"
    # No steady climb would keep up four g.
    assert catapult.climb_deg is None


@pytest.mark.parametrize("flight", FLIGHTS, ids=str)
def test_the_pull_is_weight_and_inertia_added_up(flight) -> None:
    pitch = math.radians(flight.pitch_deg)
    # In the open: to the rear along the nose the inertia, straight down the weight.
    back = flight.accel_ms2 * math.cos(pitch)
    down = G + flight.accel_ms2 * math.sin(pitch)
    f = engine.figures(flight)
    assert f.vector_deg - flight.pitch_deg == pytest.approx(math.degrees(math.atan2(back, down)), abs=1e-9)
    assert f.strength_g * G == pytest.approx(math.hypot(back, down), rel=1e-12)


@pytest.mark.parametrize("flight", FLIGHTS, ids=str)
def test_the_feeling_follows_its_equation(flight) -> None:
    target = engine.figures(flight).vector_deg - flight.pitch_deg
    lean, h = 0.0, 1e-3
    for i in range(14_000):
        goal = target if i * h < flight.push_s - h / 2 else 0.0
        # The midpoint rule.
        half = lean + h / 2 * (goal - lean) / flight.tau_s
        lean += h * (goal - half) / flight.tau_s
        if (i + 1) % 3500 == 0:
            assert engine.lean_at_deg(flight, (i + 1) * h) == pytest.approx(lean, abs=1e-4)
    f = engine.figures(flight)
    after = abs(engine.lean_at_deg(flight, flight.push_s + f.fades_s))
    assert after == pytest.approx(engine.FADED_DEG) if f.fades_s > 0 else after <= engine.FADED_DEG


def test_with_the_horizon_in_sight_the_nose_feels_where_it_is() -> None:
    seen = replace(DIVE, view="horizon")
    assert engine.lean_at_deg(seen, 5.0) == 0.0
    assert engine.figures(seen).felt_end_deg == -10.0
    assert engine.figures(seen).vector_deg == engine.figures(DIVE).vector_deg


def test_who_reported_a_tilt_follows_the_flight_study() -> None:
    noticed = {a: engine.figures(engine.Flight(accel_ms2=a)).noticed for a in (-1.7, -1.6, -0.2, 0.2, 0.3, 1.0, 1.1)}
    assert noticed == {-1.7: "all", -1.6: "some", -0.2: "none", 0.2: "none", 0.3: "some", 1.0: "some", 1.1: "all"}


def test_twelve_seconds_after_the_push_as_the_page_ends_the_start_s_false_lean_has_faded() -> None:
    assert engine.lean_at_deg(PAGE, PAGE.push_s + 12.0) < 0.1


def test_it_refuses_what_makes_no_flight() -> None:
    for change, words in (
        ({"accel_ms2": 45.1}, "speeds up"),
        ({"pitch_deg": -46.0}, "45 degrees"),
        ({"push_s": math.nan}, "push lasts"),
        ({"tau_s": 0.0}, "delay"),
        ({"view": "clouds"}, "horizon to see"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="start of the push"):
        engine.lean_at_deg(PAGE, -1.0)


def test_the_words_state_these_figures() -> None:
    all_words = words_of("en")["experiments"]
    words, cases = all_words["falseclimb"], all_words["checks"]["cases"]["falseclimb"]
    for figure in ("11.5°", "15.9°", "76°", "2.8 m/s²", "40 m/s²"):
        assert figure in words["model"]["pull_numbers"]
    assert "1.02 g" in words["model"]["strength_numbers"]
    assert "at 2 m/s² and 10° down 0.985 g" in words["model"]["strength"]
    assert round(math.degrees(math.atan(ERIKSSON_G))) == ERIKSSON_PULL_DEG
    for figure in ("22.5°", "8°", f"{ERIKSSON_PULL_DEG}°", *(f"{felt}°" for felt in ERIKSSON_FELT_DEG)):
        assert figure in words["model"]["people"]
    for fact in ACCIDENT:
        assert fact in words["model"]["accident"]
    for figure in ("2 m/s²", "11.5°", "11.8°", "3.7 m/s²", "11.7°"):
        assert figure in words["sweet"]["same"]
    for figure in ("7.3°", "11.4°", "4.9 s"):
        assert figure in words["computed"]["numbers"]
    assert f"{100 * (1 - math.exp(-1)):.0f}%" in words["play"]["tau_hint"]
    assert f"above {engine.NOTICED_MS2} m/s²" in words["play"]["status"]["none"]
    assert f"{CLEMENT_FELT_DEG}°" in cases["half_g"]["why"]
    for key, title in (("climb", "21.0°"), ("strength", "1.055 g"), ("delay", "7.29°"), ("dive", "11.7°")):
        assert title in cases[key]["title"]
