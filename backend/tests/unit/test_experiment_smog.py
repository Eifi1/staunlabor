"""The smog that needs the Sun against its sources and against the page's sentences: every figure the page states is asserted here."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import smog as cases
from staunlabor.domain.experiments import ozone_smog as engine

pytestmark = pytest.mark.unit

WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/smog/de-CH.json"

#: NABEL 2025 (BAFU and Empa, "Luftqualität 2025", table 1): the 98th percentile of the half-hourly ozone in the worst month, µg/m³.
CITY_STREETS = {"Bern": 131, "Lausanne": 135}
CITY_AWAY = {"Lugano": 185, "Zürich": 148}
COUNTRY = {"Magadino": 163, "Payerne": 146, "Tänikon": 147, "Beromünster": 152}
#: The annual mean NOx of the year 2000, ppb (Clapp and Jenkin 2001, table 1).
LONDON_NOX = {"Harwell": 9.4, "Bloomsbury": 59, "Marylebone Rd.": 210}
#: Readings the page quotes and does not compute: the Bavarian office's hours, the years of Trebs and others (2009), the episodes of
#: Clapp and Jenkin (2001), and NABEL's.
QUOTED = {
    "model.afternoon": ("zwischen 13 und 19 Uhr",),
    "computed.light": ("Messungen von 1994 bis 2008",),
    "play.region_hint": ("mehr als 50 ppb Ozon und NO₂ zusammen",),
    "sweet.measured": ("131 und 135 µg/m³", "146 bis 163", "148 in Zürich, 185 in Lugano", "nur in 2 % der Zeit"),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["smog"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


@pytest.mark.parametrize("key", QUOTED)
def test_the_page_quotes_its_sources_figures(key: str):
    assert all(part in said(key) for part in QUOTED[key])


def at(**smog: float) -> engine.SmogFigures:
    return engine.figures(engine.Smog(**smog))


def ozone(**smog: float) -> tuple[str, str]:
    """The ozone in the park and at the street, whole ppb."""
    f = at(**smog)
    return f"{f.park.ozone:.0f}", f"{f.street.ozone:.0f}"


def split_rate(sun: float) -> float:
    return at(sun=sun).splits_per_h / 3600


def test_at_midday_the_park_has_57_ppb_and_the_street_25():
    f = at()
    assert ozone() == ("57", "25")
    assert (f"{f.street.no2:.0f}", f"{f.street.no:.0f}") == ("43", "37")
    assert f.park.oxidant == pytest.approx(60.5) and f.street.oxidant == pytest.approx(68.0)


def test_both_sums_stay_as_they_are_at_every_hour():
    for hour in range(25):
        f = at(hour=float(hour))
        assert f.street.ozone + f.street.no2 == pytest.approx(68) and f.street.no + f.street.no2 == pytest.approx(80)
        assert f.park.no + f.park.no2 == pytest.approx(engine.PARK_NOX_PPB)


def test_without_the_sun_the_street_has_no_ozone_left_and_the_park_nearly_all():
    assert ozone(hour=0.0) == ozone(sun=0.0) == ("56", "0")
    assert at(hour=0.0).street.ozone == 0 and at(hour=0.0).splits_per_h == 0
    # The exhaust's NO, 72 ppb, is more than the 60 ppb of ozone.
    assert at(hour=0.0).street.no == pytest.approx(72 - 60)
    assert ozone(hour=0.0, nox_ppb=20.0) == ("56", "42")


def test_the_more_sun_the_more_ozone_at_the_street():
    assert [ozone(sun=s)[1] for s in (0.1, 0.5, 1.0)] == ["9", "20", "25"]
    day = [at(hour=h / 4).street.ozone for h in range(97)]
    assert max(range(97), key=day.__getitem__) == 48
    assert day[:49] == sorted(day[:49])


def test_the_more_exhaust_the_less_ozone():
    assert [ozone(nox_ppb=n)[1] for n in (5.0, 20.0, 80.0, 200.0)] == ["57", "48", "25", "12"]
    for ox in (20.0, 60.0, 120.0):
        for hour in (0.0, 5.0, 12.0):
            levels = [at(hour=hour, ox_ppb=ox, nox_ppb=float(n)).street.ozone for n in range(5, 201, 5)]
            assert levels == sorted(levels, reverse=True)


def test_on_a_smog_day_both_places_have_more():
    assert ozone(ox_ppb=90.0) == ("87", "45")


def test_the_light_splits_an_no2_molecule_34_times_an_hour():
    f = at()
    assert f"{f.splits_per_h:.0f}" == "34" and f"{60 / f.splits_per_h:.1f}" == "1.7"
    assert f"{f.height_deg:.0f}" == "66"
    sine = math.sin(math.radians(f.height_deg))
    assert f"{1098 * sine * math.exp(-0.059 / sine):.0f}" == "944"


def test_fresh_exhaust_has_settled_after_two_minutes():
    """The two reactions in steps, from 60 ppb of ozone and 80 of NOx, a tenth of it NO2."""
    splits, meets, level, marks = split_rate(1.0), engine.RATE_PPB_S, 60.0, {}
    for k in range(1, 12_001):
        level += 0.01 * (splits * (68 - level) - meets * (12 + level) * level)
        marks[k] = level
    assert [f"{marks[k]:.0f}" for k in (1000, 6000, 12_000)] == ["47", "28", "26"]
    assert marks[12_000] - at().street.ozone < 0.4


def test_the_rate_of_no_with_ozone_is_the_iupac_value():
    molecule = engine.RATE_CM3_S * math.exp(-engine.RATE_K / 298)
    # The subcommittee's own rounded value at 298 K is 1.8e-14; its formula gives 1.73e-14.
    assert molecule == pytest.approx(1.8e-14, rel=0.05)
    assert f"{engine.RATE_PPB_S:.2e}" == "4.26e-04"


def test_one_ppb_of_ozone_is_two_micrograms_per_cubic_metre():
    # At 20 °C and 1013.25 hPa.
    assert f"{48e-9 * 101_325 / (8.314462618 * 293.15) * 1e6:.1f}" == "2.0"


def test_the_measured_figures_the_page_quotes():
    assert (min(CITY_STREETS.values()), max(CITY_STREETS.values())) == (131, 135)
    assert (min(COUNTRY.values()), max(COUNTRY.values())) == (146, 163)
    # Away from traffic the towns' stations are no lower than the country's.
    assert CITY_AWAY == {"Lugano": 185, "Zürich": 148} and min(CITY_AWAY.values()) >= min(COUNTRY.values())
    assert LONDON_NOX == {"Harwell": 9.4, "Bloomsbury": 59, "Marylebone Rd.": 210}


def test_the_checks_shares_of_the_sunshine_give_londons_light():
    assert split_rate(cases._YEAR["sun"]) == pytest.approx(2.2e-3, rel=0.005)
    assert split_rate(cases._LEVEL["sun"]) == split_rate(cases._HALVES["sun"]) == pytest.approx(2.9e-3, rel=0.005)


def test_the_balance_holds_the_leighton_relationship():
    for smog in ({}, {"hour": 6.0}, {"nox_ppb": 5.0}, {"ox_ppb": 120.0, "nox_ppb": 200.0}, {"sun": 0.01}):
        f = at(**smog)
        splits = f.splits_per_h / 3600
        assert splits * f.street.no2 == pytest.approx(engine.RATE_PPB_S * f.street.no * f.street.ozone)


@pytest.mark.parametrize(
    "bad", [{"hour": 24.1}, {"hour": math.nan}, {"nox_ppb": -1.0}, {"ox_ppb": 0.0}, {"sun": 1.01}, {"sun": -0.1}]
)
def test_the_engine_refuses_what_it_has_no_answer_for(bad: dict[str, float]):
    with pytest.raises(ValueError, match="to"):
        engine.Smog(**bad)


def test_every_check_case_holds():
    shown = {r.key: r for r in results("smog")}
    assert list(shown) == ["forty", "level", "halves", "splits", "exhaust", "night"]
    assert all(r.deviation <= r.tolerance for r in shown.values())
    assert [key for key, r in shown.items() if r.derived] == ["splits", "exhaust", "night"]
    assert f"{shown['forty'].measured:.1f}" == "11.8"
    assert f"{shown['level'].measured:.2f}" == "0.91" and f"{shown['halves'].measured:.2f}" == "0.99"
    assert [f"{shown[k].expected:.1f}" for k in ("splits", "exhaust", "night")] == ["34.4", "25.5", "24.0"]
