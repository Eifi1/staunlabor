"""A proton outweighs its parts: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import protonmass as checks
from staunlabor.domain.experiments import protonmass_figures
from staunlabor.domain.experiments import quark_masses as engine

PAGE = engine.Setup()
U = engine.U_MEV
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/protonmass"


def text(code: str = "de-CH") -> dict:
    return json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["protonmass"]


def test_three_quarks_against_the_proton_and_the_neutron():
    proton, neutron, electron = engine.PROTON_U * U, engine.NEUTRON_U * U, engine.ELECTRON_U * U
    assert f"{proton:.2f} {neutron:.2f} {electron:.3f}" == "938.27 939.57 0.511"
    assert f"{engine.quarks_mev(2, 1):.2f} {engine.quarks_mev(1, 2):.2f}" == "9.02 11.56"
    assert 0.009 < engine.quarks_mev(2, 1) / proton < 0.011
    assert proton / engine.quarks_mev(2, 1) == pytest.approx(104, abs=0.1)
    assert (engine.UP_MEV, engine.DOWN_MEV, engine.QUARK_ERROR_MEV) == (2.16, 4.70, 0.07)


def test_a_person_of_seventy_kilograms_step_by_step():
    assert (PAGE.thing, PAGE.mass_kg, PAGE.stage) == ("body", 70.0, "whole")
    reads = [protonmass_figures(replace(PAGE, stage=stage)).shown_kg for stage in engine.STAGES]
    assert reads[0] == reads[1] == 70.0
    assert f"{reads[2]:.1f} {1000 * reads[3]:.0f}" == "70.5 785"
    f = engine.figures(PAGE)
    assert f"{1000 * f.gained_kg:.0f} {f.missing_kg:.1f} {100 * f.missing_share:.1f}" == "537 69.2 98.9"
    assert f"{1000 * f.quark_kg:.0f} {1000 * f.quark_error_kg:.0f} {1000 * f.electron_kg:.0f}" == "764 16 21"
    assert f.quark_kg + f.electron_kg + f.missing_kg == pytest.approx(70, rel=1e-12)
    assert sum(f.parts_kg) == pytest.approx(70, rel=1e-12)


def test_the_atoms_are_as_heavy_as_the_thing():
    # The body's hydrogen is most of its atoms; one element at a time gives the count back.
    recipe = engine.THINGS["body"]
    assert len(recipe) == 6 and sum(recipe.values()) == pytest.approx(97.5, rel=1e-12)
    grams = {e: 70_000 * part / 97.5 for e, part in recipe.items()}
    avogadro = 1e-3 / engine.U_KG
    atoms = sum(g / engine.ATOMS[e][2] for e, g in grams.items()) * avogadro
    assert engine.figures(PAGE).atoms == pytest.approx(atoms, rel=1e-12)
    assert avogadro == pytest.approx(6.02214076e23, rel=1e-8)


@pytest.mark.parametrize("thing", engine.THINGS)
@pytest.mark.parametrize("mass_kg", engine.MASS_KG)
def test_every_thing_gets_a_little_heavier_and_then_far_lighter(thing, mass_kg):
    f = engine.figures(engine.Setup(thing, mass_kg))
    assert 0.0075 < f.gained_kg / mass_kg < 0.0095
    assert 0.988 < f.missing_share < 0.989
    assert f.electron_kg < 0.03 * f.quark_kg


def test_irons_nuclei_weigh_nearly_one_per_cent_more_apart():
    f = engine.figures(engine.Setup("iron", 1.0))
    assert f.gained_kg / engine.U_KG * U / (f.protons + f.neutrons) == pytest.approx(8.79, abs=0.005)
    assert 0.0094 < f.gained_kg < 0.01
    assert f.protons / f.neutrons == pytest.approx(26 / 30, rel=1e-12)


def test_the_uncertainty_is_both_quarks_off_the_same_way():
    f = engine.figures(PAGE)
    up, down = 2 * f.protons + f.neutrons, f.protons + 2 * f.neutrons
    heavier = (up * (2.16 + 0.07) + down * (4.70 + 0.07)) / U * engine.U_KG
    assert heavier - f.quark_kg == pytest.approx(f.quark_error_kg, rel=1e-9)


def test_a_particle_shut_in_a_proton():
    one = engine.confined_mev(engine.PROTON_FM)
    assert f"{one:.1f} {one:.0f} {3 * one:.0f}" == "234.7 235 704"
    assert f"{engine.PROTON_FM:.2f} {engine.HBAR_C_MEV_FM:.1f}" == "0.84 197.3"
    # The order of magnitude and no more: a quarter short of the proton.
    assert 0.7 < 3 * one / (engine.PROTON_U * U) < 0.8


def test_the_protons_parts_as_the_source_has_them():
    assert engine.PARTS_PCT == (9.0, 32.0, 36.0, 23.0) and sum(engine.PARTS_PCT) == 100
    # The source's two errors of each part, statistical and systematic, as one: 9(2)(1), 32(4)(4), 36(5)(4), 23(1)(1).
    errors = [math.hypot(*pair) for pair in ((2, 1), (4, 4), (5, 4), (1, 1))]
    assert [round(error, 1) for error in errors] == list(engine.PARTS_ERROR_PCT)


def test_the_lattice_calculation_of_2008_agrees_with_what_is_measured():
    # Dürr and others, table: 0.936(25)(22) and 0.953(29)(19) GeV, measured 0.939.
    for value, errors in ((936, (25, 22)), (953, (29, 19))):
        assert math.hypot(*errors) == pytest.approx(35, abs=2)
        assert abs(value - 939) < math.hypot(*errors)
    said = text()["sweet"]["theory"]
    assert all(figure in said for figure in ("2008", "936", "953", "35", "939"))


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    said = {c.key: c.measured() for c in checks.CASES}
    assert f"{said['proton']:.2f} {said['neutron']:.2f} {said['matter']:.1f}" == "9.02 11.56 98.9"
    water = checks.CASES[4]
    assert f"{water.expected() / 1e26:.3f} {100 * (water.measured() / water.expected() - 1):.2f}" == "1.003 0.03"


def test_the_text_has_the_figures_in_every_language():
    figures = {
        ("computed", "add"): ("785",),
        ("computed", "left_out"): ("764", "16"),
        ("computed", "intro"): ("97.5",),
        ("model", "sum"): ("9.02", "938.27"),
        ("model", "neutron"): ("11.56", "939.57", "0.511"),
        ("model", "scheme"): ("2.16", "4.70", "0.07"),
        ("model", "nuclei"): ("8.79",),
        ("sweet", "cage"): ("235", "704"),
        ("sweet", "caption"): ("2018",),
        ("sweet", "parts"): ("9", "1", "2"),
    }
    for code in ("de-CH", "en", "es", "fr", "it", "hu", "zh"):
        words = text(code)
        for (part, key), wanted in figures.items():
            for figure in wanted:
                spelt = figure if code in ("de-CH", "en", "zh") else figure.replace(".", ",")
                assert spelt in words[part][key], (code, part, key, figure)


@pytest.mark.parametrize(
    "wrong", [{"thing": "air"}, {"stage": "gluons"}, {"mass_kg": 0.4}, {"mass_kg": 151.0}, {"mass_kg": math.nan}]
)
def test_what_lies_on_no_scales_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
