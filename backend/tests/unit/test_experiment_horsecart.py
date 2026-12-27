"""The cart pulls back: the page's figures, the pairs on every body, the ice, the walk, the ends, the checks."""

from __future__ import annotations

import json
import math
import re
from dataclasses import astuple, replace
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import horse_and_cart as engine
from staunlabor.domain.experiments.horse_and_cart import Setup, figures, travel

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/horsecart"
CODES = ["de-CH", "en", "es", "fr", "it", "hu", "zh"]
START = Setup()
ICE = replace(START, ground="ice")
#: The Earth's mass, kg, and a billion years, s.
EARTH_KG = 5.9722e24
BILLION_YEARS_S = 1e9 * 365.25 * 86400


def _whole(*newtons: float) -> list[str]:
    return [f"{n:.0f}" for n in newtons]


def test_the_numbers_are_the_sources():
    assert engine.GROUNDS == {"firm": (0.9, 0.7), "ice": (0.1, 0.05), "smooth": (0.0, 0.0)}
    assert pytest.approx(7) == engine.WALK_M_S * 3.6 and f"{engine.WALK_M_S:.2f}" == "1.94"
    # A stagecoach on a dirt road, 0.0385 to 0.0730 (in soft snow): the start stands within, the hint rounds.
    assert 0.0385 < START.rolling < 0.0730 and (round(0.0385, 2), round(0.0730, 2)) == (0.04, 0.07)


def test_at_the_start_every_body_has_its_own_sum():
    shown = figures(START)
    ground, trace, wheels = astuple(shown.first)
    assert _whole(ground, trace, wheels) == ["1000", "750", "392"]
    assert (1000 - 750, 750 - 392, 1000 - 392) == (250, 358, 608)
    assert ground - trace == pytest.approx(700 * shown.accel_m_s2)
    assert trace - wheels == pytest.approx(1000 * shown.accel_m_s2)
    assert _whole(ground - trace, ground - wheels) == ["250", "608"] and f"{shown.accel_m_s2:.2f}" == "0.36"
    assert not shown.slips and f"{shown.walk_s:.1f}" == "5.4"


def test_at_a_walk_nothing_is_left_over_and_the_cart_still_pulls_back():
    steady = figures(START).steady
    assert steady is not None and _whole(*astuple(steady)) == ["392"] * 3 and len(set(astuple(steady))) == 1


def test_on_ice_pushing_less_gets_them_going():
    assert _whole(figures(ICE).grip_n) == ["686"]
    gentle, hard = figures(replace(ICE, push_n=600.0)), figures(ICE)
    assert not gentle.slips and gentle.walk_s is not None
    assert hard.slips and hard.walk_s is None and _whole(hard.first.ground_n, hard.rolling_n) == ["343", "392"]
    # A lighter cart comes along even behind slipping hooves.
    light = figures(replace(ICE, cart_kg=500.0))
    assert light.slips and light.walk_s is not None


def test_without_grip_there_is_no_force_at_all():
    for rolling in engine.ROLLING:
        shown = figures(replace(START, ground="smooth", rolling=rolling))
        assert astuple(shown.first) == (0, 0, 0) and shown.walk_s is None


def test_a_cart_pulled_too_weakly_holds_back_just_as_hard():
    shown = figures(replace(START, push_n=300.0))
    assert astuple(shown.first) == (300, 300, 300) and shown.steady is None and not shown.slips


def test_the_earth_moves_less_than_two_hundredths_of_a_millimetre_in_a_billion_years():
    shown = figures(START)
    momentum = (shown.first.ground_n - shown.first.wheels_n) * shown.walk_s
    assert momentum == pytest.approx(1700 * engine.WALK_M_S) and f"{momentum:.0f}" == "3306"
    assert 0.015 < 1000 * momentum / EARTH_KG * BILLION_YEARS_S < 0.02


def test_they_gather_speed_evenly_and_then_walk_on():
    shown = figures(START)
    speed, way = travel(shown.accel_m_s2, shown.walk_s)
    assert speed == pytest.approx(engine.WALK_M_S) and way == pytest.approx(speed * shown.walk_s / 2)
    later = travel(shown.accel_m_s2, shown.walk_s + 3)
    assert later == pytest.approx((speed, way + 3 * speed)) and travel(0.0, 9.0) == (0.0, 0.0)


ENDS = list(product(engine.PUSH_N, engine.GROUNDS, engine.HORSE_KG, engine.CART_KG, engine.ROLLING))


@pytest.mark.parametrize("end", ENDS)
def test_at_the_sliders_ends_the_laws_hold_on_every_body(end):
    setup = Setup(*end)
    shown = figures(setup)
    ground, trace, wheels = astuple(shown.first)
    assert ground <= setup.push_n and wheels <= shown.rolling_n + 1e-9 and shown.accel_m_s2 >= 0
    assert ground - trace == pytest.approx(setup.horse_kg * shown.accel_m_s2, abs=1e-8)
    assert trace - wheels == pytest.approx(setup.cart_kg * shown.accel_m_s2, abs=1e-8)
    assert (shown.walk_s is None) == (ground <= shown.rolling_n) == (shown.steady is None)
    # At a walk the hooves need less than they had at the start, so none that slipped still slips.
    if shown.steady is not None:
        assert shown.steady.ground_n < ground


@pytest.mark.parametrize(
    "part",
    [
        {"push_n": 49.0},
        {"push_n": math.nan},
        {"ground": "sand"},
        {"horse_kg": 1001.0},
        {"cart_kg": 9.0},
        {"rolling": 0.16},
        {"rolling": math.inf},
    ],
)
def test_a_setup_out_of_bounds_is_refused(part):
    with pytest.raises(ValueError):
        Setup(**part)


def test_the_check_cases_hold_and_read_as_their_words_state():
    held = {r.key: r for r in results("horsecart")}
    assert list(held) == ["professor", "hands", "tow", "slip", "walk"]
    assert [r.derived for r in held.values()] == [False, False, False, True, True]
    assert all(r.deviation <= r.tolerance for r in held.values())
    texts = ("1.5", "52.5", "44.5", "686.5", "5.4")
    assert tuple(f"{r.measured:.1f}" for r in held.values()) == texts
    assert f"{24 / (19 * 9.80665):.3f}" == "0.129" and f"{1000 * 0.45359237:.0f}" == "454"
    assert f"{1700 * engine.WALK_M_S:.0f}" == "3306" and f"{3306 / 608:.1f}" == "5.4"


@pytest.mark.parametrize("code", CODES)
def test_the_answer_carries_the_same_figures_in_every_language(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["horsecart"]["sweet"]
    said = {key: re.findall(r"\d+", text) for key, text in words.items()}
    assert sorted(set(said["numbers"])) == ["1000", "250", "358", "392", "750"]
    assert said["together"] == ["750", "1000", "392", "608"] and said["steady"] == ["392"]
    assert said["ice"] == ["686", "600", "1000", "343", "392"]
    assert said["earth"][:2] == ["608", "7"]
