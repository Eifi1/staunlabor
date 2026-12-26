"""The spray can growing cold: the engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: what a gram takes and how far it cools a
can, the ten seconds, the boiling points, the liquid let out, the warming up, Adams's measurement; the balance against hand
reckoning; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import run_spraycan as run
from staunlabor.domain.experiments import spray_cooling as engine
from staunlabor.domain.experiments import spraycan_figures as figures
from staunlabor.domain.experiments import spraycan_moment as moment
from staunlabor.domain.experiments import spraycan_rewarm_min as rewarm_min
from staunlabor.domain.experiments.lapse_rate import dew_point_c, saturation_pa

pytestmark = pytest.mark.unit

PAGE = engine.Can()
FULL = replace(PAGE, fill_g=250.0)
LOW = replace(PAGE, fill_g=30.0)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"

#: NIST's heat capacity of liquid isobutane at 20 °C and of liquid butane at 5 °C, J/(g·K), and the steel's of 85 g, J/K.
ISOBUTANE_C, BUTANE_C, STEEL_J_K = 2.3982, 2.3357, 85.0 * 0.49

#: Readings the page quotes and does not compute (read on 2026-12-26): the Aero Duster 100 data sheet, Electrolube's white paper on
#: air dusters, MG Chemicals' 402A sheet, Wikipedia "Heat transfer coefficient", J. Adams in Backpacking Light.
QUOTED = {
    "play.flow_hint": ("nennt 0.5 g/s", "bis zu dreimal so stark"),
    "model.outside": ("Erfrierungen",),
    "computed.assumed": ("einem halben Liter mit 85 g", "0.04 m²", "10 W/(m²·K)"),
    "computed.measured": ("halb volle Kartusche", "drei Minuten", "verdunsteten 7 g", "um 4 °C"),
    "computed.tables": ("von −30 bis 30 °C",),
    "computed.energy": ("zwanzigmal pro Sekunde",),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads((LOCALES / "exhibits/spraycan/de-CH.json").read_text(encoding="utf-8"))["experiments"]["spraycan"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def after(can: engine.Can, s: float) -> engine.Sample:
    return moment(run(can), s)


@pytest.mark.parametrize("key", QUOTED)
def test_the_page_quotes_its_sources_figures(key: str):
    assert all(part in said(key) for part in QUOTED[key])


def test_the_can_and_the_step_are_those_the_page_names():
    can = (engine.CAN_L, engine.STEEL_G, engine.AIR_W_K)
    assert can == pytest.approx((0.5, 85.0, 10 * 0.04))
    steps = 1 / engine.STEP_S
    assert steps == pytest.approx(20)
    assert all(rows[0][0] == -30 and rows[-1][0] == 30 for rows in engine.TABLE.values())


def test_a_gram_of_isobutane_takes_334_j_enough_to_warm_80_g_of_water_by_a_degree():
    latent = figures(PAGE, run(PAGE)).latent_j_g
    assert f"{latent:.0f}" == "334" and f"{latent / 4.184:.0f}" == "80"
    assert "334 J für jedes Gramm" in said("model.balance") and "80 g Wasser" in said("model.balance")
    for grams, colder in ((100.0, "1.2"), (30.0, "2.9")):
        assert f"{latent / (grams * ISOBUTANE_C + STEEL_J_K):.1f}" == colder
        assert f"{colder} °C" in said("sweet.emptier")
    assert f"{100 * STEEL_J_K / (100 * ISOBUTANE_C + STEEL_J_K):.0f}" == "15" and "15 %" in said("model.capacity")


def test_after_ten_seconds_the_full_can_is_at_15_degrees_and_the_nearly_empty_one_almost_at_naught():
    assert f"{after(FULL, 10).t_c:.0f}" == "15" and 0 < after(LOW, 10).t_c < 0.2
    assert figures(FULL, run(FULL)).frost_s == 47.5 and "47.5 s bis 0 °C" in said("sweet.emptier")
    assert "noch bei 15 °C" in said("sweet.emptier") and "fast dort" in said("sweet.emptier")
    card = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["spraycan"]
    assert "bei kräftigem Strahl nach zehn Sekunden schon bei 0\u00a0°C" in card["summary"]
    assert "bei 1 g/s die volle Dose (250 g)" in said("sweet.emptier") and "Die fast leere (30 g)" in said(
        "sweet.emptier"
    )


def test_at_the_data_sheet_s_half_a_gram_a_second_the_nearly_empty_can_takes_21_seconds():
    slow = replace(LOW, flow_g_s=0.5)
    assert figures(slow, run(slow)).frost_s == 21.0
    assert "bei 0.5 g/s, dem Wert eines Datenblatts, erst nach 21 s" in said("sweet.emptier")


def test_the_check_of_the_boiling_point_says_how_cold_the_can_itself_is():
    text = json.loads((LOCALES / "exhibits/spraycan/de-CH.json").read_text(encoding="utf-8"))
    why = text["experiments"]["checks"]["cases"]["spraycan"]["boiling"]["why"].replace("\u00a0", " ")
    can = after(engine.Can(gas="r134a", fill_g=30.0), 60)
    assert f"{can.t_c:.1f}" == "-23.4" and "erst bei −23.4 °C" in why
    assert f"{engine.boiling_c('r134a'):.1f}" == "-26.1" and "«Siedepunkt des Gases», −26.1 °C" in why


def test_the_emptier_the_colder_at_every_moment_for_every_propellant():
    for gas in engine.TABLE:
        cans = [run(engine.Can(gas=gas, fill_g=fill)) for fill in (30.0, 60.0, 100.0, 170.0, 250.0)]
        for s in (1.0, 10.0, 30.0, 60.0):
            colder = [moment(samples, s).t_c for samples in cans]
            assert all(a < b + 1e-3 for a, b in itertools.pairwise(colder)), (gas, s)


def test_liquid_let_out_leaves_the_full_can_at_19_9_degrees():
    wet = replace(FULL, tap="liquid")
    assert f"{after(wet, 10).t_c:.1f}" == "19.9" and "bei 19.9 °C" in said("sweet.liquid")
    now = after(wet, 10)
    assert f"{now.evaporated_g / now.sprayed_g:.3f}" == "0.014" and "0.014 g" in said("model.liquid")


def test_the_can_stops_at_the_boiling_point_and_then_hardly_blows():
    for gas, boiling in (("isobutane", "−11.7"), ("r134a", "−26.1"), ("butane", "−0.5")):
        assert f"{engine.boiling_c(gas):.1f}".replace("-", "−") == boiling and f"{boiling} °C" in said("sweet.floor")
        samples = run(engine.Can(gas=gas, fill_g=60.0, flow_g_s=1.5))
        assert min(x.t_c for x in samples) > engine.boiling_c(gas) - 0.02
    last = run(replace(LOW, flow_g_s=1.5))[-1]
    assert last.t_c == pytest.approx(engine.boiling_c("isobutane"), abs=0.05)
    # What still leaves is what the air's warmth evaporates, NIST's 365 J/g at the boiling point.
    assert last.flow_g_s == pytest.approx(engine.AIR_W_K * (20 - last.t_c) / 365, rel=0.03)


def test_the_pressure_falls_from_3_0_to_1_6_bar_at_0_degrees_and_to_the_air_s_at_the_boiling_point():
    assert f"{after(PAGE, 0).bar:.1f}" == "3.0" and "20 °C 3.0 bar" in said("model.pressure")
    at_zero = min(run(PAGE), key=lambda x: abs(x.t_c))
    assert f"{at_zero.bar:.1f}" == "1.6" and "bei 0 °C noch 1.6 bar" in said("model.pressure")
    assert run(replace(LOW, flow_g_s=1.5))[-1].bar == pytest.approx(1.01325, abs=0.002)
    flows = [x.flow_g_s for x in run(PAGE)]
    assert flows[0] == pytest.approx(1) and flows == sorted(flows, reverse=True)


def test_the_throat_is_at_the_speed_of_sound_above_1_7_times_the_air_s_pressure():
    for g in engine.GAMMA.values():
        assert f"{((g + 1) / 2) ** (g / (g - 1)):.1f}" in ("1.7", "1.8")
    assert "etwa 1.7-mal" in said("computed.nozzle")


def test_the_shut_can_takes_15_minutes_to_warm_up_by_half_and_the_air_gives_13_w_at_most():
    minutes = rewarm_min(FULL, after(FULL, 60))
    assert minutes is not None and f"{minutes:.0f}" == "15" and "sind es 15 Minuten" in said("computed.half")
    assert rewarm_min(FULL, after(FULL, 0)) is None
    assert f"{engine.AIR_W_K * (20 + 11.7):.0f}" == "13" and "nur 13 W" in said("computed.half")
    assert "334 W" in said("computed.half") and "Sprühen mit 1 g/s" in said("computed.half")


def test_a_can_mists_over_below_9_degrees_in_a_room_at_20_with_half_the_humidity():
    assert f"{dew_point_c(0.5 * saturation_pa(20.0)):.0f}" == "9" and "als etwa 9 °C" in said("model.frost")


def test_adams_canister_cooled_by_less_than_half_of_what_its_grams_would_make_it():
    # 7 g of 114 g evaporated, 85 g of steel; 7 °F measured with the canister half full, 3 °F with it full.
    by_hand = 7 * 386 / (114 * BUTANE_C + STEEL_J_K)
    assert 8.5 < by_hand < 9 and "fast 9 °C" in said("computed.measured")
    half, full = 7 * 5 / 9, 3 * 5 / 9
    assert f"{half:.0f}" == "4" and half < by_hand / 2 and 1.6 < full < 2 and "knapp 2 °C" in said("computed.measured")


def test_the_balance_loses_nothing():
    """The heat of what evaporated, less the air's, is what liquid, steel and vapour gave up: reckoned from NIST's heat capacity."""
    now = after(FULL, 30)
    air = sum(engine.AIR_W_K * (20 - x.t_c) * 0.5 for x in run(FULL, 30))
    mean = (2.3982 + 2.31) / 2
    given = ((250 - now.sprayed_g / 2) * mean + STEEL_J_K) * (20 - now.t_c)
    assert 1000 * now.heat_kj - air == pytest.approx(given, rel=0.02)


def test_a_step_half_as_long_changes_nothing_to_speak_of(monkeypatch: pytest.MonkeyPatch):
    cans = [PAGE, replace(LOW, flow_g_s=1.5), replace(PAGE, gas="r134a"), replace(PAGE, tap="liquid")]
    before = [after(can, 20).t_c for can in cans]
    monkeypatch.setattr(engine, "STEP_S", 0.025)
    monkeypatch.setattr(engine, "STEPS_PER_SAMPLE", 20)
    for can, t_c in zip(cans, before, strict=True):
        assert after(can, 20).t_c == pytest.approx(t_c, abs=0.05)


def test_the_run_ends_where_the_liquid_does():
    dry = replace(LOW, tap="liquid", flow_g_s=1.5, room_c=30.0)
    samples = run(dry)
    assert figures(dry, samples).dry_s == samples[-1].s == 13.5
    assert moment(samples, 60) == samples[-1] and samples[-1].liquid_l < 0.005
    assert figures(PAGE, run(PAGE)).dry_s is None


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"gas": "air"}, "butane, isobutane or r134a"),
        ({"tap": "foam"}, "vapour or liquid"),
        ({"fill_g": 29.0}, "30 to 250 g"),
        ({"fill_g": math.nan}, "30 to 250 g"),
        ({"flow_g_s": 1.6}, "0.2 to 1.5 g/s"),
        ({"room_c": 4.0}, "5 to 30 °C"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_moment_off_the_clock():
    samples = run(PAGE, 1.0)
    for s in (-1.0, 60.1, math.nan):
        with pytest.raises(ValueError, match="0 to 60 s"):
            moment(samples, s)
        with pytest.raises(ValueError, match="0 to 60 s"):
            run(PAGE, s)


def test_every_check_holds():
    found = {r.key: r for r in results("spraycan")}
    assert list(found) == ["boiling", "pressure", "latent", "cooling", "liquid", "warming"]
    for r in found.values():
        assert abs(r.measured / r.expected - 1) <= r.tolerance, r.key
    # The grams the hand reckonings take from the page.
    assert f"{after(FULL, 10).sprayed_g:.2f}" == "9.27"
    assert f"{after(replace(FULL, tap='liquid'), 10).sprayed_g:.2f}" == "9.99"
    assert f"{250 - after(FULL, 60).sprayed_g:.1f}" == "209.6"
