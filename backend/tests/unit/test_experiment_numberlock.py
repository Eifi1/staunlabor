"""The combination lock (``numberlock``): the number drawn, the tries both ways held to locks tried through one by one, the wheels at
each try, the chances against a count of every number; every figure the page's prose states; the checks; and the refusals."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import numberlock as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import combination_lock as e

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/numberlock"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = e.Setup()


@pytest.mark.parametrize(("wheels", "positions"), [(2, 4), (3, 7), (4, 10)])
def test_counting_up_opens_the_lock_at_the_try_the_figures_say(wheels: int, positions: int) -> None:
    for seed in (0, 1, 249):
        setup = e.Setup(wheels, positions, seed=seed)
        shown = e.figures(setup)
        for tries, numbers in enumerate(itertools.product(range(positions), repeat=wheels), start=1):
            if tries <= shown.whole_needed and (tries < 40 or tries > shown.whole_needed - 3):
                assert e.dial(setup, tries) == numbers
            if numbers == shown.code:
                assert tries == shown.whole_needed
                break


@pytest.mark.parametrize(("wheels", "positions", "seed"), [(4, 10, 249), (3, 66, 5), (6, 4, 0), (2, 100, 9)])
def test_a_lock_that_tells_on_each_wheel_is_done_wheel_by_wheel(wheels: int, positions: int, seed: int) -> None:
    setup = e.Setup(wheels, positions, "wheels", seed=seed)
    shown = e.figures(setup)
    walked = []
    for wheel, digit in enumerate(shown.code):
        for at in range(digit + 1):
            walked.append((*shown.code[:wheel], at, *[None] * (wheels - wheel - 1)))
    assert [e.dial(setup, k) for k in range(1, shown.wheels_needed + 1)] == walked
    # It opens at the last try and at none before it: the wheels to come stand between two numbers.
    assert [state == shown.code for state in walked].index(True) == shown.wheels_needed - 1


@pytest.mark.parametrize(("wheels", "positions"), [(2, 4), (3, 7), (4, 10)])
def test_the_chances_are_the_shares_of_the_numbers_found_by_then(wheels: int, positions: int) -> None:
    setup = e.Setup(wheels, positions)
    waits = [sum(numbers) + wheels for numbers in itertools.product(range(positions), repeat=wheels)]
    settings = positions**wheels
    tries = range(wheels * positions + 3)
    for k, (whole, each) in zip(tries, e.chances(setup, tries), strict=True):
        assert whole == min(k, settings) / settings
        assert each == sum(1 for wait in waits if wait <= k) / settings
    assert sum(waits) / settings == e.figures(setup).wheels_mean
    assert max(waits) == e.figures(setup).wheels_most


def test_every_number_is_drawn_about_equally_often() -> None:
    counts = [0] * 10
    for seed in range(5000):
        for digit in e.figures(replace(PAGE, seed=seed)).code:
            counts[digit] += 1
    # 2000 each in the mean, with a scatter of 42.
    assert all(abs(count - 2000) < 5 * math.sqrt(20_000 * 0.1 * 0.9) for count in counts)


def test_another_wheel_leaves_the_first_ones_numbers() -> None:
    assert e.figures(PAGE).code == (5, 3, 6, 4)
    assert e.figures(replace(PAGE, wheels=5)).code[:4] == (5, 3, 6, 4)


def test_the_figures_the_pages_words_state() -> None:
    shown = e.figures(PAGE)
    assert (shown.settings, shown.whole_mean, shown.wheels_most, shown.wheels_mean) == (10_000, 5000.5, 40, 22.0)
    assert f"{shown.whole_s / 3600:.1f}" == "2.8" and shown.wheels_s == 44.0
    assert f"{shown.bits:.1f}" == "13.3"
    # After 40 tries the one is open for certain, the other with 0.4 %.
    assert e.chances(PAGE, [40]) == [(0.004, 1.0)]
    assert e.chances(PAGE, [39])[0][1] < 1
    # A fifth wheel: 90,000 numbers more, or ten tries.
    more = e.figures(replace(PAGE, wheels=5))
    assert more.settings - shown.settings == 90_000 and more.wheels_most - shown.wheels_most == 10
    # Blaze's safe lock, his coarse one, and the one with a hundred graduations.
    safe = e.figures(replace(PAGE, wheels=3, positions=66))
    assert (safe.safe_most, safe.settings) == (203, 287_496)
    assert e.figures(replace(PAGE, wheels=3, positions=40)).settings == 64_000
    assert e.figures(replace(PAGE, wheels=3, positions=100)).settings == 1_000_000


def test_three_right_wheels_of_four_open_no_more_than_none() -> None:
    # The whole lock's only word is whether the wheels are the number: just one of all the settings is.
    small = e.Setup(3, 7)
    code = e.figures(small).code
    assert sum(numbers == code for numbers in itertools.product(range(7), repeat=3)) == 1


def test_the_checks_hold_and_state_their_figures() -> None:
    held = {result.key: result for result in results("numberlock")}
    assert set(held) == {"million", "coarse", "told", "bits", "mean_whole", "mean_wheels"}
    for result in held.values():
        assert result.deviation <= result.tolerance, result.key
    assert {case.key for case in checks.CASES if case.derived} == {"mean_whole", "mean_wheels"}
    assert f"{held['bits'].expected:.2f}" == "13.29"
    assert (held["mean_whole"].expected, held["mean_wheels"].expected) == (5000.5, 22.0)
    assert (held["million"].measured, held["coarse"].measured, held["told"].measured) == (1e6, 64_000, 203)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["numberlock"]
    model, computed, sweet = words["model"], words["computed"], words["sweet"]
    comma = code in ("es", "fr", "it", "hu")
    thousand = "," if code in ("en", "zh") else "\u00a0"

    def told(text: str, *numbers: str) -> None:
        for number in numbers:
            written = number.replace(".", "," if comma else ".").replace("_", thousand)
            assert written in text, (code, written)

    told(model["settings"], "10_000")
    told(model["mean"], "5000.5", "10_000", "2.8")
    told(model["told"], "40", "22", "44")
    told(model["bits"], "13.3", "10_000")
    told(model["safe"], "66", "203", "287_496")
    told(computed["numbers"], "40", "0.4")
    told(computed["left_out"], "100", "64_000", "1_000_000")
    told(sweet["silence"], "90_000", "10")


def test_it_refuses_what_is_no_lock_here() -> None:
    for change in ({"wheels": 1}, {"wheels": 7}, {"wheels": 2.5}, {"positions": 3}, {"positions": 101}):
        with pytest.raises(ValueError, match="here has"):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="whole or for its wheels"):
        replace(PAGE, way="maybe")
    for try_s in (0.4, 31.0, math.nan):
        with pytest.raises(ValueError, match="a try takes"):
            replace(PAGE, try_s=try_s)
    with pytest.raises(ValueError, match="seed"):
        e.figures(replace(PAGE, seed=-1))
    for tries in (0, 5366):
        with pytest.raises(ValueError, match="open at try 5365"):
            e.dial(PAGE, tries)
    with pytest.raises(ValueError, match="open at try 22"):
        e.dial(replace(PAGE, way="wheels"), 23)
    with pytest.raises(ValueError, match="from 0"):
        e.chances(PAGE, [-1])
