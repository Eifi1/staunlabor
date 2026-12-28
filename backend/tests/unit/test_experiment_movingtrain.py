"""The ball in the moving train (the page ``movingtrain``): the closed forms against small steps, the landing at the foot at any speed and
ahead of it in a braking train, the figures the page's texts state, the refusals and the checks."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import galilean_relativity as engine
from staunlabor.domain.experiments.galilean_relativity import Setup, figures, moment

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/movingtrain"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
BRAKES = replace(PAGE, ride="brakes")
GAINS = replace(PAGE, ride="gains")
STANDS = Setup(3.6, "brakes", 2.5, 1.5)
SETUPS = (
    PAGE,
    BRAKES,
    GAINS,
    STANDS,
    Setup(300.0, "brakes", 3.0, 2.0),
    Setup(0.0, "gains", 0.2, 0.5),
    Setup(0.0, "brakes"),
)
#: The S Stock's braking in an emergency, m/s² (English Wikipedia, "London Underground S Stock").
EMERGENCY = 1.4
#: The years of Galileo's letter to Ingoli and of the *Dialogue* (English Wikipedia, "Galileo's ship").
LETTER, DIALOGUE = 1624, 1632
#: The page's (``movingtrain-page.tsx``, ``movingtrain-views.tsx``): the flashes, s, and the marks on the floor, cm.
FLASH_S, MARKS_CM = 0.1, 10


def stepped(s: Setup, until: float, steps: int = 10_000) -> tuple[float, float]:
    """The train's way and the ball's height after ``until`` seconds, each from its own acceleration, stepped by the midpoint rule."""
    dt = until / steps
    change = {"steady": 0.0, "brakes": -s.change_m_s2, "gains": s.change_m_s2}[s.ride]
    train, height, speed, falling = 0.0, s.height_m, s.speed_km_h / 3.6, 0.0
    for _ in range(steps):
        then = max(speed + change * dt, 0.0)
        train += (speed + then) / 2 * dt
        speed = then
        height -= (falling + 9.80665 * dt / 2) * dt
        falling += 9.80665 * dt
    return train, height


@pytest.mark.parametrize("setup", SETUPS)
@pytest.mark.parametrize("share", [0.3, 0.7, 1.0])
def test_the_closed_forms_are_the_motion_stepped(setup: Setup, share: float) -> None:
    t = share * figures(setup).fall_s
    here = moment(setup, t)
    train, height = stepped(setup, t)
    assert here.train_m == pytest.approx(train, abs=1e-6)
    assert here.height_m == pytest.approx(height, abs=1e-6)
    # The ball keeps the speed it had.
    assert here.ball_m == pytest.approx(setup.speed_km_h / 3.6 * t)
    assert here.ahead_m == pytest.approx(here.ball_m - train, abs=1e-6)


@pytest.mark.parametrize("speed", [0.0, 5.0, 100.0, 300.0])
def test_in_a_steady_train_the_ball_stays_below_the_gripper_at_any_speed(speed: float) -> None:
    setup = replace(PAGE, speed_km_h=speed)
    for k in range(7):
        assert moment(setup, k * 0.1).ahead_m == 0
    assert figures(setup).fall_s == figures(PAGE).fall_s


def test_the_landing_in_a_braking_train_does_not_ask_for_the_speed() -> None:
    lead = 1.15 / 9.80665 * 1.5
    for speed in (5.0, 50.0, 100.0, 300.0):
        assert figures(replace(BRAKES, speed_km_h=speed)).ahead_m == pytest.approx(lead)
        assert figures(replace(GAINS, speed_km_h=speed)).ahead_m == pytest.approx(-lead)


def test_a_train_that_braked_before_gives_the_same_landing() -> None:
    # Two seconds of braking before the letting go: only the speed then is another.
    before = replace(BRAKES, speed_km_h=100.0 - 3.6 * 1.15 * 2)
    assert figures(before).ahead_m == pytest.approx(figures(BRAKES).ahead_m)


def test_in_the_braking_train_the_path_is_straight_until_the_train_stands() -> None:
    slope = math.tan(math.radians(figures(BRAKES).tilt_deg))
    for t in (0.1, 0.3, 0.5):
        here = moment(BRAKES, t)
        assert here.ahead_m / (1.5 - here.height_m) == pytest.approx(slope)
    leads = [moment(STANDS, t) for t in (0.2, 0.5)]
    slopes = [here.ahead_m / (1.5 - here.height_m) for here in leads]
    assert slopes[1] < 0.97 * slopes[0]


def test_a_train_that_stands_brakes_no_further() -> None:
    shown = figures(STANDS)
    assert shown.end_km_h == pytest.approx(0)
    assert shown.train_m == pytest.approx(0.2)
    assert f"{shown.ball_m:.3f}" == "0.553"
    assert f"{shown.ahead_m:.3f}" == "0.353"
    # A train at rest cannot brake.
    assert figures(Setup(0.0, "brakes")).ahead_m == 0


def test_the_answers_figures() -> None:
    shown = figures(PAGE)
    assert f"{shown.fall_s:.2f}" == "0.55"
    assert f"{shown.train_m:.1f}" == f"{shown.ball_m:.1f}" == "15.4"
    assert f"{100 * figures(BRAKES).ahead_m:.1f}" == "17.6"
    assert f"{100 * figures(replace(BRAKES, change_m_s2=EMERGENCY)).ahead_m:.1f}" == "21.4"
    assert f"{figures(BRAKES).tilt_deg:.1f}" == "6.7"
    assert (figures(PAGE).tilt_deg, PAGE.change_m_s2) == (0, 1.15)


def test_from_the_landing_on_the_ball_lies_where_it_landed() -> None:
    assert moment(BRAKES, 5.0) == moment(BRAKES, figures(BRAKES).fall_s)
    assert moment(BRAKES, 5.0).height_m == 0


def test_the_earths_turning_shifts_the_ball_by_less_than_a_millimetre_at_the_start() -> None:
    turning, fall = 2 * math.pi / 86164, figures(PAGE).fall_s
    eastwards = turning * 9.80665 * fall**3 / 3
    sideways = turning * PAGE.speed_km_h / 3.6 * fall**2
    assert eastwards + sideways < 0.001


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"ride": "turns"}, "ride must be steady, brakes or gains"),
        ({"speed_km_h": 301.0}, "speed_km_h must be 0 to 300"),
        ({"change_m_s2": 0.0}, "change_m_s2 must be 0.2 to 3"),
        ({"height_m": math.nan}, "height_m must be 0.5 to 2"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float | str], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        Setup(**change)  # type: ignore[arg-type]


@pytest.mark.parametrize("t", [-1.0, math.inf, math.nan])
def test_a_time_before_the_letting_go_or_without_end_is_refused(t: float) -> None:
    with pytest.raises(ValueError, match="t must be a time"):
        moment(PAGE, t)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["movingtrain"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("sweet", "answer"): ["100", "15.4", "0.55", "300"],
        ("sweet", "ship"): [str(LETTER), str(DIALOGUE)],
        ("sweet", "brake"): ["1.15", "1.5", "17.6", str(EMERGENCY), "21.4"],
        ("sweet", "tilt"): ["1.15", "6.7"],
        ("computed", "time"): ["1.5", "0.55"],
        ("computed", "figures"): [str(engine.G), "1.15", str(EMERGENCY)],
        ("computed", "left_out"): ["100", "1.5"],
        ("play", "caption"): [str(FLASH_S), str(MARKS_CM)],
        ("play", "caption_platform"): [str(FLASH_S)],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(r"\d+(?:[.,]\d+)?", words[part][key], flags=re.ASCII))
        assert found == {number.replace(".", point) for number in numbers}, (part, key)


def test_the_checks_hold() -> None:
    shown = {r.key: r for r in results("movingtrain")}
    assert list(shown) == ["fall", "foot", "way", "quarter", "brake", "stands"]
    for r in shown.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{shown['way'].expected:.1f}" == "15.4"
    assert f"{100 * shown['brake'].expected:.1f}" == "17.6"
    assert f"{shown['stands'].expected:.3f}" == "0.353"
