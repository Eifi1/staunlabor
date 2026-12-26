"""The stem that finds its way up (the page ``upwardstem``): the figures its texts state, the stepped day against the sources' closed
forms, the turning disc against its average, the status line's cases, the refusals and the check cases."""

import itertools
import json
import math
from dataclasses import replace
from fractions import Fraction
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import upwardstem as checks
from staunlabor.domain.experiments import gravitropism as engine
from staunlabor.domain.experiments.gravitropism import Setup, figures, run, stem_at

PAGE = Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/upwardstem"

#: What the texts take from the sources: the bending numbers measured (Bastien and others 2013), thale cress laid level (Fukaki,
#: Fujisawa and Tasaka, Plant Physiology 110, 933, 1996), the strongest gravity tried (Chauvet and others 2016).
MEASURED = (0.9, 9.3)
CRESS_LAG_MIN, CRESS_UP_MIN, CRESS_UP_DEG = 30, 90, 90
MOST_G = 3
#: How many plants were tried: genotypes in 2013, species in 2016; and the shares of the 2013 plants whose swinging the model foretold
#: and that swung less (Bastien and others: "two-thirds", "about one-third").
GENOTYPES_2013, SPECIES_2016 = 12, 4
FORETOLD_2013, LESS_2013 = Fraction(2, 3), Fraction(1, 3)
IN_WORDS = {12: "twelve", 4: "four", Fraction(2, 3): "two thirds", Fraction(1, 3): "a third"}


def _shown(**change: object) -> engine.Figures:
    setup = replace(PAGE, **change)  # type: ignore[arg-type]
    return figures(setup, run(setup))


def _words(language: str = "en") -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{language}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["upwardstem"]


def _limit(tilt: float, places: int, low: float, high: float) -> float:
    for _ in range(9):
        middle = (low + high) / 2
        shown = _shown(tilt_deg=tilt, straighten_h=1 / middle)
        low, high = (low, middle) if shown.places >= places else (middle, high)
    return high


def test_the_page_starts_with_a_stem_that_goes_a_little_past_upright_and_rests() -> None:
    shown = _shown()
    assert shown.bending == pytest.approx(10 / 3)
    assert shown.vertical_h is not None and round(shown.vertical_h, 1) == 3.6
    assert (round(shown.over_deg, 1), shown.places) == (1.7, 1)
    assert shown.rest_deg is not None and round(shown.rest_deg, 1) == 4.1
    assert round(shown.start_deg_h, 1) == 57.3


def test_without_a_sense_of_its_bend_it_is_up_sooner_and_never_rests() -> None:
    shown = _shown(straighten_h=0.0)
    assert shown.vertical_h is not None and round(shown.vertical_h, 1) == 1.9
    assert round(shown.over_deg) == 37
    assert shown.bending is None and shown.rest_deg is None
    # Through the vertical again and again, still far off it after half a day.
    tips = [row[-1] for row in run(replace(PAGE, straighten_h=0.0))]
    assert sum(1 for a, b in itertools.pairwise(tips) if (a > 0) != (b > 0)) >= 2
    assert math.degrees(max(abs(tip) for tip in tips[240:])) > 10


def test_with_bending_number_one_it_stays_forty_degrees_slanted() -> None:
    shown = _shown(straighten_h=1.0)
    assert shown.bending == 1
    assert shown.rest_deg is not None and round(shown.rest_deg) == 40
    assert 3 < 1.0 / PAGE.straighten_h < 3.5


@pytest.mark.parametrize("tilt", [5.0, 60.0, 90.0, 135.0])
@pytest.mark.parametrize("straighten", [0.3, 0.5, 1.0])
def test_after_a_day_the_stem_stands_as_the_balance_of_both_senses_says(tilt: float, straighten: float) -> None:
    shown = _shown(tilt_deg=tilt, straighten_h=straighten)
    assert shown.rest_deg is not None
    # At 0.3 an hour the last of the way takes the longest.
    assert tilt - shown.day_deg == pytest.approx(shown.rest_deg, abs=0.05)


def test_laid_level_the_limits_are_a_little_higher_than_the_papers() -> None:
    assert round(_limit(90, 1, 2.5, 3.6), 1) == 3.1
    assert round(_limit(90, 2, 3.6, 4.8), 1) == 4.2


def test_a_longer_stem_goes_past_more_easily() -> None:
    assert [_shown(length_cm=length).over_deg > 0.5 for length in (3, 5, 10)] == [False, True, True]


def test_the_tip_moves_fastest_at_first() -> None:
    rows = run(PAGE)
    first = [before - after for before, after in zip(rows[0], rows[1], strict=True)]
    assert first == sorted(first)
    assert first[-1] == max(first) > 0


def test_a_level_piece_gains_eleven_and_a_half_degrees_a_centimetre_an_hour() -> None:
    assert round(math.degrees(engine.FEEL_CM_H), 1) == 11.5
    assert pytest.approx(3) == engine.STEP_H * 60
    assert pytest.approx(engine.DAY_H) == engine.STEPS * engine.STEP_H
    assert engine.PIECES == 100
    # A day at an hour and a half a second.
    assert engine.DAY_H / 1.5 == 16


@pytest.mark.parametrize("hour", [0.3, 1.4458, 4.0])
def test_a_small_tilt_follows_the_papers_bessel_function(hour: float) -> None:
    """``A = A₀·J₀(2·√(β·t·s))`` along the whole stem, straightening off."""
    stem = stem_at(run(replace(PAGE, tilt_deg=5.0, straighten_h=0.0)), hour)
    for k, angle in enumerate(stem):
        x = math.sqrt(hour * k / engine.PIECES)
        series = math.fsum((-1) ** n * x ** (2 * n) / math.factorial(n) ** 2 for n in range(30))
        assert math.degrees(angle) == pytest.approx(5 * series, abs=0.01)


def test_the_turning_disc_leaves_the_straightening_alone() -> None:
    shown = _shown(pot="disc")
    assert (round(shown.put_deg, 1), round(shown.day_deg, 1)) == (74.3, 0.1)
    kept = _shown(pot="disc", straighten_h=0.0)
    assert kept.day_deg == kept.put_deg > 90
    assert _shown(pot="disc", disc_h=0.0).day_deg == 0


def test_a_stem_stepped_through_the_turning_trembles_by_no_more_than_the_page_says() -> None:
    """The tip's angle with gravity going round once a minute, the bend small: ``A′ = −β·L·sin(A₀ + ωt)`` over a few turns."""
    omega = 2 * math.pi * engine.TURNS_H
    pull = engine.FEEL_CM_H * PAGE.length_cm
    steps = 4000
    h = 3 / engine.TURNS_H / steps
    tip, furthest = 0.0, 0.0
    for k in range(steps):
        tip -= h * pull * math.sin(omega * (k + 0.5) * h)
        furthest = max(furthest, abs(tip))
    tremble = _shown().tremble_deg
    assert math.degrees(furthest) == pytest.approx(tremble, rel=1e-3)
    assert round(tremble, 1) == 0.3


def test_the_status_line_has_a_setting_for_each_of_its_cases() -> None:
    short = _shown(straighten_h=0.5)
    assert short.over_deg < 0.5 and short.rest_deg is not None and short.rest_deg >= 5
    upright = _shown(tilt_deg=60.0, straighten_h=0.35)
    assert upright.over_deg < 0.5 and upright.near_h and upright.rest_deg is not None and upright.rest_deg < 5
    slow = _shown(tilt_deg=175.0, length_cm=2.0, straighten_h=0.05)
    assert slow.over_deg < 0.5 and slow.near_h is None and slow.rest_deg is not None and slow.rest_deg < 5
    assert _shown(tilt_deg=5.0, straighten_h=0.5).near_h == 0
    # Not yet where it would end when the day is over: once without going past upright, once swinging.
    late = _shown(tilt_deg=175.0, length_cm=2.0, straighten_h=0.1)
    assert late.over_deg == 0 and late.rest_deg is not None
    assert (round(late.rest_deg, 1), round(175 - late.day_deg, 1)) == (45.5, 97.9)
    swinging = _shown(tilt_deg=175.0, length_cm=3.0, straighten_h=0.05)
    assert swinging.vertical_h is not None and swinging.rest_deg is not None
    assert (round(swinging.vertical_h, 1), round(swinging.over_deg, 1), round(swinging.rest_deg, 1)) == (17.2, 37.9, 0)
    assert abs(175 - swinging.day_deg) > 30
    # Without straightening even the slowest stem is upright within the day.
    last = _shown(tilt_deg=175.0, length_cm=2.0, straighten_h=0.0)
    assert last.vertical_h is not None and last.vertical_h < engine.DAY_H


def test_the_texts_say_the_sources_numbers() -> None:
    words = _words()
    assert f"about {MEASURED[0]} to {MEASURED[1]}" in words["sweet"]["caption"]
    assert (
        f"about {CRESS_LAG_MIN} min, and after {CRESS_UP_MIN} min it was about {CRESS_UP_DEG}°"
        in words["model"]["real"]
    )
    assert MOST_G == 3 and "at three times gravity" in words["model"]["grains"]
    assert f"{IN_WORDS[GENOTYPES_2013]} kinds of plants" in words["model"]["both"]
    assert f"{IN_WORDS[SPECIES_2016]} plant species" in words["model"]["grains"]
    assert f"for {IN_WORDS[FORETOLD_2013]} it foretold the swinging" in words["model"]["real"]
    assert f"about {IN_WORDS[LESS_2013]} swung less" in words["model"]["real"]
    assert engine.TURNS_H == 60 and "once a minute" in words["model"]["disc"]


def test_an_hour_between_two_steps_lies_between_them() -> None:
    rows = run(PAGE)
    assert stem_at(rows, 0.0) == rows[0]
    assert stem_at(rows, engine.DAY_H) == rows[-1]
    assert rows[21][-1] < stem_at(rows, 1.03)[-1] < rows[20][-1]


@pytest.mark.parametrize(
    "change",
    [
        {"pot": "hanging"},
        {"tilt_deg": 4.0},
        {"tilt_deg": 176.0},
        {"length_cm": 1.0},
        {"straighten_h": 2.1},
        {"straighten_h": math.nan},
        {"disc_h": 12.5},
        {"disc_h": 1.25},
    ],
)
def test_a_plant_outside_the_sliders_is_refused(change: dict[str, object]) -> None:
    with pytest.raises(ValueError, match=r"pot|must be"):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_an_hour_outside_the_day_is_refused() -> None:
    with pytest.raises(ValueError, match="the hour must be 0 to 24"):
        stem_at(run(PAGE), 24.5)


def test_the_check_cases_hold_and_can_be_set() -> None:
    held = {r.key: r for r in results("upwardstem")}
    assert len(held) == 6
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert round(held["bessel"].expected, 2) == 1.45
    assert round(held["ess"].measured, 2) == 3.94
    assert round(100 * held["disc"].expected) == 11
    for case in checks.CASES:
        Setup(**case.setting)  # type: ignore[arg-type]
    # Just above the paper's limits the page shows the C and the S.
    settings = {case.key: Setup(**case.setting) for case in checks.CASES}  # type: ignore[arg-type]
    assert [figures(settings[key], run(settings[key])).places for key in ("over", "ess")] == [1, 2]
