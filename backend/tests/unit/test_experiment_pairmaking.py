"""Matter out of light: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: the threshold, the account of the 2.614 MeV line, its tracks, the momentum the nucleus takes,
how many photons make a pair in a centimetre of each metal; NIST's table at energies the engine does not hold; the refusals; the check cases.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pairmaking_figures as figures
from staunlabor.domain.experiments.pair_production import ENERGIES, METALS, REST_MEV, Pair, Setup

pytestmark = pytest.mark.unit

PAGE = figures(Setup())
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/pairmaking"
#: Blackett and Occhialini's pairs and Anderson's positrons from gamma rays: spring 1933, in Anderson's Nobel lecture.
PAIRS_SEEN = 1933
#: XCOM for lead at energies the engine does not hold, MeV: pairs (both fields) and all without coherent scattering, cm²/g.
XCOM_LEAD = {
    1.03: (3.261e-8, 0.06631),
    1.2: (2.083e-4, 0.05854),
    1.3: (5.956e-4, 0.05532),
    1.7: (3.254e-3, 0.04798),
    2.2: (6.8791e-3, 0.04421),
    3.5: (0.014673, 0.04168),
    4.5: (0.019448, 0.04212),
    7.5: (0.03023, 0.04595),
    12.0: (0.0415, 0.05257),
    17.0: (0.050425, 0.05891),
}


def pair_of(**change: float | str) -> Pair:
    pair = figures(Setup(**change)).pair  # type: ignore[arg-type]
    assert pair is not None
    return pair


def test_two_rest_energies_are_the_least_a_photon_needs():
    assert round(REST_MEV, 3) == 0.511
    assert round(2 * REST_MEV, 3) == 1.022
    assert figures(Setup(photon_mev=1.021)).pair is None
    assert figures(Setup(photon_mev=1.022)).pair is not None
    below = figures(Setup(photon_mev=0.8))
    assert (below.pair, below.pairs_in_1000, below.barn) == (None, 0.0, 0.0)
    assert below.motion_mev == pytest.approx(-0.222, abs=0.0005)
    # Visible light, 380 to 750 nm, has 1.65 to 3.3 eV: more than 300,000 times too little.
    assert 1.022e6 / (1.23984198 / 380e3 * 1e6) > 300_000


def test_the_line_of_thallium_208_pays_for_two_particles_and_their_motion():
    pair = PAGE.pair
    assert pair is not None
    assert PAGE.motion_mev == pytest.approx(1.592, abs=0.0005)
    assert pair.positron.kinetic_mev + pair.electron.kinetic_mev == pytest.approx(PAGE.motion_mev, rel=1e-12)
    assert (round(pair.positron.kinetic_mev, 3), round(pair.electron.kinetic_mev, 3)) == (0.955, 0.637)
    assert (round(pair.positron.radius_cm, 1), round(pair.electron.radius_cm, 1)) == (4.6, 3.4)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_year_of_the_first_pairs_stands_in_every_language(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["pairmaking"]
    assert str(PAIRS_SEEN) in words["sweet"]["story"]


def test_equal_shares_make_a_picture_with_equal_bends():
    pair = pair_of(share_pct=50.0)
    assert pair.positron == pair.electron
    assert pair_of(field_t=0.2).positron.radius_cm == pytest.approx(pair_of().positron.radius_cm / 2)
    assert pair_of(share_pct=0.0).positron.radius_cm == 0


def test_the_pair_never_carries_all_of_the_photon_s_momentum():
    carried = [round(100 * pair_of(photon_mev=e, share_pct=50.0).carried, 1) for e in (1.1, 2.614, 10.0)]
    assert carried == [37.0, 92.0, 99.5]
    for energy in (1.022, 1.1, 2.614, 20.0):
        even = pair_of(photon_mev=energy, share_pct=50.0).carried
        assert even == pytest.approx(math.sqrt(1 - (2 * REST_MEV / energy) ** 2))
        # Equal shares carry the most.
        assert all(pair_of(photon_mev=energy, share_pct=s).carried <= even < 1 for s in range(0, 101, 5))


def test_the_nucleus_takes_momentum_and_hardly_any_energy():
    pair = pair_of()
    assert pair.nucleus_momentum == pytest.approx(0.21, abs=0.005)
    assert pair.nucleus_ev == pytest.approx(0.12, abs=0.005)
    worst = [
        pair_of(photon_mev=e, share_pct=s, metal=m).nucleus_ev
        for e in (1.022, 1.5, 20.0)
        for s in (0, 50)
        for m in METALS
    ]
    assert 20 < max(worst) < 21
    # At the threshold a lead nucleus needs a few electronvolts of its own, which the page's account leaves out.
    assert 2 < pair_of(photon_mev=1.022, share_pct=50.0).nucleus_ev < 3


def test_heavy_atoms_make_far_more_pairs():
    of = {metal: figures(Setup(metal=metal)) for metal in METALS}
    assert [round(f.pairs_in_1000) for f in of.values()] == [4, 24, 87]
    assert round(of["lead"].other_in_1000) == 298
    assert (round(of["lead"].barn, 1), round(of["aluminium"].barn, 3)) == (3.3, 0.064)
    # By the square of the number of protons, 13 and 82, it would be 40 times.
    assert round((82 / 13) ** 2) == 40
    ratio = [
        figures(Setup(photon_mev=e)).barn / figures(Setup(photon_mev=e, metal="aluminium")).barn
        for e in (2.614, 5.0, 20.0)
    ]
    assert [round(r) for r in ratio] == [51, 39, 33]


def test_the_formula_for_light_atoms_is_nearly_a_quarter_too_small_for_lead():
    light = next(result for result in results("pairmaking") if result.key == "theory")
    assert light.deviation < 0.02
    # The formula goes by the square of the number of protons.
    assert light.expected * (82 / 13) ** 2 / PAGE.barn == pytest.approx(0.765, abs=0.005)


def test_more_energy_makes_more_pairs():
    counts = [figures(Setup(photon_mev=e)).pairs_in_1000 for e in ENERGIES]
    assert counts == sorted(counts)
    assert round(figures(Setup(photon_mev=20.0)).pairs_in_1000) == 445
    assert figures(Setup(photon_mev=1.1)).pairs_in_1000 == pytest.approx(0.19, abs=0.005)
    # In lead pairs overtake all the rest at about 5 MeV.
    five, four = (figures(Setup(photon_mev=e)) for e in (5.0, 4.8))
    assert five.pairs_in_1000 > five.other_in_1000
    assert four.pairs_in_1000 < four.other_in_1000


@pytest.mark.parametrize("energy", XCOM_LEAD)
def test_between_its_energies_the_engine_keeps_to_the_table(energy: float):
    pairs, total = XCOM_LEAD[energy]
    met = 1000 * (1 - math.exp(-total * 11.35))
    shown = figures(Setup(photon_mev=energy))
    # A few hundredths at the threshold, where hardly a pair is made, else within a hundredth.
    assert shown.pairs_in_1000 == pytest.approx(met * pairs / total, rel=0.04 if energy < 1.1 else 0.01)
    assert shown.pairs_in_1000 + shown.other_in_1000 == pytest.approx(met, rel=0.005)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"metal": "gold"}, "aluminium, copper or lead"),
        ({"photon_mev": 0.49}, "0.5 to 20"),
        ({"photon_mev": math.nan}, "0.5 to 20"),
        ({"share_pct": 101.0}, "0 to 100"),
        ({"field_t": 0.0}, "0.02 to 0.3"),
    ],
)
def test_a_setting_beyond_the_page_is_refused(change: dict, words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


def test_the_checks_hold_and_state_what_the_page_prints():
    checked = {result.key: result for result in results("pairmaking")}
    assert list(checked) == ["wave", "mean", "photo", "table", "theory", "push"]
    assert all(result.deviation <= result.tolerance for result in checked.values())
    assert checked["mean"].expected == pytest.approx(0.796)
    assert checked["photo"].expected == pytest.approx(9.53, abs=0.005)
    assert checked["table"].expected == pytest.approx(132.7, abs=0.05)
    assert checked["table"].measured == pytest.approx(133.4, abs=0.1)
    assert checked["theory"].expected == pytest.approx(0.0636, abs=0.00005)
    assert checked["theory"].measured == pytest.approx(0.0645, abs=0.00005)
    assert checked["push"].expected == pytest.approx(0.208, abs=0.0005)
