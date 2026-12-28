"""The compass that turns round (the page ``polereversal``): the figures its texts state, the floor's ages against its stripes, the machine
against its own equations, a finer step and its mirror image, and the refusals.

What the texts take from sources and the page does not compute stands here as named constants, with the source beside them.
"""

from __future__ import annotations

import itertools
import json
import re
from pathlib import Path
from typing import Any

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.polereversal import CASES
from staunlabor.domain.experiments import rikitake_dynamo as engine
from staunlabor.domain.experiments.rikitake_dynamo import Setup, course, floor_age, north, story, stripes, turns

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/polereversal"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")

#: Wikipedia, "Geomagnetic reversal": "at least 183 reversals over the last 83 million years (thus on average once every ~450,000 years)".
REVERSALS, IN_MYR = 183, 83
#: The same article: the Cretaceous normal superchron, "C34n, at 84–121 Ma".
SUPERCHRON_MA = (84, 121)
#: USGS and Wikipedia, "East Pacific Rise": the three ridges' full rates, mm a year; the last is "more than 15 cm/yr", so its row is a lower limit.
RIDGES = {25: "9.7", 110: "42.5", 150: "58.0"}
#: Vine and Wilson 1965: "averages about 3 cm per year".
JUAN_CM = 3


def prose(code: str) -> dict[str, Any]:
    """The page's words, their hard spaces and thousands plain, their decimals with a point."""
    raw = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    if code == "en":
        raw = re.sub(r"(?<=\d),(?=\d{3})", " ", raw)
    if code in ("es", "fr", "it", "hu"):
        raw = re.sub(r"(?<=\d),(?=\d)", ".", raw)
    return json.loads(raw)["experiments"]["polereversal"]


def test_the_reversals_of_six_million_years():
    inside = [base for base in engine.BASES_MA if base < engine.SPAN_MYR]
    assert list(engine.BASES_MA) == sorted(engine.BASES_MA)
    assert len(inside) == turns(0) == 23
    lengths = [after - before for before, after in itertools.pairwise(inside)]
    assert round(1e6 * min(lengths)) == 32_000
    assert round(1e6 * inside[0]) == 773_000
    assert max(lengths) < inside[0]


def test_the_figures_taken_from_the_long_record():
    assert round(1000 * IN_MYR / REVERSALS, -1) == 450
    assert SUPERCHRON_MA[1] - SUPERCHRON_MA[0] == 37


def test_the_compass_points_north_today_and_south_before_the_last_reversal():
    assert north(0) and north(0.772) and not north(0.774)
    assert not north(engine.SPAN_MYR) and turns(engine.SPAN_MYR) == 0
    # At the very moment of a reversal the older polarity still counts, and the turn is not yet made.
    assert not north(0.773) and turns(0.773) == 22


def test_the_page_s_start_lies_over_floor_made_under_a_compass_that_pointed_south():
    assert floor_age(Setup()) == 2.4 and not north(2.4)


def test_a_centimetre_a_year_is_ten_kilometres_in_a_million_years():
    # In millimetres: 10 a year over a million years, a kilometre being a million millimetres.
    assert 10 * 1e6 / 1e6 == 10
    assert floor_age(Setup(10, 5)) == 1


@pytest.mark.parametrize("rate", [10, 25, 73, 150])
@pytest.mark.parametrize("age", [0, 0.773, 1.2, 5.9, 6])
def test_the_stripes_lie_side_by_side_and_show_the_compass_of_their_age(rate: float, age: float):
    laid = stripes(Setup(rate), age)
    edge = 0.0
    for stripe in laid:
        assert stripe.near_km == pytest.approx(edge, abs=1e-9)
        edge = stripe.far_km
        middle = (stripe.near_km + stripe.far_km) / 2
        assert north(age + floor_age(Setup(rate, middle))) is stripe.north
    assert edge == pytest.approx((engine.SPAN_MYR - age) * rate / 2)


@pytest.mark.parametrize(("rate", "said"), RIDGES.items())
def test_the_table_s_ridges(rate: int, said: str):
    edge = stripes(Setup(rate))[0].far_km
    assert f"{edge:.1f}" == said
    # Read back as the text has it: twice the distance through the age.
    assert 2 * edge / 0.773 == pytest.approx(rate)


def test_the_machine_at_the_start_of_the_page():
    s = Setup()
    run = course(s)
    told = story(s, run, course(s, nudged=True))
    assert s.apart == 3.75 and told.flips == len(run.flips) == 12
    assert f"{told.shortest:.1f}" == "2.6" and f"{told.longest:.0f}" == "35"
    assert f"{told.parted:.1f}" == "59.4"
    assert told.balance == 2
    assert len(run.first) == len(run.second) == len(run.speed) == 2001
    assert engine.DURATION / engine.STEP == 20_000 and engine.NUDGE == 0.001


def test_a_step_half_as_long_brings_the_same_reversals(monkeypatch: pytest.MonkeyPatch):
    coarse = course(Setup()).flips
    monkeypatch.setattr(engine, "STEP", engine.STEP / 2)
    monkeypatch.setattr(engine, "KEEP", engine.KEEP * 2)
    fine = course(Setup()).flips
    assert len(fine) == 12
    assert max(abs(a - b) for a, b in zip(coarse, fine, strict=True)) < 0.05


@pytest.mark.parametrize("apart", [0, 1, 3.75, 8])
def test_the_run_obeys_the_equations(apart: float):
    run = course(Setup(apart=apart))
    h = engine.STEP * engine.KEEP
    for k in range(1, len(run.first) - 1, 50):
        x, y, z = run.first[k], run.second[k], run.speed[k]
        for kept, slope in ((run.first, y * z - x), (run.second, x * (z - apart) - y), (run.speed, 1 - x * y)):
            assert (kept[k + 1] - kept[k - 1]) / (2 * h) == pytest.approx(slope, abs=0.12)


@pytest.mark.parametrize("apart", [0, 0.5, 3.75, 8])
def test_at_the_balance_nothing_changes(apart: float):
    s = Setup(apart=apart)
    run = course(s)
    k = story(s, run, run).balance
    for sign in (1, -1):
        assert engine._slope(sign * k, sign / k, k * k, apart) == pytest.approx((0, 0, 0), abs=1e-12)


def test_the_reversals_part_or_not_as_the_status_lines_say():
    """Every quarter of the slider: none up to a difference of 1, then shared ones only at 1.25, and from there on they part."""
    for quarter in range(33):
        s = Setup(apart=quarter / 4)
        told = story(s, course(s), course(s, nudged=True))
        assert (told.flips == 0) is (s.apart <= 1)
        assert (told.parted > 0) is (s.apart > 1.25)
        assert (told.shortest > 0) is (told.flips > 1)


def test_a_reversal_at_the_very_end_does_not_part_the_runs():
    assert engine._parted([10.0, 99.7], [10.0]) == 0
    assert engine._parted([10.0, 50.0], [10.0]) == 50
    assert engine._parted([10.0], [10.6]) == 10
    assert engine._parted([], []) == 0


def test_the_discs_do_not_blur_and_the_needle_does_not_flicker():
    """Drawn a quarter as fast, at two units a second, no disc makes a whole turn a second; and no two reversals come within a third of one."""
    for apart in (0, 3.75, 8):
        s = Setup(apart=apart)
        run = course(s)
        fastest = max(max(abs(z), abs(z - apart)) for z in run.speed)
        assert fastest / 4 * 2 < 2 * 3.1416
        assert story(s, run, run).shortest / 2 > 1 / 3 or apart == 0


@pytest.mark.parametrize(
    ("values", "words"),
    [
        ({"rate_mm": 9.9}, "rate_mm must be 10 to 150"),
        ({"ship_km": -1}, "ship_km must be 0 to 450"),
        ({"apart": 8.1}, "apart must be 0 to 8"),
        ({"apart": float("nan")}, "apart must be 0 to 8"),
    ],
)
def test_a_setting_off_the_sliders_is_refused(values: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**values)


def test_an_age_off_the_page_is_refused():
    for age in (-0.1, 6.1, float("nan")):
        with pytest.raises(ValueError, match="age_ma must be 0 to 6"):
            north(age)


def test_the_checks_hold_and_their_words_have_their_figures():
    held = {result.key: result for result in results("polereversal")}
    assert list(held) == [case.key for case in CASES]
    assert all(result.deviation <= result.tolerance for result in held.values())
    assert f"{held['centre'].measured:.2f}" == "85.03" and held["still"].measured == 2 and held["juan"].measured == 4


@pytest.mark.parametrize("code", LANGUAGES)
def test_the_prose_states_these_figures(code: str):
    words = prose(code)
    model, computed, sweet = words["model"], words["computed"], words["sweet"]
    if code == "zh":
        scale = ("23", "3.2", "77.3", "8300", "183", "45", "3700")
    else:
        scale = ("23", "32 000", "773 000", "83", "183", "450 000", "37")
    said = [
        (model["scale"], scale),
        (model["age"], ("2.5", "30", "2.4")),
        (model["wander"], ("3.75", "100", "2.6", "35")),
        (computed["steps"], ("0.005", "2万" if code == "zh" else "20 000")),
        (computed["balance"], ("3.75", "2")),
        (computed["rounding"], ("3.75", "0.05")),
        (sweet["read"], ("77.3" if code == "zh" else "773 000",)),
        (sweet["history"], ("1963", "1965", str(JUAN_CM))),
        (words["chart"]["nudged"], (f"{100 * engine.NUDGE:.1f}",)),
    ]
    for text, figures in said:
        for figure in figures:
            assert re.search(rf"(?<![\d.]){re.escape(figure)}(?!\d)", text), (figure, text)
