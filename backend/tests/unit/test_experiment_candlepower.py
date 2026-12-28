"""A person on a light bulb's power: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import candlepower as checks
from staunlabor.domain.experiments import human_power as engine

PAGE = engine.Setup()
WOMAN = replace(PAGE, sex="female", mass_kg=60.0)
#: Read in the sources, used in the text only: the equation's standard error for men from 30 to 60, MJ a day (the report's table 5.2); the
#: skin of an average person, m² (Wikipedia, "Metabolic equivalent of task"); a seated man's 100 W at 22 °C, felt and in vapour (The
#: Engineering ToolBox); the muscles' share for work over many minutes, percent (Wikipedia, "Human power"), and the light of a bulb's
#: power, percent at most (Wikipedia, "Incandescent light bulb").
ERROR_MJ, SKIN_M2, FELT_W, VAPOUR_W, MUSCLES, LIGHT = 0.7, 1.8, 72, 28, 25, 5


def _text(key: str) -> str:
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/candlepower/de-CH.json"
    found = json.loads(path.read_text(encoding="utf-8"))["experiments"]
    for part in key.split("."):
        found = found[part]
    return found.replace("\u00a0", " ")


def _at(what: str, setup: engine.Setup = PAGE) -> engine.CandlepowerFigures:
    block = next(b for b in engine.blocks(setup) if b.what == what)
    shown = engine.figures(replace(setup, hour=(block.from_h + block.to_h) / 2))
    assert shown.now == what
    return shown


def test_sitting_still_takes_about_as_much_as_an_old_bulb():
    him, her = engine.figures(PAGE), engine.figures(WOMAN)
    assert (PAGE.sex, PAGE.age_from, PAGE.mass_kg, him.now) == ("male", 30, 70.0, "still")
    assert f"{him.now_w:.0f} {her.now_w:.0f} {him.rest_w:.0f} {her.rest_w:.0f}" == "97 77 81 65"
    answer = _text("candlepower.sweet.answer")
    for figure in ("70 kg", "97 W", "60 kg", "77 W", "81 W", "515 W", "133 W"):
        assert figure in answer
    rest = _text("candlepower.model.rest")
    assert "81 W" in rest and "65 W" in rest
    summary = json.loads(
        (Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/de-CH.json").read_text(encoding="utf-8")
    )["experiments"]["exhibits"]["candlepower"]["summary"]
    assert "rund 100\u00a0W" in summary and "etwa fünf" in summary
    # The card names the man it holds for: of the same mass, a woman or an older man needs clearly less.
    assert "Mann von 40 Jahren und 70\u00a0kg" in summary and PAGE.age_from <= 40 < 60
    others = (replace(PAGE, sex="female"), replace(PAGE, age_from=60))
    assert [round(engine.figures(other).now_w) for other in others] == [82, 82]


def test_jogging_takes_a_good_five_bulbs():
    assert f"{_at('run').now_w:.0f}" == "515"
    assert 5 < _at("run").bulbs < 5.2
    assert _at("sleep").now_w == engine.figures(PAGE).rest_w
    # The ratios as the text gives them.
    activity = _text("candlepower.model.activity")
    ratios = engine.RATIO["male"]
    for what in ("still", "desk", "house", "walk", "run"):
        assert str(ratios[what]) in activity
        assert _at(what).now_w == pytest.approx(ratios[what] * _at("sleep").now_w, rel=1e-12)
    assert str(engine.RATIO["female"]["run"]) in activity


def test_the_whole_day_as_energy_as_food_and_as_a_mean():
    f = engine.figures(PAGE)
    assert (PAGE.house_h, PAGE.walk_h, PAGE.run_h) == (3.0, 1.0, 0.5)
    assert f"{f.day_mj:.1f} {f.day_kcal:.0f} {f.bread_g:.0f} {f.mean_w:.0f}" == "11.5 2753 1038 133"
    said = _text("candlepower.computed.day")
    for figure in ("11.5 MJ", "2753 Kilokalorien", "1038 g", "1110 kJ in 100 g"):
        assert figure in said
    assert f"{engine.BREAD_KJ_G * 100:.0f}" == "1110"
    # The day by minutes, each asked for apart.
    minutes = [engine.figures(replace(PAGE, hour=(k + 0.5) / 60)).now_w for k in range(24 * 60)]
    assert math.fsum(minutes) / len(minutes) == pytest.approx(f.mean_w, rel=1e-9)
    # Its multiple of the rate at rest lies where the report has the most of its people, 1.55 to 1.65.
    assert 1.55 < f.mean_w / f.rest_w < 1.65


def test_the_energy_since_midnight_grows_to_the_day_s():
    f = engine.figures(PAGE)
    assert engine.figures(replace(PAGE, hour=0.0)).so_far_mj == 0
    assert engine.figures(replace(PAGE, hour=7.0)).so_far_mj == pytest.approx(7 * 3600 * f.rest_w / 1e6)
    assert engine.figures(replace(PAGE, hour=24.0)).so_far_mj == pytest.approx(f.day_mj, rel=1e-12)
    assert engine.figures(replace(PAGE, hour=24.0)).now == "sleep"


def test_the_day_has_no_gap_and_leaves_out_what_takes_no_time():
    for setup in (
        PAGE,
        WOMAN,
        replace(PAGE, house_h=0.0, walk_h=0.0, run_h=0.0),
        engine.Setup(house_h=7, walk_h=4, run_h=3),
    ):
        day = engine.blocks(setup)
        assert day[0].from_h == 0 and day[-1].to_h == 24
        assert all(a.to_h == b.from_h for a, b in pairwise(day))
        assert all(b.to_h > b.from_h for b in day)
        hours = {what: sum(b.to_h - b.from_h for b in day if b.what == what) for what in engine.RATIO["male"]}
        assert hours["sleep"] == 8 and hours["still"] == 2
        assert (hours["house"], hours["walk"], hours["run"]) == pytest.approx(
            (setup.house_h, setup.walk_h, setup.run_h)
        )
    # With everything at its most, nothing is left for the desk, and the bulbs drawn (eight) are enough for the strongest.
    assert hours["desk"] == 0
    assert _at("run", replace(PAGE, mass_kg=120.0, age_from=18)).now_w == pytest.approx(767.3, abs=0.05)


def test_a_hall_of_two_hundred_is_almost_ten_fan_heaters():
    f = engine.figures(PAGE)
    assert PAGE.people == 200 and engine.HEATER_W == 2000
    assert f"{f.hall_kw:.1f} {f.heaters:.1f}" == "19.5 9.7"
    said = _text("candlepower.computed.hall")
    assert "200 Menschen" in said and "19.5 kW" in said and "fast zehn Heizlüfter zu 2 kW" in said
    # Whatever the person above is doing, the hall sits still.
    assert engine.figures(replace(PAGE, hour=3.0)).hall_kw == f.hall_kw


def test_what_the_text_takes_from_the_sources_and_works_out():
    assert f"{ERROR_MJ * 1e6 / 86_400:.0f} W" == "8 W" and "um 8 W" in _text("candlepower.model.spread")
    heat = _text("candlepower.model.heat")
    assert f"weniger als {LIGHT} %" in heat and f"rund {MUSCLES} %" in heat
    air = _text("candlepower.computed.air")
    assert FELT_W + VAPOUR_W == 100 and all(w in air for w in ("100 W", "22 °C", f"{FELT_W} W", f"{VAPOUR_W} W"))
    label = _text("candlepower.sweet.label")
    assert f"{2000 * 4184 / 86_400:.0f}" == "97" and "2000 Kilokalorien" in label and "97 W" in label
    skin = _text("candlepower.sweet.skin")
    on_skin = engine.figures(PAGE).now_w / SKIN_M2
    ball = 100 / (math.pi * 0.06**2)
    assert f"{on_skin:.0f}" == "54" and "54 W" in skin and "1.8 m²" in skin and "6 cm" in skin
    assert ball / on_skin == pytest.approx(160, rel=0.03) and "rund 160-mal" in skin


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
        assert "step" in _text_case(case.key) or not case.derived
    spelt = {"women": "5.408", "men": "7.306", "eighty": "81.2", "seated": "97.4"}
    for case in checks.CASES[:4]:
        digits = len(spelt[case.key].split(".")[1])
        assert f"{case.measured():.{digits}f}" == spelt[case.key] and spelt[case.key] in _text_case(case.key)["why"]
    total = 8 + 2 * 1.2 + 9.5 * 1.5 + 3 * 2.8 + 3.2 + 0.5 * 6.34
    assert f"{total:.2f} {total / 24:.4f} {7.013e6 / 86_400:.2f}" == "39.42 1.6425 81.17"
    assert "39.42" in _text_case("day")["step"] and "1.6425" in _text_case("day")["step"]
    assert f"{checks.CASES[4].measured():.1f}" == "133.3" and "133.3 W" in _text("checks.cases.candlepower.day.title")
    assert f"{0.048 * 70 + 3.653:.3f}" == "7.013"
    assert f"{1000 * checks.CASES[5].measured():.0f}" == "19481" and "19 481 W" in _text(
        "checks.cases.candlepower.hall.step"
    )


def _text_case(key: str) -> dict[str, str]:
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/candlepower/de-CH.json"
    return json.loads(path.read_text(encoding="utf-8"))["experiments"]["checks"]["cases"]["candlepower"][key]


@pytest.mark.parametrize(
    "wrong",
    [
        {"sex": "other"},
        {"age_from": 17},
        {"mass_kg": 39.0},
        {"mass_kg": math.nan},
        {"hour": 24.5},
        {"house_h": 7.5},
        {"walk_h": -1.0},
        {"run_h": 3.5},
        {"people": 0},
        {"people": 1.5},
    ],
)
def test_what_is_no_such_person_or_day_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
