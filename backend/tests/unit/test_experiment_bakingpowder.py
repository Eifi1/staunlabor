"""The rising cake's engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: a teaspoon's gas, cold and hot, dry
and with steam; the cake that sets and the one that falls; what is left when the cold gas has gone; the sources' own readings; the
refusals; and the checks.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import baking_powder as engine
from staunlabor.domain.experiments import bakingpowder_figures as figures

pytestmark = pytest.mark.unit

PAGE = engine.Cake()
#: A teaspoon whose gas is all free in the cold, no air beaten in.
SPOON = engine.Cake(kind="tartar", air_ml=0.0)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
WORDS = LOCALES / "exhibits/bakingpowder/de-CH.json"

#: Readings the page quotes and does not compute: Wikipedia, "Baking powder" (the history), Clabber Girl's specification (14.5 %),
#: Asamoah et al., Foods 12, 946, 2023 (Nantes: "increased over double fold from batter to cake"; largest at 2.75 % of powder on
#: the flour, smaller at 4.52 %), Seranthian and Datta 2023 (80 to 90 °C).
QUOTED = {
    "model.history": ("ab 1842", "1843 mit Natron und Weinsäure", "1860er-Jahren"),
    "model.amount": ("mehr als 14.5 %",),
    "model.real": ("mehr als doppelt so gross", "2.75 g Pulver auf 100 g Mehl", "4.52 g", "Die Forschenden vermuten"),
    "model.sets": ("Zwischen 80 und 90 °C",),
    "play.kinds.mcp": ("zwei Drittel kalt", "ab 60 °C"),
}


#: The soda in the powder of Nantes (Asamoah et al., section 2.2: "41.9% for the base part (NaHCO3) and 58.1% for the acid part").
NANTES_SODA = 0.419


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["bakingpowder"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def oven(cake: engine.Cake, t_c: float) -> engine.BakingpowderFigures:
    return figures(cake, t_c, t_c)


def litres(ml: float) -> str:
    return f"{ml / 1000:.2f}"


def test_a_teaspoon_gives_three_quarters_of_a_gram_of_carbon_dioxide():
    gas = oven(SPOON, 20.0)
    soda = 0.30 * SPOON.powder_g
    assert f"{soda:.1f}" == "1.4" and f"{gas.co2_mg / 1000:.2f}" == "0.72"
    share = gas.co2_mg / 1000 / SPOON.powder_g
    assert f"{100 * share:.1f}" == "15.7" and share > 0.145
    for words in ("4.6 g", "30 % Natron", "1.4 g davon", "0.72 g Kohlendioxid", "15.7 %"):
        assert words in said("model.amount")


def test_a_teaspoon_fills_0_40_litres_cold_and_1_13_at_85_degrees_with_steam():
    cold, hot = oven(SPOON, 20.0), oven(SPOON, 85.0)
    assert (litres(cold.gas_ml), litres(hot.dry_ml), litres(hot.gas_ml)) == ("0.40", "0.48", "1.13")
    for words in ("kalt 0.40 Liter", "ohne Dampf 0.48 Liter", "mit Dampf sind es 1.13 Liter"):
        assert words in said("model.numbers")
    card = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["bakingpowder"]
    summary = card["summary"].replace("\u00a0", " ")
    assert "0.4 Liter Gas" in summary and "kann daraus mit Dampf über ein Liter werden" in summary and hot.gas_ml > 1000


def test_warmth_alone_adds_a_good_fifth_and_steam_makes_it_almost_three_times_as_much():
    cold, hot = oven(SPOON, 20.0), oven(SPOON, 85.0)
    assert 1.2 < hot.dry_ml / cold.dry_ml < 1.25 and "gut ein Fünftel" in said("sweet.numbers")
    assert 2.7 < hot.gas_ml / cold.gas_ml < 3 and "fast dreimal so viel" in said("sweet.numbers")
    # Ever steeper: every ten degrees add more than the ten before.
    volumes = [oven(replace(SPOON, set_c=90.0), t).gas_ml for t in range(20, 91, 10)]
    steps = [b - a for a, b in itertools.pairwise(volumes)]
    assert steps == sorted(steps)


def test_steam_fills_2_then_20_then_57_percent_of_a_bubble():
    shares = {t: f"{100 * oven(PAGE, t).steam_share:.0f}" for t in (20.0, 60.0, 85.0)}
    assert shares == {20.0: "2", 60.0: "20", 85.0: "57"}
    for words in ("Dampf 2 %", "60 °C 20 %", "schon 57 %"):
        assert words in said("model.numbers")
    assert "mehr als die Hälfte" in said("sweet.borrowed")


def test_a_cake_out_at_75_falls_and_one_that_has_set_stands():
    early, late = oven(PAGE, 75.0), oven(PAGE, 85.0)
    fallen, stands = figures(PAGE, 75.0, 20.0), figures(PAGE, 96.0, 20.0)
    assert (litres(early.cake_ml), litres(fallen.cake_ml), litres(late.cake_ml)) == ("1.30", "0.96", "1.83")
    assert (early.phase, fallen.phase, late.phase, stands.phase) == ("releasing", "fallen", "set", "stands")
    assert stands.cake_ml == late.cake_ml == late.cooled_ml and early.cooled_ml == fallen.cake_ml
    for words in ("von 1.30 auf 0.96 Liter", "1.83 Liter", "bei 75 °C herauskommt", "bei 85 °C fest"):
        assert words in said("model.falls")
    # As in Nantes: more than twice the batter as it goes in, its bubbles counted.
    assert late.cake_ml > 2 * oven(PAGE, 20.0).cake_ml


def test_an_acid_that_waits_saves_the_cake_whose_cold_gas_is_gone():
    stood = {kind: oven(engine.Cake(kind=kind, escaped=1.0), 85.0) for kind in engine.KINDS}
    assert litres(stood["tartar"].cake_ml) == "0.70" and litres(stood["sapp10"].cake_ml) == "1.72"
    assert "mit Weinsäure 0.70 Liter" in said("model.kinds") and "1.72 Liter" in said("model.kinds")
    assert stood["tartar"].co2_mmol == 0 == stood["tartar"].co2_share
    # Lost to nobody, every acid's gas makes the same cake.
    assert len({round(oven(replace(PAGE, kind=kind), 85.0).cake_ml, 6) for kind in engine.KINDS}) == 1


def test_the_buttons_say_how_much_comes_off_cold():
    cold = {
        k: oven(replace(PAGE, kind=k), 20.0).co2_mg / oven(replace(PAGE, kind=k), 85.0).co2_mg for k in engine.KINDS
    }
    assert cold == pytest.approx(engine.KINDS)
    assert "40 % kalt" in said("play.kinds.sapp40") and "10 % kalt" in said("play.kinds.sapp10")


def test_how_the_rest_comes_off_has_no_effect_on_a_finished_cake(monkeypatch: pytest.MonkeyPatch):
    before = [oven(replace(PAGE, set_c=s), s).cake_ml for s in (80.0, 85.0, 90.0)]
    monkeypatch.setattr(engine, "SLOW_C", (60.0, 62.0))
    assert [oven(replace(PAGE, set_c=s), s).cake_ml for s in (80.0, 85.0, 90.0)] == before


def test_without_bubbles_the_batter_stays_flat_and_with_air_alone_steam_lifts_it():
    flat = oven(engine.Cake(powder_g=0.0, air_ml=0.0), 85.0)
    assert flat.phase == "flat" and flat.gas_ml == 0 and flat.rise == 1
    airy = oven(engine.Cake(powder_g=0.0), 85.0)
    assert airy.gas_ml > 2 * PAGE.air_ml and airy.co2_mg == 0


def test_the_air_beaten_in_is_as_much_as_the_slider_says_in_the_cold():
    assert oven(engine.Cake(powder_g=0.0, air_ml=50.0), 20.0).gas_ml == pytest.approx(50.0)


def test_the_bubbles_shares_make_a_whole():
    f = oven(PAGE, 70.0)
    air = oven(replace(PAGE, powder_g=0.0), 70.0).dry_ml / f.gas_ml
    assert f.co2_share + f.steam_share + air == pytest.approx(1)


def test_more_powder_always_makes_a_larger_cake_here():
    volumes = [oven(replace(PAGE, powder_g=g), 85.0).cake_ml for g in (0.0, 2.0, 5.5, 9.0)]
    assert volumes == sorted(volumes) and "immer grösser" in said("model.real")


def test_the_powder_of_nantes_gives_as_much_gas_as_3_8_grams_here():
    here = 2.75 * NANTES_SODA / engine.SODA_SHARE
    assert f"{here:.1f}" == "3.8" and f"{100 * NANTES_SODA:.0f}" == "42"
    # Its gas, one molecule for every one of soda, against the engine's.
    gas_mg = 2.75 * NANTES_SODA / engine.SODA_G_MOL * engine.CO2_G_MOL * 1000
    assert oven(replace(SPOON, powder_g=here), 85.0).co2_mg == pytest.approx(gas_mg)
    for words in ("42 % Natron statt der 30 % hier", "2.75 g davon geben so viel Gas wie 3.8 g hier"):
        assert words in said("model.real")


def test_the_batter_is_678_grams_and_0_56_litres():
    flour = 100 + 84.75 + 84.75 + 67.80 + 1.69
    assert pytest.approx(2 * flour) == engine.BATTER_G and f"{engine.BATTER_G:.0f}" == "678"
    assert litres(engine.BATTER_ML) == "0.56"
    for words in ("678 g", "1.2 g je Milliliter", "0.56 Liter", "50 mL Luft"):
        assert words in said("computed.batter")


def test_the_phases_follow_one_another_on_the_way_up_and_down():
    assert [oven(PAGE, t).phase for t in (20, 60, 61, 79.9, 80, 84.9, 85, 96)] == [
        *("warming", "warming", "releasing", "releasing"),
        *("rising", "rising", "set", "set"),
    ]
    assert oven(SPOON, 70.0).phase == "rising"
    assert [figures(PAGE, 84.9, t).phase for t in (84.0, 20.1, 20.0)] == ["sinking", "sinking", "fallen"]


def test_the_tallest_cake_stays_on_the_drawing():
    tallest = oven(engine.Cake(9.0, "tartar", 150.0, 0.0, 90.0), 90.0)
    # The view's bubble is at its largest at 3710 mL, and 4.3 L reach up to its words.
    assert 3700 < tallest.gas_ml < 3710 and tallest.cake_ml < 4300


def test_the_sentences_quote_the_readings_as_the_sources_have_them():
    for key, readings in QUOTED.items():
        for reading in readings:
            assert reading in said(key), (key, reading)


def test_the_engine_refuses_what_no_cake_is():
    for change, words in (
        ({"kind": "yeast"}, "the acid is"),
        ({"powder_g": 9.1}, "0 to 9 g"),
        ({"air_ml": math.nan}, "0 to 150 mL"),
        ({"escaped": -0.1}, "got away is 0 to 1"),
        ({"set_c": 91.0}, "80 to 90 °C"),
    ):
        with pytest.raises(ValueError, match=words):
            engine.Cake(**change)
    for peak, now in ((97.0, 97.0), (50.0, 60.0), (50.0, 19.0), (math.nan, 20.0)):
        with pytest.raises(ValueError, match="no hotter than it has been"):
            figures(PAGE, peak, now)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("bakingpowder")}
    assert list(found) == ["spoonful", "mole", "thirds", "steam", "oven", "early"]
    assert {k for k, r in found.items() if r.derived} == {"spoonful", "oven", "early"}
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
