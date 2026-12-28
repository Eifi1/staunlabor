"""The pop of the cork: the engine against the numbers its page states and against the papers they come from.

Every figure in the page's sentences is asserted here: the pressure, the cold, the jet and its 0.75 ms; the cork's share and its speed; the
turn at 7 °C from gas too warm to freeze to gas cold enough; the neck's tone; the papers' table; the refusals; the check cases.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import corkpop_figures as figures
from staunlabor.domain.experiments import corkpop_moment as moment
from staunlabor.domain.experiments.cork_pop import (
    CO2_MOL,
    CRITICAL,
    HEADSPACE_ML,
    MOLAR_KG,
    MOUTH_M,
    TEMPERATURE_C,
    TIME_MS,
    WIDENS,
    Setup,
)

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/corkpop"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: The coldest places of the Vienna calculation, °C: "the gas can cool down to -130°C at certain points" (TU Wien's release, 2023).
VIENNA_C = -130
ROOM = Setup()
END = Setup(time_ms=2.0)


def kmh(setup: Setup) -> float:
    return 3.6 * figures(setup).cork_m_s


def test_a_bottle_of_twenty_degrees_has_seven_and_a_half_times_the_airs_pressure_and_its_gas_gets_89_below_zero():
    f = figures(ROOM)
    assert (round(f.pressure_bar, 1), round(f.gas_c)) == (7.6, -89)
    assert f.pressure_bar == pytest.approx(7.5, abs=0.1)
    # The expansion worked backwards: from the cold and 1 bar to the pressure.
    assert ((ROOM.temperature_c + 273.15) / (f.gas_c + 273.15)) ** (13 / 3) == pytest.approx(f.pressure_bar)
    assert pytest.approx(8.8) == 1000 * CO2_MOL * MOLAR_KG


def test_the_pressure_grows_with_the_warmth_from_4_3_to_10_3_bar():
    assert [round(figures(Setup(c)).pressure_bar, 1) for c in (4, 30)] == [4.3, 10.3]


def test_the_warmer_the_bottle_the_colder_the_gas_and_seven_degrees_is_the_turn():
    colds = [figures(Setup(c)).gas_c for c in range(4, 31)]
    assert colds == sorted(colds, reverse=True)
    assert [round(figures(Setup(c)).gas_c) for c in (6, 30)] == [-78, -96]
    assert round(figures(ROOM).frost_c, 1) == -78.6
    assert figures(Setup(6)).frost < 1 < figures(Setup(7.05)).frost
    assert figures(Setup(6.95)).frost < 1
    # Cold enough is the same as gas above its vapour pressure.
    for c in (4, 6, 6.9, 7.1, 12, 30):
        f = figures(Setup(c))
        assert (f.frost > 1) == (f.gas_c < f.frost_c)


@pytest.mark.parametrize(
    ("celsius", "bar", "kelvin", "frost"),
    [(6, 4.7, 195.7, 0.92), (12, 5.8, 191.3, 1.44), (20, 7.5, 183.9, 2.53), (30, 10.2, 177.1, 4.84)],
)
def test_the_papers_tables_come_out(celsius, bar, kelvin, frost):
    f = figures(Setup(celsius))
    assert f.pressure_bar == pytest.approx(bar, rel=0.01)
    assert f.gas_c + 273.15 == pytest.approx(kelvin, rel=0.007)
    assert f.frost == pytest.approx(frost, rel=0.02)


def test_the_jet_gets_twice_as_fast_as_sound_and_is_over_after_three_quarters_of_a_millisecond():
    f = figures(ROOM)
    assert round(CRITICAL, 2) == 1.83
    assert (round(f.jet_m_s), round(f.mach, 1), round(f.end_ms, 2)) == (423, 2.0, 0.75)
    assert round(3.6 * f.jet_m_s, -1) == 1520
    # The energy: what the gas has cooled by is what the jet is fast by.
    heat = 1.3 / 0.3 * 8.314462618 / 0.044
    assert f.jet_m_s**2 / 2 == pytest.approx(heat * (ROOM.temperature_c - f.gas_c))
    assert figures(Setup(30)).end_ms == pytest.approx(0.92, abs=0.005)
    end = moment(END)
    assert end.pressure_bar == pytest.approx(CRITICAL)
    assert end.gone == pytest.approx(2 / 3, abs=0.005)
    assert round(end.cork_cm, 1) == 1.2


def test_the_neck_empties_as_fast_as_gas_leaves_a_mouth_at_the_speed_of_sound():
    step = 1e-6
    before, after = (moment(Setup(time_ms=0.3 + d)) for d in (-step, step))
    now = moment(Setup(time_ms=0.3))
    leaving = (after.gone - before.gone) / (2 * step * 1e-3)
    # At the mouth the gas is 2/(γ+1) as warm as in the neck, and as fast as sound there.
    kelvin = (now.neck_c + 273.15) * 2 / 2.3
    sound = math.sqrt(1.3 * 8.314462618 * kelvin / 0.044)
    thinner = (2 / 2.3) ** (1 / 0.3)
    assert leaving == pytest.approx((1 - now.gone) * thinner * sound * 2.5e-4 / 25e-6, rel=1e-6)
    # And what stays behind cools as it expands.
    assert (now.neck_c + 273.15) / 293.15 == pytest.approx((1 - now.gone) ** 0.3)


def test_the_clock_stops_where_the_jet_falls_to_the_speed_of_sound():
    assert moment(END) == moment(Setup(time_ms=1.5))
    start = moment(ROOM)
    assert (start.gone, start.cork_cm) == (0, 0)
    assert start.pressure_bar == figures(ROOM).pressure_bar
    corners = [Setup(c, v) for c in TEMPERATURE_C for v in HEADSPACE_ML]
    assert all(0 < figures(s).end_ms < TIME_MS[1] for s in corners)
    assert all(figures(s).pressure_bar > CRITICAL for s in corners)


def test_the_cork_gets_a_twentieth_of_the_work_and_flies_at_55_kilometres_an_hour():
    f = figures(ROOM)
    assert (round(f.work_j, 1), round(f.cork_j, 1)) == (23.5, 1.2)
    assert f.cork_j / f.work_j == pytest.approx(0.05)
    assert 0.010 * f.cork_m_s**2 / 2 == pytest.approx(f.cork_j)
    assert [round(kmh(Setup(c))) for c in (6, 20, 30)] == [39, 55, 68]
    # Measured between 4 and 18 °C: 10 to 15 m/s (Liger-Belair and others, 2013).
    assert 10 < figures(Setup(4)).cork_m_s < figures(Setup(18)).cork_m_s < 15
    # The work by hand: the pressure over the volume in small steps, down to 1 bar.
    volume, pressure, work = 25e-6, f.pressure_bar * 1e5, 0.0
    amount = pressure * volume**1.3
    while pressure > 1e5:
        wider = volume * 1.0001
        work += (pressure + amount / wider**1.3) / 2 * (wider - volume)
        volume, pressure = wider, amount / wider**1.3
    assert work == pytest.approx(f.work_j, rel=1e-3)


def test_the_cold_neck_rings_at_679_hertz_and_a_warm_one_would_at_858():
    f = figures(ROOM)
    assert (round(f.tone_hz), round(f.warm_hz)) == (679, 858)
    # Wagner, Braun and Scheichl's necks: 20 mL are 6.10 cm long, 25 mL 7.28 cm.
    assert 100 * figures(Setup(headspace_ml=20)).neck_m == pytest.approx(6.10, abs=0.01)
    assert 100 * f.neck_m == pytest.approx(7.28, abs=0.01)
    # The quarter wave, step by step, as the check case tells it.
    sound = math.sqrt(1.3 * 8.314462618 * (f.gas_c + 273.15) / 0.044)
    quarter = f.neck_m + 0.3 * MOUTH_M
    assert (round(f.gas_c + 273.15, 1), round(sound), round(30 * MOUTH_M, 2), round(100 * quarter, 2)) == (
        183.8,
        212,
        0.54,
        7.82,
    )
    assert f.tone_hz == pytest.approx(sound / (4 * quarter))
    foot = MOUTH_M / 2 + WIDENS * f.neck_m
    cone = math.pi * f.neck_m / 3 * ((MOUTH_M / 2) ** 2 + MOUTH_M / 2 * foot + foot**2)
    assert cone == pytest.approx(25e-6)


@pytest.mark.parametrize(
    "wrong",
    [
        {"temperature_c": 3.9},
        {"temperature_c": 30.1},
        {"headspace_ml": 14.0},
        {"headspace_ml": 36.0},
        {"time_ms": -0.1},
        {"time_ms": 2.1},
        {"temperature_c": math.nan},
    ],
)
def test_it_refuses_what_the_page_cannot_ask(wrong):
    with pytest.raises(ValueError, match="must be"):
        Setup(**wrong)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_vienna_calculations_cold(code):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    left_out = json.loads(text)["experiments"]["corkpop"]["computed"]["left_out"]
    assert f"−{-VIENNA_C} °C" in left_out
    # Colder than this page's gas ever gets.
    assert figures(Setup(30)).gas_c > VIENNA_C


def test_the_check_cases_hold():
    found = results("corkpop")
    assert [r.key for r in found] == ["pressure", "cold", "frost", "jet", "cork", "tone"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["tone"]
