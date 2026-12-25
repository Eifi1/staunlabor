"""Is the crown gold?: every figure the page's prose states, and the model against the sources and its own torques.

The words themselves are read here too: the numbers asserted below stand in the seven catalogues.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crown_density as engine
from staunlabor.domain.experiments.crown_density import Crown, figures

pytestmark = pytest.mark.unit

PAGE = Crown()
GOLD_ONLY = Crown(share=0.0)
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/crown"
WITH_COMMA = ("es", "fr", "it", "hu")
#: Dry air at sea level, g/cm³, 1.2 kg/m³.
AIR = 0.0012


def test_the_page_s_crown_is_rorres_s_1000_g_with_300_g_of_silver():
    assert Crown(1000.0, "silver", 0.3, 0.0, 20.0) == PAGE
    f = figures(PAGE, 1.0)
    assert f"{f.crown_cm3:.1f}" == "64.8" and f"{f.gold_cm3:.1f}" == "51.8"
    assert f"{f.crown_g:.1f}" == "935.2" and f"{f.gold_g:.1f}" == "948.2"


def test_in_air_both_sides_weigh_the_same_and_the_beam_stands_level():
    for crown in (PAGE, GOLD_ONLY, Crown(metal="copper", share=1.0, air_cm3=20.0)):
        f = figures(crown, 0.0)
        assert f.crown_g == f.gold_g == crown.mass_g
        assert f.lighter_g == f.tilt_rad == f.end_mm == 0.0


def test_under_water_the_crown_is_13_0_g_lighter_and_its_end_rises_by_63_mm():
    f = figures(PAGE, 1.0)
    assert f"{f.lighter_g:.1f}" == "13.0" and f"{f.extra_cm3:.0f}" == "13"
    assert f.lighter_g == pytest.approx(f.gold_g - f.crown_g, abs=1e-10)
    assert f"{math.degrees(f.tilt_rad):.1f}" == "14.6" and f"{f.end_mm:.0f}" == "63"
    # The drawing goes to 15 degrees, past what this crown needs.
    assert math.degrees(f.tilt_rad) < 15


def test_the_story_s_way_shows_0_41_mm_and_1_mm_over_the_rim_is_31_cm3():
    f = figures(PAGE, 1.0)
    assert f"{f.level_mm:.2f}" == "0.41"
    assert f.level_mm == pytest.approx(f.crown_rise_mm - f.gold_rise_mm, abs=1e-12)
    film = 0.1 * math.pi * 10**2
    assert f"{film:.0f}" == "31" and film > 2 * f.extra_cm3


def test_the_beam_shows_silver_from_half_a_per_cent_the_water_level_from_72():
    f = figures(PAGE, 1.0)
    assert f"{100 * f.least_balance:.1f}" == "0.5" and f"{100 * f.least_level:.0f}" == "72"
    # At those shares each is a millimetre.
    assert figures(replace(PAGE, share=f.least_balance), 1.0).end_mm == pytest.approx(1.0, rel=1e-9)
    assert figures(replace(PAGE, share=f.least_level), 1.0).level_mm == pytest.approx(1.0, rel=1e-9)
    assert figures(replace(PAGE, share=0.72), 1.0).level_mm < 1 < figures(replace(PAGE, share=0.73), 1.0).level_mm


def test_silver_takes_almost_twice_the_room_of_gold():
    assert 1.8 < engine.GOLD / engine.SILVER < 1.9


def test_pure_gold_stays_level_under_water_to_the_last_bit():
    for mass in (100.0, 333.0, 1000.0, 1999.0, 2000.0):
        for metal in engine.METALS:
            f = figures(Crown(mass, metal, 0.0), 1.0)
            assert f.extra_cm3 == f.end_mm == f.level_mm == f.as_silver == 0.0


def test_a_crown_of_tungsten_moves_the_beam_by_less_than_a_millimetre():
    f = figures(Crown(metal="tungsten", share=1.0), 1.0)
    assert f"{f.lighter_g:.2f}" == "0.13" and f"{f.end_mm:.1f}" == "0.7"
    assert f"{f.crown_cm3:.2f}" == "51.95" and f"{f.gold_cm3:.2f}" == "51.81"
    assert f.least_balance is None and f.least_level is None
    # "Almost exactly as dense": a quarter of a per cent.
    assert 1 - engine.TUNGSTEN / engine.GOLD < 0.003


def test_five_cm3_of_air_on_pure_gold_look_like_11_5_per_cent_of_silver():
    f = figures(replace(GOLD_ONLY, air_cm3=5.0), 1.0)
    assert f"{100 * f.as_silver:.1f}" == "11.5" and f.end_mm > 1
    silver = figures(Crown(share=1.0), 1.0)
    assert f"{silver.crown_cm3:.1f}" == "95.2" and f"{silver.extra_cm3:.1f}" == "43.4"
    assert silver.as_silver == pytest.approx(1.0, rel=1e-12)
    # Copper takes more room than silver.
    assert figures(Crown(metal="copper", share=1.0), 1.0).as_silver > 1


def test_jewellers_gold_comes_to_15_44_beside_the_stated_15_4():
    jewel = Crown(metal="both", share=0.25)
    assert f"{figures(jewel, 1.0).density:.2f}" == "15.44"
    # An eighth each of silver and copper, summed by hand.
    by_hand = 1 / (0.75 / 19.3 + 0.125 / 10.5 + 0.125 / 8.935)
    assert figures(jewel, 1.0).density == pytest.approx(by_hand, rel=1e-12)


def test_two_weighings_give_the_density_and_the_share_of_silver_back():
    for share in (0.0, 0.1, 0.3, 0.9, 1.0):
        f = figures(replace(PAGE, share=share), 1.0)
        density = 1000 / (1000 - f.crown_g)
        assert density == pytest.approx(f.density, rel=1e-10)
        assert (1 / density - 1 / 19.3) / (1 / 10.5 - 1 / 19.3) == pytest.approx(share, abs=1e-10)
        assert f.as_silver == pytest.approx(share, abs=1e-12)


def test_the_beam_rests_where_its_torques_balance():
    assert engine.ARM_M == 0.25 and engine.BEAM_G == 500.0 and engine.HANG_M == 0.025
    for lighter in (0.1, 13.0, 140.0):
        tilt = engine.tilt_rad(lighter)
        assert lighter * 0.25 * math.cos(tilt) == pytest.approx(500 * 0.025 * math.sin(tilt), rel=1e-12)


def test_the_air_s_lift_left_out_is_a_little_over_a_thousandth_of_the_water_s():
    assert 1 < 1000 * AIR / engine.WATER < 1.5


def test_the_crown_rises_with_every_bit_of_light_metal_and_air():
    ends = [figures(replace(PAGE, share=k / 50), 1.0).end_mm for k in range(51)]
    assert ends == sorted(ends) and ends[0] == 0
    airs = [figures(replace(PAGE, air_cm3=float(k)), 1.0).end_mm for k in range(21)]
    assert airs == sorted(airs)


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"metal": "lead"}, "silver, copper, both"),
        ({"mass_g": 99.0}, "100 to 2000 g"),
        ({"mass_g": math.nan}, "100 to 2000 g"),
        ({"share": -0.01}, "0 to 1"),
        ({"air_cm3": 20.5}, "0 to 20 cm³"),
        ({"opening_cm": 9.0}, "10 to 40 cm"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(wrong, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **wrong)


def test_it_refuses_to_let_the_crown_down_further_than_under():
    for dipped in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError, match="let down"):
            figures(PAGE, dipped)


def test_every_check_holds():
    found = {row.key: row for row in results("crown")}
    assert set(found) == {"balance", "level", "jewellery", "tungsten", "air", "tilt"}
    for row in found.values():
        assert row.deviation <= row.tolerance, row.key


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_prose_states_the_asserted_figures(code):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]
    page = words["crown"]
    figures_in = {
        ("sweet", "same"): ("13 cm³", "0.41 mm", "63 mm", "20 cm"),
        ("sweet", "limits"): ("5 cm³", "1000 g", "11.5"),
        ("model", "intro"): ("1000 g", "300 g"),
        ("model", "mixing"): ("15.44", "15.4"),
        ("model", "lift"): ("13.0 g",),
        ("model", "beam_numbers"): ("25 cm", "500 g", "25 mm", "13.0 g", "14.6°", "63 mm", "1 mm", "0.5 %"),
        ("model", "level_numbers"): ("20 cm", "0.41 mm", "1 mm", "31 cm³", "13 cm³", "72 %"),
    }
    for (part, key), numbers in figures_in.items():
        for number in numbers:
            shown = number.replace(".", ",") if code in WITH_COMMA else number
            # Hungarian hangs its endings on the unit: "25 cm-es", "0,5 %".
            assert shown in page[part][key], (part, key, shown)
