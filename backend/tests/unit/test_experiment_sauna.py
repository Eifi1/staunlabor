"""Ninety degrees, and no burn: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: the first ten seconds in air, water, under wood and under steel; the nine minutes; the
ladle at the fourth minute and what it does to the dew point and the flow of heat; Leppäluoto's heat load; what Blagden and Banks could bear in
1775; the sizes of the steps; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import sauna_course as course
from staunlabor.domain.experiments import sauna_figures as figures
from staunlabor.domain.experiments.contact import SKIN, STEEL, WOOD, effusivity
from staunlabor.domain.experiments.sauna_air import (
    AIR_C,
    HARM_C,
    HUMIDITY_PCT,
    LADLES,
    POUR_S,
    START_C,
    STEPS,
    WATER_C,
    Flow,
    SaunaFigures,
    Setup,
    _still_w_m2k,
    _stream_w_m2k,
    _time_s,
    air_flow,
    dew_c,
    vapour_kpa,
)

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/sauna"
#: Leppäluoto 1988, abstract: a sauna's heat load, and what sweat takes away, W/m².
LOAD_W_M2, SWEAT_LOSS_W_M2 = (300, 600), 200
#: Laatikainen-Raussi and others 2026: the mean at sitting height, °C, and higher up, °C, at so many metres.
SITTING_C, UPPER_C, UPPER_M = 50.8, 69.0, 1.73
#: Zech and others 2015, abstract: the vapour's share of what drips off, %, reckoned in two ways, in the first and the second experiment.
DRIPS_PCT = ((52, 54), (30, 33))
#: Milner 2024: how long 44 °C takes to harm the skin, hours.
HARM_HOURS = 6
#: "half", "a third" and "six hours" as the seven texts have them.
SAID = {
    "de-CH": ("Hälfte", "Drittel", "sechs Stunden"),
    "en": ("half", "third", "six hours"),
    "es": ("mitad", "tercio", "seis horas"),
    "fr": ("moitié", "tiers", "six heures"),
    "it": ("metà", "terzo", "sei ore"),
    "hu": ("fele", "harmada", "hat óra"),
    "zh": ("一半", "三分之一", "六小时"),
}


@pytest.mark.parametrize("code", SAID)
def test_the_texts_state_what_others_measured(code: str):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["sauna"]

    def has(sentence: str, *numbers: float | str) -> None:
        for number in numbers:
            shown = str(number).replace(".", ",") if code in ("es", "fr", "it", "hu") else str(number)
            assert shown in sentence, (shown, sentence)

    half, third, hours = SAID[code]
    has(words["model"]["bench"], SITTING_C, UPPER_C, UPPER_M, 2026)
    has(words["computed"]["measured"], *LOAD_W_M2, SWEAT_LOSS_W_M2, 503, 406)
    assert half in words["sweet"]["drops"] and third in words["sweet"]["drops"]
    assert [round(sum(pair) / 200, 1) for pair in DRIPS_PCT] == [0.5, 0.3]
    assert HARM_HOURS == 6 and hours in words["play"]["chart_caption"]


def at(**values: float) -> SaunaFigures:
    s = Setup(**values)  # type: ignore[arg-type]
    return figures(s, course(s))


def total(flow: Flow) -> float:
    return flow.air + flow.walls + flow.water


def test_in_ten_seconds_water_of_sixty_degrees_gives_ten_times_the_heat_of_air_of_ninety():
    ten = at(seconds=10.0)
    air, water, wood, steel = ten.skin_c
    assert (round(air, 1), round(water, 1), round(wood, 1), round(steel, 1)) == (37.3, 53.8, 51.7, 83.6)
    assert ten.heat_kj[0] == pytest.approx(6.4, abs=0.05)
    assert ten.heat_kj[1] == pytest.approx(63.0, abs=0.5)
    assert ten.heat_kj[1] / ten.heat_kj[0] == pytest.approx(10, abs=0.3)
    assert (round(ten.flow.air), round(ten.flow.walls), round(ten.flow.water)) == (236, 320, 61)


def test_the_first_touch_of_water_brings_the_skin_a_little_over_fifty_degrees():
    assert 50 < at(seconds=0.05).skin_c[1] < 51.5
    # From the second second on, the stream brings more than still water would.
    step = next(k for k in range(1, STEPS) if _stream_w_m2k(8.0) > _still_w_m2k(k))
    assert 1 < _time_s(step) < 2.5


def test_after_nine_minutes_the_air_has_brought_the_skin_to_the_mark_and_real_skin_stays_cooler():
    end = at(seconds=540.0)
    assert end.skin_c[0] == pytest.approx(44.7, abs=0.05)
    assert end.skin_c[0] > 41  # Leppäluoto's 40 to 41 °C: the model has no blood.
    assert end.depth_mm == pytest.approx(19, abs=0.5)
    assert end.harm_s is not None
    assert end.harm_s / 60 == pytest.approx(6.6, abs=0.05)
    assert at(humidity_pct=2.0).harm_s is None
    # Net of what the sweat takes away; the load itself is the check's, 503 W/m².
    assert end.heat_kj[0] / 0.54 == pytest.approx(406, abs=1)


def test_water_settles_on_the_skin_until_it_is_warmer_than_the_dew_point_and_then_sweat_cools():
    start = at()
    assert start.skin_c == (START_C,) * 4
    assert start.dew_c == pytest.approx(39.5, abs=0.05)
    assert start.flow.water > 0
    minute = at(seconds=60.0)
    assert minute.skin_c[0] > minute.dew_c
    assert minute.flow.water < 0
    assert at(humidity_pct=2.0, seconds=540.0).flow.water == -200


def test_a_ladle_raises_the_dew_point_above_the_skin_and_brings_sixty_per_cent_more_heat():
    s = Setup(ladles=1, seconds=POUR_S)
    skin = figures(s, course(s)).skin_c[0]
    assert skin == pytest.approx(42.8, abs=0.05)
    dry, wet = vapour_kpa(s, 0.0), vapour_kpa(s, POUR_S)
    assert wet - dry == pytest.approx(3.4, abs=0.06)
    assert (round(dew_c(dry), 1), round(dew_c(wet), 1)) == (39.5, 46.8)
    before, after = air_flow(90, dry, skin), air_flow(90, wet, skin)
    assert (round(before.water), round(after.water)) == (-99, 140)
    assert (before.air, before.walls) == (after.air, after.walls)
    assert total(after) / total(before) == pytest.approx(1.6, abs=0.01)


def test_more_ladles_and_damper_air_heat_the_skin_sooner():
    ends = [at(ladles=n, seconds=540.0).skin_c[0] for n in range(4)]
    assert ends == sorted(ends)
    reach = [at(humidity_pct=h).harm_s for h in (10.0, 20.0, 30.0)]
    assert reach == sorted(reach, reverse=True)  # type: ignore[type-var]


def test_a_mild_room_cools_the_skin_since_sweat_takes_more_than_the_air_brings():
    mild = at(air_c=40.0, humidity_pct=2.0, seconds=60.0)
    assert mild.skin_c[0] < START_C
    assert total(mild.flow) < 0


def test_blagdens_hottest_water_and_quicksilver_warm_the_skin_alike():
    water = at(water_c=50.6, seconds=1.0).skin_c[1]
    assert water == pytest.approx(44.6, abs=0.05)
    mercury = math.sqrt(8.30 * 13_546 * 139.5)
    assert mercury == pytest.approx(3960, abs=1)
    assert (1000 * 35 + mercury * 47.22) / (1000 + mercury) == pytest.approx(44.8, abs=0.05)
    assert (round((123 - 32) / 1.8, 1), round((117 - 32) / 1.8, 1)) == (50.6, 47.2)
    assert round((211 - 32) / 1.8) == 99


def test_the_steps_and_the_effusivities_are_those_the_page_names():
    assert STEPS == 120
    assert _time_s(1) == pytest.approx(0.04, abs=0.003)
    assert _time_s(STEPS) - _time_s(STEPS - 1) == pytest.approx(9, abs=0.1)
    assert _time_s(80) == pytest.approx(POUR_S)
    assert (round(effusivity(SKIN)), round(effusivity(WOOD)), round(effusivity(STEEL), -1)) == (1000, 437, 7630)


@pytest.mark.parametrize("corner", list(itertools.product(AIR_C, HUMIDITY_PCT, LADLES, WATER_C)))
def test_at_every_corner_the_skin_stays_below_what_heats_it(corner):
    air, humidity, ladles, water = corner
    s = Setup(air, humidity, ladles, water, 540.0)
    run = course(s)
    assert max(run.air_c) < air
    assert max(run.water_c) < water
    # The first steps overshoot by an eighth of a kelvin at most.
    assert all(b > a - 0.13 for a, b in itertools.pairwise(run.water_c))
    shown = figures(s, run)
    assert (shown.harm_s is None) == (max(run.air_c) < HARM_C)


@pytest.mark.parametrize(
    "wrong",
    [
        {"air_c": 101.0},
        {"humidity_pct": 1.0},
        {"ladles": 4},
        {"ladles": 1.5},
        {"water_c": math.nan},
        {"seconds": 541.0},
    ],
)
def test_it_refuses_what_the_sliders_cannot_set(wrong):
    with pytest.raises(ValueError, match=r"must be|whole number"):
        Setup(**wrong)


def test_the_check_cases_hold():
    held = {r.key: r for r in results("sauna")}
    assert set(held) == {"load", "dew", "steel", "ladle", "course", "bearable"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    # Leppäluoto's load, the sweat's loss not taken off.
    assert held["load"].measured == pytest.approx(503, abs=0.5)
    assert LOAD_W_M2[0] < held["load"].measured < LOAD_W_M2[1]
    assert held["load"].expected == sum(LOAD_W_M2) / 2
    # The titles' and steps' figures.
    assert f"{held['dew'].expected:.2f} {held['steel'].expected:.1f} {held['ladle'].expected:.2f}" == "39.05 83.6 10.37"
    assert f"{held['course'].expected:.0f} {held['bearable'].expected:.1f}" == "47 44.8"
