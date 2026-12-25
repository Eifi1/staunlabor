"""The sea turns more acidic (``ocean_acidity.py``): sea water's constants against the sources' check values, the balance
of its charges, what more carbon dioxide does to carbonate and to aragonite, and every figure the page's texts state."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks.oceanacid import CASES
from staunlabor.domain.experiments.ocean_acidity import (
    ALKALINITY_UMOL,
    BEFORE_PPM,
    BORON,
    HALVINGS,
    HIGH_PH,
    LOW_PH,
    SALINITY,
    Sea,
    constants,
    figures,
    needed_umol,
)
from tests.unit.written_files import words_of

PAGE = Sea()
AIRS = (100.0, 180.0, 278.0, 425.6, 582.0, 1135.0, 1500.0)
TEMPS = (0.0, 5.0, 18.35, 25.0, 30.0)
#: The ends of the scenarios for 2100, ppm: "CO2 concentrations by 2100 range from 393 to 1135 ppm for the lowest
#: (SSP1-1.9) and highest (SSP5-8.5) emission scenarios" (Meinshausen and others 2020, doi 10.5194/gmd-13-3571-2020).
LOW, HIGH = 393.0, 1135.0
#: The climate models' surface pH in the highest scenario, 2080-2099 less 1870-1899 (Kwiatkowski and others 2020, doi
#: 10.5194/bg-17-3439-2020).
MODELS_PH = -0.44
#: The ocean's share of all emissions 1850-2022 (Wikipedia, "Ocean acidification") and 2015-2024 (Global Carbon Budget
#: 2025).
SINK = (0.26, 0.29)


def test_the_constants_are_the_guide_s_at_its_check_values():
    k = constants(25.0, 35.0)
    assert math.log(k.k0) == pytest.approx(-3.5617, abs=5e-5)
    # The Guide prints -5.8472; its own formula, with the 9.67770 it prints, gives -5.84715.
    assert math.log10(k.k1) == pytest.approx(-5.8472, abs=1e-4)
    assert math.log10(k.k2) == pytest.approx(-8.9660, abs=1e-4)
    assert math.log(k.kb) == pytest.approx(-19.7964, abs=5e-5)
    assert math.log(k.kw) == pytest.approx(-30.434, abs=5e-4)
    # seacarb's example for Mucci's aragonite.
    assert k.ksp == pytest.approx(6.481759e-07, rel=1e-6)


@pytest.mark.parametrize("temp", TEMPS)
def test_the_charges_the_constants_and_the_gas_all_balance(temp):
    k = constants(temp, SALINITY)
    for ppm in AIRS:
        f = figures(Sea(ppm, temp))
        h = 10**-f.ph
        assert f.h_nmol == pytest.approx(1e9 * h, rel=1e-12)
        assert f.co2_umol == pytest.approx(k.k0 * ppm, rel=1e-9)
        assert h * f.hco3_umol / f.co2_umol == pytest.approx(k.k1, rel=1e-9)
        assert h * f.co3_umol / f.hco3_umol == pytest.approx(k.k2, rel=1e-9)
        borate = 1e6 * BORON * SALINITY / 35 * k.kb / (k.kb + h)
        charge = f.hco3_umol + 2 * f.co3_umol + borate + 1e6 * (k.kw / h - h)
        assert charge == pytest.approx(ALKALINITY_UMOL, rel=1e-9)
        assert f.carbon_umol == pytest.approx(f.co2_umol + f.hco3_umol + f.co3_umol, rel=1e-12)


@pytest.mark.parametrize("temp", TEMPS)
def test_more_carbon_dioxide_brings_more_carbon_and_less_carbonate_at_every_temperature(temp):
    seas = [figures(Sea(ppm, temp)) for ppm in AIRS]
    for less, more in pairwise(seas):
        assert more.carbon_umol > less.carbon_umol and more.hco3_umol > less.hco3_umol
        assert more.co3_umol < less.co3_umol and more.omega < less.omega and more.ph < less.ph
    # Still basic under the most of it.
    assert seas[-1].ph > 7


@pytest.mark.parametrize("temp", TEMPS)
def test_at_the_tipping_air_the_saturation_is_one(temp):
    tip = figures(Sea(300.0, temp)).tip_ppm
    k = constants(temp, SALINITY)
    assert figures(Sea(300.0, temp)).needed_umol == needed_umol(k)
    if tip <= 1500:
        assert figures(Sea(tip, temp)).omega == pytest.approx(1, rel=1e-9)
    else:
        assert figures(Sea(1500.0, temp)).omega > 1


def test_1750_is_compared_with_itself():
    for temp in TEMPS:
        f = figures(Sea(BEFORE_PPM, temp))
        assert (f.h_ratio, f.co3_ratio, f.carbon_ratio) == (1.0, 1.0, 1.0)


def test_the_chart_s_axis_holds_the_most_saturated_water_it_draws():
    assert 5.9 < figures(Sea(180.0, 30.0)).omega < 6


def test_the_model_agrees_with_the_mean_sea_beside_the_check_cases():
    now, before = figures(Sea(368.96)), figures(Sea(BEFORE_PPM))
    # Jiang and others: 0.11 ± 0.03 from 1770 to 2000; all carbon 2020 µmol/kg in the mean water.
    assert before.ph - now.ph == pytest.approx(0.11, abs=0.03)
    assert now.carbon_umol == pytest.approx(2020, rel=0.015)
    # And in the tropics about 3.7.
    assert figures(Sea(368.96, 25.0)).omega == pytest.approx(3.7, rel=0.05)


@pytest.mark.parametrize("change", [(99.0, 10.0), (1501.0, 10.0), (math.nan, 10.0), (400.0, -0.1), (400.0, 30.1)])
def test_an_air_or_a_water_outside_the_model_is_refused(change):
    with pytest.raises(ValueError, match=r"ppm of carbon dioxide|0 to 30 °C"):
        Sea(*change)


@pytest.mark.parametrize("case", CASES, ids=lambda c: c.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_figures_in_the_texts():
    values = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert f"{values['gas'][0]:.1f}" == "28.4" and abs(values["gas"][1] / values["gas"][0] - 1) < 1e-3
    assert round(values["needed"][0]) == round(values["needed"][1]) == 63
    assert f"{values['cold'][1]:.2f}" == "1.46"
    assert round(values["onset"][1]) == 582 and round(100 * (values["onset"][1] / 511 - 1)) == 14


def test_the_figures_of_the_mean_sea():
    before, now = figures(Sea(BEFORE_PPM)), figures(PAGE)
    assert (f"{before.ph:.2f}", f"{now.ph:.2f}") == ("8.18", "8.02")
    assert round(100 * (now.h_ratio - 1)) == 42
    assert round(now.carbon_umol - before.carbon_umol) == 85
    assert round(before.co3_umol - now.co3_umol) == 54
    assert round(100 * (now.carbon_ratio - 1)) == 4 and round(100 * (1 - now.co3_ratio)) == 24
    parts = [100 * part / now.carbon_umol for part in (now.hco3_umol, now.co3_umol, now.co2_umol)]
    assert [f"{parts[0]:.0f}", f"{parts[1]:.0f}", f"{parts[2]:.1f}"] == ["91", "8", "0.7"]
    assert all(0.25 < share < 0.30 for share in SINK)


def test_the_figures_of_the_cold_sea_and_of_2100():
    assert (f"{figures(PAGE).omega:.2f}", f"{figures(Sea(temp_c=0.0)).omega:.2f}") == ("2.60", "1.30")
    assert round(figures(Sea(temp_c=0.0)).tip_ppm) == 582
    assert [f"{figures(Sea(ppm)).ph:.2f}" for ppm in (LOW, HIGH)] == ["8.05", "7.65"]
    assert [f"{figures(Sea(ppm, 0.0)).omega:.2f}" for ppm in (LOW, HIGH)] == ["1.39", "0.55"]
    # Warmer air and the mean of twenty years make the climate models' step the smaller one.
    assert figures(Sea(HIGH)).ph - figures(Sea(287.7)).ph < MODELS_PH


@pytest.mark.parametrize(
    ("language", "comma"),
    [("de-CH", False), ("en", False), ("es", True), ("fr", True), ("it", True), ("hu", True), ("zh", False)],
)
def test_the_texts_state_these_figures_in_every_language(language, comma):
    words = words_of(language)["experiments"]["oceanacid"]

    def stated(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text, f"{language}: {number}"

    stated(words["sweet"]["trick"], "1750", "2025", "85", "54", "4 %", "24 %")
    stated(words["model"]["intro"], "18.35", str(SALINITY))
    stated(words["model"]["charge"], f"{ALKALINITY_UMOL:.0f}")
    stated(words["model"]["numbers"], "278", "8.18", "425.6", "8.02", "42 %", "91 %", "8 %", "0.7 %")
    stated(words["model"]["cold"], "2.60", "1.30", "582", "511")
    stated(words["model"]["future"], "393", "1135", "8.05", "7.65", "1.39", "0.55", f"{-MODELS_PH}")
    stated(words["computed"]["system"], f"{LOW_PH:.0f}", f"{HIGH_PH:.0f}", str(HALVINGS))
    stated(words["play"]["co2_hint"], "278", "1135", "425.6")
    stated(words["play"]["temp_hint"], "18.35")
    stated(words["play"]["caption"], "20", "25")
