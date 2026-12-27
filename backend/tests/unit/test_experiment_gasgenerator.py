"""A bag full of gas: the engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: the litres and grams, the times for
the page's tablets, twice their size and today's substance, the test in the tank, the patent's own reckoning; how a tablet burns
against its volume; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gas_generator as engine
from staunlabor.domain.experiments import gasgenerator_figures as figures
from staunlabor.domain.experiments import gasgenerator_moment as moment

pytestmark = pytest.mark.unit

PAGE = engine.Generator()
TODAY = replace(PAGE, fuel="guanidine", grams=45.0)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/gasgenerator/de-CH.json"

#: Readings the page quotes and does not compute (read on 2026-12-26): Scientific American 1999, Wikipedia "Airbag" in English and
#: German, US patents 6,406,060 and 4,836,255.
QUOTED = {
    "model.warm": ("130 g für 67 L", "50 bis 80 g"),
    "model.toxic": ("Anfang der 1990er-Jahre",),
    "play.bag_hint": ("35 bis 65 Liter", "80 bis 120"),
    "play.temp_hint": ("rund 150 °C",),
    "computed.clock": ("15 ms vom Aufprall", "dieselbe Quelle nennt 50"),
    "computed.short": ("2 mm und 20 mm pro Sekunde", "mit etwa 100 ms"),
    "computed.tank": ("80 g Tabletten", "Tank von 60 L", "nach etwa 85 ms"),
    "sweet.small": ("30 ms vom Moment, in dem der Sensor den Aufprall erkennt, bis zum vollen Luftsack",),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["gasgenerator"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def full_ms(g: engine.Generator) -> float:
    full = figures(g).full_ms
    assert full is not None
    return full


@pytest.mark.parametrize("key", QUOTED)
def test_the_page_quotes_its_sources_figures(key: str):
    assert all(part in said(key) for part in QUOTED[key])


def test_80_g_of_azide_are_43_cm3_and_become_64_litres_nearly_1500_times_as_much():
    f = figures(PAGE)
    assert (PAGE.grams, PAGE.bag_l, PAGE.temp_c, PAGE.tablet_mm) == (80.0, 60.0, 150.0, 4.5)
    assert f"{f.solid_cm3:.0f}" == "43" and f"{f.gas_l:.0f}" == "64" and 1470 < f.times < 1500
    # A tablespoon is 15 ml.
    assert 2.8 < f.solid_cm3 / 15 < 3
    assert "43 cm³, knapp drei Esslöffel" in said("sweet.solid")
    assert "64 Liter Stickstoff, fast 1500-mal" in said("sweet.solid")


def test_a_mole_of_azide_weighs_65_g_and_gives_one_and_a_half_of_nitrogen():
    fuel = engine.FUELS["azide"]
    assert f"{fuel.molar_g:.0f}" == "65" and fuel.gas_per_mol == 3 / 2
    assert "wiegt 65 g und gibt 1.5 Mol" in said("model.volume")
    # 10 Na + 2 KNO₃ → … + N₂: ten units of azide have given fifteen of nitrogen, and one more comes.
    assert 1 / (10 * fuel.gas_per_mol) == pytest.approx(1 / 15) and "ein Fünfzehntel" in said("model.sodium")


def test_heat_takes_the_solid_for_60_litres_from_116_g_to_75():
    cold, hot = figures(replace(PAGE, temp_c=0.0)), figures(PAGE)
    assert f"{cold.needed_g:.0f}" == "116" and f"{hot.needed_g:.0f}" == "75"
    assert "bei 0 °C bräuchte es für 60 L im Modell 116 g" in said("model.warm").replace("Bei 0", "bei 0")
    assert "genügen 75 g" in said("model.warm")
    # Scientific American's 130 g for 67 L are right at 0 °C, and not in hot gas.
    assert figures(replace(PAGE, temp_c=0.0, grams=130.0)).gas_l == pytest.approx(67, abs=0.5)
    assert figures(replace(PAGE, grams=130.0)).gas_l > 100
    # What is needed fills the bag, neither more nor less.
    assert figures(replace(PAGE, grams=hot.needed_g)).gas_l == pytest.approx(60, rel=1e-12)


def test_the_page_s_bag_is_full_30_ms_after_lighting_and_45_after_the_impact():
    f = figures(PAGE)
    assert f"{f.full_ms:.1f}" == "30.0" and f"{f.full_at_ms:.1f}" == "45.0" and f.burn_ms == pytest.approx(50)
    assert f"{100 * moment(PAGE, engine.LIT_MS + full_ms(PAGE)).burnt:.0f}" == "94"
    assert "45 mm pro Sekunde 50 ms lang" in said("computed.full") and "94 %" in said("computed.full")
    assert "nach 45 ms" in said("computed.clock")
    assert (engine.LIT_MS, engine.DRIVER_MS) == (15, 50)


def test_tablets_twice_the_size_take_twice_as_long_and_the_driver_is_first():
    double = replace(PAGE, tablet_mm=9.0)
    assert full_ms(double) == pytest.approx(2 * full_ms(PAGE), rel=1e-12) and f"{full_ms(double):.0f}" == "60"
    assert (figures(double).full_at_ms or 0) > engine.DRIVER_MS and "Mit 9 mm dauert es 60 ms" in said("sweet.small")


def test_45_g_of_guanidine_nitrate_do_as_much_as_80_g_of_azide_but_need_tablets_of_2_mm():
    f = figures(TODAY)
    assert f.gas_l == pytest.approx(figures(PAGE).gas_l, rel=0.01)
    assert "45 g leisten so viel wie 80 g" in said("sweet.today")
    assert (f.full_at_ms or 0) > engine.DRIVER_MS
    small = replace(TODAY, tablet_mm=2.0)
    assert f"{full_ms(small):.0f}" == "30" and "nur noch 2 mm" in said("sweet.today")
    assert engine.FUELS["guanidine"].rate_mm_s == 20 and "mit 20 mm pro Sekunde" in said("sweet.today")
    # Three of steam, two of nitrogen; carbon, hydrogen, nitrogen and oxygen by their atomic masses.
    assert engine.FUELS["guanidine"].gas_per_mol == 3 + 2
    masses = 12.011 + 6 * 1.008 + 4 * 14.007 + 3 * 15.999
    assert engine.FUELS["guanidine"].molar_g == pytest.approx(masses, abs=1e-9)


def test_the_patent_reckons_twice_the_time_the_model_does():
    assert figures(replace(TODAY, tablet_mm=2.0)).burn_ms == pytest.approx(50) and "das Modell mit 50" in said(
        "computed.short"
    )


def test_a_tablet_that_burns_85_ms_is_55_percent_gone_after_20_where_the_tank_had_51():
    slow = replace(PAGE, tablet_mm=7.65)
    assert figures(slow).burn_ms == pytest.approx(85)
    assert f"{100 * moment(slow, 35.0).burnt:.0f}" == "55" and f"{100 * 12.9 / 25.3:.0f}" == "51"
    assert "51 % des Enddrucks" in said("computed.tank") and "zu 55 % weg" in said("computed.tank")


def test_the_tank_s_own_flat_tablets_would_be_gone_after_47_ms_where_it_took_85():
    # US 4,836,255, Table III, Example 9: a disc, in mm, and its rate, 2.15 cm/s at 690 N/cm².
    wide, high, rate = 6.35, 2.03, 21.5
    assert f"{1000 * high / (2 * rate):.0f}" == "47"
    assert "6.35 mm breit und 2.03 mm hoch" in said("computed.tank")
    assert "21.5 mm pro Sekunde" in said("computed.tank") and "schon nach 47 ms" in said("computed.tank")
    # Burning from every side, more of it is gone after 20 ms than the tank's 51 %.
    off = 2 * rate * 0.020
    assert f"{100 * (1 - (1 - off / wide) ** 2 * (1 - off / high)):.0f}" == "57"


def test_the_share_burnt_is_the_volume_a_tablet_as_high_as_wide_has_lost():
    for ms in (15.0, 20.0, 40.0, 64.0):
        across = PAGE.tablet_mm - 2 * 45 * (ms - engine.LIT_MS) / 1000
        volume = [math.pi * d**2 / 4 * d for d in (across, PAGE.tablet_mm)]
        assert moment(PAGE, ms).burnt == pytest.approx(1 - volume[0] / volume[1], abs=1e-12)
    assert moment(PAGE, 0.0).burnt == moment(PAGE, engine.LIT_MS).burnt == 0
    assert moment(PAGE, 65.0).burnt == pytest.approx(1) and moment(PAGE, 100.0).burnt == 1


def test_the_bag_unfolds_at_the_air_s_pressure_and_only_then_rises_to_1_07_atm():
    before, at, after = (moment(PAGE, ms) for ms in (30.0, 45.0139, 100.0))
    assert before.atm == 1 and before.blown_l < 60
    assert at.blown_l == pytest.approx(60, rel=1e-4) and at.atm == pytest.approx(1, rel=1e-4)
    assert after.blown_l == 60 and f"{after.atm:.2f}" == "1.07" and "1.07 atm" in said("model.pressure")
    assert after.atm == pytest.approx(figures(PAGE).end_share, rel=1e-12)


def test_too_little_solid_never_fills_the_bag():
    f = figures(replace(PAGE, grams=50.0))
    assert f.full_ms is None and f.full_at_ms is None and f.end_share == pytest.approx(0.668, abs=1e-3)
    assert moment(replace(PAGE, grams=50.0), 100.0).atm == 1


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"fuel": "powder"}, "azide or guanidine"),
        ({"grams": 9.0}, "10 to 250 g"),
        ({"grams": math.nan}, "10 to 250 g"),
        ({"bag_l": 151.0}, "30 to 150 litres"),
        ({"temp_c": 301.0}, "0 to 300 °C"),
        ({"fuel": "guanidine", "temp_c": 99.0}, "steam in it at 100"),
        ({"tablet_mm": 0.4}, "0.5 to 10 mm"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_moment_off_the_clock():
    for ms in (-1.0, 100.1, math.nan):
        with pytest.raises(ValueError, match="0 to 100 ms"):
            moment(PAGE, ms)


def test_every_check_holds_and_the_tank_is_the_weak_one():
    found = {r.key: r for r in results("gasgenerator")}
    assert list(found) == ["handful", "lab", "hot", "today", "tank", "layers"]
    for r in found.values():
        assert abs(r.measured / r.expected - 1) <= r.tolerance, r.key
    assert found["tank"].measured / found["tank"].expected == pytest.approx(1.084, abs=1e-3)
