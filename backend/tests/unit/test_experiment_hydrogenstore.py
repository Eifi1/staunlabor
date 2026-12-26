"""The detour over hydrogen: the page's figures, the bookkeeping of the energy, the money, the sliders' ends, the refusals, the checks."""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hydrogen_storage as engine

START = engine.Setup()
LULL = replace(START, hours=336.0, fills=2.0)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/hydrogenstore"
COMMA = ("es", "fr", "it", "hu")


def _words(code: str) -> dict:
    """The page's words with plain spaces and decimal points, whatever the language writes."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    if code in COMMA:
        text = re.sub(r"(?<=\d),(?=\d)", ".", text)
    return json.loads(text)["experiments"]


#: The report's own cost of a delivered kilowatt-hour, ct (PNNL-33283, figure 6.3, 100 MW, 2021, read by eye): hydrogen at 10 h, then
#: the lake and hydrogen at 100 h.
REPORT_10_H_CT = 35
REPORT_100_H_CT = (30, 38)
#: Kilowatt-hours a kilogram: squeezed at filling stations, liquefied (U.S. Department of Energy, Hydrogen Program Record 9013).
SQUEEZED_KWH_KG = ("1.7", "6.4")
LIQUEFIED_KWH_KG = ("10", "13")
#: Hydrogen's heating values, kWh/kg. The Royal Society's 74 and 55 % are on the lower one, the page's shares on the higher.
HIGHER, LOWER = 39.4, 33.3


def test_of_three_kilowatt_hours_barely_one_comes_back():
    way = engine.way(START)
    assert engine.PUT_IN_KWH == 3 and f"{way.back:.2f}" == "0.93" and f"{engine.round_trip(START):.0%}" == "31%"
    assert f"{way.hydrogen:.2f}" == "1.91" and f"{1000 * way.hydrogen_kg:.0f}" == "49"
    assert [f"{part:.2f}" for part in (way.splitting, way.squeezing, way.cell)] == ["0.73", "0.24", "0.94"]
    assert f"{way.rectifier + way.inverter:.2f}" == "0.16"
    assert f"{3 * engine.BATTERY_ROUND_TRIP:.2f}" == "2.48" and f"{3 * engine.LAKE_ROUND_TRIP:.2f}" == "2.40"


def test_no_single_step_is_to_blame():
    # Nothing squeezed; liquefied at 12 kWh/kg; everything at the sliders' best.
    assert f"{engine.round_trip(replace(START, squeeze_kwh_kg=0.0)):.0%}" == "34%"
    assert f"{engine.round_trip(replace(START, squeeze_kwh_kg=12.0)):.0%}" == "28%"
    best = replace(START, electrolyser=0.9, squeeze_kwh_kg=0.0, cell=0.7, electronics=1.0)
    assert f"{engine.round_trip(best):.0%}" == "63%"


def test_every_night_the_lake_is_cheapest():
    battery, lake, hydrogen = engine.compare(START)
    assert [f"{store.delivered_ct:.0f}" for store in (battery, lake, hydrogen)] == ["12", "10", "23"]
    # Of that, the electricity bought: 9.7 against 3.8 ct.
    assert f"{3 / hydrogen.round_trip:.1f}" == "9.7" and f"{3 / 0.8:.2f}" == "3.75"
    # Filling takes hydrogen's store three times as long as emptying it, so a year has not enough hours.
    assert (battery.fills, lake.fills, round(hydrogen.fills)) == (365, 365, 208)
    assert f"{1 / hydrogen.round_trip:.1f}" == "3.2"
    # The assessment has 35 ct for hydrogen, with all that the model leaves out.
    assert hydrogen.delivered_ct < REPORT_10_H_CT


def test_two_weeks_without_wind_turn_the_order_round():
    battery, lake, hydrogen = engine.compare(LULL)
    assert [f"{store.build_usd:.0f}" for store in (battery, lake, hydrogen)] == ["113313", "23168", "4809"]
    assert f"{hydrogen.delivered_ct:.0f}" == "75"
    assert f"{lake.delivered_ct / 100:.2f}" == "3.17" and f"{battery.delivered_ct / 100:.2f}" == "15.36"
    assert LULL.hours == 14 * 24


def test_hydrogen_costs_much_to_turn_and_little_to_keep():
    totals = (engine.BATTERY_TOTALS, engine.LAKE_TOTALS, engine.HYDROGEN_TOTALS)
    turn = [engine.build_usd(two, 0) for two in totals]
    keep = [engine.build_usd(two, 1) - engine.build_usd(two, 0) for two in totals]
    assert [f"{usd:.0f}" for usd in turn] == ["193", "2000", "2897"]
    assert [f"{usd:.0f}" for usd in keep] == ["337", "63", "6"]
    for two in totals:
        for hours, usd_kwh in two:
            assert engine.build_usd(two, hours) == pytest.approx(hours * usd_kwh)


def test_the_line_meets_the_price_between_and_the_payments_the_share_stated():
    assert f"{engine.build_usd(engine.LAKE_TOTALS, 24) / 24 / 143 - 1:.0%}" == "2%"
    assert f"{100 * engine.annuity():.1f}" == "9.1" and engine.PAID_OFF_YEARS == 20 and engine.INTEREST == 0.0652
    assert f"{engine.BATTERY_ROUND_TRIP:.0%}" == "83%"


def test_it_pays_from_sixteen_hours_if_used_seldom_and_from_days_if_always_at_work():
    rare, always = engine.pays_from_h(LULL), engine.pays_from_h(START)
    assert rare is not None and always is not None
    assert f"{rare:.0f}" == "16" and f"{always:.0f}" == "114" and 4.5 < always / 24 < 5
    for setup, hours in ((LULL, rare), (START, always)):
        below, above = (engine.compare(replace(setup, hours=hours * part)) for part in (0.99, 1.01))
        assert below[2].delivered_ct > min(below[0].delivered_ct, below[1].delivered_ct)
        assert above[2].delivered_ct < min(above[0].delivered_ct, above[1].delivered_ct)
    # At a hundred hours without a rest the assessment has the lake ahead too, and by more: its hydrogen pays later still.
    _, lake, hydrogen = engine.compare(replace(START, hours=100.0))
    assert 0 < hydrogen.delivered_ct - lake.delivered_ct < REPORT_100_H_CT[1] - REPORT_100_H_CT[0]


def test_the_royal_societys_shares_compare_only_as_a_product():
    electrolyser, cell = 0.74 * HIGHER / LOWER, 0.55 * LOWER / HIGHER
    # On the page's heating value its electrolyser is the better one and its fuel cell the worse.
    assert electrolyser > START.electrolyser and cell < START.cell
    assert f"{100 * electrolyser * cell:.1f}" == f"{100 * 0.74 * 0.55:.1f}" == "40.7"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_the_sources_figures_in_every_language(code: str):
    words = _words(code)
    page = words["hydrogenstore"]
    hint = re.findall(r"\d+(?:\.\d+)?", page["play"]["squeeze_kwh_kg_hint"])
    # Chinese names the 200 bar before the 5 kWh.
    assert sorted(hint[:2]) == ["200", "5"] and hint[2:] == [*SQUEEZED_KWH_KG, *LIQUEFIED_KWH_KG]
    assert str(REPORT_10_H_CT) in page["computed"]["report"]
    when = re.findall(r"\d+", page["sweet"]["when"])
    assert when == ["16", "114", "100", *map(str, REPORT_100_H_CT)]
    assert "40.7" in words["checks"]["cases"]["hydrogenstore"]["royal"]["why"]


def test_a_bad_way_and_dear_electricity_never_pay():
    assert engine.pays_from_h(engine.Setup(0.5, 14.0, 0.3, 0.9, 10.0, 365.0, 20.0)) is None


ENDS = list(product(engine.ELECTROLYSER, engine.SQUEEZE_KWH_KG, engine.CELL, engine.ELECTRONICS))


@pytest.mark.parametrize(("electrolyser", "squeeze", "cell", "electronics"), ENDS)
def test_nothing_gets_lost_in_the_bookkeeping_at_the_sliders_ends(electrolyser, squeeze, cell, electronics):
    setup = replace(START, electrolyser=electrolyser, squeeze_kwh_kg=squeeze, cell=cell, electronics=electronics)
    way = engine.way(setup)
    lost = way.rectifier + way.splitting + way.squeezing + way.cell + way.inverter
    assert lost + way.back == pytest.approx(3) and 0 < way.back < 3 * engine.LAKE_ROUND_TRIP
    formula = electronics**2 * 39.4 * cell / (39.4 / electrolyser + squeeze)
    assert engine.round_trip(setup) == pytest.approx(formula, rel=1e-12)


@pytest.mark.parametrize("hours", engine.HOURS)
@pytest.mark.parametrize("fills", engine.FILLS)
@pytest.mark.parametrize("price_ct", engine.PRICE_CT)
def test_the_costs_stay_on_the_chart_and_the_year_has_time(hours, fills, price_ct):
    for store in engine.compare(replace(START, hours=hours, fills=fills, price_ct=price_ct)):
        assert 5 < store.delivered_ct < 50_000
        assert store.fills * hours * (1 + 1 / store.round_trip) <= engine.YEAR_H * (1 + 1e-12)


@pytest.mark.parametrize(
    "part",
    [
        {"electrolyser": 0.49},
        {"squeeze_kwh_kg": -0.1},
        {"cell": 0.71},
        {"electronics": 1.01},
        {"hours": 0.5},
        {"hours": math.nan},
        {"fills": 366.0},
        {"price_ct": 21.0},
    ],
)
def test_a_setup_out_of_bounds_is_refused(part: dict[str, float]):
    with pytest.raises(ValueError):
        engine.Setup(**part)


def test_the_check_cases_hold():
    held = results("hydrogenstore")
    assert [r.key for r in held] == ["trip", "fuel", "royal", "lake", "annuity", "pays"]
    assert [r.derived for r in held] == [False, False, False, False, True, True]
    assert all(r.deviation <= r.tolerance for r in held)
    assert [f"{r.expected:.3g}" for r in held] == ["31", "0.052", "40.7", "143", "9.09", "16"]
    assert [f"{r.measured:.3g}" for r in held][:4] == ["31", "0.0521", "40.7", "146"]
