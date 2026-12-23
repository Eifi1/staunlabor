"""The engine of "One electron after another" against the numbers its page states.

Every figure in the page's catalogue sentences is asserted here: the wavelength, the
speed and the stripes at the page's 600 V and at 50 kV; how far apart Tonomura's and
Bach's electrons travelled; the share of the dots in the bright halves, drawn and
expected; the trick's thousand electrons through each slit; the contrast once the way
is known in part; the molecules' wavelength; the refusals; and the checks held to
their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import electron_figures
from staunlabor.domain.experiments import electron_interference as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
FAST = e.Setup(volts=50_000.0)
ONE = e.Setup(slits="one")

#: Sources' own figures the prose quotes: Tonomura's electrons a second and the metres
#: from the source to the screen; Bach's electrons a second; Eibenberger's molecule, in
#: atomic mass units and m/s, and the wavelength the paper gives it, in fm.
TONOMURA_PER_S, TONOMURA_WAY_M = 1000, 1.5
MOLECULE_AMU, MOLECULE_M_S, MOLECULE_FM = 10_123, 85, 500
AMU_KG = 1.66053906892e-27


def share_bright(setup: e.Setup, count: int, seed: int = e.EXHIBIT_SEED) -> float:
    dots = e.land(e.chances(setup), seed, 0, count)
    return sum(e.is_bright(setup, x) for x, _ in dots) / count


def test_600_volts_give_50_picometres_and_stripes_a_fifth_of_a_millimetre_apart():
    f = electron_figures(PAGE)
    assert round(f.wavelength_pm, 1) == 50.1
    assert round(f.stripe_mm, 2) == 0.18
    assert round(f.speed_km_s, -2) == 14_500
    assert f.contrast == 1 and f.guess == 0.5
    # Bach's slits: 62 nm wide, 272 nm apart; the pictures of 1989.
    assert (PAGE.spacing_nm, e.SLIT_NM) == (272, 62)
    assert e.EXPOSURES == (10, 100, 3000, 20_000, 70_000)


def test_50_kilovolts_give_5_picometres_and_two_fifths_of_the_light_s_speed():
    f = electron_figures(FAST)
    assert round(f.wavelength_pm, 1) == 5.4 and round(f.stripe_mm, 2) == 0.02
    assert round(1000 * f.speed_km_s / e.LIGHT_M_S, 2) == 0.41
    # Without relativity the wave would be 2.4 % too long.
    plain = e.H_J_S / math.sqrt(2 * e.ELECTRON_KG * e.CHARGE_C * 50_000) * 1e12
    assert round(100 * (plain / f.wavelength_pm - 1), 1) == 2.4
    assert round(plain, 2) == 5.48


def test_the_next_electron_is_far_from_started():
    """Tonomura's thousand a second are 124 km apart, in an apparatus of 1.5 m."""
    apart_m = 1000 * e.speed_km_s(50_000.0) / TONOMURA_PER_S
    assert round(apart_m / 1000) == 124
    assert apart_m > 80_000 * TONOMURA_WAY_M


def test_the_film_is_far_enough_behind_the_slits():
    """35·a²/λ, from where the double slit's far-field formula holds to a per cent (slits.py)."""
    longest = max(35 * (e.SLIT_NM * 1e-9) ** 2 / (e.wavelength_pm(v) * 1e-12) for v in (100.0, 600.0, 50_000.0))
    assert longest < 0.03 * e.FILM_M
    assert round(1000 * 35 * (e.SLIT_NM * 1e-9) ** 2 / (e.wavelength_pm(600.0) * 1e-12)) == 3


def test_most_electrons_land_on_the_film_shown():
    whole = e.wavelength_pm(600.0) / e.SLIT_NM  # ∫ sinc² over all x, in mm
    shown = sum(e.hill(PAGE, e.cell_mm(j)) for j in range(e.CELLS)) * 2 * e.HALF_MM / e.CELLS
    assert round(100 * shown / whole) == 91


def test_82_of_100_land_nearer_to_a_bright_line_and_the_drawn_ones_do_too():
    assert round(100 * electron_figures(PAGE).bright) == 82
    assert round(100 * electron_figures(ONE).bright) == 50
    for count in e.EXPOSURES:
        assert share_bright(PAGE, count) == pytest.approx(0.8182, abs=3 * math.sqrt(0.82 * 0.18 / count))


def test_with_both_slits_open_fewer_land_in_the_dark_halves_than_with_one():
    """The trick: a thousand electrons through one slit put 500 there, two
    thousand through both only some 360."""
    one = [1000 * (1 - e.bright_share(ONE)), 1000 * (1 - share_bright(ONE, 1000))]
    both = [2000 * (1 - e.bright_share(PAGE)), 2000 * (1 - share_bright(PAGE, 2000))]
    assert round(one[0], -1) == 500 and round(both[0], -1) == 360
    assert max(both) < min(one)


def test_in_the_middle_of_a_dark_stripe_no_electron_lands_though_each_slit_alone_sends_some():
    dark = e.stripe_mm(PAGE) / 2
    assert e.density(PAGE, dark) == pytest.approx(0, abs=1e-12)
    assert round(100 * e.density(ONE, dark)) == 96


def test_in_step_the_chance_is_four_times_one_slit_s():
    """Twice for each electron, and with two slits open twice as many come through."""
    assert 2 * e.density(PAGE, 0.0) / e.density(ONE, 0.0) == pytest.approx(4)


def test_the_more_the_way_is_known_the_paler_the_stripes():
    seen = [round(100 * e.contrast(e.Setup(known=d))) for d in (0.0, 0.6, 0.9, 1.0)]
    assert seen == [100, 80, 44, 0]
    assert electron_figures(e.Setup(known=0.6)).guess == pytest.approx(0.8)
    assert e.contrast(ONE) == 0 and electron_figures(ONE).guess == 1
    # With the way known the film is the one slit's.
    assert e.chances(e.Setup(known=1.0)) == e.chances(ONE)


def test_a_dot_depends_on_no_other_dot():
    found = e.chances(PAGE)
    dots = e.land(found, 7, 0, 60)
    assert e.land(found, 7, 0, 25) + e.land(found, 7, 25, 35) == dots
    assert all(abs(x) < e.HALF_MM and 0 <= y < 1 for x, y in dots)
    assert sum(found) == pytest.approx(1, abs=1e-12)


def test_a_molecule_of_810_atoms_has_a_wave_a_hundredth_of_the_electron_s():
    fm = e.H_J_S / (MOLECULE_AMU * AMU_KG * MOLECULE_M_S) * 1e15
    assert fm == pytest.approx(MOLECULE_FM, rel=0.1)
    assert round(e.wavelength_pm(600.0) * 1000 / MOLECULE_FM) == 100


def test_it_refuses_what_is_no_setup():
    for bad in ({"volts": 50.0}, {"volts": math.nan}, {"spacing_nm": 100.0}, {"known": 1.1}, {"slits": "three"}):
        with pytest.raises(ValueError):
            e.Setup(**bad)  # type: ignore[arg-type]
    for wrong in (lambda: e.wavelength_pm(0.0), lambda: e.speed_km_s(-1.0), lambda: e.land([1.0], -1, 0, 1)):
        with pytest.raises(ValueError):
            wrong()


def test_the_checks_hold_and_say_what_the_page_says_of_them():
    got = {r.key: r for r in results("electrons")}
    assert list(got) == ["wave", "stripe", "mask", "fast", "biprism", "known"]
    assert not any(r.derived for r in got.values())
    assert all(r.deviation <= r.tolerance for r in got.values())
    assert round(got["stripe"].expected, 3) == 0.184
    assert round(got["mask"].measured, 1) == 50.9
    assert round(got["fast"].measured, 2) == 5.36
    assert round(got["biprism"].measured) == 669
    assert round(got["known"].expected, 10) == 0.8
    # Bach's 2.3 million metres do not follow from one electron a second at 600 eV.
    assert round(e.speed_km_s(600.0) / 1e3, 1) == 14.5
