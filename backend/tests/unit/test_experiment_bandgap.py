"""The band gap's engine against the physics its page states.

Every figure in the page's prose is asserted here (CLAUDE.md: the prose states only what a test asserts), and the row's levels are held
to the matrix they are the eigenvalues of.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import band_gap as band
from staunlabor.domain.experiments import bandgap_figures

PAGE = band.Setup()
FULL = band.Setup(electrons=2)
#: The four gaps the page offers, eV (Wikipedia, "List of semiconductor materials" and "Band gap").
GAPS = {"germanium": 0.67, "silicon": 1.12, "diamond": 5.47, "silica": 9.0}
#: Wikipedia, "Charge carrier density": electrons per cm³ at 300 K.
PUBLISHED = {"germanium": 2.33e13, "silicon": 9.65e9, "diamond": 1.6e-27}
COPPER_CM3 = 8.47e22
#: Wikipedia, "Electrical resistivity and conductivity", 20 °C: Ω·m, and copper's rise per K.
COPPER_OHM_M, GLASS_OHM_M, COPPER_PER_K = 1.68e-8, 1e11, 4.04e-3


def _above(name: str, warmth_c: float = 27.0) -> float:
    return 10 ** band.carriers_lg(GAPS[name], warmth_c)


@pytest.mark.parametrize("atoms", [1, 2, 3, 6, 8, 24])
def test_the_levels_are_the_eigenvalues_of_the_matrix_that_joins_only_neighbours(atoms: int) -> None:
    beta = band.coupling_ev(0.3)
    for ev in band.chain_ev(atoms, 0.3):
        # The matrix less the level, its determinant built up row by row, has to vanish.
        before, now = 1.0, -ev / beta
        for _ in range(atoms - 1):
            before, now = now, -ev / beta * now - before
        assert now == pytest.approx(0, abs=1e-9)
    assert band.chain_ev(atoms, 0.3) == sorted(band.chain_ev(atoms, 0.3))


def test_a_row_of_eight_spans_3_42_ev_and_its_next_free_level_is_0_63_ev_away() -> None:
    now = bandgap_figures(PAGE)
    assert f"{now.spread_ev:.2f}" == "3.42" and f"{now.step_ev:.2f}" == "0.63"
    assert f"{now.left_ev:.2f}" == "2.36" and now.state == "half"
    full = bandgap_figures(FULL)
    assert f"{full.left_ev:.2f}" == "2.36" and full.state == "full" and full.step_ev > full.left_ev


def test_a_million_atoms_leave_six_millionths_of_an_ev_far_less_than_a_warm_room_hands_out() -> None:
    # The chain formula of the check case, for a row no computer need fill.
    step = 4 * band.coupling_ev(0.3) * math.sin(math.pi / (2 * (1e6 + 1)))
    assert f"{step * 1e6:.0f}" == "6"
    warmth = band.K_EV * 300.15
    assert f"{warmth:.3f}" == "0.026" and step < warmth / 1000


def test_two_electrons_an_atom_fill_the_lower_band_until_the_bands_meet_at_a_quarter_of_a_nanometre() -> None:
    assert band.coupling_ev(0.25) == pytest.approx(1.5) and f"{band.coupling_ev(0.3):.3f}" == "0.910"
    assert band.coupling_ev(0.3) / band.coupling_ev(0.4) == pytest.approx(math.e)
    assert bandgap_figures(replace(FULL, spacing_nm=0.26)).state == "full"
    for spacing in (0.25, 0.2):
        now = bandgap_figures(replace(FULL, spacing_nm=spacing))
        assert now.state == "overlap" and now.left_ev <= 0
    assert bandgap_figures(replace(FULL, spacing_nm=0.8)).state == "loose"
    # A half-full band has room above at every spacing: the upper one never comes down to its middle.
    assert 2 * band.coupling_ev(band.SPACING_NM[0]) < band.APART_EV
    for spacing in (0.2, 0.3, 0.6):
        assert bandgap_figures(replace(PAGE, spacing_nm=spacing)).state == "half"


@pytest.mark.parametrize("electrons", [1, 2])
@pytest.mark.parametrize("atoms", [1, 7, 8, 24])
@pytest.mark.parametrize("spacing", [0.2, 0.25, 0.8])
def test_every_electron_finds_a_place_from_the_bottom_up(electrons: int, atoms: int, spacing: float) -> None:
    levels = band.ladder(band.Setup(atoms=atoms, spacing_nm=spacing, electrons=electrons))
    assert len(levels) == 2 * atoms
    assert sum(level.electrons for level in levels) == atoms * electrons
    held = [level.electrons for level in levels]
    assert held == sorted(held, reverse=True)
    assert [level.ev for level in levels] == sorted(level.ev for level in levels)


def test_a_single_atom_has_two_levels_six_ev_apart() -> None:
    now = bandgap_figures(band.Setup(atoms=1))
    assert now.spread_ev == 0 and now.step_ev == pytest.approx(6)


def test_the_states_in_a_cubic_centimetre_follow_from_the_constants() -> None:
    electron_kg, boltzmann, planck = 9.1093837139e-31, 1.380649e-23, 6.62607015e-34
    places = 2 * (2 * math.pi * electron_kg * boltzmann * 300 / planck**2) ** 1.5 / 1e6
    assert places == pytest.approx(band.PLACES_CM3, rel=1e-5)
    assert planck * 299_792_458 / 1.602176634e-19 * 1e9 == pytest.approx(band.HC_EV_NM, rel=1e-9)
    assert boltzmann / 1.602176634e-19 == pytest.approx(band.K_EV, rel=1e-9)


def test_a_tenth_of_an_ev_more_gap_leaves_a_tenth_of_the_electrons() -> None:
    now = bandgap_figures(PAGE)
    assert f"{now.tenth_ev:.3f}" == "0.119"
    assert band.carriers_lg(2.0, 27) - band.carriers_lg(2.0 + now.tenth_ev, 27) == pytest.approx(1)


def test_silicon_has_ten_to_the_ten_electrons_above_and_silica_not_one_in_a_whole_earth() -> None:
    assert _above("silicon") == pytest.approx(1e10, rel=0.02)
    assert round(math.log10(_above("silica"))) == -56
    earth_cm3 = 4 / 3 * math.pi * 6.371e8**3
    assert _above("silica") * earth_cm3 < 1e-20
    assert 1e12 * _above("silicon") < COPPER_CM3


def test_the_formula_meets_silicon_and_misses_germanium_by_two_and_a_half() -> None:
    assert _above("silicon", 26.85) / PUBLISHED["silicon"] == pytest.approx(1, abs=0.03)
    assert f"{_above('germanium', 26.85) / PUBLISHED['germanium']:.1f}" == "2.5"
    assert 1 < _above("diamond", 26.85) / PUBLISHED["diamond"] < 2


def test_ten_degrees_double_silicons_electrons_and_cost_copper_4_percent() -> None:
    assert bandgap_figures(replace(PAGE, gap_ev=1.12)).warmer == pytest.approx(2, abs=0.15)
    assert round(100 * 10 * COPPER_PER_K) == 4


def test_glass_resists_at_least_18_powers_of_ten_more_than_copper() -> None:
    assert math.floor(math.log10(GLASS_OHM_M / COPPER_OHM_M)) == 18


def test_visible_light_passes_silica_and_not_silicon() -> None:
    violet, red = (bandgap_figures(replace(PAGE, light_nm=nm)) for nm in (380.0, 750.0))
    assert f"{violet.quantum_ev:.1f}" == "3.3" and not violet.taken and not red.taken
    assert f"{violet.edge_nm:.0f}" == "138"
    silicon = [bandgap_figures(replace(PAGE, gap_ev=1.12, light_nm=nm)) for nm in (380.0, 750.0)]
    assert all(f.taken for f in silicon) and f"{silicon[0].edge_nm:.0f}" == "1107"


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"electrons": 3}, "one electron or two"),
        ({"atoms": 0}, "1 to 24"),
        ({"atoms": 2.5}, "whole atoms"),
        ({"spacing_nm": 0.1}, "0.2 to 0.8"),
        ({"gap_ev": 0.4}, "0.5 to 10"),
        ({"warmth_c": 401.0}, "-50 to 400"),
        ({"light_nm": math.nan}, "120 to 2000"),
    ],
)
def test_what_the_page_cannot_set_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_every_check_case_holds() -> None:
    found = {result.key: result for result in results("bandgap")}
    assert set(found) == {"six", "step", "left", "silicon", "warm", "edge"}
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert found["six"].expected == pytest.approx(5.41, abs=0.005)
    assert found["step"].expected == pytest.approx(1.04, abs=0.005)
    assert found["left"].expected == pytest.approx(2.36, abs=0.005)
    assert found["warm"].expected == pytest.approx(2.30, abs=0.005)
    # The words of the step: e^0.75, and what the ten degrees take from the electrons' ease.
    assert f"{math.exp(0.75):.2f}" == "2.12" and f"{(298.15 / 288.15) ** 2.4:.3f}" == "1.085"
