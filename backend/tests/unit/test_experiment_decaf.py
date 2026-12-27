"""Coffee without caffeine: the engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: the density, what the gas carries, the
hours, the gas used in the tank and against the stream, the wash, the readings between water and gas; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import decaf_figures as figures
from staunlabor.domain.experiments import decaf_left_pct as left_pct
from staunlabor.domain.experiments import supercritical_decaf as engine

pytestmark = pytest.mark.unit

PAGE = figures(engine.Tank())
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/decaf/de-CH.json"

#: NIST's densities of carbon dioxide at 85 °C, kg/m³, every 25 bar from 25 bar on (webbook.nist.gov, read on 2026-12-25).
NIST = (39.684, 86.153, 142.15, 211.59, 298.03, 396.94, 489.56, 562.68, 618.02, 660.98, 695.58, 724.38, 748.97, 770.39)

#: Readings the page quotes and does not compute: the patents of 1989 and of Zosel, Pietsch 2018.
QUOTED = {
    "model.beans": ("Patent von 1989", "85 °C und 250 bar das Verhältnis 0.026", "1.08 % Koffein"),
    "model.intro": ("Wasser, Ethylacetat oder Dichlormethan",),
    "computed.patent": ("120 bis 180 atm 5 bis 30 Stunden", "40 bis 80 °C"),
    "model.counter": ("etwa 50 kg",),
    "sweet.taste": ("200 mg Koffein 348 mg andere Stoffe",),
    "sweet.full": ("höchstens 0.1 %",),
    "computed.left_out": ("71 %",),
    "computed.scatter": ("bei 80 °C auf das 2.9-Fache", "bei 60 °C auf das 2.4-Fache", "bei 50 °C gar nicht"),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["decaf"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def at(bar: float, flow: float = 15.0) -> engine.DecafFigures:
    return figures(engine.Tank(bar, flow))


def test_the_density_keeps_within_six_percent_of_nists_table():
    off = [engine.density_kg_m3(25.0 * (k + 1)) / nist - 1 for k, nist in enumerate(NIST)]
    assert 0.05 < max(map(abs, off)) < 0.06 and "höchstens 6 %" in said("computed.state")


def test_the_density_solves_peng_and_robinsons_equation_and_a_thin_gas_is_an_ideal_one():
    kelvin, tc, pc = 358.15, engine.CRITICAL_K, engine.CRITICAL_BAR * 1e5
    r = engine.GAS_J_MOL_K
    w = engine.ACENTRIC
    alpha = (1 + (0.37464 + 1.54226 * w - 0.26992 * w * w) * (1 - math.sqrt(kelvin / tc))) ** 2
    a, b = 0.45724 * r * r * tc * tc / pc * alpha, 0.0778 * r * tc / pc
    for bar in (60.0, 250.0, 350.0):
        v = engine.CO2_KG_MOL / engine.density_kg_m3(bar)
        assert r * kelvin / (v - b) - a / (v * v + 2 * b * v - b * b) == pytest.approx(bar * 1e5, rel=1e-9)
    assert engine.density_kg_m3(0.01) == pytest.approx(1000 * engine.CO2_KG_MOL / (r * kelvin), rel=1e-4)


def test_at_250_bar_the_gas_has_nearly_two_thirds_of_waters_density():
    assert f"{PAGE.density_kg_m3:.0f}" == "637" and "637 kg/m³" in said("model.critical")
    assert 0.6 < PAGE.density_kg_m3 / 1000 < 2 / 3
    assert f"{engine.CRITICAL_BAR:.0f}" == "74" and f"{engine.CRITICAL_K - engine.ZERO_K:.0f}" == "31"
    assert (
        "31 °C" in said("model.critical")
        and "74 bar" in said("model.critical")
        and "Unter 74 bar" in said("play.status.gas")
    )
    assert engine.TEMP_C == 85.0 and "85 °C" in said("play.pressure_hint")


def test_the_caffeine_grows_with_the_density_to_the_power_of_4_41():
    power = math.log(engine.dissolved_g_kg(800.0) / engine.dissolved_g_kg(400.0)) / math.log(2)
    assert f"{power:.2f}" == "4.41" and "hoch 4.41" in said("model.power")
    assert f"{2**power:.0f}" == "21" and "21-mal" in said("model.power")
    assert len(engine.MEASURED) == 7 and "sieben Messpunkten" in said("model.power")
    # The line goes through the readings within 13 %, whose own uncertainty is some 10 %.
    for rho, mol in engine.MEASURED:
        assert engine.dissolved_g_kg(rho) == pytest.approx(mol * engine.CAFFEINE_G_MOL / rho * 1000, rel=0.13)


def test_from_100_to_250_bar_three_times_as_dense_and_120_times_the_caffeine():
    thin = at(100.0)
    assert f"{PAGE.density_kg_m3 / thin.density_kg_m3:.2f}" == "2.97" and "knapp dreimal" in said("sweet.dense")
    assert f"{PAGE.most_ppm / thin.most_ppm:.0f}" == "121" and "rund 120-mal" in said("sweet.dense")


def test_a_kilogram_of_gas_carries_281_mg_and_half_is_out_after_2_5_hours():
    assert f"{PAGE.most_ppm:.0f}" == "281" and "281 mg" in said("model.beans")
    assert engine.CARRY == 0.026 and engine.START_PCT == 1.08 and engine.FULL == 0.71
    assert f"{PAGE.half_h:.1f}" == "2.5" and f"{PAGE.goal_h:.1f}" == "12.7"
    assert "2.5 Stunden und 97 % in 12.7" in said("model.halves")
    assert left_pct(engine.Tank(), PAGE.half_h) == pytest.approx(50.0)
    assert left_pct(engine.Tank(), PAGE.goal_h) == pytest.approx(3.0)
    assert left_pct(engine.Tank(), 0.0) == 100.0


def test_against_the_stream_53_kg_of_gas_do_instead_of_190():
    assert f"{PAGE.counter_kg:.0f}" == "53" and f"{PAGE.goal_kg:.0f}" == "190"
    assert "53 kg Gas" in said("model.counter") and "190 kg" in said("model.counter")
    # The gas needed does not depend on how fast it streams.
    assert at(250.0, 5.0).goal_kg == pytest.approx(PAGE.goal_kg) and at(250.0, 30.0).goal_h == pytest.approx(
        PAGE.goal_h / 2
    )


def test_the_status_lines_hold_on_both_sides_of_the_critical_pressure():
    # Below it no stream does it in a day; above it a strong one or a dense gas does.
    assert at(70.0, 30.0).goal_h > 6000
    assert at(200.0).goal_h > engine.MOST_H > at(210.0).goal_h
    assert at(350.0, 30.0).goal_h < 3


def test_below_245_bar_the_gas_is_thinner_than_at_any_reading():
    least = min(rho for rho, _ in engine.MEASURED)
    assert engine.density_kg_m3(243.0) < least < engine.density_kg_m3(247.0) and "245 bar" in said("computed.assumed")


def test_the_water_takes_the_caffeine_and_leaves_the_rest():
    caffeine, other, _ = engine.washed_pct()
    assert caffeine == 90.5 and f"{other:.1f}" == "4.6"
    assert "91 % des Koffeins" in said("sweet.taste") and "nur 5 %" in said("sweet.taste")
    assert f"{engine.START_PCT * engine.LEFT:.2f}" == "0.03" and "0.03 %" in said("sweet.full")


def test_the_rise_with_the_pressure_beside_the_readings_between_water_and_gas():
    def rise(temp: float) -> str:
        high, low = (engine.carry(engine.density_kg_m3(bar, temp)) for bar in (280.0, 190.0))
        return f"{high / low:.1f}"

    assert [rise(t) for t in (80.0, 60.0, 50.0)] == ["3.4", "2.3", "1.9"]
    assert "3.4, 2.3 und 1.9" in said("computed.scatter")


def test_at_the_earlier_patents_pressures_the_model_needs_far_longer_than_its_30_hours():
    atm = 1.01325
    assert f"{at(180 * atm).goal_h:.0f}" == "41" and f"{at(120 * atm).goal_h:.0f}" == "437"
    assert "41 Stunden bei 180 atm und 437 bei 120" in said("computed.patent")
    # At the patent's own temperatures the gas is denser than at the page's.
    for bar in (120 * atm, 180 * atm):
        assert engine.density_kg_m3(bar, 40.0) > engine.density_kg_m3(bar, 80.0) > engine.density_kg_m3(bar)


def test_the_sentences_quote_the_readings_as_the_sources_have_them():
    for key, readings in QUOTED.items():
        for reading in readings:
            assert reading in said(key), (key, reading)


def test_the_engine_refuses_what_no_tank_is():
    for bar in (49.0, 351.0, math.nan):
        with pytest.raises(ValueError, match="50 to 350 bar"):
            engine.Tank(bar, 15.0)
    for flow in (4.0, 31.0, math.nan):
        with pytest.raises(ValueError, match="5 to 30 kg"):
            engine.Tank(250.0, flow)
    for hours in (-1.0, 24.1, math.nan):
        with pytest.raises(ValueError, match="0 to 24 hours"):
            left_pct(engine.Tank(), hours)
    for bar, temp in ((250.0, 30.0), (0.0, 85.0), (math.nan, 85.0)):
        with pytest.raises(ValueError, match="above its critical temperature"):
            engine.density_kg_m3(bar, temp)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("decaf")}
    assert list(found) == ["density", "load", "counter", "purity", "pressure", "hours"]
    for r in found.values():
        assert r.deviation <= r.tolerance and r.derived == (r.key == "hours"), r.key
    # What the checks' words name.
    assert f"{100 * found['density'].deviation:.1f}" == "3.7" and f"{100 * found['pressure'].deviation:.0f}" == "18"
    assert f"{found['purity'].measured:.0f}" == "92"
