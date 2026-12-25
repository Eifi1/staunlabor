"""Hotter than boiling (``pressure_cooking.py``): the water against the steam tables, the cube against one warmed in small
steps from cell to cell, the paper's five cubes, and every figure the page's texts state."""

from __future__ import annotations

import math
import re
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.pressurecooker import CASES
from staunlabor.domain.experiments import pressure_cooking as engine
from staunlabor.domain.experiments.pressure_cooking import (
    Cooker,
    boils_c,
    done_min,
    figures,
    inside_c,
    rate_per_min,
    softened,
)
from tests.unit.written_files import words_of

PAGE = Cooker()
SUMMIT = replace(PAGE, height_m=engine.MOST_HEIGHT_M)
#: Kasai and Shimada's table 1: the edge, cm, and the calculated best cooking time at 99.5 °C, min.
TABLE = ((1.0, 7.4), (2.0, 11.1), (3.0, 17.0), (4.0, 24.4), (4.6, 29.6))
#: Okazaki and others' activation energy, J/mol, and Kasai and Shimada's.
OKAZAKI_J, KASAI_J = 160_000.0, 145_000.0


def steam_pa(celsius: float) -> float:
    """The steam tables' vapour pressure (IAPWS SR1-86)."""
    kelvin = celsius + 273.15
    tau = 1 - kelvin / 647.096
    powers = ((1, -7.85951783), (1.5, 1.84408259), (3, -11.7866497), (3.5, 22.6807411), (4, -15.9618719))
    terms = sum(factor * tau**power for power, factor in (*powers, (7.5, 1.80122502)))
    return 22.064e6 * math.exp(647.096 / kelvin * terms)


def test_the_water_boils_within_0_4_degrees_of_the_steam_tables_everywhere_on_the_page():
    assert steam_pa(100.0) == pytest.approx(101_418, rel=1e-4), "Wikipedia's table"
    lowest = figures(SUMMIT).open.pressure_pa
    highest = figures(replace(PAGE, valve_bar=engine.MOST_BAR)).locked.pressure_pa
    for k in range(101):
        pressure = lowest + (highest - lowest) * k / 100
        at = boils_c(pressure)
        assert steam_pa(at - 0.4) < pressure < steam_pa(at + 0.4)


def by_small_steps(edge_cm: float, water_c: float, minutes: float, cells: int = 20) -> tuple[float, float]:
    """The middle's warmth and that at 0.55 of the way to a face: plates cut into cells that pass heat to their
    neighbours, one for each direction, multiplied."""
    dx = edge_cm / 2 / cells
    steps = math.ceil(minutes * engine.DIFFUSIVITY_CM2_MIN / (0.25 * dx * dx))
    share = engine.DIFFUSIVITY_CM2_MIN * minutes / steps / dx**2
    left = [1.0] * cells + [0.0]
    for _ in range(steps):
        inner = [left[i] + share * (left[i - 1] - 2 * left[i] + left[i + 1]) for i in range(1, cells)]
        left = [left[0] + 2 * share * (left[1] - left[0]), *inner, 0.0]
    place = left[round(engine.PLACE * cells)]
    return tuple(water_c + (engine.START_C - water_c) * u * left[0] ** 2 for u in (left[0], place))


@pytest.mark.parametrize(("edge", "water", "minutes"), [(2.0, 120.6, 1.0), (2.0, 100.0, 4.5), (5.0, 83.6, 20.0)])
def test_the_series_is_the_cube_warmed_in_small_steps(edge, water, minutes):
    middle, place = by_small_steps(edge, water, minutes)
    assert inside_c(edge, water, minutes, 0.0, 0.0) == pytest.approx(middle, abs=0.3)
    assert inside_c(edge, water, minutes, engine.PLACE, 0.0) == pytest.approx(place, abs=0.3)


def test_the_cube_goes_in_cold_and_only_warms_and_softens():
    assert inside_c(2.0, 100.0, 0.0, 0.3, 0.9) == engine.START_C
    assert inside_c(2.0, 100.0, 0.0, 1.0, 0.0) == 100.0
    times = [0.0, 1e-6, 0.001, 0.1, 1.0, 5.0, 50.0]
    warm = [inside_c(2.0, 100.0, t, 0.0, 0.0) for t in times]
    assert all(b >= a - 1e-9 for a, b in pairwise(warm)) and warm[-1] == pytest.approx(100.0)
    soft = [softened(2.0, 100.0, t) for t in times]
    assert soft[0] == 0 and all(b >= a for a, b in pairwise(soft)) and soft[-1] == pytest.approx(1.0)
    assert inside_c(1.0, 100.0, 1.0, 0.2, 0.7) == inside_c(1.0, 100.0, 1.0, 0.7, 0.2)


@pytest.mark.parametrize(("edge", "water"), [(0.5, 83.6), (0.5, 120.6), (2.0, 100.0), (5.0, 123.7), (5.0, 83.6)])
def test_the_cube_is_done_when_nine_tenths_of_the_softening_are_behind_it(edge, water):
    assert softened(edge, water, done_min(edge, water)) == pytest.approx(engine.DONE, abs=1e-9)


@pytest.mark.parametrize(("edge", "minutes"), TABLE)
def test_the_papers_five_cubes_come_out_4_to_5_per_cent_early(edge, minutes):
    assert 0.035 < 1 - done_min(edge, 99.5) / minutes < 0.0501


def test_a_cube_twice_as_thick_takes_the_heat_four_times_as_long():
    assert inside_c(4.0, 100.0, 8.0, 0.0, 0.0) == pytest.approx(inside_c(2.0, 100.0, 2.0, 0.0, 0.0))


def test_at_the_sea_with_one_bar():
    shown = figures(PAGE)
    assert (PAGE.valve_bar, PAGE.edge_cm, PAGE.height_m) == (1.0, 2.0, 0.0)
    assert round(shown.locked.pressure_pa / 1e5, 2) == 2.01
    assert (round(shown.open.water_c, 1), round(shown.locked.water_c, 1)) == (100.0, 120.6)
    assert (round(shown.open.done_min, 1), round(shown.locked.done_min, 1)) == (10.3, 4.5)
    assert (round(shown.open.at_once_min, 1), round(shown.locked.at_once_min, 2)) == (5.5, 0.48)
    assert (round(shown.chemistry, 1), round(shown.sooner, 1)) == (11.5, 2.3)


def test_the_size_of_the_cubes_decides_how_much_is_gained():
    sooner = {edge: figures(replace(PAGE, edge_cm=edge)).sooner for edge in (0.5, 1.4, 5.0)}
    assert (round(sooner[0.5], 1), round(sooner[5.0], 1)) == (7.3, 1.6)
    assert 1 / sooner[1.4] == pytest.approx(1 / 3, abs=0.005)


def test_on_mont_blanc():
    shown = figures(SUMMIT)
    assert (round(shown.open.water_c, 1), round(shown.locked.water_c, 1)) == (83.6, 112.6)
    assert (round(shown.open.done_min), round(shown.locked.done_min, 1)) == (51, 5.6)
    assert shown.open.water_c < engine.TOO_COOL_C


def test_softening_from_100_to_110_degrees_and_by_the_second_measurement():
    assert round(rate_per_min(110.0) / rate_per_min(100.0), 1) == 3.4
    assert pytest.approx(KASAI_J, rel=0.003) == engine.SOFTENING_K * engine.GAS
    warmer = 1 / 373.15 - 1 / (figures(PAGE).locked.water_c + 273.15)
    assert round(math.exp(OKAZAKI_J / engine.GAS * warmer)) == 15


def test_the_hands_steps_in_the_checks():
    difference = 1 / 373.15 - 1 / 393.78
    assert round(difference, 7) == 0.0001404 and round(17_400 * difference, 3) == 2.443
    assert round(math.exp(2.443), 1) == 11.5


def test_without_extra_pressure_both_pots_are_the_same():
    shown = figures(replace(PAGE, valve_bar=0.0))
    assert shown.open == shown.locked and shown.sooner == shown.chemistry == 1


def test_everything_on_the_sliders_is_reckoned_and_the_locked_pot_is_never_later():
    for bar in (0.0, 0.05, engine.MOST_BAR):
        for edge in (engine.LEAST_EDGE_CM, engine.MOST_EDGE_CM):
            for height in (0.0, engine.MOST_HEIGHT_M):
                shown = figures(Cooker(bar, edge, height))
                assert 1 <= shown.sooner <= shown.chemistry


@pytest.mark.parametrize("change", [{"valve_bar": -0.1}, {"edge_cm": 0.4}, {"edge_cm": math.nan}, {"height_m": 4807}])
def test_settings_off_the_page_are_refused(change):
    with pytest.raises(ValueError, match=r"valve|cubes|kitchen"):
        replace(PAGE, **change)


def test_bad_questions_are_refused():
    with pytest.raises(ValueError, match="pressure"):
        boils_c(0.0)
    with pytest.raises(ValueError, match="going in"):
        inside_c(2.0, 100.0, -1.0, 0.0, 0.0)
    with pytest.raises(ValueError, match="a place"):
        inside_c(2.0, 100.0, 1.0, 0.0, 1.1)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_every_check_case_holds_and_its_title_gives_its_value(case):
    expected, measured = case.expected(), case.measured()
    assert abs(measured - expected) <= case.tolerance * abs(expected)
    words = words_of("en")["experiments"]["checks"]["cases"]["pressurecooker"][case.key]
    digits = {"cube": 1, "steps": 2}.get(case.key, 1)
    assert f"{expected:.{digits}f}" in words["title"]
    stated = {"locked": "120.6", "summit": "83.6", "above": "112.6", "cube": "16.2"}.get(case.key)
    if stated:
        assert f"{measured:.1f}" == stated and stated in words["why"]
    assert ("step" in words) == case.derived


def test_the_checks_own_figures():
    cases = {case.key: case for case in CASES}
    assert round(100 * (1 - cases["cube"].measured() / 17.0), 1) == 4.4
    assert round(cases["cube"].setting["height_m"]) == 148
    assert round(cases["steps"].expected(), 3) == 4.494
    summit = figures(Cooker(height_m=4805.59))
    assert (round(summit.open.pressure_pa), round(summit.locked.pressure_pa)) == (55_438, 155_438)


@pytest.mark.parametrize("language", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_texts_state_the_figures_asserted_here(language):
    everything = words_of(language)["experiments"]
    words, card = everything["pressurecooker"], everything["exhibits"]["pressurecooker"]
    point = "." if language in ("de-CH", "en", "zh") else ","
    stated = {
        "model.water_numbers": ("2.01", "120.6", "0.4"),
        "model.rate_numbers": ("3.4", "5.5", "0.48", "120.6"),
        "model.beyond": ("99.5", "105", "160", "15", "11.5"),
        "model.cool": ("85", "40", "51"),
        "sweet.trick": ("120", "11.5"),
        "sweet.pieces": ("7.3", "1.6", "1.4"),
        "sweet.mountain": ("83.6", "112.6", "5.6", "51", "120"),
        "computed.place": ("0.55", "4.6"),
    }
    for key, figures_ in stated.items():
        part, name = key.split(".")
        numbers = re.findall(r"\d+(?:[.,]\d+)?", words[part][name])
        for figure in figures_:
            assert figure.replace(".", point) in numbers, f"{key}: {figure}"
    assert f"11{point}5" in card["summary"] and "120" in card["summary"]
