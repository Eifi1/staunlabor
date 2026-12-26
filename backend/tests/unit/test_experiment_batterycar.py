"""A kilo of petrol, 23 kilos of battery: the page's figures, a battery that carries itself, fuel that burns away, the ends, the checks."""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import energy_density as engine

CAR = engine.Setup()
PLANE = engine.FLIGHT
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/batterycar"

#: Gasoline's lower heating value, Btu a gallon (U.S. Alternative Fuels Data Center, Fuel Properties Comparison), and the European
#: reference density, kg a litre (Wikipedia, "Gasoline").
PETROL_BTU_GAL = (112_114, 116_090)
#: The ID.3 Pro S's battery, kWh and kg, and the car's kerb weight with a driver, kg (Wikipedia, "Volkswagen ID.3").
PRO_S_KWH, PRO_S_BATTERY_KG, PRO_S_KG = 77, 495, (1928, 1935)
#: An empty Dornier 328, kg (Wikipedia, "Dornier 328"); 90 kg a passenger is Hepperle's.
DORNIER_KG, PASSENGERS_KG = 8920, 30 * 90
#: A Golf on petrol and an ID.3 with 52 kWh, kg, and that ID.3's stated range, km (Auto Zeitung).
GOLF_KG, ID3_KG, ID3_KWH, ID3_KM = 1257, 1712, 52, 388
#: What the U.S. Department of Energy gives for a petrol car.
DOE_ENGINE = 0.30


def _car(**part) -> engine.BatterycarFigures:
    return engine.figures(replace(CAR, **part))


def _plane(**part) -> engine.BatterycarFigures:
    return engine.figures(replace(PLANE, **part))


def _kg(value: float | None) -> str:
    assert value is not None
    return f"{value:.0f}"


def test_the_numbers_are_the_sources():
    btu_gal = sum(PETROL_BTU_GAL) / 2
    wh_kg = btu_gal * 1055.056 / 3.785412 / engine.PETROL_KG_L / 3600
    assert wh_kg == pytest.approx(engine.PETROL_WH_KG, rel=1e-3) and engine.KEROSENE_WH_KG == 11_800
    assert round(1000 * PRO_S_KWH / PRO_S_BATTERY_KG) == CAR.battery_wh_kg == 156
    assert PRO_S_KG[0] - PRO_S_BATTERY_KG <= engine.CAR_KG <= PRO_S_KG[1] - PRO_S_BATTERY_KG
    assert round((DORNIER_KG + PASSENGERS_KG) / 100) * 100 == engine.PLANE_KG == 11_600
    assert CAR.electric == 0.825 and CAR.engine == 0.25 and (PLANE.electric, PLANE.engine) == (0.73, 0.39)


def test_a_kilo_of_petrol_does_the_work_of_23_kilos_of_battery():
    shown = _car()
    assert f"{shown.kilos_for_one:.0f}" == "23" and f"{engine.PETROL_WH_KG / CAR.battery_wh_kg:.0f}" == "75"
    assert f"{CAR.battery_wh_kg / 1000:.2f}" == "0.16"
    assert _kg(_car(engine=DOE_ENGINE).kilos_for_one) == "27"


def test_for_500_km_the_battery_weighs_as_much_as_six_people():
    shown = _car()
    assert (_kg(shown.battery_kg), _kg(shown.fuel_kg)) == ("465", "18")
    assert shown.people is not None and 6 < shown.people < 6.5 and shown.people * 75 == pytest.approx(shown.battery_kg)
    assert _kg(shown.carries_itself_kg) == "49"


def test_the_battery_for_twice_the_way_weighs_more_than_twice_as_much():
    far, near = _car(range_km=1000).battery_kg, _car().battery_kg
    assert far is not None and near is not None and _kg(far) == "1055" and far > 2 * near


def test_the_part_that_carries_the_battery_is_what_a_weightless_one_would_save():
    for setup in (CAR, PLANE, replace(CAR, range_km=2000.0)):
        shown = engine.figures(setup)
        assert shown.battery_kg is not None and shown.carries_itself_kg is not None
        light = shown.battery_kg - shown.carries_itself_kg
        each = 9.81 * 0.010 if setup.vehicle == "car" else 9.81 / setup.glide
        air = 0.5 * 1.2041 * 0.65 * (setup.speed_km_h / 3.6) ** 2 if setup.vehicle == "car" else 0.0
        work = 1000 * setup.range_km * (air + each * shown.rest_kg)
        assert light * shown.battery_gives_wh * 3600 == pytest.approx(work, rel=1e-12)


def test_the_aeroplane_on_battery_ends_at_669_km():
    shown = _plane()
    assert (_kg(shown.battery_kg), f"{shown.fuel_kg:.0f}") == ("9440", "130")
    half = _plane(range_km=500).battery_kg
    assert half is not None and f"{half / 1000:.0f}" == "34" and f"{half / engine.PLANE_KG:.0f}" == "3"
    assert _kg(shown.furthest_km) == "669" and _kg(_car().furthest_km) == "4723"
    assert _plane(range_km=668).battery_kg is not None
    past = _plane(range_km=669)
    assert (past.battery_kg, past.carries_itself_kg, past.battery_kwh, past.battery_kwh_100km, past.people) == (
        None,
    ) * 5
    assert past.fuel_kg > 0
    # A sixteenth of the weight against a hundredth.
    assert PLANE.glide == 16 and 6 < (1 / PLANE.glide) / 0.010 < 6.5


def test_the_forces_at_90_km_h():
    battery = _car().battery_kg
    assert battery is not None
    assert f"{0.5 * 1.2041 * 0.65 * 25**2:.0f}" == "245"
    assert f"{0.010 * 9.81 * (engine.CAR_KG + battery):.0f}" == "186"


def test_real_cars_differ_in_more_than_the_battery():
    assert ID3_KG - GOLF_KG == 455 and round(1000 * ID3_KWH / CAR.battery_wh_kg) == 333


def test_the_fuel_left_is_the_fuel_for_the_rest_of_the_way():
    for setup in (CAR, PLANE):
        whole = engine.figures(setup).fuel_kg
        assert engine.fuel_kg(setup, setup.range_km) == whole and engine.fuel_kg(setup, 0.0) == 0.0
        # A light load of fuel burns nearly evenly, and always a little faster at first.
        half = engine.fuel_kg(setup, setup.range_km / 2)
        assert 0.49 * whole < half < 0.5 * whole


def test_without_the_cars_air_the_fuel_is_breguets():
    share = 1 - engine.PLANE_KG / (engine.PLANE_KG + _plane().fuel_kg)
    metres = 11_800 * 3600 * 0.39 * 16 / 9.81 * math.log(1 / (1 - share))
    assert metres == pytest.approx(300e3, rel=1e-9)


ENDS = list(product(engine.RANGE_KM, engine.BATTERY_WH_KG, engine.ELECTRIC, engine.ENGINE))


@pytest.mark.parametrize("vehicle", engine.VEHICLES)
@pytest.mark.parametrize(("range_km", "battery", "electric", "burner"), ENDS)
def test_at_the_sliders_ends_there_is_a_battery_or_a_reason(vehicle, range_km, battery, electric, burner):
    for speed, glide in product(engine.SPEED_KM_H, engine.GLIDE):
        shown = engine.figures(engine.Setup(vehicle, range_km, battery, electric, burner, speed, glide))
        assert (shown.battery_kg is None) == (range_km >= shown.furthest_km)
        assert shown.fuel_kg > 0 and (shown.battery_kg is None or shown.battery_kg > 0)


@pytest.mark.parametrize(
    "part",
    [
        {"vehicle": "ship"},
        {"range_km": 49.0},
        {"range_km": math.nan},
        {"battery_wh_kg": 1001.0},
        {"electric": 0.96},
        {"engine": 0.05},
        {"speed_km_h": 181.0},
        {"glide": 7.0},
    ],
)
def test_a_setup_out_of_bounds_is_refused(part):
    with pytest.raises(ValueError):
        engine.Setup(**part)


@pytest.mark.parametrize("km", [-1.0, 2001.0, math.inf])
def test_a_way_out_of_bounds_is_refused(km: float):
    with pytest.raises(ValueError, match="naught to 2000 km"):
        engine.fuel_kg(CAR, km)


def test_the_check_cases_hold_and_read_as_their_words_state():
    held = {r.key: r for r in results("batterycar")}
    assert list(held) == ["pros", "current", "golf", "flight", "series", "burnt"]
    assert [r.derived for r in held.values()] == [False, True, False, False, True, True]
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert _kg(held["pros"].measured) == "516" and f"{516 / 495 - 1:.0%}" == "4%"
    current = held["current"]
    assert f"{current.measured:.1f}" == "14.1" and f"{current.expected:.1f}" == "13.4"
    assert current.expected == pytest.approx(100 * ID3_KWH / ID3_KM)
    # At the socket it is more, by what charging loses.
    assert current.expected < 15.4
    assert f"{held['golf'].measured:.1f}" == "4.8"
    assert f"{_car(engine=DOE_ENGINE, range_km=100).petrol_l_100km:.1f}" == "4.0"
    first = _car().battery_kg - _car().carries_itself_kg
    assert _kg(first) == "416" and _kg(first * 500 / _car().furthest_km) == "44"
    assert 300e3 / 3000 == 100


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_answer_carries_the_same_figures_in_every_language(code: str):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    if code in ("es", "fr", "it", "hu"):
        text = re.sub(r"(?<=\d),(?=\d)", ".", text)
    sweet = json.loads(text)["experiments"]["batterycar"]["sweet"]
    found = {float(n) for n in re.findall(r"\d+(?:\.\d+)?", sweet["answer"])}
    assert found == {11.7, 0.16, 75, 1, 23, 25, 500, 18, 465}
    assert {float(n) for n in re.findall(r"\d+", sweet["plane"])} == {300, 9440, 130, 500, 34, 669, 2012}
