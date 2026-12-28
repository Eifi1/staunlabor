"""No cushion in the woodpecker's head (the page ``woodpecker``): the figures its texts state, the closed forms against a plain
stepping of the equation, what a cushion does and does not change, the brains by their length, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import woodpecker_head as engine
from staunlabor.domain.experiments.woodpecker_head import Peck, birds, moment, outcome, tolerable_g

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/woodpecker"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Peck()
SOFT = Peck(give_mm=5)
BLOWS = [PAGE, SOFT, Peck(10, 4, 0, 160), Peck(10, 52, 10, 15), Peck(1, 52, 3, 40)]


def _words(code: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["woodpecker"]
    return words


def test_the_page_starts_with_the_studys_black_woodpecker() -> None:
    assert astuple(PAGE) == (3.8, 13, 0, 33)
    assert engine.MOVING_KG == 0.072
    shown = outcome(PAGE)
    assert f"{shown.stop_ms:.1f} {shown.slowing:.0f} {shown.slowing_g:.0f}" == "3.7 1615 165"
    assert f"{shown.force_n:.0f} {shown.depth_mm:.1f}" == "116 8.9"
    assert f"{100 * shown.share:.0f} {100 * shown.human_share:.0f}" == "26 120"


def test_twice_the_speed_or_four_times_the_stiffness_doubles_the_deceleration() -> None:
    once = outcome(PAGE)
    assert outcome(replace(PAGE, speed_ms=7.6)).slowing == pytest.approx(2 * once.slowing)
    assert outcome(replace(PAGE, wood_kn_m=52)).slowing == pytest.approx(2 * once.slowing)
    # How long the stop takes does not depend on the speed.
    assert outcome(replace(PAGE, speed_ms=7.6)).stop_ms == pytest.approx(once.stop_ms)


def test_a_cushion_spares_the_brain_only_by_a_shallower_hole() -> None:
    stiff, soft = outcome(PAGE), outcome(SOFT)
    assert f"{soft.slowing_g:.0f} {soft.depth_mm:.1f} {soft.as_deep_ms:.1f}" == "128 7.0 4.9"
    assert f"{soft.stop_ms:.1f} {100 * soft.share:.0f} {100 * soft.human_share:.0f}" == "4.7 20 93"
    assert soft.slowing / stiff.slowing == pytest.approx(soft.depth_mm / stiff.depth_mm)
    faster = outcome(replace(SOFT, speed_ms=soft.as_deep_ms))
    assert faster.depth_mm == pytest.approx(stiff.depth_mm)
    assert faster.slowing == pytest.approx(stiff.slowing)
    # The bird's work is 65 % more, and the surplus stays in the cushion.
    assert (soft.as_deep_ms / PAGE.speed_ms) ** 2 == pytest.approx(1.65)
    assert faster.wood_share == pytest.approx(1 / 1.65)


@pytest.mark.parametrize("peck", BLOWS)
def test_the_hole_alone_settles_the_deceleration(peck: Peck) -> None:
    shown = outcome(peck)
    assert shown.slowing == pytest.approx(peck.wood_kn_m * shown.depth_mm / engine.MOVING_KG)


@pytest.mark.parametrize("peck", BLOWS)
def test_the_closed_forms_agree_with_small_steps(peck: Peck) -> None:
    # Way and speed of the head, m and m/s; wood and cushion carry the same force.
    stiffness = 1 / (1 / (peck.wood_kn_m * 1000) + peck.give_mm / 100_000)
    x, v, t, dt = 0.0, peck.speed_ms, 0.0, 2e-7
    while v > 0:
        v -= stiffness * x / engine.MOVING_KG * dt
        x += v * dt
        t += dt
    shown = outcome(peck)
    assert shown.stop_ms == pytest.approx(1000 * t, rel=1e-3)
    assert shown.depth_mm + shown.squeeze_mm == pytest.approx(1000 * x, rel=1e-3)
    assert shown.force_n == pytest.approx(stiffness * x, rel=1e-3)


@pytest.mark.parametrize("peck", BLOWS)
def test_no_energy_goes_missing(peck: Peck) -> None:
    shown = outcome(peck)
    before = engine.MOVING_KG * peck.speed_ms**2 / 2
    wood = shown.force_n * shown.depth_mm / 2000
    assert wood + shown.force_n * shown.squeeze_mm / 2000 == pytest.approx(before)
    assert shown.wood_share == pytest.approx(wood / before)


def test_the_head_flies_on_evenly_stops_and_stays() -> None:
    assert astuple(moment(PAGE, -2)) == (pytest.approx(-7.6), 0, 0, 0)
    assert astuple(moment(PAGE, 0)) == (0, 0, 0, 0)
    end = outcome(SOFT)
    for t_ms in (end.stop_ms, end.stop_ms + 5):
        there = moment(SOFT, t_ms)
        assert astuple(there)[1:] == pytest.approx((end.depth_mm, end.squeeze_mm, end.slowing_g))
        assert there.way_mm == pytest.approx(end.depth_mm + end.squeeze_mm)


def test_a_short_brain_bears_more() -> None:
    assert f"{tolerable_g(151):.0f} {tolerable_g(33):.0f}" == "138 630"
    # The human length that follows from the study's 103 and 101 kPa at 1350 m/s².
    assert (
        f"{(engine.HUMAN_COUP_KPA + engine.HUMAN_CONTRECOUP_KPA) * 1e6 / engine.DENSITY / engine.HUMAN_LIMIT:.0f}"
        == "151"
    )
    assert engine.HUMAN_LIMIT == 1350
    shown = outcome(PAGE)
    assert f"{shown.pressure_kpa:.1f} {shown.longest_mm:.0f}" == "26.6 126"
    assert outcome(replace(PAGE, brain_mm=shown.longest_mm)).share == pytest.approx(1)


def test_the_filmed_birds_stay_below_the_threshold() -> None:
    found = birds()
    assert [b.key for b in found] == ["major", "pileatus", "martius"]
    assert [f"{b.slowing_g:.0f} {b.brain_mm:.0f}" for b in found] == ["452 23", "294 28", "377 33"]
    assert [b.slowing_g / tolerable_g(b.brain_mm) for b in found] == pytest.approx([0.50, 0.39, 0.60])


def test_the_cushion_never_outgrows_its_place_in_the_drawing() -> None:
    # 30 mm between beak and skull, 95 units of trunk at 1.8 a millimetre.
    assert max(outcome(Peck(10, wood, 10)).squeeze_mm for wood in range(4, 53)) < 25
    assert outcome(Peck(10, 4)).depth_mm < 95 / 1.8
    # The button for the same hole stays on the slider.
    assert outcome(Peck(wood_kn_m=52, give_mm=5)).as_deep_ms < 10


def test_the_fit_and_what_follows_from_it() -> None:
    shown = outcome(PAGE)
    off = [shown.depth_mm / 9.05, shown.slowing / 1700, outcome(SOFT).as_deep_ms / 4.83]
    assert [f"{100 * abs(share - 1):.0f}" for share in off] == ["1", "5", "1"]
    assert shown.stop_ms == pytest.approx(3.7, rel=2e-3)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_ms": 0}, "speed_ms must be 1 to 10"),
        ({"wood_kn_m": 53}, "wood_kn_m must be 4 to 52"),
        ({"give_mm": -1}, "give_mm must be 0 to 10"),
        ({"brain_mm": math.nan}, "brain_mm must be 15 to 160"),
    ],
)
def test_what_is_out_of_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=re.escape(says)):
        replace(PAGE, **change)


def test_a_moment_is_a_number_and_a_brain_has_a_length() -> None:
    with pytest.raises(ValueError, match="t_ms must be a number"):
        moment(PAGE, math.inf)
    with pytest.raises(ValueError, match="brain_mm must be 15 to 160"):
        tolerable_g(1)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    words = _words(code)
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("at", "bird"): ["3.8", "9", "3.7"],
        ("sweet", "answer"): ["138", "33", "630", "377"],
        ("sweet", "caption"): ["452", "294", "377", "50", "39", "60"],
        ("sweet", "cushion"): ["100", "5", "165", "128", "8.9", "7.0", "4.9"],
        ("model", "intro"): ["72", "13", "2022"],
        ("model", "numbers"): ["3.8", "3.7", "1615", "165", "116", "8.9", "1700", "9.05"],
        ("model", "threshold"): ["1350", "103", "101", "4", "151", "23", "28", "33"],
        ("model", "same"): ["5", "100", "65"],
        ("computed", "fitted"): ["72", "3.7", "1", "5"],
        ("play", "brain_mm_hint"): ["23", "28", "33", "151"],
    }
    for (part, key), figures in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert {figure.replace(".", point) for figure in figures} <= found, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("woodpecker")
    assert [r.key for r in shown] == ["hole", "slowing", "cushion", "hardest", "seventh", "same"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.4g}" for r in shown] == ["9.05", "1700", "4.83", "0.6", "1000", "1615"]
