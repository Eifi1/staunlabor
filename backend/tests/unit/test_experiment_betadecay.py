"""The beta decay's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: radium E's 1161.5 keV of which the electron gets 314 on
average, so that 73 % is missing; Ellis and Wooster's 344 ± 40 keV, which holds the model's mean and is far from the whole;
the first hundred decays of the page's draw, 320 keV on average, none above 1084; tritium's 18.6 keV and 5.7; the nucleus's
pull, a quarter more electrons at 10 keV; three of ten million million of tritium's electrons in the last electronvolt, two
with the molecule's 57 %; the recoil of 3.4 eV; the end cut by the neutrino's mass; the refusals; the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import beta_spectrum, betadecay_figures

pytestmark = pytest.mark.unit

PAGE = beta_spectrum.Decay()
TRITIUM = beta_spectrum.Decay(nucleus="tritium")
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/betadecay"
#: Alekseev and others 2020 fitted radium E's shape from here on, keV: "the energy range 120 − 1175 keV".
SHAPE_FROM_KEV = 120
#: KATRIN 2025: the neutrino's mass is below this, eV, at this confidence, %.
KATRIN_EV, KATRIN_SURE = 0.45, 90


def test_radium_e_gives_off_1161_kev_and_the_electron_gets_314_of_them_on_average():
    f = betadecay_figures(PAGE)
    assert f.end_kev == 1161.5
    assert f"{f.mean_kev:.0f}" == "314" and f"{f.missing_kev:.0f}" == "847"
    assert f"{100 * f.missing:.0f}" == "73"


def test_the_heat_of_1927_holds_the_mean_and_is_far_from_the_whole():
    f = betadecay_figures(PAGE)
    assert (beta_spectrum.HEAT_KEV, beta_spectrum.HEAT_ERROR_KEV) == (344.0, 40.0)
    assert abs(f.mean_kev - beta_spectrum.HEAT_KEV) < beta_spectrum.HEAT_ERROR_KEV
    assert (f.end_kev - beta_spectrum.HEAT_KEV) / beta_spectrum.HEAT_ERROR_KEV > 20


def test_an_electron_that_flies_alone_has_the_whole_energy_every_time():
    alone = replace(PAGE, partner="alone")
    f = betadecay_figures(alone)
    assert f.mean_kev == f.end_kev == 1161.5 and f.missing_kev == 0 and f.missing == 0 and f.last_ev == 1
    assert beta_spectrum.energies(alone, 5) == [1161.5] * 5


def test_the_first_hundred_decays_are_all_different_and_none_has_the_whole():
    seen = beta_spectrum.energies(PAGE, 100)
    assert len(set(seen)) == 100
    assert f"{sum(seen) / 100:.1f}" == "319.6" and f"{max(seen):.1f}" == "1083.8"
    assert [f"{kev:.1f}" for kev in seen[:2]] == ["294.7", "545.8"]
    # More decays go on from the same ones.
    assert beta_spectrum.energies(PAGE, 200)[:100] == seen


@pytest.mark.parametrize("nucleus", ["tritium", "carbon", "phosphorus", "radium"])
def test_the_draws_follow_the_spectrum(nucleus):
    decay = beta_spectrum.Decay(nucleus=nucleus)
    f = betadecay_figures(decay)
    seen = beta_spectrum.energies(decay, beta_spectrum.MOST_DECAYS)
    assert sum(seen) / len(seen) == pytest.approx(f.mean_kev, rel=0.04)
    assert min(seen) > 0 and max(seen) < f.end_kev
    # Between a quarter and a half of the energy goes to the electron, more than half of it to the partner.
    assert 0.25 < 1 - f.missing < 0.5
    assert math.fsum(beta_spectrum.spectrum(nucleus)) == pytest.approx(1, rel=1e-12)


def test_the_summed_spectrum_is_fine_enough():
    """The mean by Simpson's rule on four times as many steps."""
    end, n = 18.587, 4 * beta_spectrum.STEPS
    top = bottom = 0.0
    for k in range(1, n):
        kev = end * k / n
        w = 1 + kev / 510.99895
        weight = (4 if k % 2 else 2) * beta_spectrum.fermi("tritium", kev)
        weight *= math.sqrt(w * w - 1) * w * (end - kev) ** 2
        bottom += weight
        top += weight * kev
    assert betadecay_figures(TRITIUM).mean_kev == pytest.approx(top / bottom, rel=1e-3)


def test_tritium_s_electrons_have_18_6_kev_at_most_and_5_7_on_average():
    f = betadecay_figures(TRITIUM)
    assert f"{f.end_kev:.1f}" == "18.6" and f"{f.mean_kev:.1f}" == "5.7"


def test_the_nucleus_s_pull_lets_out_a_quarter_more_electrons_of_10_kev():
    assert 1.25 < beta_spectrum.fermi("tritium", 10.0) < 1.26
    # The nearer an electron is to standing still, the more the pull counts, and the more the larger the charge.
    assert beta_spectrum.fermi("tritium", 1.0) > beta_spectrum.fermi("tritium", 10.0)
    assert beta_spectrum.fermi("radium", 10.0) > beta_spectrum.fermi("carbon", 10.0) > 1


def test_three_of_ten_million_million_electrons_lie_in_the_last_electronvolt():
    share = betadecay_figures(TRITIUM).last_ev
    assert f"{share:.1e}" == "2.9e-13"
    # 57 % of the molecules are left in their ground state (Kleesiek and others): the review's 2·10⁻¹³.
    assert f"{0.57 * share:.0e}" == "2e-13"
    # A neutrino of more than an electronvolt leaves none there.
    assert betadecay_figures(replace(TRITIUM, mass_ev=1.0)).last_ev == 0
    assert betadecay_figures(replace(TRITIUM, mass_ev=KATRIN_EV)).last_ev < share


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_have_the_range_of_the_measured_shape_and_katrin_s_limit(code: str):
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["betadecay"]
    limit = str(KATRIN_EV).replace(".", ",") if code in ("es", "fr", "it", "hu") else str(KATRIN_EV)
    assert f"{SHAPE_FROM_KEV} keV" in page["computed"]["sources"]
    assert f"{limit} eV" in page["play"]["mass_hint"] and f"{KATRIN_SURE} %" in page["play"]["mass_hint"]


def test_tritium_s_electrons_are_the_slowest_of_the_four():
    means = {n: betadecay_figures(beta_spectrum.Decay(nucleus=n)).mean_kev for n in beta_spectrum.NUCLEI}
    assert min(means, key=means.__getitem__) == "tritium"


def test_the_recoil_left_out_is_3_4_ev_for_tritium():
    w = 18_587.0
    assert f"{(w * w + 2 * w * 510_998.95) / (2 * 5497.885 * 510_998.95):.1f}" == "3.4"


def test_the_kurie_plot_is_a_straight_line_that_the_neutrino_s_mass_cuts_short():
    assert [beta_spectrum.kurie(0.0, below) for below in (0.0, 1.0, 2.5, 4.0)] == pytest.approx([0, 1, 2.5, 4])
    assert beta_spectrum.kurie(0.45, 0.45) == 0 and beta_spectrum.kurie(0.45, 0.4) == 0
    assert 0 < beta_spectrum.kurie(0.45, 0.5) < 0.5
    # Far from the end the mass no longer shows.
    assert beta_spectrum.kurie(1.0, 1000.0) == pytest.approx(1000, rel=1e-6)


@pytest.mark.parametrize(
    ("wrong", "words"),
    [
        ({"nucleus": "iron"}, "tritium, carbon"),
        ({"partner": "both"}, "alone or shared"),
        ({"mass_ev": -0.1}, "0 to 2 eV"),
        ({"mass_ev": 2.1}, "0 to 2 eV"),
        ({"mass_ev": math.nan}, "0 to 2 eV"),
        ({"seed": 0}, "whole number"),
        ({"seed": 1.5}, "whole number"),
        ({"seed": True}, "whole number"),
    ],
)
def test_what_is_no_decay_is_refused(wrong, words):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **wrong)


def test_what_cannot_be_reckoned_is_refused():
    for kev in (0.0, -1.0, 1162.0, math.inf):
        with pytest.raises(ValueError, match="at most the decay's"):
            beta_spectrum.fermi("radium", kev)
    for count in (-1, 2001, 1.0, True):
        with pytest.raises(ValueError, match="whole decays"):
            beta_spectrum.energies(PAGE, count)
    for below in (-0.1, math.nan):
        with pytest.raises(ValueError, match="from below"):
            beta_spectrum.kurie(0.0, below)


def test_the_checks_hold_and_have_the_figures_their_words_state():
    shown = {result.key: result for result in results("betadecay")}
    assert list(shown) == ["heat", "tritium", "carbon", "phosphorus", "pull", "mass"]
    assert all(result.deviation <= result.tolerance for result in shown.values())
    figures = {key: f"{result.measured:.4g}" for key, result in shown.items()}
    assert figures == {
        "heat": "314.4",
        "tritium": "5.694",
        "carbon": "49.39",
        "phosphorus": "694.9",
        "pull": "1.256",
        "mass": "1.861",
    }
