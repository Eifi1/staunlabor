"""The vacuum cleaner without a bag: the engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: what one, four and twelve cyclones hold
back, the pull, the cut size, the pressure lost, where the model gives nothing; the readings the page quotes; the refusals; the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dust_cyclone as engine
from staunlabor.domain.experiments import dustcyclone_figures as figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
FOUR = replace(PAGE, cyclones=4, wide_cm=5.0)
TWELVE = replace(PAGE, cyclones=12, wide_cm=3.0)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/dustcyclone/de-CH.json"

#: Readings the page quotes and does not compute (read on 2026-12-26): Cimbala's lesson 12 B; Ramachandran, Dirgo and Leith (1990),
#: table 1; the EPA's knowledge base, "Cyclone"; Ahn and others, Korean J. Chem. Eng. 23 (2006) 925, abstract; Wikipedia,
#: "Cyclonic separation" and "James Dyson".
QUOTED = {
    "play.dust_hint": ("Für Holzstaub rechnet eine Vorlesung mit 730",),
    "model.cut": ("etwa sechs Runden",),
    "model.filter": ("für Teilchen über 10 µm und oft als Vorreiniger",),
    "computed.pressure": (
        "an 98 gemessene Zyklone",
        "von fast dieser Form wurden 7.6 gemessen",
        "waren es 5.7 und 6.5",
    ),
    "sweet.measured": ("bei 1 m³ Luft in der Minute die Hälfte der Teilchen von 1.5 µm",),
    "sweet.sawmill": ("Ende der 1970er-Jahre", "rund 5127 Prototypen kam 1983"),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["dustcyclone"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def caught(s: engine.Setup, **change: float) -> float:
    """What stays in the cyclones, in per cent."""
    share = figures(replace(s, **change)).caught
    assert share is not None
    return 100 * share


def cut(s: engine.Setup) -> float:
    size = figures(s).cut_um
    assert size is not None
    return size


@pytest.mark.parametrize("key", QUOTED)
def test_the_page_quotes_its_sources_figures(key: str):
    assert all(part in said(key) for part in QUOTED[key])


def test_one_cyclone_holds_62_per_cent_four_small_ones_77_and_twelve_84():
    assert [f"{caught(s):.0f}" for s in (PAGE, FOUR, TWELVE)] == ["62", "77", "84"]
    assert PAGE.dust_kg_m3 == 1500 and "mit 1500 kg/m³ an" in said("sweet.small")
    assert "62 % der Körner mit 3 µm" in said("sweet.small")
    assert "sind es 77 %" in said("sweet.small") and "sind es 84 %" in said("sweet.small")


def test_four_of_half_the_width_have_the_same_air_speed_and_the_same_loss():
    one, four = figures(PAGE), figures(FOUR)
    assert four.speed_m_s == pytest.approx(one.speed_m_s, rel=1e-12)
    assert four.pressure_pa == pytest.approx(one.pressure_pa, rel=1e-12)
    assert four.pull_g == pytest.approx(2 * one.pull_g, rel=1e-12)
    assert "bei gleichem Tempo und gleichem Druckverlust" in said("sweet.small")
    assert "der Zug doppelt so stark" in said("sweet.why")


def test_at_the_same_speed_the_cut_size_goes_as_the_root_of_the_width():
    assert cut(PAGE) / cut(FOUR) == pytest.approx(math.sqrt(2), rel=1e-12)
    assert f"{cut(PAGE):.1f}" == "2.3" and f"{cut(FOUR):.1f}" == "1.6"
    assert "bei 1.6 statt 2.3 µm" in said("sweet.why") and "Hier sind das 2.3 µm" in said("model.cut")


def test_the_pull_is_some_380_times_gravity():
    assert round(figures(PAGE).pull_g, -1) == 380
    assert "rund 380-mal so stark wie die Schwerkraft" in said("model.drift")


def test_of_large_grains_nearly_all_stay_and_of_small_ones_few():
    assert f"{caught(PAGE, grain_um=10.0):.0f}" == "95" and f"{caught(PAGE, grain_um=1.0):.0f}" == "16"
    assert "von Körnern mit 10 µm 95 %, von solchen mit 1 µm nur 16 %" in said("model.share")


def test_a_grain_of_the_cut_size_gets_from_the_inlets_middle_to_the_wall_in_six_turns():
    size = cut(PAGE)
    f = figures(replace(PAGE, grain_um=size))
    assert f.turns == pytest.approx(6.0, rel=1e-12) and f.caught == pytest.approx(0.5, rel=1e-12)
    # Its drift by Stokes, over six turns at the wall: half of the inlet's 2.5 cm.
    drift = (1500 - 1.184) * (size * 1e-6) ** 2 / (18 * 1.849e-5) * f.speed_m_s**2 / 0.05
    assert drift * 6 * 2 * math.pi * 0.05 / f.speed_m_s == pytest.approx(0.0125, rel=1e-9)
    # Half the size, a quarter of the drift: four times the turns.
    assert figures(replace(PAGE, grain_um=size / 2)).turns == pytest.approx(24.0, rel=1e-12)


def test_without_mixing_all_grains_over_1_4_cut_sizes_would_stay():
    """Such a grain crosses the whole inlet's width; the fitted curve has two thirds of them caught."""
    f = figures(replace(PAGE, grain_um=math.sqrt(2) * cut(PAGE)))
    assert f.turns == pytest.approx(3.0) and f.caught == pytest.approx(2 / 3)
    assert "mehr als 1.4-mal so gross" in said("computed.way")


def test_the_whirl_costs_6_8_velocity_heads():
    f = figures(PAGE)
    assert f"{engine.HEADS:.1f}" == "6.8" and "Die Zahl 6.8" in said("computed.pressure")
    assert f.pressure_pa == pytest.approx(743, abs=0.5) and f.power_w == pytest.approx(12.6, abs=0.05)
    # The report's formula for the two cyclones of 5.7 and 6.5, in widths: inlet 0.25 by 0.5, pipe 0.5 wide and 1.5 down, 4 high, 2, foot 0.25.
    deep = 20 * 0.25 * 0.5 / 0.5**2 * (1.5 / (4 * 2 * 0.25)) ** (1 / 3)
    assert f"{deep:.1f}" == "9.1" and "für sie gäbe die Formel 9.1" in said("computed.pressure")
    # The lecture's 40.96·ρv² is over ten times the highest of the three measured, 7.6·ρv²/2.
    assert 2 * 40.96 / 7.6 > 10


def test_the_air_is_about_a_cubic_metre_a_minute():
    assert PAGE.air_l_s * 60 / 1000 == pytest.approx(1.0, abs=0.05)
    assert "17 L in der Sekunde sind rund 1 m³ in der Minute" in said("play.air_hint")


def test_the_model_says_nothing_in_a_calm_nor_in_a_gale():
    calm, gale = replace(PAGE, wide_cm=50.0), replace(PAGE, wide_cm=3.0)
    assert (figures(calm).state, figures(gale).state) == ("calm", "gale")
    assert figures(calm).pull_g < 1 and figures(gale).speed_m_s > 100
    for s in (calm, gale):
        f = figures(s)
        assert (f.cut_um, f.caught, f.turns, f.pressure_pa, f.power_w) == (None,) * 5


def test_it_refuses_what_is_off_the_sliders():
    wrong = {
        "grain_um": ((0.4, 101.0, math.nan), "0.5 to 100 µm"),
        "cyclones": ((0, 1.5, 25), "1 to 24 whole"),
        "wide_cm": ((1.9, 51.0, math.nan), "2 to 50 cm"),
        "air_l_s": ((4.0, 601.0, math.nan), "5 to 600 litres"),
        "dust_kg_m3": ((499.0, 3001.0, math.nan), "500 to 3000 kg"),
    }
    for name, (values, says) in wrong.items():
        for value in values:
            with pytest.raises(ValueError, match=says):
                replace(PAGE, **{name: value})


def test_every_check_holds_and_the_weak_ones_are_known():
    found = {r.key: r for r in results("dustcyclone")}
    assert list(found) == ["cut", "share", "four", "pressure", "walk", "newer"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{found['newer'].expected:.2f}" == "1.77" and f"{found['newer'].measured:.2f}" == "2.33"
    assert "1.8 statt 2.3 µm" in said("computed.newer")
    assert f"{found['pressure'].measured:.1f}" == "6.8"
    assert f"{found['four'].expected:.3f}" == "0.397"
