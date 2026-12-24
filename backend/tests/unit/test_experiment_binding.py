"""Why the sun shines (``binding_energy.py``): every figure the page ``binding`` states, the
measured masses against the table's own energies, the drop against the measured curve, and what a
source gives, kept here as named constants."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.experiments import binding_energy as e
from staunlabor.domain.experiments.chain_reaction import PER_FISSION
from staunlabor.domain.experiments.nuclide_masses import LIGHTEST

#: AME2020's own binding energies a nucleon, keV, for a few of the table's nuclides.
AME_KEV = {2: 1112.2831, 4: 7073.9156, 12: 7680.1446, 56: 8790.3563, 58: 8792.2534, 62: 8794.5555, 235: 7590.9151}
#: What the neutrinos carry off, of the chain's 26.732 MeV (Wikipedia, "Proton–proton chain").
NEUTRINO_MEV, CHAIN_MEV = 0.59, 26.732
#: The power made at the middle of the sun, W/m³ (Wikipedia, "Sun", from solar models).
MIDDLE_W_M3 = 276.5
#: The mean energy of a split uranium-235, MeV (Wikipedia, "Nuclear fission", after Kopeikin et al. 2004).
FISSION_MEV = 202.79
#: "for a total main-sequence lifetime of roughly 10¹⁰ years" (Wikipedia, "Main sequence").
SUN_YEARS = 1e10
#: Francis Aston's measurement as Eddington used it in 1920: "about 0.8% less" (Wikipedia, "Arthur Eddington").
ASTON_SHARE = 0.008


def _shown(nucleons: int, pieces: int, way: str) -> e.BindingFigures:
    return e.figures(e.Nuclei(nucleons, pieces, way))


def test_the_table_has_the_evaluations_own_binding_energies():
    for a, kev in AME_KEV.items():
        assert e.bound_mev(a) * 1000 == pytest.approx(kev, abs=0.001), a
    assert len(LIGHTEST) == len(range(1, 239)) == e.MOST
    assert e.bound_mev(1) == 0
    names = {a: e.SYMBOLS[e.protons(a) - 1] for a in (1, 4, 5, 8, 12, 56, 62, 112, 118, 236, 238)}
    assert names == {
        **{1: "H", 4: "He", 5: "He", 8: "Be", 12: "C", 56: "Fe"},
        **{62: "Ni", 112: "Cd", 118: "Sn", 236: "U", 238: "Pu"},
    }


def test_four_hydrogen_atoms_weigh_0_71_percent_more_than_the_helium():
    sun = _shown(4, 4, "join")
    assert e.Nuclei() == e.Nuclei(4, 4, "join")
    assert sun.before_u == pytest.approx(4.03130, abs=5e-6)
    assert sun.after_u == pytest.approx(4.00260, abs=5e-6)
    assert 100 * sun.share == pytest.approx(0.712, abs=0.0005)
    assert sun.energy_mev == pytest.approx(26.73, abs=0.005)
    assert sun.energy_mev == pytest.approx((sun.before_u - sun.after_u) * e.U_MEV)
    # Aston's 0.8 per cent of 1920 against today's 0.71.
    assert sun.share < ASTON_SHARE
    # From two protons and two neutrons it would be 28.3: two protons have to become neutrons first.
    assert 4 * e.bound_mev(4) == pytest.approx(28.30, abs=0.005)
    turned = 2 * (e.NEUTRON_KEV / 1000 - LIGHTEST[0][1] / 1000)
    assert turned == pytest.approx(1.56, abs=0.005)
    assert 4 * e.bound_mev(4) - turned == pytest.approx(sun.energy_mev)


def test_a_gram_of_hydrogen_gives_as_much_as_22_tonnes_of_coal():
    assert _shown(4, 4, "join").coal_t == pytest.approx(21.8, abs=0.05)
    assert _shown(236, 2, "split").coal_t == pytest.approx(3.1, abs=0.05)
    # E = m·c² by hand: 7.12 mg of the gram, and the coal unit's 7000 kcal a kilogram.
    assert pytest.approx(21.83, abs=0.01) == 7.1185e-6 * 299_792_458**2 / 29.3076e9
    assert pytest.approx(e.COAL_T_J, rel=1e-6) == 7000 * 4186.8 * 1000


def test_helium_joins_to_carbon_iron_costs_and_uranium_gives():
    carbon, iron, uranium = _shown(12, 3, "join"), _shown(112, 2, "join"), _shown(236, 2, "split")
    assert carbon.energy_mev == pytest.approx(7.27, abs=0.005)
    assert 100 * carbon.share == pytest.approx(0.065, abs=0.0005)
    assert iron.energy_mev == pytest.approx(-30.64, abs=0.005)
    assert 100 * iron.share == pytest.approx(-0.029, abs=0.0005)
    assert iron.after_u > iron.before_u
    assert uranium.energy_mev == pytest.approx(225.75, abs=0.005)
    assert 100 * uranium.share == pytest.approx(0.103, abs=0.0005)
    # Iron split in two costs as well.
    assert _shown(56, 2, "split").energy_mev == pytest.approx(-17.62, abs=0.005)


def test_splitting_is_joining_backwards():
    for a in range(e.FEWEST, e.MOST + 1):
        for k in range(2, e.MOST_PIECES + 1):
            joined, split = _shown(a, k, "join"), _shown(a, k, "split")
            assert joined.energy_mev == pytest.approx(-split.energy_mev)
            assert (joined.before_u, joined.after_u) == (split.after_u, split.before_u)
            assert sum(e.parts(a, k)) == a
            # Never nothing: the page has no line for a balance that stays level.
            assert abs(joined.energy_mev) > 0.05
    assert e.parts(5, 3) == [2, 2, 1]


def test_the_highest_binding_energy_is_nickel_62s_with_iron_just_behind():
    best = sorted(range(1, e.MOST + 1), key=e.bound_mev, reverse=True)
    assert best[:3] == [62, 58, 56]
    assert e.bound_mev(62) == pytest.approx(8.795, abs=0.0005)
    assert e.bound_mev(56) == pytest.approx(8.790, abs=0.0005)
    assert e.bound_mev(4) == pytest.approx(7.07, abs=0.005)
    assert e.bound_mev(236) == pytest.approx(7.59, abs=0.005)
    # Yet a nucleon weighs least in iron-56.
    assert min(range(1, e.MOST + 1), key=lambda a: e.mass_u(a) / a) == 56


def test_two_halves_give_energy_joined_up_to_92_nucleons_and_split_from_93_on():
    assert e.halves_from() == 93
    joining = [a for a in range(2, e.MOST + 1) if e.joined_mev(a, 2) > 0]
    # The one exception below: two helium nuclei do not make a beryllium-8 that lasts.
    assert joining == [a for a in range(2, 93) if a != 8]
    assert e.joined_mev(8, 2) == pytest.approx(-0.09, abs=0.005)
    assert e.joined_mev(92, 2) == pytest.approx(0.20, abs=0.005)
    assert -e.joined_mev(93, 2) == pytest.approx(1.85, abs=0.005)
    # Tin-118 would give energy split in two, and is a nucleus that lasts.
    assert -e.joined_mev(118, 2) > 30


def test_real_fission_gives_some_two_hundred_with_unequal_pieces_and_loose_neutrons():
    assert e.fission_mev(236, 139, 95) == pytest.approx(201.2, abs=0.05)
    assert e.fission_mev(236, 118, 118) == pytest.approx(_shown(236, 2, "split").energy_mev)
    for big, small in ((139, 95), (140, 94), (141, 92), (134, 99)):
        assert 190 < e.fission_mev(236, big, small) < 205
    assert abs(e.fission_mev(236, 139, 95) / FISSION_MEV - 1) < 0.05
    # The free neutrons of the mean fission: the same figure as on the page ``reactor``.
    assert PER_FISSION == 2.43


def test_the_drop_follows_the_measured_curve_from_30_nucleons_on_within_a_hundredth():
    off = {a: e.drop_mev(a, e.protons(a)) / e.bound_mev(a) - 1 for a in range(2, e.MOST + 1)}
    assert all(abs(off[a]) < 0.01 for a in range(30, e.MOST + 1))
    # Helium it misses: 5.5 instead of 7.1.
    assert e.drop_mev(4, 2) == pytest.approx(5.5, abs=0.05)
    iron, uranium, light = e.drop(56, 26), e.drop(236, 92), e.drop(12, 6)
    assert iron.volume == uranium.volume == 15.8
    # What the surface takes shrinks as the nucleus grows, what the protons' repulsion takes grows.
    assert (round(light.surface, 1), round(iron.surface, 1), round(uranium.surface, 1)) == (8.0, 4.8, 3.0)
    assert (round(light.repulsion, 1), round(iron.repulsion, 1), round(uranium.repulsion, 1)) == (0.8, 2.2, 4.1)
    assert e.drop_mev(56, 26) == pytest.approx(8.76, abs=0.005)


def test_the_drops_pairs_hold_even_numbers_and_loosen_odd_ones():
    assert e.drop(56, 26).pairs > 0 > e.drop(56, 25).pairs
    assert e.drop(57, 26).pairs == 0


def test_the_sun_loses_4_26_million_tonnes_a_second_and_burns_598():
    assert e.sun_loss_kg_s() == pytest.approx(4.26e9, abs=0.005e9)
    assert e.sun_hydrogen_kg_s() == pytest.approx(598e9, abs=0.5e9)
    # The neutrinos take some two per cent more, which is not in the light.
    assert pytest.approx(0.022, abs=0.0005) == NEUTRINO_MEV / CHAIN_MEV
    assert MIDDLE_W_M3 == 276.5


def test_a_tenth_of_the_sun_lasts_some_ten_thousand_million_years():
    assert e.SUN_BURNT == 0.1
    assert e.sun_life_years() == pytest.approx(1.05e10, abs=0.005e10)
    assert e.sun_life_years() == pytest.approx(SUN_YEARS, rel=0.1)
    # In its 4.6 thousand million years so far, at today's rate, it has shone away 0.03 per cent of its mass.
    assert e.sun_loss_kg_s() * 4.6e9 * e.YEAR_S / (e.SUN_GM / e.NEWTON) == pytest.approx(0.0003, abs=0.00002)


@pytest.mark.parametrize(
    ("nucleons", "pieces", "way"),
    [(3, 2, "join"), (239, 2, "join"), (4.5, 2, "join"), (True, 2, "join"), (4, 1, "join"), (4, 5, "join"), (4, 2, "")],
)
def test_nuclei_outside_the_bounds_are_refused(nucleons: float, pieces: int, way: str):
    with pytest.raises(ValueError):
        e.Nuclei(nucleons, pieces, way)  # type: ignore[arg-type]


def test_bad_questions_are_refused():
    for bad in (
        lambda: e.protons(0),
        lambda: e.mass_u(239),
        lambda: e.parts(2, 3),
        lambda: e.parts(4, math.nan),  # type: ignore[arg-type]
        lambda: e.drop(4, 5),
        lambda: e.fission_mev(100, 60, 50),
    ):
        with pytest.raises(ValueError):
            bad()


def test_the_firmer_bound_side_is_the_lighter_one_in_700_of_the_705_cases_the_page_can_set():
    shown = [_shown(a, n, "join") for a in range(e.FEWEST, e.MOST + 1) for n in range(2, e.MOST_PIECES + 1)]
    assert len(shown) == 705
    assert sum((f.big_mev > f.small_mev) == (f.energy_mev > 0) for f in shown) == 700
