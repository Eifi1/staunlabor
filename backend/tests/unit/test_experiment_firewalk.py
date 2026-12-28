"""Embers underfoot: every figure the page states, the closed form against the same step worked in thin layers, and what the
engine refuses. The page's port is held to the same engine by ``simulate.test.ts``.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.firewalk import CASES
from staunlabor.domain.experiments import contact, ember_contact
from staunlabor.domain.experiments.ember_contact import (
    ALUMINIUM,
    BED_C,
    BLOCKS,
    LOOK_M,
    SKIN,
    SKIN_C,
    STEEL,
    Setup,
    ember,
    figures,
    profile_c,
)

pytestmark = pytest.mark.unit

#: NBSIR 81-2320 (1981): "44 °C (the temperature at which injury begins to occur)".
INJURY_C = 44.0
#: Chang and others, Burns 38 (2012) 1079: twelve burned, eight of them second degree or worse on more than 1 % of the body's surface.
KEELUNG = (12, 8, 1.0)
#: Willey on the London council's walks: the years, the oak embers of 1935 in °F, and those who came off unhurt.
LONDON_YEARS = (1935, 1937)
LONDON_F = 800
UNHURT = ("Kuda Bux", "Hussain", "Adcock")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/firewalk"
#: Twelve, eight and three, as each language's text spells them.
SPELT = {
    "de-CH": ("zwölf Menschen", "acht von ihnen", "zweiten Grades", "Drei der Läufer"),
    "en": ("twelve people", "Eight of them", "second degree", "Three of the walkers"),
    "es": ("doce personas", "Ocho de ellas", "segundo grado", "tres de los caminantes"),
    "fr": ("douze personnes", "Huit d’entre elles", "deuxième degré", "trois des marcheurs"),
    "it": ("dodici persone", "Otto di loro", "secondo grado", "tre dei camminatori"),
    "hu": ("tizenkét ember", "Nyolcuknak", "másodfokú", "hárman"),
    "zh": ("十二人", "八人", "二度", "三名行走者"),
}
PAGE = Setup()
END = figures(PAGE, PAGE.step_s)


def test_the_page_starts_with_steel_at_500_degrees_and_half_a_second():
    assert Setup("steel", 500.0, 0.5, 450.0) == PAGE
    assert SKIN_C == 32.0 and LOOK_M == 1e-4


def test_an_ember_has_an_eighth_of_the_skin_s_effusivity_and_steel_nearly_eight_times_it():
    assert f"{END.ember.effusivity:.0f}" == "127"
    assert contact.effusivity(SKIN) == pytest.approx(1000.0)
    assert f"{END.block.effusivity:.0f}" == "7630"
    # Its conductivity a 163rd of the steel's, its density 148.5 kg/m³ a 53rd.
    bed = ember(450.0)
    assert bed.density == pytest.approx(148.5)
    assert f"{STEEL.conductivity / bed.conductivity:.0f}" == "163"
    assert f"{STEEL.density / bed.density:.0f}" == "53"


def test_the_skin_meets_the_embers_at_85_degrees_and_the_steel_at_446():
    assert f"{END.ember.contact_c:.0f}" == "85"
    assert f"{END.block.contact_c:.0f}" == "446"
    # A tenth of a millimetre down, after half a second.
    assert f"{END.ember.below_c:.0f}" == "74"
    assert f"{END.block.below_c:.0f}" == "364"
    # Both far above the 44 °C where injury begins.
    assert END.block.below_c > END.ember.below_c > INJURY_C + 25


def test_the_embers_give_an_eighth_of_the_steel_s_heat():
    assert f"{END.ember.heat_j_m2 / 1e4:.1f}" == "4.2"
    assert f"{END.block.heat_j_m2 / 1e4:.1f}" == "33.0"
    assert f"{END.times:.1f}" == "7.9"
    assert END.times == pytest.approx(END.block.heat_j_m2 / END.ember.heat_j_m2)


def test_the_share_hangs_on_neither_the_heat_of_the_beds_nor_the_time():
    for setup in (replace(PAGE, bed_c=200.0), replace(PAGE, bed_c=600.0), replace(PAGE, step_s=2.0)):
        assert figures(setup, setup.step_s).times == pytest.approx(END.times)
    assert figures(PAGE, 0.1).times == pytest.approx(END.times)


def test_steel_has_given_the_embers_heat_after_8_ms_and_would_do_as_they_do_at_92_degrees():
    assert f"{1000 * END.same_s:.0f}" == "8"
    assert figures(PAGE, END.same_s).block.heat_j_m2 == pytest.approx(END.ember.heat_j_m2)
    assert f"{END.same_c:.0f}" == "92"
    assert contact.contact_c(STEEL, END.same_c, SKIN, SKIN_C) == pytest.approx(END.ember.contact_c)


def test_only_the_embers_outermost_millimetre_gives_its_heat():
    assert f"{1000 * END.ember.drawn_m:.1f}" == "1.0"
    assert f"{1000 * END.block.drawn_m:.1f}" == "2.7"
    aluminium = figures(replace(PAGE, block="aluminium"), 0.5)
    assert f"{1000 * aluminium.block.drawn_m:.0f}" == "13"
    # Four times the time, twice the heat and twice the depth.
    long = figures(replace(PAGE, step_s=2.0), 2.0)
    assert long.ember.heat_j_m2 == pytest.approx(2 * END.ember.heat_j_m2)
    assert long.ember.drawn_m == pytest.approx(2 * END.ember.drawn_m)


def test_granite_and_aluminium_give_6_2_and_8_5_times_the_embers_heat():
    assert f"{figures(replace(PAGE, block='granite'), 0.5).times:.1f}" == "6.2"
    assert f"{figures(replace(PAGE, block='aluminium'), 0.5).times:.1f}" == "8.5"
    assert BLOCKS["aluminium"] is ALUMINIUM


def test_the_assumed_wood_moves_the_embers_between_76_and_103_degrees():
    light, heavy = (figures(replace(PAGE, wood_kg_m3=w), 0.5) for w in (300.0, 900.0))
    assert f"{light.ember.contact_c:.0f}" == "76" and f"{light.times:.1f}" == "9.4"
    assert f"{heavy.ember.contact_c:.0f}" == "103" and f"{heavy.times:.1f}" == "5.8"
    # Eurocode 5's row at 600 °C, 0.176 W/(m·K), 0.28 and 1400 J/(kg·K), instead of the one at 500: 102 instead of 85 °C.
    hotter = contact.Material(conductivity=0.176, density=0.28 * 450, heat_capacity=1400.0)
    assert f"{contact.contact_c(hotter, 500.0, SKIN, SKIN_C):.0f}" == "102"


def test_the_glow_left_out_could_add_a_quarter_at_most():
    """A black surface at 500 °C facing the skin for half a second: 10 kJ/m² of the 42 that conduction brings."""
    glow = 5.670374419e-8 * (500 + 273.15) ** 4 * 0.5
    assert f"{glow / 1e4:.1f}" == "1.0"
    assert 0.23 < glow / END.ember.heat_j_m2 < 0.25


def test_the_words_other_figures():
    # 800 °F of oak embers in London, 1935, as Willey has them: "about 430 °C".
    assert round((LONDON_F - 32) / 1.8, -1) == 430
    # Unweighted, skin at 32 and embers at 500 °C would meet at 266; the conductivities alone would make steel 163 times.
    assert (500.0 + SKIN_C) / 2 == 266.0
    # Aluminium melts at 660 °C, above the slider's end; a block a few centimetres thick holds the 13 mm.
    assert max(BED_C) == 600.0 < 660.0
    # A kilogram of embers holds more heat than one of steel.
    assert ember(450.0).heat_capacity > STEEL.heat_capacity


def test_at_just_44_degrees_the_damage_takes_hours():
    """Takata's rate of damage from 44 to 50 °C, a second, as NBSIR 81-2320 has it in its appendix C; at 1 the skin is burned."""
    rate = 4.322e64 * math.exp(-50_000 / (INJURY_C + 273.15))
    assert 1.5 < 1 / rate / 3600 < 2.5


@pytest.mark.parametrize("code", list(SPELT))
def test_the_burns_and_the_walks_in_london_are_told_as_the_sources_have_them(code: str):
    text = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    sweet = text["experiments"]["firewalk"]["sweet"]
    assert (KEELUNG, len(UNHURT)) == ((12, 8, 1.0), 3)
    burned, badly, degree, unhurt = SPELT[code]
    for said in (burned, badly, degree, "74 °C", "44 °C", "1981"):
        assert said in sweet["burns"], said
    for said in (unhurt, "430 °C", *map(str, LONDON_YEARS)):
        assert said in sweet["london"], said


def _layers(bed: contact.Material, step_s: float) -> tuple[float, float]:
    """The same step in layers of 0.01 mm, explicit in time: the skin's temperature at 0.1 mm, °C, and its heat, J/m²."""
    d = 1e-5
    n = 600
    skin_a, bed_a = contact.diffusivity(SKIN), contact.diffusivity(bed)
    dt = 0.4 * d * d / max(skin_a, bed_a)
    steps = round(step_s / dt)
    dt = step_s / steps
    t = [500.0] * n + [SKIN_C] * n
    between = 2 / (1 / SKIN.conductivity + 1 / bed.conductivity)
    k = [bed.conductivity] * (n - 1) + [between] + [SKIN.conductivity] * (n - 1)
    store = [d * m.density * m.heat_capacity for m in (bed, SKIN)]
    for _ in range(steps):
        flow = [k[i] * (t[i] - t[i + 1]) / d * dt for i in range(2 * n - 1)]
        for i, passed in enumerate(flow):
            t[i] -= passed / store[i >= n]
            t[i + 1] += passed / store[i + 1 >= n]
    heat = sum((c - SKIN_C) * store[1] for c in t[n:])
    return (t[n + 9] + t[n + 10]) / 2, heat


def test_worked_in_thin_layers_the_step_on_the_embers_comes_out_the_same():
    below_c, heat = _layers(ember(450.0), 0.05)
    now = figures(PAGE, 0.05).ember
    assert below_c == pytest.approx(now.below_c, abs=0.2)
    assert heat == pytest.approx(now.heat_j_m2, rel=0.01)


def test_the_profile_joins_at_the_surface_and_is_each_body_s_own_before_the_touch():
    bed = ember(450.0)
    assert profile_c(bed, 500.0, 0.0, 0.5) == pytest.approx(END.ember.contact_c)
    assert profile_c(bed, 500.0, -1e-12, 0.5) == pytest.approx(END.ember.contact_c, abs=1e-3)
    assert profile_c(bed, 500.0, 1e-3, 0.0) == SKIN_C and profile_c(bed, 500.0, -1e-3, 0.0) == 500.0
    # Three millimetres into the bed an ember is still as hot as before.
    assert profile_c(bed, 500.0, -3e-3, 0.5) == pytest.approx(500.0, abs=0.02)
    start = figures(PAGE, 0.0)
    assert start.ember.heat_j_m2 == 0.0 and start.ember.below_c == SKIN_C and start.times == pytest.approx(END.times)


def test_it_refuses_what_lies_outside_the_page():
    for change in ({"block": "wood"}, {"bed_c": 199.0}, {"bed_c": 601.0}, {"step_s": 0.05}, {"step_s": 2.1}):
        with pytest.raises(ValueError):
            replace(PAGE, **change)
    for wood in (299.0, 901.0, math.nan):
        with pytest.raises(ValueError):
            replace(PAGE, wood_kg_m3=wood)
    for t_s in (-0.1, 0.51):
        with pytest.raises(ValueError):
            figures(PAGE, t_s)


def test_the_checks_stand_and_say_the_page_s_figures():
    checked = {case.key: case for case in CASES}
    assert list(checked) == ["conducts", "touching", "drawn", "heat", "below", "steel"]
    assert f"{checked['conducts'].measured():.1f}" == "4.4"
    assert f"{checked['touching'].expected():.1f}" == "84.6"
    assert f"{1000 * checked['drawn'].expected():.3f}" == "1.005"
    assert f"{checked['heat'].expected():.0f}" == "41974"
    assert f"{checked['below'].expected():.1f}" == "74.2"
    assert f"{checked['steel'].expected():.2f}" == "7.87"
    for case in CASES:
        off = abs(case.measured() - case.expected()) / case.expected()
        assert off <= case.tolerance, case.key
    assert ember_contact.CHAR_W_MK == 0.09
    assert {"conducts", "steel"} <= {r.key for r in results("firewalk")}
