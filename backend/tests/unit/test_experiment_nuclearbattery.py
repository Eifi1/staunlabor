"""Nearly fifty years of power without the Sun: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import nuclearbattery as checks
from staunlabor.domain.experiments import nuclearbattery_figures
from staunlabor.domain.experiments import radioisotope_battery as engine

PAGE = engine.Setup()
TODAY = replace(PAGE, years=49.2)
#: The couples' hot and cold ends in Voyager's generators (Wikipedia, "Multihundred-watt radioisotope thermoelectric generator"), K.
HOT_K, COLD_K = 1273.0, 573.0
#: Other fuels (Wikipedia, "Radioisotope thermoelectric generator"): polonium-210, W/g and days; americium-241, years and W/g.
POLONIUM_W_G, POLONIUM_D = 140.0, 138.0
AMERICIUM_A, AMERICIUM_W_G = 432.0, 0.114
#: A football pitch, m.
PITCH_M = (105.0, 68.0)


def test_at_the_launch():
    f = nuclearbattery_figures(PAGE)
    # Three generators of 2400 W of heat each.
    assert f.heat_w == 3 * 2400 and f.electric_w == 470
    assert f"{100 * f.efficiency:.1f}" == "6.5"
    assert (f.distance_au, f.sunlight_w_m2) == (1.0, 1361.0)
    assert f"{f.panel_w / 1000:.1f} {f.needed_m2:.1f}" == "13.1 1.8"
    assert f"{f.fuel_kg:.0f}" == "13"
    # About twenty-eight times what the generators give.
    assert f"{f.panel_w / f.electric_w:.0f}" == "28"


def test_a_gram_gives_more_than_half_a_watt():
    assert f"{engine.gram_w():.2f} {engine.gram_w():.3f}" == "0.57 0.568"
    decays = math.log(2) / (87.7 * 365.25 * 86_400) * 6.02214076e23 / 238.0496
    assert engine.gram_w() == pytest.approx(decays * 5.593 * 1.602176634e-13, rel=1e-12)


def test_the_heat_falls_by_half_in_a_half_life_and_by_less_than_a_hundredth_a_year():
    assert engine.HALF_LIFE_A == 87.7
    year = engine.figures(replace(PAGE, years=1.0))
    assert f"{100 * (1 - year.heat_w / 7200):.1f}" == "0.8"
    fresh = engine.electric_w(87.7, "fresh")
    assert fresh == pytest.approx(235, rel=1e-12)
    assert engine.figures(replace(PAGE, couples="fresh", years=40.0)).efficiency == pytest.approx(470 / 7200, rel=1e-12)


def test_ageing_takes_as_much_as_the_decay():
    assert f"{100 * (1 - math.exp(-engine.AGEING_A)):.1f}" == "0.8"
    assert engine.figures(replace(PAGE, years=45.0)).electric_w == pytest.approx(230, rel=1e-12)
    # What Voyager 1 really gave, not used for the fit: 315 W in 2001 and 285 W in 2008.
    assert f"{engine.electric_w(23.3, 'ageing') / 315 - 1:.2f}" == "0.03"
    assert f"{engine.electric_w(30.3, 'ageing') / 285 - 1:.2f}" == "0.02"
    assert f"{engine.electric_w(30.3, 'ageing'):.0f}" == "290" and [w for _, w in engine.READINGS] == [
        470,
        315,
        285,
        230,
    ]


def test_today():
    f = engine.figures(TODAY)
    assert f"{f.electric_w:.0f} {f.heat_w:.0f} {100 * f.efficiency:.1f}" == "215 4880 4.4"
    assert f"{engine.electric_w(49.2, 'fresh'):.0f}" == "319"
    assert f"{f.distance_au:.0f} {f.panel_w:.2f}" == "173 0.44"
    assert f"{f.needed_m2:,.0f}" == "24,501"
    assert engine.JUNO == (486, 50, 5.2) and 486 / 50 == 9.72
    # More than three football pitches.
    assert 3 < f.needed_m2 / (PITCH_M[0] * PITCH_M[1]) < 4
    # Two thirds of the plutonium's heat, less than half the electricity.
    assert f"{f.heat_w / 7200:.2f}" == "0.68" and f.electric_w / 470 < 0.5
    # Sunlight is about thirty thousand times weaker.
    assert f"{1361 / f.sunlight_w_m2 / 1000:.0f}" == "30"


def test_a_little_beyond_jupiter_the_generators_overtake_junos_panel():
    at_jupiter = engine.figures(replace(PAGE, years=1.496))
    assert at_jupiter.distance_au == pytest.approx(5.2) and at_jupiter.panel_w == pytest.approx(486)
    assert at_jupiter.panel_w > at_jupiter.electric_w
    ahead = engine.figures(replace(PAGE, years=1.6))
    assert ahead.panel_w < ahead.electric_w and f"{ahead.distance_au:.1f}" == "5.5"
    # Sunlight at Jupiter is about four hundredths of the Earth's.
    assert f"{100 * at_jupiter.sunlight_w_m2 / 1361:.0f}" == "4"
    assert f"{engine.figures(replace(PAGE, years=3.187)).panel_w:.0f}" == "146"


def test_the_loss_a_year():
    assert f"{engine.figures(PAGE).lost_w:.1f}" == "7.4"
    assert f"{engine.figures(replace(PAGE, years=45.0)).lost_w:.1f}" == "3.6"


def test_the_way_is_the_dated_distances_and_then_seventeen_kilometres_a_second():
    for years, au in engine.WAY:
        assert engine.distance_au(years) == pytest.approx(au, rel=1e-12)
    assert f"{engine.SPEED_AU_A:.1f}" == "3.6"
    assert engine.distance_au(50.2) - 173 == pytest.approx(17 * 31_557_600 / 149_597_870.7, rel=1e-9)
    way = [engine.distance_au(k / 10) for k in range(601)]
    assert all(a < b for a, b in pairwise(way))


def test_other_fuels_and_carnot():
    assert f"{100 * (1 - COLD_K / HOT_K):.0f}" == "55"
    # Polonium-210: about 250 times the heat a gram, a sixth of it left after a year.
    assert f"{POLONIUM_W_G / engine.gram_w():.0f}" == "247"
    assert f"{2 ** (-365.25 / POLONIUM_D):.2f}" == "0.16"
    assert f"{AMERICIUM_A / engine.HALF_LIFE_A:.0f}" == "5"
    # A fifth of the heat a gram by the article's table; its text says "one-fourth", which its own numbers do not give.
    assert f"{AMERICIUM_W_G / engine.gram_w():.1f}" == "0.2"


def test_refusals():
    for change in ({"years": -0.1}, {"years": 60.1}, {"years": math.nan}):
        with pytest.raises(ValueError, match="0 to 60"):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="ageing or fresh"):
        replace(PAGE, couples="new")
    for area in (9.9, 201.0, math.nan):
        with pytest.raises(ValueError, match="10 to 200"):
            replace(PAGE, panel_m2=area)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
    assert all(source.url.startswith("https://") and source.quote for source in case.sources)


def test_the_stored_cases_are_the_engines():
    folder = Path(__file__).parents[3] / "frontend/src/features/experiments/simulate/cases"
    stored = json.loads((folder / "nuclearbattery.json").read_text(encoding="utf-8"))
    for row in stored["rows"]:
        f = engine.figures(engine.Setup(**row["setup"]))
        assert row["figures"] == pytest.approx(vars(f), rel=1e-12)
