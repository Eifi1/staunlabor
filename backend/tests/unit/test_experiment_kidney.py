"""How a kidney cleans the blood: the engine against the equation stepped plainly, against its own closed forms, and every figure of the
page's prose."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import kidney as checks
from staunlabor.domain.experiments import kidney_filter as engine
from staunlabor.domain.experiments.kidney_filter import Figures, Setup

TWO = Setup()
ONE = Setup(gfr_ml_min=87.5)
NONE = Setup(gfr_ml_min=0.0)
DIALYSIS = Setup(gfr_ml_min=0.0, sessions=3)


LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/kidney"
#: OpenStax 25.5: "150 L/day in females".
WOMEN_L_DAY = 150
#: Lenihan and others 2015, abstract: "We enrolled 21 adult living kidney donors".
DONORS = 21
#: Wikipedia, "Hemodialysis": "three times per week, for about three to four hours"; the words for three and four.
THREE_AND_FOUR = {
    "de-CH": ("drei", "vier"),
    "en": ("three", "four"),
    "es": ("tres", "cuatro"),
    "fr": ("trois", "quatre"),
    "it": ("tre", "quattro"),
    "hu": ("három", "négy"),
    "zh": ("三", "四"),
}


def fig(setup: Setup) -> Figures:
    return engine.figures(setup, engine.course(setup))


def plain(setup: Setup, days: int, steps: int = 30) -> list[float]:
    """The balance by the midpoint rule, ``steps`` in each half-hour, the numbers written out again; mmol/L at the half-hours."""
    week = {0: (), 1: (0,), 3: (0, 2, 4), 7: tuple(range(7))}[setup.sessions]
    kidneys = setup.gfr_ml_min * 1.44 * 25 / 53
    level = setup.made_g / (180 * 25 / 53)
    out = [level / 0.06]
    step = 1 / 48 / steps
    for half in range(48 * days):
        day, hour = half // 48 % 7, half % 48 / 2
        out_l = kidneys + (309.6 if day in week and 8 <= hour < 8 + setup.hours else 0)
        for _ in range(steps):
            middle = level + step / 2 * (setup.made_g - out_l * level) / setup.water_l
            level += step * (setup.made_g - out_l * middle) / setup.water_l
        out.append(level / 0.06)
    return out


@pytest.mark.parametrize("setup", [ONE, NONE, DIALYSIS, Setup(12.5, 1, 8.0, 40.0, 30.0), Setup(150.0, 7, 2.5)])
def test_the_course_is_the_balance_stepped_plainly(setup: Setup) -> None:
    own, other = engine.course(setup), plain(setup, 14)
    assert len(own) == len(other) == 14 * 48 + 1
    assert max(abs(a - b) for a, b in zip(own, other, strict=True)) < 1e-3


@pytest.mark.parametrize("setup", [ONE, DIALYSIS, Setup(12.5, 3), Setup(3.0, 0), Setup(0.0, 1, 2.0)])
def test_the_repeating_week_is_where_the_weeks_end_up(setup: Setup) -> None:
    levels = plain(setup, 350)[-337:]
    f = fig(setup)
    assert f.high_mmol_l == pytest.approx(max(levels), rel=0.001)
    assert f.low_mmol_l == pytest.approx(min(levels), rel=0.001)


def test_the_dialyses_are_spread_over_the_week() -> None:
    def days(sessions: int) -> list[int]:
        setup = Setup(0.0, sessions)
        return [day for day in range(7) if engine.dialysing(setup, day * 48 + 16)]

    assert [days(n) for n in (0, 1, 2, 3)] == [[], [0], [0, 3], [0, 2, 4]]
    assert [len(days(n)) for n in range(8)] == list(range(8))
    # Eight in the morning to noon.
    assert [step for step in range(48) if engine.dialysing(DIALYSIS, step)] == list(range(16, 24))


def test_the_prose_on_the_water() -> None:
    f = fig(TWO)
    assert f.filtered_l == pytest.approx(180)
    assert (round(f.back_l, 9), f.urine_l) == (179, 1)
    assert round(100 * f.back_l / f.filtered_l, 1) == 99.4
    # The plasma's three litres sixty times a day, every 24 minutes; all the body's water four times.
    assert f.plasma_times == pytest.approx(60)
    assert 24 * 60 / f.plasma_times == pytest.approx(24)
    assert round(f.water_times, 1) == 4.3


def test_the_prose_on_the_healthy_level() -> None:
    f = fig(TWO)
    assert round(f.start_mmol_l, 1) == round(f.end_mmol_l, 1) == 4.9
    assert round(1000 * f.start_mmol_l * 0.06) == 294
    assert round(engine.kidneys_l(125)) == 85
    # Out of 125 mL/min, 59 are freed of urea.
    assert round(engine.kidneys_l(125) / 1.44) == 59
    assert round(f.half_h or 0, 1) == 8.2
    # Of the urea filtered a little less than half goes out.
    assert round(100 * 25 / 53) == 47
    # The table's own balance: 53 filtered, 28 back.
    assert engine.UREA_FILTERED_G - engine.UREA_OUT_G == 28


def test_the_prose_on_one_litre_filtered_and_nothing_taken_back() -> None:
    """25 g a day in one litre: the blood would have to hold 25 g in every litre, 85 times what it does."""
    assert round(25 / 0.06) == 417
    assert round(25 / 0.06 / fig(TWO).start_mmol_l) == 85


def test_the_prose_on_one_kidney() -> None:
    f = fig(ONE)
    # Half the filtering, and 40 per cent more.
    assert pytest.approx(0.5 * 1.4 * 125) == ONE.gfr_ml_min
    assert round(f.filtered_l) == 126
    assert round(f.high_mmol_l or 0, 1) == round(f.end_mmol_l, 1) == 7.0
    assert round(f.half_h or 0, 1) == 11.8
    # Just above the usual range by the 25 g assumed; with 20 g inside it.
    assert round(engine.settled_mmol_l(87.5, 20.0), 1) == 5.6 < 6.7 < 7.0


def test_the_prose_on_the_trick() -> None:
    at = {gfr: engine.settled_mmol_l(gfr, 25.0) for gfr in (125, 87.5, 62.5, 12.5)}
    assert [round(level, 1) for level in at.values()] == [4.9, 7.0, 9.8, 49.1]
    # Half the filtering lost at the beginning moves the value less than a hundredth of it does at the end.
    early, late = at[62.5] - at[125], engine.settled_mmol_l(11.25, 25.0) - at[12.5]
    assert early < late
    # The first half lost adds 4.9, the next four tenths 39.
    assert round(early, 1) == 4.9 and round(at[12.5] - at[62.5]) == 39
    # The level counts the product: a tenth of the filtering, ten times the level.
    assert at[12.5] / at[125] == pytest.approx(10)


def test_the_prose_without_kidneys() -> None:
    f = fig(NONE)
    assert round(f.rise_mmol_l, 1) == 9.9
    assert round(f.end_mmol_l) == 144
    assert f.high_mmol_l is None and f.low_mmol_l is None and f.half_h is None and f.fallen is None
    assert (f.filtered_l, f.back_l, f.urine_l) == (0, 0, 0)


def test_the_prose_on_dialysis() -> None:
    f = fig(DIALYSIS)
    assert round(f.high_mmol_l or 0, 1) == 37.2
    assert round(f.low_mmol_l or 0, 1) == 9.1
    assert round(100 * (f.fallen or 0)) == 68
    # 12 of the week's 168 hours; 155 L cleared against the kidneys' 594.
    assert DIALYSIS.sessions * DIALYSIS.hours == 12
    assert round(f.dialyser_week_l) == 155
    assert round(fig(TWO).kidneys_week_l) == 594
    assert round(100 * f.dialyser_week_l / fig(TWO).kidneys_week_l) == 26
    # While it runs, the dialyser clears faster than two kidneys, 215 against 59 mL/min.
    assert round(215 / (engine.kidneys_l(125) / 1.44), 1) == 3.6
    # The highest level falls before Monday's session, after the longest gap.
    levels = engine.course(DIALYSIS)
    week = levels[7 * 48 :]
    assert week.index(max(week)) == 16
    # The first two weeks are nearly settled.
    assert max(week) == pytest.approx(f.high_mmol_l or 0, rel=0.03)


def test_the_prose_on_the_same_twelve_hours_in_six_parts() -> None:
    f = fig(replace(DIALYSIS, sessions=6, hours=2.0))
    assert f.dialyser_week_l == pytest.approx(fig(DIALYSIS).dialyser_week_l)
    assert round(f.high_mmol_l or 0, 1) == 31.3
    assert round(f.low_mmol_l or 0, 1) == 12.3


def test_the_level_follows_the_urea_made_and_not_the_bodys_water() -> None:
    double = fig(replace(ONE, made_g=40.0))
    assert double.high_mmol_l == pytest.approx((fig(ONE).high_mmol_l or 0) * 40 / 25)
    assert fig(replace(ONE, water_l=30.0)).high_mmol_l == pytest.approx(fig(ONE).high_mmol_l)


def test_the_checks_hold_and_the_week_is_summed_by_hand() -> None:
    for case in checks.CASES:
        expected, measured = case.expected(), case.measured()
        assert abs(measured - expected) <= case.tolerance * abs(expected), case.key
    cases = {case.key: case for case in checks.CASES}
    assert round(cases["session"].expected(), 1) == 67.5
    assert round(cases["session"].measured(), 1) == 68.2
    assert round(cases["climb"].expected(), 1) == 34.7


@pytest.mark.parametrize("gfr", engine.GFR_ML_MIN)
@pytest.mark.parametrize("sessions", engine.SESSIONS)
@pytest.mark.parametrize("made", engine.MADE_G)
@pytest.mark.parametrize("water", engine.WATER_L)
def test_the_level_stays_above_naught_at_the_sliders_ends(gfr: float, sessions: int, made: float, water: float) -> None:
    for hours in engine.HOURS:
        levels = engine.course(Setup(gfr, sessions, hours, made, water))
        assert min(levels) > 0 and max(levels) < 400 and all(map(math.isfinite, levels))


@pytest.mark.parametrize(
    "change",
    [
        {"gfr_ml_min": -1.0},
        {"gfr_ml_min": math.nan},
        {"sessions": 8},
        {"sessions": 2.5},
        {"hours": 1.5},
        {"hours": 3.25},
        {"made_g": 41.0},
        {"water_l": 24.0},
    ],
)
def test_a_bad_setting_is_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        replace(TWO, **change)


def test_without_filtering_there_is_no_level_to_settle_at() -> None:
    with pytest.raises(ValueError, match="never settles"):
        engine.settled_mmol_l(0.0, 25.0)


def test_the_steps_of_the_checks_as_the_page_tells_them() -> None:
    kept = math.exp(-0.215 * 240 / 42)
    assert round(kept, 3) == 0.293
    assert round(25 / 309.6 / 0.06, 2) == 1.35
    assert round(25 / 42 / 24 / 0.06, 3) == 0.413
    assert [round(g, 3) for g in (53 / 180, 75 / 42, 53 / 180 + 75 / 42)] == [0.294, 1.786, 2.08]
    # From noon to eight o'clock two and three days later.
    assert [48 - 4, 72 - 4] == [44, 68]


def test_the_textbooks_table_adds_up_as_the_page_quotes_it() -> None:
    """OpenStax, table 25.6: filtered, taken back and in the urine; water in litres, the rest in grams."""
    rows = {"water": (180, 179, 1), "glucose": (180, 180, 0), "urea": (53, 28, 25), "creatinine": (1.4, 0, 1.4)}
    for filtered, back, out in rows.values():
        assert filtered - back == pytest.approx(out)


@pytest.mark.parametrize("code", THREE_AND_FOUR)
def test_the_texts_give_the_sources_figures(code: str) -> None:
    said = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["kidney"]
    # A woman's 105 mL/min are the source's 150 litres a day.
    assert round(105 * engine.L_DAY, -1) == WOMEN_L_DAY
    assert str(WOMEN_L_DAY) in said["at"]["blood"]
    assert str(DONORS) in said["model"]["one"] and ("5.6" in said["model"]["one"].replace(",", "."))
    three, four = THREE_AND_FOUR[code]
    assert three in said["play"]["sessions_hint"].lower()
    assert three in said["play"]["hours_hint"].lower() and four in said["play"]["hours_hint"].lower()
