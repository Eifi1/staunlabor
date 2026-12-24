"""Pictures made of dust (``xerography.py``): every figure the page's words state, the sources' tables, and the bounds."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks.copier import CASES
from staunlabor.domain.experiments import xerography as e

START = e.Machine()


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case):
    expected = case.expected()
    assert abs(case.measured() - expected) <= case.tolerance * abs(expected)


def test_the_model_is_set_by_one_layer_and_foretells_the_other_four_within_nine_per_cent():
    told = [e.light_to(e.Machine(layer_um=layer), 350) for layer, _ in e.MEASURED]
    assert [round(light, 1) for light in told] == [4.5, 3.3, 2.6, 2.3, 2.0]
    assert [measured for _, measured in e.MEASURED] == [4.5, 3.6, 2.6, 2.3, 2.0]
    off = [abs(light / measured - 1) for light, (_, measured) in zip(told, e.MEASURED, strict=True)]
    assert max(off) == pytest.approx(0.09, abs=0.002)
    assert sorted(off)[-2] < 0.02


def test_the_closed_form_solves_the_equation_of_the_light():
    """``dV/dX = −k·d·(V/d)^n`` in small steps, ``k`` taken from the start's slope."""
    left = 1 - e.FIELD_POWER
    k = e.fall_rate(25) / left / 25 ** (1 - e.FIELD_POWER)
    volts, step = 700.0, 1e-4
    for _ in range(30_000):
        middle = volts - step / 2 * k * 25 * (volts / 25) ** e.FIELD_POWER
        volts -= step * k * 25 * (middle / 25) ** e.FIELD_POWER
    assert volts == pytest.approx(e.potential_v(START, 3.0), rel=1e-6)
    # And the form the page prints: V0·(1 − X/X0)^(1/(1 − n)).
    clear = e.light_to(START, 0)
    assert 700 * (1 - 3 / clear) ** (1 / left) == pytest.approx(volts, rel=1e-6)


def test_the_first_copy_has_a_clean_white_and_a_full_black():
    shown = e.figures(START)
    assert round(shown.black.potential_v) == 640
    assert round(shown.black.contrast_v) == 490
    assert shown.white.potential_v == 0
    assert shown.black.toner_g_m2 == e.MOST_TONER_G_M2
    assert round(shown.black.grains_mm2) == 40_000
    assert round(100 * shown.black.covered) == 79
    assert shown.white.toner_g_m2 == shown.pale.toner_g_m2 == 0
    # The light grey is gone, the dark one nearly black.
    assert round(100 * shown.dark.covered) == 76


def test_the_bias_saves_light_4_6_instead_of_7_6():
    shown = e.figures(START)
    assert round(shown.clean_mj, 1) == 4.6
    assert round(shown.clear_mj, 1) == 7.6
    assert e.figures(e.Machine(light_mj=4.7)).white.toner_g_m2 == 0
    assert e.figures(e.Machine(light_mj=4.5)).white.toner_g_m2 > 0
    assert e.figures(e.Machine(light_mj=4.7, bias_v=0)).white.toner_g_m2 > 0


def test_photographs_come_out_hard_because_greys_live_between_38_and_58_per_cent():
    shown = e.figures(START)
    assert round(shown.full_v) == 147
    darkest = e.light_to(START, START.bias_v + shown.full_v) / START.light_mj
    assert round(100 * darkest) == 38
    assert round(100 * shown.clean_mj / START.light_mj) == 58
    assert e.patch(START, 0.38).toner_g_m2 == e.MOST_TONER_G_M2
    assert e.patch(START, 0.39).toner_g_m2 < e.MOST_TONER_G_M2
    assert e.patch(START, 0.57).toner_g_m2 > 0
    assert e.patch(START, 0.58).toner_g_m2 == 0


def test_the_toner_makes_up_the_voltage_it_was_taken_up_against():
    a, b = e.layer_terms(25)
    for contrast in (1.0, 50.0, 146.0):
        toner = e.toner_g_m2(contrast, 25)
        assert toner < e.MOST_TONER_G_M2
        assert a * toner**2 + b * toner == pytest.approx(contrast)
    assert e.toner_g_m2(200, 25) == e.MOST_TONER_G_M2


def test_a_photon_in_two_and_a_half_takes_a_charge_away():
    assert round(100 * e.figures(START).yield_share) == 40
    assert e.figures(START).field_v_um == 28


def test_a_conducting_surface_holds_a_grain_with_nearly_a_thousand_times_its_weight():
    grain = e.grain()
    assert round(grain.pull_n * 1e9, 1) == 1.9
    assert round(grain.weight_n * 1e9, 3) == 0.002
    assert round(grain.times, -1) == 960


def test_the_drum_s_insulating_layer_holds_a_grain_half_as_strongly_some_five_hundred_times_its_weight():
    """The method of images for a charge before an insulating layer with metal under it: the layer's own image, and the
    metal's, seen through the layer again and again (derived here)."""
    image = (e.DRUM_PERMITTIVITY - 1) / (e.DRUM_PERMITTIVITY + 1)
    away = e.GRAIN_UM
    metal = sum((1 - image**2) * (-image) ** n * (away / (away + 2 * (n + 1) * 25)) ** 2 for n in range(50))
    assert round(image, 2) == 0.53
    assert 0 < metal < 0.02
    assert round(e.grain().times * (image + metal), -2) == 500


def test_a_grain_s_charge_is_the_lecture_s_16_microcoulombs_a_gram():
    micro_c_g = e.GRAIN_CHARGES * e.CHARGE_C / (e.GRAIN_KG * 1000) * 1e6
    assert micro_c_g == pytest.approx(16, abs=0.05)


def test_the_canon_patent_s_table_follows_from_its_formula_with_a_layer_of_40_micrometres():
    """95 % of 200 V, for three of its entries: the toner (g/m²), its height (µm), its charge (µC/g)."""
    for toner, high, charge in ((5, 8.04, 60.0), (6.5, 10.07, 43.0), (8, 12.09, 32.8)):
        per_charge = high * 1e-6 / (2 * e.EPS0_F_M * 2.5) + 40e-6 / (e.EPS0_F_M * 10)
        assert charge * 1e-6 * toner * per_charge == pytest.approx(190, abs=0.4)


def test_a_thicker_layer_needs_less_light():
    lights = [e.light_to(e.Machine(layer_um=layer), 150) for layer in (10, 25, 40)]
    assert lights == sorted(lights, reverse=True)


@pytest.mark.parametrize(
    ("machine", "words"),
    [
        ({"charge_v": 100.0}, "blank"),
        ({"charge_v": 0.0, "bias_v": 0.0}, "blank"),
        ({"light_mj": 0.0}, "same"),
        ({"light_mj": 2.0}, "same"),
        ({"light_mj": 4.0}, "veil"),
        ({"charge_v": 250.0}, "weak"),
        ({"light_mj": 16.0}, "bright"),
        ({"bias_v": 0.0}, "greys"),
        ({}, "clean"),
    ],
)
def test_the_page_s_verdicts_each_come_at_some_setting(machine, words):
    shown = e.figures(e.Machine(**machine))
    black, dark, pale, white = (p.toner_g_m2 for p in (shown.black, shown.dark, shown.pale, shown.white))
    assert black >= dark >= pale >= white >= 0
    assert {
        "blank": black == 0,
        "same": white == black > 0,
        "veil": 0 < white < black,
        "weak": white == 0 < black < e.MOST_TONER_G_M2,
        "bright": dark == 0 and black == e.MOST_TONER_G_M2,
        "greys": pale > 0 and white == 0,
        "clean": dark > 0 and pale == 0,
    }[words]


def test_no_charge_draws_nothing_and_needs_no_light():
    shown = e.figures(e.Machine(charge_v=0, bias_v=0))
    assert (shown.clean_mj, shown.clear_mj, shown.yield_share, shown.black.covered) == (0, 0, 0, 0)


@pytest.mark.parametrize(
    ("machine", "words"),
    [
        ({"charge_v": 901.0}, "0 to 900 V"),
        ({"light_mj": -0.1}, "0 to 20 mJ"),
        ({"bias_v": math.nan}, "0 to 400 V"),
        ({"layer_um": 9.0}, "10 to 40 µm"),
    ],
)
def test_it_refuses_what_no_drum_is(machine, words):
    with pytest.raises(ValueError, match=words):
        e.Machine(**machine)


def test_a_tone_throws_back_no_more_than_all_the_light():
    for reflects in (-0.1, 1.1, math.inf):
        with pytest.raises(ValueError, match="0 to 1"):
            e.patch(START, reflects)


def test_the_check_cases_steps_hold():
    a, b = e.layer_terms(25)
    assert (round(a * 64), round(b * 8)) == (37, 110)
    over = 40_000 * math.pi * 0.0035**2
    assert (round(over, 2), round(math.exp(-over), 2)) == (1.54, 0.21)
    assert round(math.pi * 3.5**2, 1) == 38.5
    capacity = e.EPS0_F_M * e.DRUM_PERMITTIVITY / 25e-6
    photon_ev = e.PLANCK_J_S * e.LIGHT_M_S / 550e-9 / e.CHARGE_C
    slope = 700 * (1 - 2**-0.6) / (0.6 * 2.6e-3)
    assert (round(capacity * 1e6, 2), round(photon_ev, 2), round(slope, -2)) == (1.17, 2.25, 152_700)
    assert round(capacity * slope * photon_ev, 2) == 0.40
