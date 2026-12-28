"""Grey below, sun above: the engine against the numbers its page states and against the sources they come from.

Every figure in the page's sentences is asserted here: the first October night's temperatures, lid and fog and the hour it is gone; December's
fog that grows; the plain beside the valley; what a fog a little less white does; the assumed values; the measured ones the page quotes;
the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
import re
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.lapse_rate import C_PD, STANDARD_LAPSE_K_M
from staunlabor.domain.experiments.temperature_inversion import (
    AIR_KG_M3,
    ALBEDO,
    EVENING_C,
    FLOOR_SHARE,
    GAP_K,
    GROUND_ALBEDO,
    HUT_M,
    LACKS_K_M,
    LOSS_W_M2,
    MONTHS,
    POTENTIAL_K_M,
    RIM_M,
    RISES_K_M,
    Setup,
    air,
    course,
    depth_m,
    dew_c,
    figures,
    fog_m,
    heat_at,
    heat_j_m2,
    risen,
    sky,
    temperature_c,
)

pytestmark = pytest.mark.unit

OCTOBER = Setup()
DECEMBER = Setup(month=12)

#: What the page quotes and does not reckon with: MeteoSwiss, "Nebelobergrenze" (a high over the Alps: "bei 800 bis 900 m ü. M.") and its blog
#: of 28 December 2025 ("-6°C gemessen. Wenige hundert Meter höher betrug die Temperatur … +8°C").
METEOSWISS_TOP_M = (800, 900)
PAYERNE_C = (-6, 8)
#: Stull, "Practical Meteorology", chapter 6: "For optically-thick well-mixed fogs, albedoes can be A = 0.6 to 0.9".
STULL_THICK_FOG = (0.6, 0.9)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/valleyfog"


def test_after_the_first_october_night_it_is_five_degrees_warmer_at_the_hut_than_in_the_village():
    f = figures(OCTOBER)
    dawn = f.dawn
    assert (round(dawn.floor_c, 1), round(dawn.lid_c, 1), round(dawn.hut_c, 1)) == (1.1, 7.3, 6.1)
    assert (round(dawn.depth_m), round(dawn.fog_m)) == (410, 288)
    assert (round(f.night_h, 1), round(f.fog_from_h, 1), round(f.fog_until_h, 1)) == (13.5, 1.8, 18.2)
    assert round(f.fog_until_h - f.night_h, 1) == 4.7


def test_in_the_evening_it_is_colder_above_than_below():
    assert (temperature_c(0, 0), HUT_M) == (EVENING_C, 600)
    assert temperature_c(0, HUT_M) < temperature_c(0, 0)
    assert round(100 * STANDARD_LAPSE_K_M, 2) == 0.65
    assert round(100 * RISES_K_M, 1) == 1.5
    assert temperature_c(400, 300) - temperature_c(400, 200) == pytest.approx(100 * RISES_K_M)
    assert round(LACKS_K_M, 4) == 0.0217


def test_the_pool_is_heavier_than_the_air_above_so_that_nothing_mixes():
    # Brought to one height, the air is the warmer the higher it lay: potential temperature rises all the way.
    potential = [temperature_c(410, z) + 9.80665 / C_PD * z for z in range(0, 1001, 10)]
    assert potential == sorted(potential)
    assert 0.020 <= POTENTIAL_K_M <= 0.035


def test_decembers_sun_brings_less_through_the_fog_than_the_ground_loses_and_the_fog_grows():
    f = figures(DECEMBER)
    through = (1 - DECEMBER.albedo) * f.sun_mj_m2
    assert (round(through, 1), round(f.loss_mj_m2, 1), round(LOSS_W_M2)) == (1.8, 2.1, 24)
    assert (1 - OCTOBER.albedo) * figures(OCTOBER).sun_mj_m2 > f.loss_mj_m2
    lacks = course(DECEMBER)
    dawns = [air(DECEMBER, heat_at(lacks, 24 * day + f.night_h)).fog_m for day in range(3)]
    assert [round(top) for top in dawns] == [320, 366, 408]
    assert f.fog_until_h is None
    assert min(air(DECEMBER, heat).fog_m for heat in lacks[20:]) > 0


def test_a_fog_that_throws_back_70_percent_is_gone_on_decembers_first_afternoon():
    f = figures(Setup(month=12, albedo=0.7))
    assert f.fog_until_h == pytest.approx(21.7)
    noon = f.night_h + f.day_h / 2
    assert noon < f.fog_until_h < 24


def test_the_same_night_leaves_a_plain_at_3_9_degrees():
    f = figures(OCTOBER)
    assert round(f.plain.floor_c, 1) == 3.9
    assert f.plain.heat_mj_m2 == f.dawn.heat_mj_m2
    assert figures(Setup(floor_share=1.0)).plain == figures(Setup(floor_share=1.0)).dawn


def test_a_day_with_fog_follows_stulls_balance():
    f = figures(DECEMBER)
    lacks = course(DECEMBER)
    sun = f.sun_mj_m2 * 1e6
    start = 18.0
    for hours in (20.0, 23.0, 24.0):
        way = [(1 - math.cos(math.pi * (h - f.night_h) / f.day_h)) / 2 for h in (start, hours)]
        gained = 0.25 * sun * (way[1] - way[0])
        lost = LOSS_W_M2 * 3600 * (hours - start)
        assert heat_at(lacks, hours) - heat_at(lacks, start) == pytest.approx(lost - gained, rel=1e-6)
    assert risen(f.night_h, f.day_h) == 0
    assert risen(24, f.day_h) == pytest.approx(1)


def test_the_fog_ends_where_the_air_is_at_its_dew_point():
    top = fog_m(OCTOBER, 410)
    assert temperature_c(410, top) == pytest.approx(dew_c(OCTOBER, top))
    assert temperature_c(410, top / 2) < dew_c(OCTOBER, top / 2)
    # Damp air would be fog up to where it is as warm as in the evening; the page stops it at the lid.
    assert fog_m(Setup(gap_k=1), 400) == 400
    assert fog_m(OCTOBER, 100) == 0


def test_the_heat_and_the_depth_turn_each_other_round_and_a_dry_pool_is_the_formulas():
    for depth in (30, 200, 410, 800):
        assert depth_m(OCTOBER, heat_j_m2(OCTOBER, depth)) == pytest.approx(depth)
    assert depth_m(OCTOBER, 0) == 0
    f, h = 0.3, 150
    formula = AIR_KG_M3 * C_PD * LACKS_K_M * (f * h**2 / 2 + (1 - f) * h**3 / (6 * RIM_M))
    assert heat_j_m2(OCTOBER, h) == pytest.approx(formula)
    # Fog costs the night heat: 410 m of it lack more than the cooling alone.
    assert heat_j_m2(OCTOBER, 410) > 1.2 * heat_j_m2(Setup(gap_k=10), 410)
    # So nearly dry air gets colder in the same night.
    assert round(figures(Setup(gap_k=10)).dawn.floor_c, 1) == -0.1


def test_no_setting_fills_the_valley_to_its_rims():
    for month, gap, albedo, floor in itertools.product(MONTHS, GAP_K, ALBEDO, FLOOR_SHARE):
        setup = Setup(month, gap, albedo, floor)
        most = air(setup, max(course(setup)))
        assert most.depth_m < 830
        assert most.fog_m < 640
        # The chart of temperatures begins at -10 °C.
        assert most.floor_c > -8


def test_every_sentence_of_the_page_has_a_setting():
    dry = figures(Setup(month=12, gap_k=10, floor_share=1.0))
    assert dry.fog_from_h is None
    assert dry.fog_until_h is None
    low = Setup(month=12, gap_k=1, albedo=0.9, floor_share=0.2)
    assert air(low, max(course(low))).fog_m > HUT_M
    assert course(OCTOBER)[0] == course(OCTOBER)[220] == 0
    # The preview's picture: an hour and a half after sunrise.
    assert air(OCTOBER, heat_at(course(OCTOBER), 15.0)).fog_m == pytest.approx(280, abs=10)


def test_the_sun_is_faos_and_the_ground_keeps_what_the_page_says():
    assert GROUND_ALBEDO == 0.23
    f = figures(OCTOBER)
    above, day_h = sky(289, 47)
    assert f.sun_mj_m2 == pytest.approx(0.758 * above)
    assert f.day_h == day_h
    assert f.night_h + f.day_h == pytest.approx(24)


def test_what_the_page_quotes_from_meteoswiss():
    assert METEOSWISS_TOP_M == (800, 900)
    assert PAYERNE_C[0] < PAYERNE_C[1]


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_hint_gives_stulls_range_for_thick_fog_and_the_page_starts_inside_it(code):
    least, most = STULL_THICK_FOG
    assert least < OCTOBER.albedo < most
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["valleyfog"]
    assert re.findall(r"[0-9]+", words["play"]["albedo_hint"]) == [f"{100 * share:.0f}" for share in (least, most)]


def test_the_steps_of_the_derived_cases():
    f = figures(Setup(month=12, gap_k=10, floor_share=1.0))
    assert (round(f.night_h, 2), round(LOSS_W_M2, 2), round(f.dawn.heat_mj_m2, 3), round(f.dawn.depth_m, 1)) == (
        15.67,
        24.08,
        1.359,
        322.3,
    )
    assert round(LACKS_K_M, 5) == 0.02173
    assert (round(9.80665 / 1003.5, 5), round(RISES_K_M, 5)) == (0.00977, 0.01523)
    assert round(heat_j_m2(OCTOBER, 400) / 1e6, 3) == 1.093
    assert round(air(OCTOBER, heat_at(course(OCTOBER), 12.6)).depth_m) == 400


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"month": 7}, "September to February"),
        ({"gap_k": 0.5}, "1 to 10"),
        ({"albedo": 0.95}, "0.4 to 0.9"),
        ({"floor_share": 0.1}, "0.2 to 1"),
        ({"hours": 73}, "0 to 72"),
        ({"hours": math.nan}, "0 to 72"),
    ],
)
def test_it_refuses_what_the_page_cannot_ask(wrong, says):
    with pytest.raises(ValueError, match=says):
        Setup(**wrong)


def test_the_check_cases_hold():
    found = results("valleyfog")
    assert [r.key for r in found] == ["sunlight", "daylight", "clears", "rises", "plain", "pool"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["rises", "plain", "pool"]
