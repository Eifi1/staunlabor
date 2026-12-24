"""Why carrots are orange (``dye_colour.py``): every figure the page ``dyecolour`` states, the
engine's rules at their ends, and what the sources measured."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import dyecolour as checks
from staunlabor.domain.experiments import dye_colour as d


def shown(bonds: int, rings: int = 0, amount: float = 1.0) -> d.DyecolourFigures:
    return d.figures(d.Setup(bonds, rings, amount))


def test_the_page_starts_with_a_short_clear_chain():
    f = d.figures(d.Setup())
    assert (f.electrons, f.name) == (6, "clear")
    assert f.wavelength_nm == pytest.approx(284, abs=0.5)


def test_the_growing_chain_goes_from_clear_by_yellow_and_orange_to_red():
    names = [shown(n).name for n in range(3, 16)]
    assert names == ["clear"] * 4 + ["yellow"] * 3 + ["orange"] * 3 + ["red"] * 3


def test_the_longer_the_chain_the_smaller_the_jump_and_the_longer_the_wave():
    chain = [shown(n) for n in range(3, 16)]
    waves = [f.wavelength_nm for f in chain]
    assert waves == sorted(waves)
    jumps = [f.box_ev for f in chain]
    assert jumps == sorted(jumps, reverse=True)
    assert [round(w) for w in waves] == [284, 324, 356, 383, 405, 424, 440, 454, 466, 477, 487, 495, 503]


def test_eleven_double_bonds_have_the_numbers_the_text_names():
    f = shown(11)
    assert f.gap_ev == pytest.approx(1.81, abs=0.005)
    assert f.box_ev == pytest.approx(0.85, abs=0.005)
    assert f.length_nm == pytest.approx(3.2, abs=0.05)
    assert round(f.box_nm) == 1465
    assert f.jump_ev == pytest.approx(f.gap_ev + f.box_ev)


def test_the_gap_is_the_least_squares_fit_to_the_five_open_carotenes():
    """Of all gaps in steps of 0.01 eV, 1.90 leaves the least sum of squares over the five peaks, in nanometres."""

    def missed(gap: float) -> float:
        jumps = [(gap * (1 - 1 / (2 * n)) + d.box_ev(n), nm) for n, nm in d.OPEN_CHAINS]
        return sum((d.wavelength_nm(ev) - nm) ** 2 for ev, nm in jumps)

    assert min((k / 100 for k in range(150, 231)), key=missed) == d.GAP_EV


def test_every_open_carotene_lies_within_nine_nanometres_of_the_calculation():
    assert len(d.OPEN_CHAINS) == 5
    off = [abs(shown(n).wavelength_nm - nm) for n, nm in d.OPEN_CHAINS]
    assert 8 < max(off) < 9


def test_the_ring_rule_is_fitted_to_beta_carotene_and_lutein_is_its_test():
    (lutein_n, lutein_rings, lutein), (beta_n, beta_rings, beta) = d.RINGED
    assert (lutein, beta) == (445, 452) and d.RING_SHARE == 0.43
    assert shown(beta_n, beta_rings).wavelength_nm == pytest.approx(beta, abs=0.05)
    assert round(shown(lutein_n, lutein_rings).wavelength_nm) == 446


def test_the_carrots_dye_is_orange_from_half_a_centimetre_on_and_yellow_in_a_thin_layer():
    assert shown(11, 2, 0.5).name == "orange" and shown(11, 2, 3.0).name == "orange"
    assert shown(11, 2, 0.45).name == "yellow" and shown(11, 2, 0.05).name == "yellow"


def test_the_rings_let_more_green_through_so_the_colour_moves_from_red_to_yellow():
    beta, lycopene = shown(11, 2), shown(11)
    assert beta.colour[1] > lycopene.colour[1] + 0.05
    assert lycopene.name == "orange"


def test_one_centimetre_of_carrot_lets_no_violet_and_blue_through():
    f = shown(11, 2)
    assert f.absorbance == pytest.approx(21.5, abs=0.05)
    assert round(1000 * d.CARROT_G, 1) == 8.3
    assert max(d.through(f.jump_ev, f.absorbance, nm) for nm in range(380, 491)) < 1e-4
    assert d.through(f.jump_ev, f.absorbance, 580) > 0.99


def test_even_an_endless_chain_swallows_no_red_beyond_653_nanometres():
    assert round(d.wavelength_nm(d.GAP_EV)) == 653
    assert d.wavelength_nm(d.jump_ev(1e6)) == pytest.approx(d.wavelength_nm(d.GAP_EV), rel=1e-5)


def test_the_bare_box_comes_near_the_cyanines_without_any_fitting():
    # 6 + 2k electrons on as many bond lengths fill half as many levels; light lifts one to the next.
    off = []
    for pairs, nm in d.CYANINES:
        electrons = 6 + 2 * pairs
        long = electrons * d.BOND_NM
        jump = d.level_ev(electrons / 2 + 1, long) - d.level_ev(electrons / 2, long)
        off.append(d.wavelength_nm(jump) / nm - 1)
    assert [round(100 * o) for o in off] == [-23, -19, -11, -7]
    assert off == sorted(off)
    assert d.CYANINES[-1] == (3, 758)


def test_the_levels_grow_with_the_square_and_halving_the_box_costs_four_times_as_much():
    assert d.level_ev(3, 1.0) == pytest.approx(9 * d.level_ev(1, 1.0))
    assert d.level_ev(1, 0.5) == pytest.approx(4 * d.level_ev(1, 1.0))
    assert d.box_ev(9) == pytest.approx(d.level_ev(10, d.length_nm(9)) - d.level_ev(9, d.length_nm(9)))
    assert d.length_nm(9) == pytest.approx(19 * 0.139)


def test_the_band_is_nothing_far_below_its_peak_and_one_there():
    assert d.band(-0.6) == 0.0
    assert max(d.BAND) == pytest.approx(1.0, abs=0.02)
    assert d.BAND_FROM_EV + d.BAND_STEP_EV * d.BAND.index(max(d.BAND)) == pytest.approx(0, abs=1e-9)
    assert d.band(5.0) == d.BAND[-1]
    middle = d.BAND_FROM_EV + 10.5 * d.BAND_STEP_EV
    assert d.band(middle) == pytest.approx((d.BAND[10] + d.BAND[11]) / 2)


def test_phytoene_and_lycopene_have_the_same_40_carbons_and_differ_by_hydrogen_alone():
    # Wikipedia's "Phytoene" and "Lycopene": C40H64 and C40H56; beta-carotene, C40H56 too, weighs 536.888 g/mol.
    phytoene, lycopene = (40, 64), (40, 56)
    assert phytoene[0] == lycopene[0] == 40 and phytoene[1] - lycopene[1] == 8
    assert lycopene[0] * 12.011 + lycopene[1] * 1.008 == pytest.approx(536.888, abs=0.001)


def test_a_colours_name_follows_its_hue_and_faint_pink_is_red():
    assert d.colour_name((1.0, 1.0, 1.0)) == "clear"
    assert d.colour_name((1.0, 0.0, 0.0)) == "red"
    assert d.colour_name((1.0, 0.65, 0.0)) == "orange"
    assert d.colour_name((1.0, 1.0, 0.0)) == "yellow"
    assert shown(15, 0, 0.05).name == "red"


@pytest.mark.parametrize("bonds", [2, 16])
def test_a_chain_out_of_bounds_is_refused(bonds):
    with pytest.raises(ValueError, match="3 to 15 double bonds"):
        d.Setup(bonds)


@pytest.mark.parametrize("rings", [-1, 3])
def test_a_third_ring_is_refused(rings):
    with pytest.raises(ValueError, match="none to 2 rings"):
        d.Setup(11, rings)


@pytest.mark.parametrize("amount", [0.0, 3.1, math.nan])
def test_no_dye_and_too_much_are_refused(amount):
    with pytest.raises(ValueError, match=r"0\.05 to 3"):
        d.Setup(11, 0, amount)


def test_the_checks_measure_what_their_words_say():
    held = {case.key: (case.expected(), case.measured()) for case in checks.CASES}
    assert held["kuhn"][0] == pytest.approx(405, abs=0.5)
    assert held["levels"][0] == pytest.approx(1.02, abs=0.005)
    assert held["levels"][0] * d.CHARGE_C == pytest.approx(1.641e-19, rel=5e-4)
    assert held["carrot"][0] == pytest.approx(21.5, abs=0.05)
    micromoles = 8.285e-3 / 536.888 * 1e6
    assert micromoles == pytest.approx(15.43, abs=0.005)
    for case in checks.CASES:
        expected, measured = held[case.key]
        assert abs(measured / expected - 1) <= case.tolerance, case.key
    assert abs(held["phytoene"][1] / 286 - 1) == pytest.approx(0.007, abs=0.001)
    assert abs(held["lycopene"][1] / 472 - 1) == pytest.approx(0.013, abs=0.001)
    assert abs(held["lutein"][1] / 445 - 1) == pytest.approx(0.003, abs=0.001)
