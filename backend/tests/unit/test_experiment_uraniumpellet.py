"""A pellet against a heap of coal: the page's figures, the steps from atom to pellet, the sliders' ends, the refusals, the checks."""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import uranium_pellet as engine

START = engine.Setup()
SHOWN = engine.figures(START)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/uraniumpellet"
COMMA = ("es", "fr", "it", "hu")

#: Wikipedia, "Uranium-235": of 202.5 MeV the fragments' flight has 169.1. "Burnup": reactors of the second generation were designed for
#: about 40 GWd/t and reach up to 60 now. World Nuclear Association: uranium enriched "up to about 4.8% U-235", a third of the heat from
#: plutonium. Wikipedia, "Enriched uranium": 8 kg of natural uranium for 1 kg with 3.6 %, 0.3 % left behind.
FRAGMENTS_MEV = 169.1
DESIGNED, REACHED = 40, 60
MOST_ENRICHED = 0.048
FEED_KG, ENRICHED, NATURAL, LEFT_BEHIND = 8, 3.6, 0.711, 0.3
#: Wikipedia, "Heat of combustion": lignite and pure carbon, MJ/kg.
LIGNITE_MJ_KG, CARBON_MJ_KG = 15.0, 32.8
CARBON_G_MOL = 12.011


def _words(code: str) -> dict:
    """The page's words with plain spaces and decimal points, whatever the language writes."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    if code in COMMA:
        text = re.sub(r"(?<=\d),(?=\d)", ".", text)
    return json.loads(text)["experiments"]


def test_six_grams_give_the_heat_of_two_thirds_of_a_tonne_of_coal():
    assert f"{SHOWN.pellet_g:.1f}" == "5.8" and f"{SHOWN.uranium_g:.1f}" == "5.1"
    assert f"{SHOWN.heat_gj:.1f}" == "19.8" and f"{SHOWN.coal_kg:.0f}" == "676"
    assert 2 / 3 < SHOWN.coal_kg / 1000 < 0.7
    assert f"{engine.CRYSTAL_G_CM3 * engine.DENSE:.1f}" == "10.4"
    assert f"{engine.URANIUM_G_MOL / engine.DIOXIDE_G_MOL:.4f}" == "0.8815"
    # A gigawatt-day a tonne is 24 kWh a gram.
    assert f"{engine.GWD_T_GJ_G / 0.0036:.6f}" == "24.000000"


def test_only_every_twentieth_atom_splits():
    assert f"{1000 * SHOWN.split:.0f}" == "47" and 1 / 22 < SHOWN.split < 1 / 20
    all_of_them = engine.full_gj_g() / engine.GWD_T_GJ_G
    assert f"{all_of_them:.0f}" == "950"
    assert f"{SHOWN.coal_kg / SHOWN.split / 1000:.0f}" == "14"
    # As many as the fresh fuel has of uranium-235 at most, though a third are plutonium's.
    assert MOST_ENRICHED < 0.05


def test_from_atom_to_kilogram_to_pellet():
    assert f"{SHOWN.atom_times / 1e6:.0f}" == "50" and f"{SHOWN.kilogram_times / 1e6:.1f}" == "2.8"
    assert f"{SHOWN.pellet_times / 1000:.0f}" == "117"
    assert f"{engine.URANIUM_G_MOL / CARBON_G_MOL:.0f}" == "20" and START.coal_mj_kg < CARBON_MJ_KG
    oxygen = 1 - engine.URANIUM_G_MOL / engine.DIOXIDE_G_MOL
    assert f"{oxygen:.0%}" == "12%"
    assert SHOWN.kilogram_times * SHOWN.split * (1 - oxygen) == pytest.approx(SHOWN.pellet_times)
    assert FRAGMENTS_MEV / engine.FISSION_MEV > 0.8


def test_when_it_is_a_whole_tonne():
    assert (
        f"{START.burnup_gwd_t * 1000 / SHOWN.coal_kg:.0f}" == "67"
        and START.burnup_gwd_t * 1000 / SHOWN.coal_kg > REACHED
    )
    ten = engine.figures(replace(START, diameter_mm=9.8, length_mm=12.7))
    assert f"{ten.pellet_g:.1f}" == "10.0" and f"{ten.coal_kg:.0f}" == "1168"
    assert f"{engine.figures(replace(START, coal_mj_kg=LIGNITE_MJ_KG)).coal_kg:.0f}" == "1320"


def test_a_households_year():
    assert SHOWN.household_pellets is not None and f"{SHOWN.household_pellets:.1f}" == "2.5"
    assert f"{SHOWN.household_pellets * SHOWN.uranium_g:.1f}" == "12.5" and f"{SHOWN.household_coal_kg:.0f}" == "1659"
    assert f"{engine.HOUSEHOLD_KWH * 0.0036:.1f}" == "16.2"
    assert engine.figures(replace(START, burnup_gwd_t=0.0)).household_pellets is None


def test_the_symbols_state_the_constants():
    assert f"{engine.FISSION_MEV * engine.MEV_J:.2e}" == "3.24e-11" and engine.CARBON_KJ_MOL * 1000 == 393_500
    feed = (ENRICHED - LEFT_BEHIND) / (NATURAL - LEFT_BEHIND)
    assert round(feed) == FEED_KG


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_the_sources_figures_in_every_language(code: str):
    page = _words(code)["uraniumpellet"]
    hint = re.findall(r"\d+(?:\.\d+)?", page["play"]["burnup_gwd_t_hint"])
    assert hint == ["1", "24", str(DESIGNED), str(REACHED)]
    assert {str(ENRICHED), str(FEED_KG)} < set(re.findall(r"\d+(?:\.\d+)?", page["computed"]["left_out"]))
    assert re.findall(r"\d+(?:\.\d+)?", page["play"]["coal_mj_kg_hint"]) == ["29.3", "15", "33"]


@pytest.mark.parametrize(
    ("diameter", "length", "burnup", "coal"),
    list(product(engine.DIAMETER_MM, engine.LENGTH_MM, (1.0, 80.0), engine.COAL_MJ_KG)),
)
def test_the_heap_holds_the_coal_and_stays_in_the_drawing(diameter, length, burnup, coal):
    shown = engine.figures(engine.Setup(diameter, length, burnup, coal))
    cone = math.pi * shown.heap_radius_m**2 * shown.heap_height_m / 3
    assert cone * engine.HEAP_KG_M3 == pytest.approx(shown.coal_kg)
    # 76 px a metre around x = 172: clear of the frame and of the pellet's dot at 341.
    assert shown.heap_radius_m * 76 < 162
    # The bars' logarithms run from 1 to a hundred million.
    assert 1 < shown.pellet_times < shown.kilogram_times < shown.atom_times < 1e8


@pytest.mark.parametrize(
    "part",
    [
        {"diameter_mm": 7.3},
        {"length_mm": 14.1},
        {"burnup_gwd_t": -1.0},
        {"burnup_gwd_t": math.nan},
        {"coal_mj_kg": 34.0},
    ],
)
def test_a_setup_out_of_bounds_is_refused(part: dict[str, float]):
    with pytest.raises(ValueError):
        engine.Setup(**part)


def test_the_check_cases_hold():
    held = results("uraniumpellet")
    assert [r.key for r in held] == ["ten_grams", "share", "atom", "plant", "household", "one_tonne"]
    assert [r.derived for r in held] == [False, False, True, True, True, True]
    assert all(r.deviation <= r.tolerance for r in held)
    assert [f"{r.measured:.3g}" for r in held] == ["35", "4.78", "4.97e+07", "20.1", "2.45", "1e+03"]
