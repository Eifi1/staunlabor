"""The slope after the rain: the engine against the figures its page states.

Every figure in the page's sentences is asserted here: pull and hold, dry and full of water, the water at which the slope slides and
the day, the steepest slopes, the roots; that weight alone changes nothing without roots; the water against its own equation; the
sliders' ends, the refusals and the checks' figures.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import landslide_figures, slope_stability

pytestmark = pytest.mark.unit

E = slope_stability
PAGE = E.Setup()
#: What the page's button "Mit Wurzeln" sets, kPa: the average of the slide near Cincinnati.
ROOTS = replace(PAGE, cohesion_kpa=5.7)


def test_dry_the_slope_holds_and_after_four_days_of_rain_it_slides():
    f = landslide_figures(PAGE)
    assert f"{f.dry:.2f} {f.full:.2f}" == "1.35 0.60"
    assert f"{f.critical_m:.2f} {f.slide_day:.1f} {f.steady_m:.2f} {f.fill_days:.1f}" == "0.47 4.1 0.67 3.3"
    assert f.critical_m < PAGE.soil_m / 2
    assert f"{landslide_figures(replace(PAGE, rain_mm=100.0)).slide_day:.1f}" == "1.4"


def test_water_followed_down_the_slope_reaches_the_height_after_2_3_days():
    """Lanni and others' contributing area grows evenly with time until the water from the top has come down: until then
    h = R·t/n at the foot, whatever the slope."""
    f = landslide_figures(PAGE)
    days = f.critical_m * E.PORES / (PAGE.rain_mm / 1000)
    assert f"{days:.1f}" == "2.3" and days < f.slide_day
    # By then the water from 50 m above is still on its way; its journey takes as long as the tank's time T.
    beta = math.radians(PAGE.slope_deg)
    journey = E.PORES * E.ABOVE_M / (E.SEEP_M_S * math.sin(beta) * math.cos(beta)) / E.DAY_S
    assert days < journey == pytest.approx(f.fill_days)


def test_the_pull_stays_and_the_hold_goes():
    dry, full = E.moment(PAGE, 0.0), E.moment(PAGE, PAGE.soil_m)
    assert f"{dry.pull_kpa:.1f} {dry.hold_kpa:.1f} {full.hold_kpa:.1f}" == "7.6 10.3 4.6"
    assert full.pull_kpa == dry.pull_kpa
    assert (dry.carried, round(100 * full.carried)) == (0, 56)


def test_on_the_day_it_slides_hold_and_pull_are_equal():
    slides = 0
    for slope, soil, roots, rain in itertools.product((22.0, 30.0, 37.0), (0.5, 1.0, 2.0), (0.0, 2.0), (50.0, 200.0)):
        setup = E.Setup(slope_deg=slope, soil_m=soil, cohesion_kpa=roots, rain_mm=rain)
        day = landslide_figures(setup).slide_day
        if day is not None:
            slides += 1
            assert 0 < day <= E.RAIN_DAYS
            assert E.moment(setup, E.level_m(setup, day)).factor == pytest.approx(1)
        else:
            assert E.moment(setup, E.level_m(setup, E.RAIN_DAYS)).factor > 1
    assert slides > 10


def test_heavier_soil_changes_nothing_without_roots():
    """The trick's second paragraph: a third more weight, dry and with the same share of it carried."""
    heavy = replace(PAGE, density=2.3)
    assert landslide_figures(heavy).dry == pytest.approx(landslide_figures(PAGE).dry)
    assert landslide_figures(replace(ROOTS, density=2.3)).dry < landslide_figures(ROOTS).dry


def test_the_steepest_slopes_are_38_and_19_degrees():
    f = landslide_figures(PAGE)
    assert f"{f.steepest_dry_deg:.1f} {f.steepest_full_deg:.1f}" == "38.0 19.1"
    for setup in (PAGE, replace(PAGE, soil_m=3.0, cohesion_kpa=5.7)):
        steepest = landslide_figures(setup).steepest_full_deg
        assert landslide_figures(replace(setup, slope_deg=steepest)).full == pytest.approx(1)
        assert landslide_figures(replace(setup, slope_deg=steepest - 0.1)).full > 1
        assert landslide_figures(replace(setup, slope_deg=steepest + 0.1)).full < 1


def test_the_gentle_slope_of_the_button_holds_full_of_water():
    f = landslide_figures(replace(PAGE, slope_deg=18.0))
    assert (f.critical_m, f.slide_day) == (None, None) and f.full > 1


def test_roots_hold_one_metre_of_soil_full_of_water_and_three_no_longer():
    f = landslide_figures(ROOTS)
    assert f"{f.full:.2f}" == "1.35" and f.slide_day is None and f.steepest_dry_deg is None
    assert f"{landslide_figures(replace(ROOTS, soil_m=3.0)).full:.2f}" == "0.85"


def test_too_steep_it_does_not_hold_even_dry():
    for slope in (38.0, 40.0, 45.0):
        f = landslide_figures(replace(PAGE, slope_deg=slope, rain_mm=0.0))
        assert (f.critical_m, f.slide_day) == (0, 0)


def test_the_page_says_why_a_slope_held():
    """The settings of the page test: at 40 mm a day it rained too briefly, at 30 the water never rises so high."""
    short, little = (landslide_figures(replace(PAGE, rain_mm=mm)) for mm in (40.0, 30.0))
    held = [E.moment(PAGE, E.level_m(replace(PAGE, rain_mm=mm), 7.0)).factor for mm in (40.0, 30.0)]
    assert [f"{factor:.2f}" for factor in held] == ["1.00", "1.09"] and held[0] > 1
    assert short.slide_day is None and short.steady_m > short.critical_m
    assert little.slide_day is None and little.steady_m < little.critical_m
    assert f"{E.moment(PAGE, E.level_m(replace(PAGE, rain_mm=30.0), 14.0)).factor:.2f}" == "1.32"


def test_the_water_follows_its_equation_and_never_leaves_the_soil():
    beta = math.radians(30)
    for rain, day in itertools.product((10.0, 50.0), (0.5, 3.0, 6.5, 8.0, 13.0)):
        setup = replace(PAGE, rain_mm=rain)
        step = 1e-4
        rate = (E.level_m(setup, day + step) - E.level_m(setup, day - step)) / (2 * step * E.DAY_S)
        falls = rain / 1000 / E.DAY_S if day < E.RAIN_DAYS else 0.0
        runs = E.SEEP_M_S * E.level_m(setup, day) * math.sin(beta) * math.cos(beta) / E.ABOVE_M
        assert E.PORES * rate == pytest.approx(falls - runs, rel=1e-6)
    flood = replace(PAGE, rain_mm=200.0)
    assert max(E.level_m(flood, d / 10) for d in range(141)) == flood.soil_m == landslide_figures(flood).peak_m


def test_after_the_time_t_63_percent_of_the_rise_is_done():
    f = landslide_figures(PAGE)
    assert round(100 * E.level_m(PAGE, f.fill_days) / f.steady_m) == 63


def test_the_numbers_named_on_the_page_are_the_engines():
    assert (0.3 - 0.05, 50, pytest.approx(0.1), 9.8) == (E.PORES, E.ABOVE_M, 1000 * E.SEEP_M_S, E.WATER_KN_M3)
    # The range Crosta and Frattini give for slope debris (table 3): 5·10⁻³ to 2·10⁻² cm/s, 35 to 45°, 17 to 19 kN/m³.
    assert 5e-5 <= E.SEEP_M_S <= 2e-4 and 35 <= PAGE.friction_deg <= 45
    assert 17 <= PAGE.density * E.WATER_KN_M3 <= 19


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"slope_deg": 46.0}, "10 to 45 degrees"),
        ({"soil_m": math.nan}, "0.3 to 3 m"),
        ({"friction_deg": 9.0}, "angle of friction"),
        ({"cohesion_kpa": -1.0}, "0 to 10 kPa"),
        ({"density": 1.0}, "1.5 to 2.3"),
        ({"rain_mm": 201.0}, "0 to 200 mm"),
    ],
)
def test_what_the_page_cannot_set_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_day_past_the_fortnight_and_water_above_the_ground_are_refused():
    with pytest.raises(ValueError, match="0 to 14 days"):
        E.level_m(PAGE, 14.1)
    with pytest.raises(ValueError, match="within the soil"):
        E.moment(PAGE, 1.1)


def test_the_checks_hold_and_say_what_the_page_says():
    by_key = {r.key: r for r in results("landslide")}
    assert list(by_key) == ["dry", "roots", "water", "steepest", "steady", "day"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    shown = {"dry": "1.35", "roots": "1.17", "water": "0.47", "steepest": "20.6", "steady": "0.67", "day": "4.06"}
    for key, text in shown.items():
        assert f"{by_key[key].measured:.{len(text.split('.')[1])}f}" == text
    bare = E.Setup(slope_deg=35.0, soil_m=0.61, friction_deg=12.0, density=2.0)
    assert f"{landslide_figures(bare).full:.2f}" == "0.15"
    soaked = E.Setup(friction_deg=45.0, density=1.6)
    assert landslide_figures(soaked).steepest_dry_deg == pytest.approx(45) and pytest.approx(0.375) == 1 - 1 / 1.6


def test_the_words_state_these_figures():
    """The German page and its card, read as they stand."""
    here = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales"
    page = json.loads((here / "exhibits/landslide/de-CH.json").read_text(encoding="utf8"))["experiments"]["landslide"]
    card = json.loads((here / "de-CH.json").read_text(encoding="utf8"))["experiments"]["exhibits"]["landslide"]
    plain = json.dumps([page, card], ensure_ascii=False).replace("\u00a0", " ")
    for words in (
        "ein Hang von 30 Grad trocken und rutscht nach Tagen im Regen",
        "hält trocken 1.35-mal so viel, wie es zieht",
        "trägt es 56 % des Gewichts, und der Halt ist nur noch 0.60-mal so gross",
        "bis 38°, voll Wasser nur bis 19.1°",
        "selbst voll Wasser 1.35-mal so viel",
        "reichen sie dafür nicht mehr: 0.85",
        "zieht es mit 7.6 kPa. Trocken halten 10.3 kPa, voll Wasser 4.6 kPa",
        "Am Anfang der Seite sind es 0.47 m",
        "bis auf 0.67 m. Nach 4.1 Tagen erreicht es 0.47 m",
        "schon nach 1.4 Tagen",
        "erreicht die 0.47 m bei 50 mm am Tag schon nach 2.3 Tagen",
        "3.3 Tage, sind 63 % des Wegs",
    ):
        assert words in plain
