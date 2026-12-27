"""The electroplating bath's engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: a minute's silver, copper and
gold; the cutlery marked 90; the thinnest gold that may be called electroplate; the disc's middle, rim and outer quarter;
the sources' own readings; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import electroplating as engine
from staunlabor.domain.experiments import electroplating_figures as figures

pytestmark = pytest.mark.unit

PAGE = engine.Bath()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/electroplating/de-CH.json"

#: Readings the page quotes and does not compute: Wikipedia, "Electroplating" (1805, 1840), "Faraday's laws of electrolysis"
#: (1833), "International System of Electrical and Magnetic Units" (1948), "Versilbern" (90 g on 24 dm²).
QUOTED = {
    "model.history": ("1805", "1833", "1840 die ersten Patente"),
    "model.layer": ("90 g Silber auf 24 dm²", "zwölf Gabeln und zwölf Löffeln"),
    "sweet.ampere": ("1.118 mg Silber", "1948"),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["electroplating"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def test_a_minute_at_an_ampere_lays_67_mg_of_silver():
    minute = figures(PAGE, 1.0)
    assert f"{minute.mass_mg:.0f}" == "67" and minute.mg_per_min == minute.mass_mg
    assert f"{minute.electrons:.1e}" == "3.7e+20"
    for key in ("at.play", "model.minute"):
        assert "67 mg" in said(key)
    assert "3.7 · 10²⁰ Elektronen" in said("model.minute")


def test_the_same_minute_lays_other_amounts_of_copper_and_of_golds_two_ions():
    found = {m: f"{figures(engine.Bath(m), 1.0).mass_mg:.0f}" for m in ("copper", "gold1", "gold3")}
    assert found == {"copper": "20", "gold1": "122", "gold3": "41"}
    for words in ("20 mg Kupfer", "122 mg, wenn ihm ein Elektron fehlt", "41 mg, wenn ihm drei fehlen"):
        assert words in said("model.minute")


def test_the_electrons_are_the_currents_alone_and_the_atoms_a_whole_part_of_them():
    for metal, (lacks, g_mol, _) in engine.METALS.items():
        f = figures(engine.Bath(metal), 10.0)
        assert f.electrons == figures(PAGE, 10.0).electrons and f.atoms == pytest.approx(f.electrons / lacks)
        # The atoms counted, weighed one by one, are the metal on the spoon.
        assert f.atoms * g_mol / engine.AVOGADRO * 1000 == pytest.approx(f.mass_mg, rel=1e-9)
    assert figures(engine.Bath("copper"), 1.0).atoms == pytest.approx(figures(PAGE, 1.0).atoms / 2)


def test_cutlery_marked_90_takes_56_minutes_a_piece_and_36_micrometres():
    piece_mg = 90_000 / 24
    minutes = piece_mg / figures(PAGE, 1.0).mg_per_min
    coat = figures(PAGE, minutes)
    assert piece_mg == 3750 and f"{minutes:.0f}" == "56" and f"{coat.layer_um:.0f}" == "36"
    assert coat.grade == "cutlery"
    for words in ("3.75 g", "56 Minuten", "36 µm"):
        assert words in said("model.layer")


def test_the_thinnest_gold_electroplate_takes_17_seconds_and_34_milligrams():
    a_minute = figures(engine.Bath("gold1"), 1.0)
    minutes = engine.PLATE_UM / a_minute.layer_um
    coat = figures(engine.Bath("gold1"), minutes)
    assert f"{minutes * 60:.0f}" == "17" and f"{coat.mass_mg:.0f}" == "34"
    assert round(coat.atoms_deep, -1) == 680
    for words in ("0.175 µm", "34 mg Gold", "17 Sekunden", "rund 680 Atome"):
        assert words in said("model.gold")


def test_twice_the_time_the_current_or_half_the_surface_doubles_the_coat():
    once = figures(PAGE, 20.0).layer_um
    assert figures(PAGE, 40.0).layer_um == pytest.approx(2 * once)
    assert figures(engine.Bath(current_a=2.0), 20.0).layer_um == pytest.approx(2 * once)
    assert figures(engine.Bath(area_cm2=50.0), 20.0).layer_um == pytest.approx(2 * once)
    assert figures(PAGE, figures(PAGE, 0.0).min_per_um).layer_um == pytest.approx(1)


def test_a_silver_atoms_cube_is_a_quarter_of_a_nanometre_wide():
    f = figures(PAGE, 1.0)
    assert f"{f.layer_um / f.atoms_deep * 1000:.2f}" == "0.26" and "0.26 nm" in said("computed.deep")


def test_the_disc_gets_half_in_its_middle_and_half_of_all_on_its_outer_quarter():
    # The local formula the page shows, at the very middle and averaged over the whole disc.
    assert engine.ring_layer(0, 1e-4) == pytest.approx(0.5, rel=1e-6)
    assert engine.ring_layer(0, 1) == 1
    # The outer quarter of the surface begins at √¾ of the radius; twice the average on a quarter is a half.
    assert engine.ring_layer(math.sqrt(0.75), 1) / 4 == pytest.approx(0.5)
    assert "Hälfte des Silbers auf das äusserste Viertel" in said("sweet.edges")
    assert f"{engine.ring_layer(0.9, 1):.1f}" == "2.3" and "2.3-mal" in said("computed.ring")


def test_a_ring_is_the_integral_of_the_local_formula():
    n = 20_000
    inner, outer = 0.3, 0.8
    step = (outer - inner) / n
    xs = [inner + (i + 0.5) * step for i in range(n)]
    summed = sum(x / math.sqrt(1 - x * x) * step for x in xs) / (outer**2 - inner**2)
    assert engine.ring_layer(inner, outer) == pytest.approx(summed, rel=1e-7)


def test_the_coat_is_called_what_the_sources_call_it():
    def grade(metal: str, minutes: float) -> str:
        return figures(engine.Bath(metal), minutes).grade

    assert [grade("silver", t) for t in (0, 1, 53, 56, 58.5)] == ["none", "thin", "thin", "cutlery", "thick"]
    assert [grade("gold1", t) for t in (0, 0.2, 0.3, 3.9, 4)] == ["none", "flash", "plate", "plate", "heavy"]
    assert grade("copper", 0.1) == grade("copper", 60) == "copper"


def test_the_sentences_quote_the_readings_as_the_sources_have_them():
    for key, readings in QUOTED.items():
        for reading in readings:
            assert reading in said(key), (key, reading)


def test_every_corner_of_the_sliders_stays_on_the_drawings():
    thickest = max(figures(engine.Bath(m, 2.0, 20.0), 60.0).layer_um for m in engine.METALS)
    # The scale ends at 1000 µm, the drawn coat is at its widest at 384.
    assert 383 < thickest < 384


def test_the_engine_refuses_what_no_bath_is():
    for change, words in (
        ({"metal": "lead"}, "silver, copper"),
        ({"current_a": 0.05}, "0.1 to 2 A"),
        ({"current_a": math.nan}, "0.1 to 2 A"),
        ({"area_cm2": 301.0}, "20 to 300 cm²"),
    ):
        with pytest.raises(ValueError, match=words):
            engine.Bath(**change)
    for minutes in (-1.0, 60.1, math.inf):
        with pytest.raises(ValueError, match="0 to 60 minutes"):
            figures(PAGE, minutes)
    for inner, outer in ((-0.1, 0.5), (0.5, 0.5), (0.5, 1.1)):
        with pytest.raises(ValueError, match="middle and its rim"):
            engine.ring_layer(inner, outer)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("electroplating")}
    assert list(found) == ["ampere", "textbook", "copper", "gold", "cutlery", "disc"]
    for r in found.values():
        assert r.deviation <= r.tolerance and not r.derived, r.key
    assert [f"{100 * found[k].deviation:.2f}" for k in ("copper", "gold", "disc")] == ["0.06", "0.11", "0.25"]
