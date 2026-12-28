"""The electric car in winter's engine against the physics and the figures its page states.

Asserted here: 450 km in summer and 276 at −10 °C on trips of 30 km, 318 on trips of 200; the cabin warm after 23.9 minutes and 32 km,
1.8 kWh of heat, as much as 41 litres of water hold; 1.75 kW to keep it warm; air 11 % denser and tyres a third harder; what warming up
at the socket and a heat pump change; the measured cars the page is held against; the closed forms against a drive in small steps; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import winterrange as checks
from staunlabor.domain.experiments import ev_winter_range as engine

pytestmark = pytest.mark.unit

PAGE = engine.Drive()
LONG = replace(PAGE, trip_km=200.0)


def test_the_page_s_car_goes_276_km_instead_of_450_and_318_on_long_trips():
    f = engine.figures(PAGE)
    assert (PAGE.outside_c, PAGE.trip_km, PAGE.speed_km_h, PAGE.cabin_c) == (-10.0, 30.0, 80.0, 20.0)
    assert engine.BATTERY_KWH == 60.0
    assert (f"{f.summer_km:.0f}", f"{f.range_km:.0f}", f"{100 * f.loss:.0f}") == ("450", "276", "39")
    assert f"{engine.figures(LONG).range_km:.0f}" == "318"
    assert f.loss == pytest.approx(1 - f.summer.total_kwh / f.now.total_kwh, rel=1e-12)
    # The way is the battery, shared out over what 100 km take.
    assert f.range_km * f.now.total_kwh / 100 == pytest.approx(60, rel=1e-12)


def test_the_cabin_is_warm_after_24_minutes_and_32_km():
    f = engine.figures(PAGE)
    assert f"{f.warm_min:.1f}" == "23.9" and f"{f.warm_min / 60 * 80:.0f}" == "32"
    assert f"{f.hold_kw:.2f}" == "1.75"
    # After 30 km not quite: a degree and a half short.
    assert f"{f.end_c:.0f}" == "19"
    assert engine.figures(LONG).end_c == 20.0
    # The heater's 4.5 kW for so long are 1.8 kWh, of which 1.10 go beyond holding.
    assert engine.HEATER_W == 4500 and f"{4.5 * f.warm_min / 60:.1f}" == "1.8"
    assert f"{engine.figures(LONG).trip_warming_kwh:.2f}" == "1.10"
    # As much heat a degree as 41 litres of water at 4184 J/(kg·K).
    assert f"{engine.STORE_J_K / 4184:.0f}" == "41"


def test_a_shorter_trip_than_that_costs_no_more_by_the_kilometre():
    short = [engine.current(replace(PAGE, trip_km=km)).total_kwh for km in (2.0, 10.0, 30.0)]
    assert short == pytest.approx([short[0]] * 3, rel=1e-12)
    longer = [engine.current(replace(PAGE, trip_km=km)).total_kwh for km in (30.0, 32.0, 50.0, 100.0, 200.0)]
    assert longer == sorted(longer, reverse=True) and longer[-1] < longer[0]


def test_only_warming_up_depends_on_the_trip_and_only_the_heating_on_the_hours():
    one, other = engine.current(PAGE), engine.current(LONG)
    for part in ("tyres_kwh", "air_kwh", "aux_kwh", "holding_kwh"):
        assert getattr(one, part) == getattr(other, part)
    slow = engine.current(replace(PAGE, speed_km_h=40.0))
    assert slow.holding_kwh == pytest.approx(2 * one.holding_kwh, rel=1e-12)
    assert slow.tyres_kwh == one.tyres_kwh and slow.air_kwh == pytest.approx(one.air_kwh / 4, rel=1e-12)


def test_cold_air_is_11_percent_denser_and_cold_tyres_roll_a_third_harder():
    f = engine.figures(PAGE)
    assert f"{f.now.air_kwh / f.summer.air_kwh:.2f}" == "1.11"
    assert f.now.tyres_kwh / f.summer.tyres_kwh == pytest.approx(4 / 3, rel=1e-12)
    # The car: 1800 kg, 0.65 m², a rolling coefficient of 0.010, a drive of 0.825, 500 W besides.
    assert (engine.MASS_KG, engine.DRAG_M2, engine.ROLLING, engine.DRIVE, engine.AUX_KW) == (
        1800,
        0.65,
        0.010,
        0.825,
        0.5,
    )
    assert engine.GAS_J_KG_K == 287.05 and engine.TYRE_PER_K == 0.008 and engine.TYRE_C == 25


def test_warming_up_at_the_socket_and_a_heat_pump_each_win_back_a_part():
    socket = engine.figures(replace(PAGE, preheated=True))
    pump = engine.figures(replace(PAGE, pump=True))
    assert (f"{socket.range_km:.0f}", f"{pump.range_km:.0f}") == ("328", "296")
    assert socket.now.warming_kwh == 0 == socket.warm_min and socket.end_c == 20
    page = engine.figures(PAGE)
    assert pump.now.warming_kwh < page.now.warming_kwh and pump.now.holding_kwh < page.now.holding_kwh
    for other in (socket, pump):
        assert (other.now.tyres_kwh, other.now.air_kwh) == (page.now.tyres_kwh, page.now.air_kwh)


def test_the_heat_pump_is_the_middle_of_what_was_estimated():
    """The Canadian study's ranges: 0.80 to 1.93 at −10 °C, 1.09 to 2.10 at −7 °C and 1.53 to 3.33 at 0 °C."""
    for (outside, middle), (low, high) in zip(engine.PUMP, ((0.80, 1.93), (1.09, 2.10), (1.53, 3.33)), strict=True):
        assert middle == pytest.approx((low + high) / 2, rel=1e-12)
        with_pump = engine.figures(replace(PAGE, outside_c=outside, pump=True))
        assert engine.figures(replace(PAGE, outside_c=outside)).hold_kw / with_pump.hold_kw == pytest.approx(middle)

    def gain(outside: float) -> float:
        d = replace(PAGE, outside_c=outside)
        return engine.figures(d).hold_kw / engine.figures(replace(d, pump=True)).hold_kw

    # Held beyond the estimates, straight between.
    assert gain(-20.0) == pytest.approx(gain(-10.0)) and gain(10.0) == pytest.approx(gain(0.0))
    assert gain(-8.5) == pytest.approx((gain(-10.0) + gain(-7.0)) / 2)


def test_a_drive_in_small_steps_uses_what_the_closed_forms_say():
    """One trip, the cabin and the battery stepped by a tenth of a second: the heater at full power until it is warm, then the loss."""
    for d in (PAGE, replace(PAGE, trip_km=60.0), replace(PAGE, outside_c=-3.0, speed_km_h=50.0, pump=True)):
        speed, step = d.speed_km_h / 3.6, 0.1
        tyres = 0.010 * 1800 * 9.81 / (1 + 0.008 * (d.outside_c - 25))
        air = 0.5 * 101_325 / (287.05 * (d.outside_c + 273.15)) * 0.65 * speed**2
        gives = 1.0 if not d.pump else 1.595 + (2.43 - 1.595) * (d.outside_c + 7) / 7
        cabin, joules = d.outside_c, 0.0
        for _ in range(round(d.trip_km * 1000 / speed / step)):
            lost = 1750 / 30 * (cabin - d.outside_c)
            heat = 4500.0 if cabin < d.cabin_c else lost
            cabin += step * (heat - lost) / 170_000
            joules += step * ((tyres + air) * speed / 0.825 + 500 + heat / gives)
        per_100 = joules / 3.6e6 / d.trip_km * 100
        assert engine.current(d).total_kwh == pytest.approx(per_100, rel=1e-4)
        assert engine.figures(d).end_c == pytest.approx(cabin, abs=0.01)


def test_a_trip_longer_than_the_battery_lasts_ends_where_it_is_empty():
    d = engine.Drive(outside_c=-20.0, trip_km=200.0, speed_km_h=130.0, cabin_c=25.0)
    f = engine.figures(d)
    assert f.one_go and f.range_km < d.trip_km
    assert engine.figures(replace(d, trip_km=500.0)).range_km == f.range_km
    # At just that length the two ways of reckoning meet.
    assert engine.figures(replace(d, trip_km=f.range_km * (1 - 1e-9))).range_km == pytest.approx(f.range_km, rel=1e-6)
    assert not engine.figures(PAGE).one_go


def test_the_battery_always_lasts_until_the_cabin_is_warm():
    """What :func:`_reach_km` builds on, at the bounds that ask the most."""
    for speed in engine.SPEED_KM_H:
        f = engine.figures(engine.Drive(outside_c=-20.0, trip_km=500.0, speed_km_h=speed, cabin_c=25.0))
        assert f.range_km / speed * 60 > f.warm_min


def test_on_a_summer_s_day_nothing_is_missing():
    f = engine.figures(replace(PAGE, outside_c=20.0))
    assert f.now == f.summer and f.loss == 0 and f.hold_kw == 0 and f.warm_min == 0
    assert math.copysign(1, f.now.warming_kwh) == 1
    # Warmer outside than wanted: no heating, and the car is as warm as the air.
    mild = engine.figures(replace(PAGE, outside_c=18.0, cabin_c=16.0))
    assert mild.now.holding_kwh == mild.now.warming_kwh == 0 and mild.end_c == 18


def test_the_measured_cars_the_page_is_held_against():
    warm = sum(w for w, _ in checks.FIFTEEN) / 15
    cold = sum(c for _, c in checks.FIFTEEN) / 15
    assert (len(checks.FIFTEEN), f"{warm:.1f}", f"{cold:.1f}") == (15, "18.3", "30.9")
    # The ADAC says seventy per cent more on average, and some forty per cent less range.
    assert sum(100 * (c / w - 1) for w, c in checks.FIFTEEN) / 15 == pytest.approx(70, abs=2)
    assert 1 - warm / cold == pytest.approx(0.40, abs=0.015)
    short = engine.Drive(outside_c=-7.0, trip_km=23.0, speed_km_h=23 / 0.5, cabin_c=23.0)
    here, there = engine.current(replace(short, outside_c=23.0)).total_kwh, engine.current(short).total_kwh
    assert (f"{here:.1f}", f"{there:.1f}", f"{100 * (1 - here / there):.0f}") == ("9.3", "20.0", "54")
    # A hundred kilometres in ninety minutes at 0 and 20 °C: the ADAC's three cars and this one.
    three = [round(c - w, 1) for w, c in ((25.1, 32.7), (27.2, 32.8), (26.2, 31.7))]
    assert (min(three), max(three)) == (5.5, 7.6)
    far = engine.Drive(outside_c=0.0, trip_km=100.0, speed_km_h=100 / 1.5)
    assert f"{engine.current(far).total_kwh - engine.current(replace(far, outside_c=20.0)).total_kwh:.1f}" == "4.1"


def test_the_cabin_s_figures_are_the_middle_of_the_adac_s():
    assert pytest.approx((1.5 + 2.0) / 2 * 1000 / 30) == engine.LOSS_W_K
    # The four that became warm throughout: Kona, 500e, iX and ID.3. The middle, 1.825, is written 1.8.
    assert sum((1.5, 1.5, 2.0, 2.3)) / 4 == pytest.approx(1.8, abs=0.03)
    assert engine.HEATER_W == (4000 + 5000) / 2


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    assert [c.key for c in checks.CASES] == ["minutes", "heat", "night", "short", "air", "tyres"]
    assert [c.derived for c in checks.CASES] == [False, True, False, False, False, True]
    digits = (1, 2, 2, 1, 2, 2)
    spelt = [f"{c.measured():.{d}f}" for c, d in zip(checks.CASES, digits, strict=True)]
    assert spelt == ["23.9", "1.79", "2.45", "10.8", "1.11", "1.33"]
    assert f"{checks.CASES[3].expected():.1f}" == "12.5"
    assert f"{engine.LOSS_W_K:.1f}" == "58.3" and engine.STORE_J_K == 170_000
    assert pytest.approx(0.96) == 1 - 0.008 * 5 and pytest.approx(0.72) == 1 - 0.008 * 35
    assert checks.CASES[2].setting["outside_c"] == -11.5 == (-9 - 14) / 2


def test_the_figures_taken_from_the_sources_stand_in_the_text_as_they_have_them():
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/winterrange"
    text = json.loads((root / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["winterrange"]
    said = {
        # UN Regulation No 117, annex 6, 6.2.
        ("model", "tyres"): ("25 °C", "20 bis 30 °C", "einen Drittel"),
        # The ADAC in its cold chamber, 2022.
        ("model", "numbers"): ("1.5 bis 2 kW", "1.75 kW", "4.5 kW", "1.8 kWh", "1.1 kWh", "41 Liter"),
        # Humphries and Loiselle-Lapointe 2026, rounded to one decimal.
        ("model", "pump"): ("1.5- bis 3.3-Fache", "0.8- bis 1.9-Fache"),
        # Green NCAP's cars, by the ADAC, 2024.
        ("model", "measured"): (
            "15 Autos",
            "23 km in 30 Minuten",
            "18.3 und 30.9 kWh",
            "40 %",
            "9.3 und 20.0 kWh",
            "54 %",
        ),
        # Steinstraeter, Heinrich and Lienkamp 2021: "by up to 21.7% due to limited recuperation"; the ADAC's three cars.
        ("computed", "left_out"): ("21.7 %", "5.5 bis 7.6 kWh", "4.1"),
        ("sweet", "trip"): ("276 km statt 450", "318", "32 km"),
        ("sweet", "levers"): ("328 statt 276 km", "296 km"),
    }
    for (part, key), figures in said.items():
        words = text[part][key].replace("\u00a0", " ")
        for figure in figures:
            assert figure in words, (part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"outside_c": -20.5},
        {"outside_c": 26.0},
        {"outside_c": math.nan},
        {"trip_km": 0.0},
        {"trip_km": 501.0},
        {"speed_km_h": 19.0},
        {"speed_km_h": 131.0},
        {"cabin_c": 14.0},
        {"cabin_c": 26.0},
    ],
)
def test_what_is_no_such_drive_is_refused(wrong):
    with pytest.raises(ValueError, match=" is "):
        replace(PAGE, **wrong)
