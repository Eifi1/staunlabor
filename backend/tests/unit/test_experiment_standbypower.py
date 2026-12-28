"""The light that never goes out: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import standbypower as checks
from staunlabor.domain.experiments import standby as engine
from staunlabor.domain.experiments import standbypower_figures

PAGE = engine.Setup()
ONE = replace(PAGE, devices=1)


def test_one_watt_all_year_is_nearly_nine_kilowatt_hours():
    assert 24 * 365 == 8760
    assert standbypower_figures(ONE).standby_kwh == pytest.approx(8.76, rel=1e-12)
    # A kilowatt-hour is 3.6 million joules.
    assert standbypower_figures(ONE).standby_kwh == pytest.approx(365 * 86_400 / 3.6e6, rel=1e-12)


def test_ten_such_devices_beside_the_kettle_the_shower_and_a_household():
    assert (PAGE.devices, PAGE.power_w, PAGE.off_h) == (10, 1.0, 0.0)
    assert (PAGE.kettle_l, PAGE.shower_min, PAGE.days) == (1.0, 4.0, 365)
    f = engine.figures(PAGE)
    assert f"{f.standby_kwh:.1f} {f.kettle_kwh:.1f} {f.shower_kwh:.0f}" == "87.6 33.9 515"
    assert f"{100 * f.home_share:.0f}" == "4" and engine.HOME_KWH == 2190
    assert f"{f.standby_kwh / f.kettle_kwh:.1f} {f.litres:.1f}" == "2.6 2.6"
    assert f.standby_kwh / f.shower_kwh == pytest.approx(1 / 6, abs=0.005)
    assert f"{f.shower_s:.0f}" == "41"


def test_a_day_of_each():
    day = engine.figures(replace(PAGE, days=1))
    assert f"{day.kettle_kwh:.3f} {day.shower_kwh:.1f}" == "0.093 1.4"
    # The heat of 45 litres by mass, specific heat and warming.
    assert day.shower_kwh == pytest.approx(45 * 4184 * (37 - 10) / 3.6e6, rel=1e-12)
    assert day.kettle_kwh == pytest.approx(4184 * (100 - 20) / 3.6e6, rel=1e-12)


def test_the_kettle_is_strong_but_short():
    f = engine.figures(ONE)
    assert engine.KETTLE_W == 2000 and f"{f.kettle_min:.1f}" == "2.8" and 24 * 60 == 1440
    assert engine.KETTLE_W * f.kettle_min * 60 / 3.6e6 * 365 == pytest.approx(f.kettle_kwh, rel=1e-12)
    # A good quarter of the daily litre.
    assert 0.25 < f.standby_kwh / f.kettle_kwh < 0.27
    assert f"{f.litres:.2f}" == "0.26"
    assert f.shower_w * PAGE.shower_min * 60 / 3.6e6 * 365 == pytest.approx(f.shower_kwh, rel=1e-12)


def test_days_and_unplugged_hours_count_in_proportion():
    f = engine.figures(PAGE)
    assert engine.figures(replace(PAGE, days=73)).standby_kwh == pytest.approx(f.standby_kwh / 5, rel=1e-12)
    # Eight hours unplugged save a third.
    assert engine.figures(replace(PAGE, off_h=8.0)).standby_kwh == pytest.approx(2 * f.standby_kwh / 3, rel=1e-12)
    # What a day could boil and the part of a household do not hang on the day of the year.
    assert engine.figures(replace(PAGE, days=1)).litres == f.litres
    assert engine.figures(replace(PAGE, days=1)).home_share == f.home_share
    for nothing in (replace(PAGE, off_h=24.0), replace(PAGE, devices=0)):
        assert engine.figures(nothing).standby_kwh == engine.figures(nothing).litres == 0


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    digits = (2, 2, 0, 3, 2, 2)
    spelt = [f"{c.measured():.{d}f}" for c, d in zip(checks.CASES, digits, strict=True)]
    assert spelt == ["8.76", "35.04", "981", "0.093", "0.31", "0.26"]
    assert [c.expected() for c in checks.CASES[:5]] == [8.76, 35.0, 982.0, 0.1, 0.35]
    assert (checks.CASES[2].setting["devices"], round(44 * checks.CASES[2].setting["power_w"], 9)) == (44, 112)
    assert f"{checks.CASES[2].setting['power_w']:.2f}" == "2.55"
    assert 4184 * 80 == 334_720 and f"{86_400 / 334_720:.3f}" == "0.258"


def test_the_figures_taken_from_the_sources_stand_in_the_text_as_they_have_them():
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/standbypower"
    text = json.loads((root / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["standbypower"]
    said = {
        # Meier and Nordman 2008: 44 products, 112 W, about 980 kWh, about 13 %; the Canton of Aargau, after SAFE: ten per cent.
        ("model", "homes"): ("2006", "44 Geräte", "112 W", "980 kWh", "13 %", "10 %"),
        # Regulation (EU) 2023/826, article 10 and annex III.
        ("model", "limits"): ("9. Mai 2025", "0.5 W", "0.8 W", "2 W"),
        # The same regulation; the RP-Energie-Lexikon's video recorder.
        ("play", "power_hint"): ("0.5 W", "0.8 W", "4 W"),
        # The Federal Office of Energy's typical household of two in a flat.
        ("sweet", "answer"): (f"4 % der {engine.HOME_KWH:.0f} kWh",),
        ("play", "devices_hint"): ("2006", "44 Geräte"),
        # The Federal Office of Energy on Tiefenbeck's study: four minutes, 45 litres, 36 to 38 °C.
        ("computed", "shower"): ("45 Liter in vier Minuten", "36 bis 38 °C", "10 °C", "37 °C"),
        ("play", "shower_hint"): ("45 Liter in vier Minuten", "10 auf 37 °C"),
    }
    for (part, key), figures in said.items():
        words = text[part][key].replace("\u00a0", " ")
        for figure in figures:
            assert figure in words, (part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"devices": -1},
        {"devices": 51},
        {"devices": 1.5},
        {"power_w": 0.0},
        {"power_w": math.nan},
        {"off_h": 25.0},
        {"kettle_l": 5.1},
        {"shower_min": -1.0},
        {"days": 0},
        {"days": 366},
    ],
)
def test_what_is_no_household_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
