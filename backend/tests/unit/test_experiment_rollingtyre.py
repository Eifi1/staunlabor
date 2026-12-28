"""Steel on steel rolls on (the page ``rollingtyre``): the figures its texts state, the closed forms against a roll stepped through, the
sources' measured values, the refusals and the checks."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rolling_resistance as engine
from staunlabor.domain.experiments.rolling_resistance import Setup, at, figures

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/rollingtyre"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
SHOWN = figures(PAGE)
#: Lukaszewicz and Andersson, "Green Train energy consumption" (KTH 2009), Table 3, the X 2000 with six cars: 366 t, load factor 55 %,
#: 310 seats, A 2350 N, B 43 Ns/m, C 7.5 Ns²/m².
REPORT = {"tonnes": 366, "load": 0.55, "seats": 310, "a": 2350, "b": 43, "c": 7.5}
#: Sawczuk, Kołodziejski and Rilo Cañás, Combustion Engines 197(2), 2024, Section 6: "a total weight of 2902.7 t gross, which was
#: accelerated to a speed of 60 km/h on a non-inclined track, the coasting distance traveled without a drive was 5050 m".
FREIGHT = {"tonnes": 2902.7, "km_h": 60, "metres": 5050}
#: Umweltbundesamt, "Entwicklung des spezifischen Energieverbrauchs im Güterverkehr" (TREMOD 6.71B, 4 May 2026), 2024, MJ/tkm.
UBA_2024 = {"rail": 0.22, "lorry": 1.64}
#: Wikipedia, "Rolling resistance", the table: "0.0062 to 0.0150 Car tire measurements"; "0.0010 to 0.0024 Railroad steel wheel on
#: steel rail"; "0.0003 to 0.0004 Pure rolling resistance Railroad steel wheel on steel rail".
WIKIPEDIA = {"tyres": (6.2, 15.0), "steel": (1.0, 2.4), "pure": (0.3, 0.4)}


def _stepped(rolling: float, linear: float, square: float, mass: float, start: float) -> tuple[float, float]:
    """How far and how long it rolls, stepped in time by the midpoint rule."""
    dt, v, way, t = 0.01, start, 0.0, 0.0
    while True:
        half = v - (rolling + linear * v + square * v * v) / mass * dt / 2
        after = v - (rolling + linear * half + square * half * half) / mass * dt
        if after <= 0:
            return way + v * v * mass / rolling / 2, t + v * mass / rolling
        way += half * dt
        v, t = after, t + dt


@pytest.mark.parametrize("car", ["tyres", "steel"])
@pytest.mark.parametrize("train", ["tyres", "steel"])
@pytest.mark.parametrize("speed", [10.0, 50.0, 160.0])
def test_the_closed_forms_are_the_roll_stepped_through(car: engine.Wheels, train: engine.Wheels, speed: float) -> None:
    shown = figures(Setup(speed, car_wheels=car, train_wheels=train))
    stepped_car = _stepped(shown.car.rolling_n, 0, 0.5 * 1.2041 * 0.65, 1800, speed / 3.6)
    stepped_train = _stepped(shown.train.rolling_n, 43, 7.5, 366_000, speed / 3.6)
    assert (shown.car.metres, shown.car.seconds) == pytest.approx(stepped_car, rel=1e-5)
    assert (shown.train.metres, shown.train.seconds) == pytest.approx(stepped_train, rel=1e-5)


def test_the_car_stands_after_800_m_and_the_train_after_ten_kilometres() -> None:
    assert f"{SHOWN.car.metres:.0f} {SHOWN.car.seconds:.0f} {SHOWN.car.seconds / 60:.1f}" == "819 125 2.1"
    assert f"{SHOWN.train.metres / 1000:.2f} {SHOWN.train.seconds / 60:.1f}" == "10.50 28.2"
    assert f"{SHOWN.train.metres / SHOWN.car.metres:.0f}" == "13"


def test_the_forces_and_what_a_tonne_costs() -> None:
    car, train = SHOWN.car, SHOWN.train
    assert [f"{n:.0f}" for n in (car.rolling_n, car.air_n, train.rolling_n, train.air_n)] == [
        "177",
        "75",
        "2334",
        "2044",
    ]
    assert f"{engine.TRAIN_KG / engine.CAR_KG:.0f}" == "203"
    assert f"{(train.rolling_n + train.air_n) / (car.rolling_n + car.air_n):.0f}" == "17"
    assert f"{car.n_per_tonne:.0f} {train.n_per_tonne:.0f}" == "140 12"
    assert f"{car.wh_per_tkm:.0f} {train.wh_per_tkm:.1f}" == "39 3.3"
    assert f"{car.n_per_tonne / train.n_per_tonne:.0f}" == "12"
    assert f"{figures(replace(PAGE, speed_km_h=160)).train.n_per_tonne:.0f}" == "52"
    assert f"{car.air_n / 1.8:.0f} {train.air_n / 366:.1f}" == "42 5.6"


def test_the_slope_that_keeps_the_speed() -> None:
    assert f"{SHOWN.train.slope_permille:.1f} {SHOWN.car.slope_permille:.1f}" == "1.2 14.3"
    pull = 366_000 * engine.GRAVITY * SHOWN.train.slope_permille / 1000
    assert pull == pytest.approx(SHOWN.train.rolling_n + SHOWN.train.air_n)


def test_the_swapped_wheels() -> None:
    ways = [SHOWN.car_tyres_m, SHOWN.train_tyres_m, SHOWN.car_steel_m, SHOWN.train_steel_m]
    assert [f"{m:.0f}" for m in ways[:2]] + [f"{m / 1000:.2f}" for m in ways[2:]] == ["819", "954", "4.66", "10.50"]
    swapped = figures(replace(PAGE, car_wheels="steel", train_wheels="tyres"))
    assert (swapped.car.metres, swapped.train.metres) == (SHOWN.car_steel_m, SHOWN.train_tyres_m)
    assert f"{PAGE.tyres_permille / PAGE.steel_permille:.0f}" == "15"


def test_for_each_traveller() -> None:
    aboard = REPORT["seats"] * REPORT["load"]
    assert f"{REPORT['tonnes'] / aboard:.1f}" == "2.1"
    assert REPORT["tonnes"] / aboard > engine.CAR_KG / 1000
    assert f"{(SHOWN.train.rolling_n + SHOWN.train.air_n) / aboard:.0f}" == "26"
    assert f"{SHOWN.car.rolling_n + SHOWN.car.air_n:.0f}" == "252"


def test_the_train_is_the_reports_and_real_trains_differ() -> None:
    assert (366_000, REPORT["b"], REPORT["c"]) == (engine.TRAIN_KG, engine.TRAIN_LINEAR, engine.TRAIN_SQUARE)
    assert f"{1000 * REPORT['a'] / (engine.TRAIN_KG * engine.GRAVITY):.2f}" == f"{PAGE.steel_permille}"
    assert f"{figures(replace(PAGE, speed_km_h=FREIGHT['km_h'])).train.metres / 1000:.1f}" == "13.8"
    assert FREIGHT["metres"] < 13_800
    assert WIKIPEDIA["pure"][1] < PAGE.steel_permille < WIKIPEDIA["steel"][0]
    rougher = figures(replace(PAGE, steel_permille=2.0)).train.metres
    assert f"{rougher / 1000:.1f} {rougher / SHOWN.car.metres:.0f}" == "4.3 5"
    assert UBA_2024["rail"] < UBA_2024["lorry"] / 7


def test_at_follows_the_roll() -> None:
    assert at(PAGE, 0) == engine.Moment(0, 50, 0, 50)
    before, after = at(PAGE, 300), at(PAGE, 300.01)
    assert (after.train_m - before.train_m) / 0.01 == pytest.approx(before.train_km_h / 3.6, rel=1e-3)
    assert (before.car_km_h, before.car_m) == (0, SHOWN.car.metres)
    assert at(PAGE, SHOWN.train.seconds).train_km_h == 0


def test_the_root_is_real_within_the_bounds() -> None:
    least = replace(PAGE, steel_permille=engine.STEEL_PERMILLE[0], speed_km_h=engine.SPEED_KM_H[1])
    assert figures(least).train.seconds / 60 == pytest.approx(65.1, abs=0.05)
    assert 4 * 7.5 * figures(least).train.rolling_n > 43**2


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_km_h": 9.9}, "speed_km_h must be 10 to 160"),
        ({"speed_km_h": math.nan}, "speed_km_h must be 10 to 160"),
        ({"tyres_permille": 15.1}, "tyres_permille must be 6 to 15"),
        ({"steel_permille": 0.3}, "steel_permille must be 0.4 to 2.5"),
        ({"car_wheels": "wood"}, "car_wheels must be tyres or steel"),
        ({"train_wheels": ""}, "train_wheels must be tyres or steel"),
    ],
)
def test_refusals(change: dict[str, float | str], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("t_s", [-1.0, math.inf, math.nan])
def test_no_moment_before_letting_go(t_s: float) -> None:
    with pytest.raises(ValueError, match="t_s"):
        at(PAGE, t_s)


def test_the_checks_hold() -> None:
    held = {r.key: r for r in results("rollingtyre")}
    assert list(held) == ["report", "tyres", "slow", "way", "time", "train"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['report'].expected:.0f} {held['slow'].measured:.0f}" == "4394 39"
    assert f"{100 * (1 - held['slow'].measured / held['slow'].expected):.1f}" == "0.8"


#: What each text states, in German spelling; each figure is asserted above or stands in a source's constant.
FIGURES = {
    "sweet.swap": ["954", "819", "4.66", "10.50", "42", "5.6"],
    "sweet.real": ["2903", "5.05", "13.8", "1.0", "2.4", "0.3", "0.4", "4.3"],
    "play.steel_permille_hint": ["0.65", "1.0", "2.4", "0.3", "0.4"],
    "sweet.wheels": ["0.65"],
    "model.force_numbers": ["177", "75", "2334", "2044", "203", "17"],
    "model.energy_numbers": ["140", "12", "39", "3.3", "52"],
    "model.slope_numbers": ["1.2", "14.3"],
    "model.person": ["310", "55", "2.1", "26", "252"],
    "model.freight": ["0.22", "1.64"],
    "computed.sources": ["2350", "0.65", "43", "7.5"],
}


@pytest.mark.parametrize("code", CODES)
def test_the_prose_states_these_figures(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["rollingtyre"]
    for where, stated in FIGURES.items():
        part, key = where.split(".")
        text = words[part][key].replace(",", ".")
        for figure in stated:
            assert re.search(rf"(?<![\d.]){re.escape(figure)}(?!\d|\.\d)", text) or (
                code in ("hu", "zh") and figure == "12"
            ), f"{code} {where}: {figure}"
    assert f"{FREIGHT['tonnes']:.0f} {FREIGHT['metres'] / 1000:.2f}" == "2903 5.05"
