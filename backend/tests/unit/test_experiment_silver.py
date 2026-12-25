"""The silver spoon's engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: what a layer weighs and what it is
made of, the charge and the current, the aluminium, the pores, the polishings a thin coat lasts, the colours' range; the
readings the page quotes; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import silver_figures as figures
from staunlabor.domain.experiments import silver_tarnish as engine

pytestmark = pytest.mark.unit

PAGE = engine.Spoon()
END = figures(PAGE, 5.0)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/silver/de-CH.json"

#: Readings the page quotes and does not compute: five minutes (Wikipedia, "Conservation and restoration of silver objects"),
#: 2018 and 220 nm (Schalm and others), the colours' ends (CCI), the temperature of the standard potentials.
QUOTED = {
    "play.minutes_hint": ("5 Minuten",),
    "sweet.seen": ("2018", "220 nm"),
    "computed.source": ("von 10 bis 100 nm gelb über rotbraun bis blau, darüber schwarz",),
    "model.volts": ("25 °C",),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["silver"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def test_most_of_the_black_is_silver():
    assert f"{100 * END.bound_mg / END.tarnish_mg:.0f}" == "87" and "87 % seiner Masse" in said("at.black")


def test_a_layer_of_200_nm_weighs_14_5_mg_and_nothing_of_it_is_lost():
    assert [f"{x:.1f}" for x in (END.tarnish_mg, END.silver_mg, END.sulphur_mg)] == ["14.5", "12.6", "1.9"]
    assert END.silver_mg + END.sulphur_mg == pytest.approx(END.tarnish_mg)
    assert f"{END.aluminium_mg:.2f}" == "1.05" and f"{END.foil_nm:.0f}" == "39"
    for words in ("200 nm auf 100 cm² wiegt 14.5 mg", "12.6 mg Silber", "1.9 mg Schwefel", "1.05 mg", "39 nm dünner"):
        assert words in said("model.numbers")


def test_as_many_electrons_are_given_as_taken():
    faraday = 96_485.33212331
    given = 3 * END.aluminium_mg / 26.982
    taken = END.silver_mg / 107.87
    assert given == pytest.approx(taken) and taken * faraday / 1000 == pytest.approx(END.charge_c)


def test_11_3_coulombs_in_five_minutes_are_38_milliamperes():
    assert f"{END.charge_c:.1f}" == "11.3" and f"{END.current_ma:.0f}" == "38"
    assert "11.3 C in 5 Minuten sind 38 mA" in said("computed.current")
    # Twice the time, half the current; the charge stays.
    slow = figures(replace(PAGE, minutes=10.0), 10.0)
    assert slow.current_ma == pytest.approx(END.current_ma / 2) and slow.charge_c == pytest.approx(END.charge_c)


def test_the_table_gives_1_62_volts():
    assert f"{END.volts:.2f}" == "1.62" and "1.62 V" in said("model.volts")


def test_forty_per_cent_of_the_returned_silver_are_pores_however_thick_the_layer():
    assert f"{END.solid_nm:.0f}" == "120" and f"{100 * END.pores:.0f}" == "40"
    assert "120 nm festes Silber" in said("sweet.pores") and "40 % davon Poren" in said("sweet.pores")
    for layer in (10.0, 400.0):
        assert figures(replace(PAGE, layer_nm=layer), 0.0).pores == pytest.approx(END.pores)
    # The section's drawing: holes of radius 3.2 in squares of 9 make the same share.
    assert math.pi * 3.2**2 / 81 == pytest.approx(END.pores, abs=0.005)


def test_a_coat_of_a_hundredth_of_a_millimetre_lasts_83_polishings():
    assert pytest.approx(0.01 * 1e6) == engine.COAT_NM and math.floor(END.coat_times) == 83
    assert "Nach 83 Mal" in said("sweet.cloth") and "je 120 nm Silber" in said("sweet.cloth")


def test_the_cloth_takes_the_silver_the_foil_gives_back():
    cloth = figures(replace(PAGE, way="polish"), 5.0)
    assert cloth.lost_mg == pytest.approx(END.silver_mg) and cloth.left_nm == 0
    assert (cloth.silver_mg, cloth.sulphur_mg, cloth.aluminium_mg, cloth.charge_c, cloth.current_ma) == (0, 0, 0, 0, 0)


def test_without_touching_nothing_happens():
    apart = figures(replace(PAGE, way="apart"), 5.0)
    assert apart.part == 0 and apart.left_nm == 200 and apart.look == "black"
    assert (apart.silver_mg, apart.charge_c, apart.current_ma) == (0, 0, 0)


def test_the_colours_go_from_black_back_to_silver():
    seen = [figures(PAGE, m).look for m in (0.0, 2.4, 2.5, 3.0, 3.5, 4.5, 4.9, 5.0)]
    assert seen == ["black", "black", "blue", "blue", "brown", "yellow", "silver", "silver"]
    assert engine.look(10.0) == "yellow" and engine.look(100.0) == "blue" and engine.look(100.1) == "black"


def test_the_sentences_quote_the_readings_as_the_sources_have_them():
    for key, readings in QUOTED.items():
        for reading in readings:
            assert reading in said(key), (key, reading)


def test_the_engine_refuses_what_no_spoon_is():
    for change, words in (
        ({"way": "dip"}, "polishes"),
        ({"layer_nm": 9.0}, "10 to 400 nm"),
        ({"layer_nm": math.nan}, "10 to 400 nm"),
        ({"area_cm2": 1001.0}, "10 to 1000"),
        ({"minutes": 0.5}, "1 to 30 minutes"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    for minute in (-1.0, 5.1, math.inf):
        with pytest.raises(ValueError, match="between the start and the end"):
            figures(PAGE, minute)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("silver")}
    assert list(found) == ["faraday", "volts", "pores", "aluminium", "sulphur", "laboratory"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if not r.derived] == ["faraday", "volts"]
    assert f"{found['laboratory'].measured:.1f}" == "12.5"
