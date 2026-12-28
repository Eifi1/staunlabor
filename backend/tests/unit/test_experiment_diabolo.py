"""The diabolo stays level (the page ``diabolo``): the figures its texts state, which way string and stick send the axle, the stepped
motion against the steady rates and the angular momentum, the least spin on both its sides, the status line's cases, the refusals and
the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import diabolo_spin as engine
from staunlabor.domain.experiments.diabolo_spin import Motion, Play, figures, inertias, start, step

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/diabolo"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Play()
#: The string in the middle, the stick level: only what a test adds.
CALM = Play(off_mm=0.0)


def _after(play: Play, seconds: float) -> Motion:
    return step(play, start(play), seconds)


def _deg(rad: float) -> float:
    return math.degrees(rad)


def _words(code: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["diabolo"]
    return words


def test_the_page_starts_with_the_string_beside_the_middle_of_a_spinning_spool() -> None:
    assert astuple(PAGE) == ("big", 400, 2, 0, 0)
    assert engine.SPOOLS == {"big": (0.127, 0.143), "middle": (0.097, 0.114), "small": (0.082, 0.093)}
    assert (2000 * engine.AXLE_M, engine.RUN_M, engine.REACH_S, engine.STEP_S) == (9.5, 0.5, 0.3, 0.001)
    # Lost to the player: more than half a turn a second.
    assert engine.FOLLOW_DEG_S / 360 == 0.5


def test_what_tips_a_still_spool_swings_a_spinning_one_round() -> None:
    still = _after(replace(PAGE, spin_rpm=0.0), 5)
    assert still.end == "touches"
    assert f"{still.t_s:.1f}" == "0.7"
    assert (still.turn, still.tilt > 0) == (0, True)
    spinning = _after(PAGE, 5)
    assert spinning.end == ""
    assert _deg(spinning.turn) > 60
    # Level to within a degree, all the way.
    assert all(abs(_deg(_after(PAGE, t / 4).tilt)) < 1 for t in range(1, 40))
    assert f"{figures(PAGE).turn_deg_s:.0f}" == "13"


def test_what_swings_a_still_spool_round_tips_a_spinning_one() -> None:
    pulled = replace(CALM, back_cm=20.0)
    still = _after(replace(pulled, spin_rpm=0.0), 1)
    assert (still.tilt, still.turn > 0) == (0, True)
    assert _after(replace(pulled, spin_rpm=0.0), 5).end == "lost"
    spinning = _after(pulled, 1)
    assert _deg(spinning.tilt) < -4
    assert abs(_deg(spinning.turn)) < 1
    assert _after(pulled, 20).end == "touches"
    assert f"{figures(pulled).lift_deg_s:.1f} {figures(replace(pulled, spin_rpm=2000.0)).lift_deg_s:.1f}" == "-6.3 -1.3"


def test_the_stick_sets_a_tilted_spool_straight_and_the_other_spin_turns_the_rule_round() -> None:
    high = replace(CALM, tilt_deg=12.0)
    assert _deg(_after(high, 3).tilt) == pytest.approx(12, abs=0.01)
    # Left alone, a tilted one swings round: its middle is above the string.
    assert _deg(_after(high, 3).turn) > 15
    assert abs(_deg(_after(replace(high, back_cm=20.0), 2.15).tilt)) < 0.5
    assert _after(replace(high, back_cm=-20.0), 1).tilt > start(high).tilt
    assert _after(replace(high, back_cm=20.0, spin_rpm=-400.0), 1).tilt > start(high).tilt
    # The hand moved while the spool runs: from where it is.
    waited = step(high, start(high), 1)
    assert step(replace(high, back_cm=20.0), waited, 2.15).tilt < math.radians(1)


@pytest.mark.parametrize("play", [Play(spin_rpm=1000.0), Play("small", 1500.0, -4.0), Play("middle", -2000.0, 5.0)])
def test_the_motion_keeps_to_the_steady_rate(play: Play) -> None:
    early = _after(play, 2)
    late = step(play, early, 6)
    rate = figures(play).turn_deg_s
    assert rate is not None
    assert _deg(late.turn - early.turn) / 6 == pytest.approx(rate, rel=0.01)


def test_the_angular_momentum_about_the_upright_stays_without_a_slant() -> None:
    play = Play(spin_rpm=150.0, tilt_deg=5.0)
    across, long = engine.SPOOLS["big"]
    about, athwart = inertias(across / 2, long / 2)
    held = about * 150 * math.pi / 30

    def upright(motion: Motion) -> float:
        return athwart * motion.turn_rate * math.cos(motion.tilt) ** 2 - held * math.sin(motion.tilt)

    motion = begun = start(play)
    for _ in range(12):
        motion = step(play, motion, 0.25)
        assert upright(motion) == pytest.approx(upright(begun), abs=1e-9)


def test_the_least_spin_parts_holding_from_falling() -> None:
    assert f"{figures(PAGE).least_rpm:.0f}" == "61"

    # Nudged by a hundredth of a degree, with the string in the middle: how far the axle gets in fifteen seconds.
    def farthest(by: float) -> tuple[float, str]:
        play = Play("big", figures(PAGE).least_rpm * by, 0.0, 0.0, 0.01)
        motion, most = start(play), 0.0
        for _ in range(150):
            motion = step(play, motion, 0.1)
            most = max(most, abs(_deg(motion.tilt)))
        return most, motion.end

    assert farthest(1.07)[0] < 0.2
    # A little too slow, it leaves the level and nods far out; much too slow, the play is soon over.
    assert farthest(0.93)[0] > 20
    assert farthest(0.6)[1] != ""
    slow = figures(replace(PAGE, spin_rpm=60.0))
    assert (slow.turn_deg_s, slow.lift_deg_s) == (None, None)
    assert figures(replace(PAGE, spin_rpm=-62.0)).turn_deg_s is not None


def test_the_axle_nods_when_slow_and_hardly_when_fast() -> None:
    def nod(rpm: float) -> float:
        motion, tilts = _after(replace(PAGE, spin_rpm=rpm), 2), []
        for _ in range(100):
            motion = step(replace(PAGE, spin_rpm=rpm), motion, 0.01)
            tilts.append(_deg(motion.tilt))
        return max(tilts) - min(tilts)

    assert nod(100) > 5
    assert nod(400) < 0.5


def test_wide_spools_lie_more_steadily_and_the_mass_does_not_count() -> None:
    rates = [figures(replace(PAGE, size=size)).turn_deg_s or 0 for size in ("big", "middle", "small")]
    assert [f"{rate:.1f}" for rate in rates] == ["13.3", "22.8", "31.9"]
    # The chart leaves out what is above 40 degrees a second; the small spool's curve begins below 400 turns a minute.
    assert rates[2] < 40
    about, athwart = inertias(*(v / 2 for v in engine.SPOOLS["big"]))
    assert 0.5 < about / athwart < 0.6
    assert f"{about:.6f} {athwart:.6f}" == "0.002016 0.003564"
    assert f"{math.degrees(math.atan(math.sqrt(2))):.1f}" == "54.7"
    assert all(across / long < math.sqrt(2) for across, long in engine.SPOOLS.values())


def test_a_cup_touches_the_string_at_about_fifty_degrees() -> None:
    assert [f"{figures(replace(PAGE, size=size)).touch_deg:.0f}" for size in engine.SPOOLS] == ["51", "52", "51"]
    # Beyond the slider's steepest start.
    assert all(figures(replace(PAGE, size=size)).touch_deg > 30 for size in engine.SPOOLS)


def test_the_students_measurement_in_turns_a_minute() -> None:
    # Sharpe, Boylan and Reddy, 2008: tapping took the diabolo from about 1800 to about 2300 degrees a second in 0.5 s.
    assert 1800 / 360 * 60 == 300
    assert round(2300 / 360 * 60, -1) == 380


def test_the_end_stands_and_a_step_of_nought_changes_nothing() -> None:
    begun = start(PAGE)
    assert step(PAGE, begun, 0) == begun
    fallen = _after(replace(PAGE, spin_rpm=0.0), 5)
    assert step(PAGE, fallen, 1) == fallen


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"size": "huge"}, "size must be"),
        ({"spin_rpm": 3001.0}, "spin_rpm must be -3000 to 3000"),
        ({"off_mm": -5.1}, "off_mm must be -5 to 5"),
        ({"back_cm": math.nan}, "back_cm must be -30 to 30"),
        ({"tilt_deg": 31.0}, "tilt_deg must be -30 to 30"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(change: dict[str, float | str], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_it_refuses_a_step_backwards() -> None:
    with pytest.raises(ValueError, match="dt_s must be"):
        step(PAGE, start(PAGE), -0.1)


@pytest.mark.parametrize("code", CODES)
def test_the_words_state_these_figures(code: str) -> None:
    words = _words(code)
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("sweet", "answer"): ["400", "2", "13", "0.7"],
        ("sweet", "faster"): ["20", "6.3", "400", "1.3", "2000", "300", "380", "5700"],
        ("model", "nod"): ["61"],
        ("computed", "steps"): ["1", "0.3", "50", "9.5"],
        ("chart", "caption"): ["2"],
        ("play", "caption"): ["30"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert {number.replace(".", point) for number in numbers} <= found, f"{part}.{key}"
    sizes = words["play"]["sizes"]
    assert isinstance(sizes, dict)
    for size, (across, _) in engine.SPOOLS.items():
        assert f"{100 * across:.1f}".replace(".", point) in sizes[size]


def test_the_checks_hold() -> None:
    shown = results("diabolo")
    assert [r.key for r in shown] == ["turn", "pull", "push", "nearer", "sphere", "least"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["2.66", "-1", "1", "1", "1", "61"]
    # What the derived case's step gives on the way.
    assert f"{figures(PAGE).least_rpm * math.pi / 30:.2f}" == "6.39"
