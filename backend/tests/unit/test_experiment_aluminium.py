"""The aluminium cell's engine against the report and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: a modern cell and the carbon
nearer, the ampere-hours of a kilogram, the unavoidable share, the carbon and its dioxide, the can; the report's and
Wikipedia's own readings; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import aluminium_figures as figures
from staunlabor.domain.experiments import aluminium_smelting as engine

pytestmark = pytest.mark.unit

PAGE = engine.Cell()
DAY = figures(PAGE, 24.0)
#: What a kilogram takes with no current lost, ampere-hours, by the report's own numbers.
AH_PER_KG = 3 * 96_485 / 26.98 / 3600 * 1000
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/aluminium/de-CH.json"

#: Readings the page quotes and does not compute: from the report, section 8 (6 %), 5.2 (40 kWh), table 5.1 (0.43 kg), 5.3.1
#: (13 kWh), 7.1 (2000 °C), 9.1.1 (20 to 45 %), and from Wikipedia, "History of aluminium" ($34 and $19 an ounce in 1852, $2 a
#: pound in 1889, $0.5 in 1894; the French price of $12 a pound about 1884, FRENCH_POUND_USD) and "Aluminium recycling" (5 %).
QUOTED = {
    "at.gold": ("1852", "34 Dollar", "Gold 19", "1884 unter einen Dollar je Unze"),
    "model.intro": ("2000 °C", "2007"),
    "model.gas": ("1999 0.43 kg",),
    "model.history": (
        "1854",
        "1884 kostete das Pfund in Frankreich laut Wikipedia rund 12 Dollar",
        "1870",
        "1886",
        "mehr als 40 kWh",
        "2 Dollar je Pfund im Jahr 1889",
        "halben im Jahr 1894",
    ),
    "computed.least": ("unter 13 kWh",),
    "sweet.numbers": ("20 bis 45 %",),
    "sweet.chain": ("rund 6 %", "5 %"),
}
FRENCH_POUND_USD = 12


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["aluminium"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def test_a_modern_cell_takes_14_4_kwh_a_kilogram_at_4_60_volts():
    assert DAY.volts == pytest.approx(4.60)
    assert f"{DAY.kwh_per_kg:.1f}" == "14.4" and "4.60 V und 95 % sind es 14.4 kWh" in said("model.work")
    # Of the report's parts all but the reaction and the bath: outside, anode, both polarisations, cathode, other.
    assert pytest.approx(0.15 + 0.30 + 0.55 + 0.05 + 0.45 + 0.15) == engine.REST_V


def test_a_kilogram_takes_2980_ampere_hours_and_one_ampere_124_days():
    lossless = figures(replace(PAGE, yield_pct=100.0), 24.0)
    assert 300_000 * 24 / lossless.metal_kg == pytest.approx(AH_PER_KG, rel=1e-5)
    assert f"{AH_PER_KG:.0f}" == "2980" and f"{AH_PER_KG / 24:.0f}" == "124"
    assert round(DAY.metal_kg, -2) == 2300
    for words in ("2980 Amperestunden", "124 Tage", "300 000 Ampere", "2300 kg"):
        assert words in said("model.ampere")


def test_a_centimetre_nearer_saves_eight_per_cent():
    near = figures(replace(PAGE, gap_cm=3.5), 24.0)
    assert f"{near.volts:.2f}" == "4.21" and f"{100 * (1 - near.kwh_per_kg / DAY.kwh_per_kg):.0f}" == "8"
    assert near.metal_kg == DAY.metal_kg
    assert "von 4.60 auf 4.21 V" in said("model.near") and "8 % weniger" in said("model.near")


def test_the_size_of_the_cell_does_not_change_a_kilograms_energy():
    for current in (50.0, 500.0):
        other = figures(replace(PAGE, current_ka=current), 24.0)
        assert other.kwh_per_kg == pytest.approx(DAY.kwh_per_kg) and other.volts == DAY.volts
        assert other.metal_kg == pytest.approx(DAY.metal_kg * current / 300)


def test_more_than_half_leaves_as_heat_and_the_energy_adds_up():
    assert f"{DAY.heat_kw:.0f}" == "807" and f"{DAY.power_kw:.0f}" == "1380"
    assert f"{100 * DAY.heat_kw / DAY.power_kw:.0f}" == "58" and "807 von 1380 kW, 58 %" in said("computed.heat")
    assert DAY.heat_kw / DAY.power_kw == pytest.approx(1 - DAY.needed)
    assert DAY.kwh == pytest.approx(DAY.kwh_per_kg * DAY.metal_kg)


def test_the_unavoidable_energy_would_be_2_01_volts():
    # 5.11 for the reaction, 0.49 to keep its heat and 0.39 for the hot metal (the report, table J.1).
    assert pytest.approx(5.11 + 0.49 + 0.39) == engine.LEAST_KWH
    assert f"{engine.LEAST_KWH / AH_PER_KG * 1000:.2f}" == "2.01" and "2.01 V" in said("computed.least")
    assert f"{100 * engine.LEAST_KWH / 13.0:.0f}" == "46" and "46 % unvermeidlich" in said("computed.least")


def test_the_carbon_becomes_1_22_kilograms_of_dioxide():
    lossless = figures(replace(PAGE, yield_pct=100.0), 24.0)
    assert f"{lossless.carbon_kg / lossless.metal_kg:.2f}" == "0.33" and "0.33 kg" in said("model.gas")
    assert f"{lossless.dioxide_kg / lossless.metal_kg:.2f}" == "1.22" and "1.22 kg" in said("model.gas")
    # The mass balance: alumina's oxygen, three atoms to two of metal, and the carbon leave as the dioxide.
    oxygen = 1.5 * 15.999 / 26.98 * lossless.metal_kg
    assert lossless.dioxide_kg == pytest.approx(lossless.carbon_kg + oxygen, rel=1e-6)


def test_the_current_sets_the_carbon_so_lost_metal_spares_none():
    assert f"{DAY.carbon_kg / DAY.metal_kg:.2f}" == "0.35" and "bei 95 % sind es darum 0.35 kg" in said("model.gas")
    for share in (70.0, 100.0):
        other = figures(replace(PAGE, yield_pct=share), 24.0)
        assert (other.carbon_kg, other.dioxide_kg) == (DAY.carbon_kg, DAY.dioxide_kg)


def test_the_chemical_way_cost_less_than_a_dollar_an_ounce():
    # A pound is 16 common ounces or 14.58 of the goldsmith's.
    assert FRENCH_POUND_USD / 16 < FRENCH_POUND_USD / (453.592 / 31.1035) < 1


def test_one_new_can_is_worth_37_old_ones_at_best():
    melt_wh = engine.MELT_KWH * engine.CAN_G
    assert f"{DAY.can_wh:.0f}" == "215" and f"{DAY.can_wh / 10:.1f}" == "21.5"
    assert f"{melt_wh:.1f}" == "5.8" and 30 < melt_wh / 10 * 60 < 36
    assert f"{DAY.melts:.0f}" == "37" and pytest.approx(15, abs=0.2) == engine.CAN_G
    assert [f"{DAY.melts * part:.0f}" for part in (0.20, 0.45)] == ["7", "17"]
    for words in ("215 Wh", "21.5 Stunden", "5.8 Wh", "gut eine halbe Stunde", "37 alte Dosen", "7 bis 17"):
        assert words in said("sweet.numbers")


def test_melting_adds_up_from_the_reports_heats():
    # Table K.1: to 660 °C, the melting, and on to 775 and to 960 °C.
    assert pytest.approx(0.19 + 0.11 + 0.04 + 0.06, abs=0.011) == engine.MELT_KWH


def test_the_sentences_quote_the_readings_as_the_sources_have_them():
    for key, readings in QUOTED.items():
        for reading in readings:
            assert reading in said(key), (key, reading)


def test_every_corner_of_the_sliders_stays_on_the_drawings():
    for current in (50.0, 500.0):
        for gap in (2.0, 6.0):
            for share in (70.0, 100.0):
                f = figures(engine.Cell(current, gap, share), 24.0)
                # The bars' axis ends at 24 kWh, the drawn metal's rise at 4100 kg, the carbon's waste at 1370 kg.
                assert (
                    engine.LEAST_KWH < f.kwh_per_kg < 24 and f.metal_kg < 4100 and f.carbon_kg < 1370 and f.heat_kw > 0
                )


def test_the_engine_refuses_what_no_cell_is():
    for change, words in (
        ({"current_ka": 49.0}, "50 to 500 kA"),
        ({"current_ka": math.nan}, "50 to 500 kA"),
        ({"gap_cm": 1.9}, "2 to 6 cm"),
        ({"yield_pct": 101.0}, "70 to 100 %"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    for hours in (-1.0, 24.1, math.inf):
        with pytest.raises(ValueError, match="0 to 24 hours"):
            figures(PAGE, hours)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("aluminium")}
    assert list(found) == ["charge", "modern", "closer", "day", "gas", "best"]
    for r in found.values():
        assert r.deviation <= r.tolerance and not r.derived, r.key
    assert f"{found['day'].measured:.0f}" == "2391"
