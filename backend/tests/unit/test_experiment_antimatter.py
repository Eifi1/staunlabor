"""One gram of antimatter: the engine against the numbers its page states and against what others give.

Every figure in the page's sentences is asserted here: the energy of a gram and how long it would run a city and a lamp, the photons, the pions' shares
(once more from the decays' own kinematics), what CERN's factory makes, the ladder's amounts, the refusals, the check cases.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import antimatter_figures as figures
from staunlabor.domain.experiments.annihilation_energy import (
    CHARGED,
    CITY_W,
    HYDROGEN_KG,
    INTO_NEUTRINOS,
    LIGHT_M_S,
    MAKING,
    NEUTRAL,
    PROTON_KG,
    Setup,
)

pytestmark = pytest.mark.unit

PAGE = figures(Setup())
ATOMS = figures(Setup(kind="antihydrogen"))
GWH = 3.6e12
KWH = 3.6e6
DAY = 86_400
YEAR = 365.25 * DAY
#: The antiprotons in the trap that BASE drove across CERN's site on 24 March 2026, and the most that CERN says a trap holds.
IN_THE_LORRY = 92
IN_A_TRAP = 1e9
#: All antimatter made in CERN's history, g, at most (CERN, 2011).
EVER_G = 10e-9
#: The part of the energy put in that comes back, by CERN's media kit of 2025; the age of the universe, years (Planck 2018).
COMES_BACK = 1e-10
UNIVERSE_YEARS = 13.8e9
#: Charged pion, muon, MeV (Particle Data Group).
PION_MEV, MUON_MEV = 139.570, 105.658


def test_a_gram_with_a_gram_gives_fifty_gigawatt_hours():
    assert PAGE.mass_g == 1
    assert PAGE.energy_j == pytest.approx(1.8e14, rel=0.002)
    assert PAGE.energy_j / GWH == pytest.approx(49.9, abs=0.05)
    assert PAGE.gamma_j == PAGE.energy_j
    assert PAGE.neutrinos_j == PAGE.electrons_j == 0


def test_a_third_of_it_would_run_zurich_for_two_days():
    assert PAGE.electric_j / GWH == pytest.approx(16.5, abs=0.05)
    assert PAGE.city_s / DAY == pytest.approx(2.2, abs=0.05)
    assert ATOMS.electric_j / GWH == pytest.approx(9.0, abs=0.05)
    assert ATOMS.city_s / DAY == pytest.approx(1.2, abs=0.05)
    # The card's "one to two days", with antihydrogen and with positrons.
    assert [round(amount.city_s / DAY) for amount in (ATOMS, PAGE)] == [1, 2]
    assert figures(Setup(turned_pct=100.0)).city_s / DAY == pytest.approx(6.8, abs=0.05)
    # 2700 GWh in the leap year 2024.
    assert pytest.approx(2700) == CITY_W * 366 * DAY / GWH
    assert pytest.approx(307, abs=0.5) == CITY_W / 1e6


def test_a_nanogram_runs_a_lamp_for_ten_minutes():
    nano = figures(Setup(power=-9.0))
    assert nano.energy_j / 3600 == pytest.approx(49.9, abs=0.05)
    assert nano.lamp_s / 60 == pytest.approx(9.9, abs=0.05)
    assert figures(Setup(turned_pct=100.0)).lamp_s / YEAR == pytest.approx(57_000, abs=100)


def test_the_electron_and_the_positron_leave_two_photons_of_511_kev():
    assert 1000 * PAGE.meeting_mev / 2 == pytest.approx(511, abs=0.05)
    assert PAGE.meeting_mev == pytest.approx(1.022, abs=0.0005)
    assert ATOMS.meeting_mev == pytest.approx(1878, abs=0.5)
    assert round(ATOMS.meeting_mev / PAGE.meeting_mev, -1) == 1840


def test_nearly_half_of_antihydrogen_s_energy_goes_with_neutrinos():
    shares = [100 * part / ATOMS.energy_j for part in (ATOMS.gamma_j, ATOMS.electrons_j, ATOMS.neutrinos_j)]
    assert [round(share) for share in shares] == [39, 16, 45]
    assert sum(shares) == pytest.approx(100)
    assert round(CHARGED + NEUTRAL) == 5
    assert pytest.approx(0.74) == INTO_NEUTRINOS


def test_the_decays_kinematics_give_nearly_the_same_neutrinos():
    # The muon of a pion's decay keeps (1 + (mμ/mπ)²)/2 of its energy on average, the electron of a muon's 7/20.
    muon = (1 + (MUON_MEV / PION_MEV) ** 2) / 2
    lost = 1 - muon * 7 / 20
    assert lost == pytest.approx(0.725, abs=0.001)
    assert 100 * CHARGED / (CHARGED + NEUTRAL) * lost == pytest.approx(44.4, abs=0.05)


def test_the_two_light_particles_of_the_atoms_are_a_two_thousandth():
    assert pytest.approx(1 / 1840, rel=0.01) == 1 - PROTON_KG / HYDROGEN_KG


def test_making_a_gram_takes_five_hundred_million_times_what_comes_back():
    assert PAGE.making_j / KWH == pytest.approx(25e15, rel=0.002)
    assert PAGE.making_j / PAGE.energy_j == pytest.approx(MAKING / 2)
    # Zürich's electricity of over nine million years.
    assert PAGE.making_j / GWH / 2700 == pytest.approx(9.2e6, rel=0.01)
    # CERN's newer figure is twenty times worse than that.
    assert PAGE.energy_j / PAGE.making_j / COMES_BACK == pytest.approx(20)


def test_cern_s_factory_would_need_170_billion_years_for_a_gram():
    assert PAGE.factory_years == pytest.approx(170e9, rel=0.01)
    assert PAGE.factory_years / UNIVERSE_YEARS == pytest.approx(12, abs=0.5)
    year_g = 1 / PAGE.factory_years
    assert year_g == pytest.approx(5.9e-12, abs=0.05e-12)
    year = figures(Setup(power=math.log10(year_g), kind="antihydrogen"))
    assert year.factory_years == pytest.approx(1)
    # CERN's page: 500 J, which is the antiprotons' own mass alone, and 300 billion antiprotons, which would be 45 J.
    assert year.energy_j / 2 == pytest.approx(527, abs=1)
    assert pytest.approx(45, abs=0.5) == 300e9 * PROTON_KG * LIGHT_M_S**2
    assert year_g / 1000 / PROTON_KG == pytest.approx(3.5e12, rel=0.01)


def test_the_ladder_s_amounts():
    lorry = IN_THE_LORRY * PROTON_KG * 1000
    assert lorry == pytest.approx(1.5e-22, abs=0.05e-22)
    assert 2 * lorry / 1000 * LIGHT_M_S**2 == pytest.approx(2.8e-8, abs=0.05e-8)
    assert pytest.approx(1.7e-15, abs=0.05e-15) == IN_A_TRAP * PROTON_KG * 1000
    assert pytest.approx(1e8) == 1 / EVER_G


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"kind": "neutrons"}, "positrons or antihydrogen"),
        ({"power": 0.1}, "-12 to 0"),
        ({"power": math.nan}, "-12 to 0"),
        ({"turned_pct": 9.0}, "10 to 100"),
        ({"turned_pct": 101.0}, "10 to 100"),
    ],
)
def test_a_setting_beyond_the_page_is_refused(change: dict, words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


def test_the_checks_hold_and_state_what_the_page_prints():
    checked = {result.key: result for result in results("antimatter")}
    assert list(checked) == ["gram", "photon", "year", "lamp", "gamma", "neutrinos"]
    assert all(result.deviation <= result.tolerance for result in checked.values())
    assert checked["year"].measured == pytest.approx(527, abs=1)
    assert checked["lamp"].measured == pytest.approx(4.16, abs=0.005)
    assert checked["gamma"].measured == pytest.approx(38.8, abs=0.05)
    assert checked["neutrinos"].measured == pytest.approx(45.3, abs=0.05)
