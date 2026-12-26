"""Two thirds for the cooling tower: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import coolingtower as checks
from staunlabor.domain.experiments import (
    carnot_limit as engine,
)
from staunlabor.domain.experiments import (
    coolingtower_figures,
    coolingtower_heat_price,
    coolingtower_plant,
)

PAGE = engine.Setup()


def test_the_page_starts_with_goesgens_temperatures_and_a_third_of_the_heat_as_electricity():
    assert (PAGE.heat_mw, PAGE.hot_c, PAGE.cold_c, PAGE.share) == (3000.0, 280.0, 22.0, 0.72)
    f = coolingtower_figures(PAGE)
    assert f"{100 * f.limit:.0f} {100 * f.efficiency:.0f}" == "47 34"
    assert f"{f.electric_mw:.0f} {f.waste_mw:.0f} {f.least_waste_mw:.0f}" == "1007 1993 1601"
    # Two thirds have to be cooled away.
    assert 0.66 < f.waste_mw / PAGE.heat_mw < 0.67


def test_even_a_perfect_machine_gives_more_than_half_away():
    f = engine.figures(replace(PAGE, share=1.0))
    assert f.waste_mw == pytest.approx(f.least_waste_mw, rel=1e-12)
    assert f"{f.electric_mw:.0f} {100 * f.waste_mw / PAGE.heat_mw:.0f}" == "1399 53"


def test_the_perfect_machine_carries_off_as_much_entropy_as_it_takes_in_and_a_real_one_more():
    f = engine.figures(PAGE)
    into, least, real = 3000 / 553.15, f.least_waste_mw / 295.15, f.waste_mw / 295.15
    assert least == pytest.approx(into, rel=1e-12) and real > into


def test_without_a_colder_side_the_machine_stands_still():
    assert engine.limit(100.0, 100.0) == 0
    with pytest.raises(ValueError, match="no colder"):
        engine.limit(20.0, 30.0)


def test_half_of_the_heat_takes_317_degrees_and_a_perfect_machine():
    # Twice the cooling water's absolute temperature.
    assert f"{2 * (22 + 273.15) - 273.15:.0f}" == "317"
    assert engine.limit(317.15, 22.0) == pytest.approx(0.5, rel=1e-12)


def test_ten_degrees_warmer_cooling_water_cost_39_megawatts():
    warmer = engine.figures(replace(PAGE, cold_c=32.0))
    assert f"{engine.figures(PAGE).electric_mw - warmer.electric_mw:.0f}" == "39"


def test_the_tower_evaporates_what_goesgens_does():
    f = engine.figures(PAGE)
    # SRF and Wikipedia: 400 to 700 litres a second.
    assert 400 < f.evaporated_kg_s < 700
    assert f"{f.evaporated_kg_s:.0f} {f.evaporated_kg_kwh:.1f}" == "628 2.2"


def test_the_part_that_evaporates_is_rutbergs_at_10_degrees():
    t = 10.0
    rule = 1 - (-0.000279 * t**3 + 0.00109 * t**2 - 0.345 * t + 26.7) / 100
    assert round(rule, 2) == engine.EVAPORATED == 0.77
    # The heat that evaporates water, near 25 °C: the wet bulb's fit (Rogers and Yau).
    assert round(2500.8 - 2.36 * 25 + 0.0016 * 25**2 - 0.00006 * 25**3) == engine.LATENT_J_KG / 1000


def test_the_aare_gets_warmer_and_more_so_at_low_water():
    river = replace(PAGE, cooling="river")
    assert f"{engine.figures(river).warming_k:.2f}" == "0.84"
    # At the flow it has on 347 days of the year at least, 265 m³/s.
    assert f"{engine.figures(replace(river, river_m3_s=265.0)).warming_k:.1f}" == "1.8"
    # The 3 °C Swiss law allows would be reached at 159 m³/s.
    assert engine.figures(replace(river, river_m3_s=159.0)).warming_k == pytest.approx(3.0, abs=0.005)


def test_the_plants_of_the_table():
    shares = {name: coolingtower_plant(name, PAGE).share for name in engine.PLANTS}
    assert shares == {"nuclear": 0.72, "coal": 0.56, "geothermal": 0.49}
    assert coolingtower_plant("nuclear", PAGE) == PAGE
    limits = [f"{100 * engine.limit(hot, cold):.0f}" for hot, cold, _ in engine.PLANTS.values()]
    assert limits == ["47", "64", "32"]
    for name, (_, _, measured) in engine.PLANTS.items():
        assert engine.figures(engine.plant(name, PAGE)).efficiency == pytest.approx(measured, abs=0.002)
    assert engine.PLANTS["nuclear"][2] == round(1010 / 3002, 3)
    with pytest.raises(ValueError, match="no such plant"):
        engine.plant("wind", PAGE)


def test_heat_for_houses_costs_electricity_but_far_less_than_it_brings():
    summer, winter = (coolingtower_heat_price(PAGE, c) for c in engine.SUPPLY_C)
    assert engine.SUPPLY_C == (80.0, 125.0)
    assert f"{100 * summer:.0f} {100 * winter:.0f}" == "12 19"
    # Beznau: less than 18 GWh of electricity lost for 142 GWh of heat a year.
    assert f"{100 * 18 / 142:.0f}" == "13"
    # The other way: a perfect machine between T_s and T_c would have made g times that from the heat.
    assert winter == pytest.approx(0.72 * (398.15 - 295.15) / 398.15, rel=1e-12)


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    spelt = [f"{c.expected():.{d}f} {c.measured():.{d}f}" for c, d in zip(checks.CASES, (1, 2, 0, 2, 0), strict=True)]
    assert spelt == ["64.0 64.4", "9.50 9.15", "1849 1992", "2.54 2.24", "50 50"]
    assert [c.setting["heat_mw"] for c in checks.CASES] == [3000.0, 2260.0, 3002.0, 3002.0, 3000.0]
    assert f"{100 * 1849 / 1992:.0f}" == "93" and 2260 - 730 == 1530
    assert f"{581 * 3.785411784 / 1000:.1f} {845 * 3.785411784 / 1000:.1f}" == "2.2 3.2"


def test_the_figures_taken_from_the_sources_stand_in_the_text_as_they_have_them():
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/coolingtower"
    text = json.loads((root / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["coolingtower"]
    said = {
        # Wikipedia, "Carnot's theorem": the year.
        ("model", "intro"): ("1824",),
        # Wikipedia, "Combined-cycle power plant": the best of its kind "around 64%".
        ("model", "combined"): ("64 %",),
        # The Resun report of 2008; SRF, 8 August 2026; Wikipedia, "Gösgen Nuclear Power Plant".
        ("sweet", "tower"): ("40 000 Liter", "9 bis 10 °C", "1971"),
        ("sweet", "houses"): ("36 °C", "80 °C", "125 °C", "weniger als 13"),
        # The Resun report's flows of the Aare; the Swiss Waters Protection Ordinance, annex 3.3, no. 21.
        ("play", "river_hint"): ("565 m³/s", "347 Tagen", "265", "3 °C", "1.5 °C"),
        ("computed", "tower"): ("77 %", "628 Liter", "400 bis 700"),
    }
    for (part, key), figures in said.items():
        words = text[part][key].replace("\u00a0", " ")
        for figure in figures:
            assert figure in words, (part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"cooling": "sea"},
        {"heat_mw": 0.0},
        {"hot_c": 149.0},
        {"hot_c": math.nan},
        {"cold_c": 121.0},
        {"share": 0.0},
        {"share": 1.01},
        {"river_m3_s": 9.0},
    ],
)
def test_what_is_no_power_station_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
