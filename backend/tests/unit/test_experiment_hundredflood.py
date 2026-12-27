"""The hundred-year flood: the engine against what its page states.

Every figure in the page's sentences is asserted here: the chances over thirty, 69 and a hundred years, the Rhine at Basel against the
table of its report, the river that rises, the reading off a few years with its band and its lean; and what the page quotes of the
Federal Office for the Environment's report and of Eychaner's study of Passau.
"""

from __future__ import annotations

import json
import math
import statistics
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hundredflood_band as band
from staunlabor.domain.experiments import hundredflood_level as level
from staunlabor.domain.experiments import hundredflood_outlook as outlook
from staunlabor.domain.experiments import hundredflood_record as record
from staunlabor.domain.experiments import hundredflood_street as street
from staunlabor.domain.experiments import return_period as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
PAGE = e.Setup()
#: The report of 7 November 2017 on the Rhine at Basel: the T-year flows from 1870 to 2015, and the 100-year flow with its 95 % range
#: from all 146 years and from the 21 years 1995 to 2015 alone, m³/s.
TABLE = {2: 2796, 10: 3829, 30: 4403, 100: 4982, 300: 5475}
LONG, SHORT = (4982, 4474, 5489), (5439, 3725, 7154)
#: Its variant with a trend, m³/s a year, with the place, width and shape it was fitted with.
TREND = 3.57
TREND_VARIANT = (2345.99, 608.44, -0.0437)
#: The first Jura water correction, which the report says still shows at Basel, was done in this year.
CORRECTED = 1891
#: Eychaner 2015, table 4: the years between floods at Passau above 297.1 m; between 100-year floods "from 37 to 192 years".
PASSAU = (37, 192)


def words() -> dict:
    text = (LOCALES / "exhibits/hundredflood/en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["hundredflood"]


def told(text: str, *figures: object) -> None:
    assert [figure for figure in figures if str(figure) not in text] == []


@pytest.mark.parametrize(("period", "years"), [(10, 1), (100, 30), (100, 100), (1000, 77)])
def test_without_a_drift_the_floods_follow_the_binomial_distribution(period: int, years: int):
    found = outlook(e.Setup(period=period, years=years))
    p = 1 / period
    assert found.never == pytest.approx((1 - p) ** years)
    assert found.once == pytest.approx(years * p * (1 - p) ** (years - 1))
    assert found.never + found.once + found.more == pytest.approx(1)
    assert found.last_period == pytest.approx(period)


def test_thirty_years_bring_a_flood_with_26_per_cent_and_not_30():
    chance = 100 * (1 - outlook(PAGE).never)
    assert round(chance) == 26
    assert round(outlook(PAGE).never, 2) == 0.74
    told(words()["sweet"]["answer"], "30% for thirty years", "26%")
    told(words()["model"]["example"], "0.74", "26 of 100")
    card = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["hundredflood"]
    told(card["summary"], "1%", "thirty years", "one house in four")


def test_a_century_brings_none_one_or_more_with_37_37_and_26_per_cent():
    found = outlook(replace(PAGE, years=100))
    assert [round(100 * chance) for chance in (found.never, found.once, found.more)] == [37, 37, 26]
    told(words()["sweet"]["century"], "37%, one with 37%, and two or more with 26%")


def test_the_even_chance_is_passed_in_the_69th_year():
    assert outlook(replace(PAGE, years=68)).never > 0.5 > outlook(replace(PAGE, years=69)).never
    assert round(100 * (1 - outlook(replace(PAGE, years=100)).never)) == 63
    told(words()["century"]["caption"], "30 years it is 26%", "69 years one half", "100 years 63%")


def test_the_river_has_the_flows_of_the_report_on_the_rhine_at_basel():
    for period, flow in TABLE.items():
        assert round(level(period)) == flow
    told(words()["model"]["river"], round(e.PLACE), round(e.SCALE), "0.0525", TABLE[100])
    # Three times as rare is a tenth larger.
    assert level(300) / level(100) == pytest.approx(1.1, abs=0.005)


def test_the_houses_are_flooded_as_often_as_the_chances_say():
    wet = [sum(1 for house in street(replace(PAGE, seed=seed)) if house) for seed in range(400)]
    assert statistics.mean(wet) == pytest.approx(26.03, abs=0.7)
    first = street(PAGE)
    assert (sum(1 for house in first if house), sum(1 for house in first if len(house) > 1)) == (26, 3)


def test_more_years_and_higher_houses_leave_the_same_weather():
    short, long = street(PAGE), street(replace(PAGE, years=100))
    assert [tuple(year for year in house if year <= 30) for house in long] == list(short)
    safer = street(replace(PAGE, period=300))
    assert all(set(few) <= set(many) for few, many in zip(safer, short, strict=True))


def test_a_river_that_rises_as_the_report_found_brings_the_flood_every_47_years():
    found = outlook(replace(PAGE, years=100, drift=TREND))
    assert round(found.last_period) == 47
    assert round(99 * TREND) == 353
    assert outlook(replace(PAGE, years=1, drift=TREND)).last_period == pytest.approx(100)
    told(words()["sweet"]["drift"], f"{TREND} m³/s", "every 47 years", CORRECTED)
    # By the numbers of the variant with the trend throughout it would be 50 years, as the check's step says.
    place, scale, shape = TREND_VARIANT
    height = place + scale / shape * (math.log(100 / 99) ** -shape - 1)
    room = 1 + shape * (height - 99 * TREND - place) / scale
    assert round(1 / (1 - math.exp(-(room ** (-1 / shape))))) == 50
    text = (LOCALES / "exhibits/hundredflood/en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    told(json.loads(text)["experiments"]["checks"]["cases"]["hundredflood"]["drift"]["step"], "50 years", "353 m³/s")


def test_a_reading_is_the_mean_and_a_little_over_three_spreads():
    found = record(PAGE)
    factor = (found.estimate - found.mean) / found.spread
    assert factor == pytest.approx(3.137, abs=0.0005)
    assert round(math.sqrt(6) / math.pi, 2) == 0.78
    assert found.mean == pytest.approx(statistics.mean(found.flows))
    assert found.spread == pytest.approx(statistics.stdev(found.flows))
    assert (round(found.mean, 1), round(found.spread, 1), round(found.estimate)) == (2743.2, 667.9, 4838)
    told(words()["model"]["reading"], "3.14 spreads")


def test_a_record_of_21_years_takes_a_19_year_flood_or_a_1700_year_one_for_the_hundred_year_flood():
    low, high = band(100, 21)
    assert (round(1 / e._chance(low)), round(1 / e._chance(high), -2)) == (19, 1700)
    readings = [record(replace(PAGE, seed=seed)).estimate for seed in range(2000)]
    assert sum(low <= reading <= high for reading in readings) / 2000 == pytest.approx(0.95, abs=0.02)
    told(
        words()["sweet"]["few_years"],
        "95 of 100",
        "every 19 to every 1700 years",
        *LONG,
        *SHORT,
        "146 years",
        "21 years",
    )


def test_long_records_agree_better_and_lean_two_per_cent_high():
    widths = [high - low for low, high in (band(100, measured) for measured in (10, 21, 50, 150))]
    assert widths == sorted(widths, reverse=True)
    readings = [record(e.Setup(measured=150, seed=seed)).estimate for seed in range(1000)]
    assert round(100 * (statistics.mean(readings) / level(100) - 1)) == 2
    told(words()["computed"]["bias"], "2%")
    told(words()["computed"]["record"], e.RECORDS, "25")
    assert e.RECORDS // 40 == 25


def test_the_page_says_of_passau_what_the_study_has():
    told(words()["sweet"]["passau"], *PASSAU, "1501")


def test_a_flow_beyond_all_measure_is_given_as_a_million_years_and_no_more():
    assert e._chance(20_000) == 0
    assert max(record(e.Setup(1000, 1, 0.0, 10, seed)).period for seed in range(3000)) <= e.RAREST


@pytest.mark.parametrize(
    "change",
    [{"period": 9}, {"period": 1001}, {"years": 0}, {"years": 101}, {"drift": -0.1}, {"drift": 11.0}, {"measured": 9}],
)
def test_a_setting_out_of_bounds_is_refused(change: dict):
    for asked in (outlook, street, record):
        with pytest.raises(ValueError, match="a flood of 10 to 1000 years"):
            asked(replace(PAGE, **change))


def test_a_period_of_a_year_or_less_has_no_flow():
    with pytest.raises(ValueError, match="more than one year"):
        level(1)


def test_every_check_case_holds():
    found = results("hundredflood")
    assert [result.key for result in found] == ["thirty", "twice", "basel_100", "basel_300", "drift", "reading"]
    assert all(result.deviation <= result.tolerance for result in found)
