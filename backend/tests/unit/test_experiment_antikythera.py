"""The gears that know eclipses against the astronomy and the teeth their page states.

Every figure in the page's words is asserted here: 254 rounds and 235 months in 19 years, the real month 32 seconds longer, 2.1 hours off
after 19 years, 11 after 100, a day after 219; one tooth more, 38° and three days in a year; the pin and slot's 6.6° beside
the Moon's 6.3°, never 0.4° apart; the perigee round in just under nine years; 51 months with a sign, 38, 28 and 15; the
Saros of 6585.32 days; and what is a source's alone, held to the German words.
"""

from __future__ import annotations

import json
import math
from fractions import Fraction
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.antikythera import CASES
from staunlabor.domain.experiments import gear_train_calendar as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/antikythera"
START = e.Setup()


def after(years: int, day: float = 0.0, **others) -> e.MoonFigures:
    return e.figures(e.Setup(years=years, day=day, **others))


def exact(train) -> Fraction:
    out = Fraction(1)
    for driver, driven in train:
        out *= Fraction(driver, driven)
    return out


def test_the_teeth_make_254_rounds_and_235_months_in_19_years():
    assert exact((*e.MOON_TRAIN, (START.teeth, e.LAST_WHEEL))) == Fraction(254, 19)
    f = after(19)
    assert (f.rounds, f.months) == (pytest.approx(254), pytest.approx(235))
    assert (f"{f.turns:.3f}", f"{f.synodic_d:.4f}", f"{f.sidereal_d:.3f}") == ("13.368", "29.5302", "27.321")
    # 127 is a prime number, and half of 254.
    assert 254 == 2 * 127 and all(127 % k for k in range(2, 12))


def test_the_machine_runs_ahead_by_a_day_in_219_years():
    f = after(19)
    assert f"{(e.SYNODIC_D - f.synodic_d) * 86400:.0f}" == "32"
    assert (f"{24 * f.drift_d:.1f}", f"{24 * after(100).drift_d:.0f}", f"{f.day_off_y:.0f}") == ("2.1", "11", "219")
    assert after(219).drift_d < 1 < after(220).drift_d
    assert f"{e.SYNODIC_D:.4f}" == "29.5306"


def test_one_tooth_more_or_fewer_puts_the_moon_three_days_out_in_a_year():
    more, fewer = after(1, teeth=128), after(1, teeth=126)
    assert (f"{more.drift_deg:.0f}", f"{fewer.drift_deg:.0f}") == ("38", "-38")
    assert (f"{more.drift_d:.0f}", f"{fewer.drift_d:.0f}") == ("3", "-3")
    # The back dial's train does not go over that wheel.
    assert more.saros_turns == fewer.saros_turns == after(1).saros_turns


def test_the_pin_and_slot_swing_as_far_as_the_moon_does():
    ahead = [e.wobble_deg(deg / 10, START.offset_mm) for deg in range(3600)]
    moon = [e.moon_wobble_deg(deg / 10) for deg in range(3600)]
    assert max(ahead) == pytest.approx(after(0).most_deg, abs=1e-4) and -min(ahead) == pytest.approx(max(ahead))
    assert (f"{max(ahead):.1f}", f"{max(ahead):.2f}", f"{max(moon):.1f}") == ("6.6", "6.58", "6.3")
    assert 0.35 < max(abs(a - m) for a, m in zip(ahead, moon, strict=True)) < 0.4
    # The Moon's next inequality, the evection of 4586 arc seconds.
    assert f"{4586 / 3600:.1f}" == "1.3"
    assert all(e.wobble_deg(deg, 0.0) == 0 for deg in range(360))


def test_the_slot_is_the_plane_triangle_of_the_two_axles_and_the_pin():
    for deg in range(0, 360, 7):
        pin = (e.PIN_MM * math.cos(math.radians(deg)), e.PIN_MM * math.sin(math.radians(deg)))
        seen = math.degrees(math.atan2(pin[1], pin[0] - 1.1))
        assert (seen - deg + 180) % 360 - 180 == pytest.approx(e.wobble_deg(deg, 1.1), abs=1e-9)
    # The swing is square on the line of the axles where the slot is furthest ahead, as the trick's drawing has it.
    at = math.degrees(math.acos(1.1 / e.PIN_MM))
    assert e.wobble_deg(at, 1.1) == pytest.approx(after(0).most_deg)


def test_the_perigee_goes_round_in_just_under_nine_years():
    assert exact(e.APOGEE_TRAIN) == Fraction(9 * 53, 19 * 223)
    f = after(0)
    assert 8.8 < 1 / f.apogee_turns < 8.9 and f"{f.apogee_turns:.5f}" == "0.11258"
    # The month from perigee to perigee, against the real 27.554549886 days.
    assert f.anomalistic_d == pytest.approx(27.554549886, rel=5e-5)


def test_the_saros_dial_counts_the_same_months_in_four_turns():
    assert exact((*e.APOGEE_TRAIN, *e.SAROS_TRAIN)) == Fraction(4, 223) * Fraction(235, 19)
    for years in (0, 7, 18, 19, 41, 500):
        f = after(years, 3.0)
        assert f.saros_turns / 4 * 223 == pytest.approx(f.months)
        assert 223 * f.saros_over + f.saros_month == math.floor(f.months) + 1
    # A Saros after the start, 18 years and 11 days on: the dial at its first month again.
    whole = after(18, (Fraction(223 * 19, 235) - 18) * e.YEAR_D)
    assert (whole.saros_month, whole.saros_over) == (1, 1)
    assert whole.phase_deg == pytest.approx(whole.wobble_deg % 360, abs=1e-6)


def test_a_saros_is_18_years_11_days_and_a_third():
    days = e.SAROS_MONTHS * e.SYNODIC_D
    assert f"{days:.2f}" == "6585.32" and f"{days - 18 * e.YEAR_D:.0f}" == "11"
    assert f"{24 * (days % 1):.0f}" == "8"


def test_fifty_one_months_carry_a_sign():
    signs = e.glyphs()
    assert len(signs) == 51
    assert sum(s.lunar for s in signs) == 38 and sum(s.solar for s in signs) == 28
    assert sum(s.lunar and s.solar for s in signs) == 15
    # The 2006 letter found them "at intervals of one, five and six months"; Freeth's month 13 is a Sun's, 149 both.
    months = [s.month for s in signs]
    assert {b - a for a, b in pairwise(months)} == {1, 5, 6}
    by = {s.month: (s.lunar, s.solar) for s in signs}
    assert by[13] == (False, True) and by[149] == (True, True)


def test_the_lunar_signs_stand_as_the_babylonians_had_them():
    lunar = [s.month for s in e.glyphs() if s.lunar]
    # Five or six months apart; between two steps of five stand 8, 7, 8, 7 and 8 signs, the round closed.
    steps = [(b - a) % 223 for a, b in zip(lunar, [*lunar[1:], lunar[0]], strict=True)]
    assert (steps.count(6), steps.count(5)) == (33, 5)
    fives = [i for i, step in enumerate(steps) if step == 5]
    groups = [(b - a) % 38 for a, b in zip(fives, [*fives[1:], fives[0]], strict=True)]
    assert sorted(groups) == [7, 7, 8, 8, 8]


def test_the_pointers_start_together_and_the_phase_is_their_difference():
    f = after(0)
    assert (f.sun_deg, f.moon_deg, f.phase_deg, f.lit, f.wobble_deg) == (0, 0, 0, 0, 0)
    f = e.figures(START)
    assert f.phase_deg == pytest.approx(f.moon_deg - f.sun_deg) and 0.7 < f.lit < 0.9
    full = after(0, f.synodic_d / 2, offset_mm=0.0)
    assert full.phase_deg == pytest.approx(180) and full.lit == pytest.approx(1)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"years": 501}, "0 to 500"),
        ({"years": 1.5}, "0 to 500"),
        ({"years": True}, "0 to 500"),
        ({"day": -1.0}, "0 to 366"),
        ({"day": math.nan}, "0 to 366"),
        ({"teeth": 135}, "120 to 134"),
        ({"teeth": 127.0}, "120 to 134"),
        ({"offset_mm": 2.1}, "0 to 2 mm"),
    ],
)
def test_a_setting_outside_the_machine_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        e.figures(e.Setup(**change))


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("antikythera")}
    assert list(found) == ["rounds", "apogee", "swing", "saros", "signs", "drift"]
    assert all(r.deviation <= r.tolerance and not r.derived for r in found.values())
    assert f"{found['saros'].expected:.3f}" == "4.215" and f"{found['drift'].expected:.3f}" == "0.087"
    assert f"{found['swing'].measured:.2f}" == "6.58"
    assert all(case.setting["teeth"] == START.teeth for case in CASES)


#: What the page has from its sources and does not compute: the find and its dating, the wheels, the years of the papers.
SOURCED = {
    "at.found": ("1901", "30 Zahnräder", "zwischen 150 und 100 v. Chr."),
    "model.uneven": ("50 Zähnen", "1.1 mm"),
    "model.slot": ("9.6 mm", "6.6°"),
    "model.doubt": ("2012", "2025"),
    "sweet.trick": ("38°", "drei Tage"),
    "computed.signs": ("38 Teile", "446", "20 Teile"),
}


def test_a_saros_on_from_the_page_s_start_the_eclipse_dial_shows_its_first_month_again():
    day = START.day + (223 * 19 / 235 - 18) * e.YEAR_D
    f = after(18, day)
    assert START.day == 10 and f"{day:.2f}" == "20.88"
    assert (f.saros_over, f.saros_month) == (1, 1)


def test_the_german_words_carry_the_sources_figures():
    words = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["antikythera"]
    for key, figures in SOURCED.items():
        part, name = key.split(".")
        text = words[part][name].replace("\u00a0", " ")
        assert all(figure in text for figure in figures), key
    assert (e.MONTH_UNITS, e.ECLIPSE_YEAR_UNITS, e.NEAR, e.NEAR_SOUTH, e.NEW_AT) == (38, 446, 20, 7, 36)
