"""The city that stays warm at night against its sources and against the page's sentences: every figure the page states is asserted here."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import urban_heat as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
FIGURES = engine.figures(PAGE)
OMEGA = 2 * math.pi / 86_400
#: MeteoSwiss, "Hitze in Städten": "In Schweizer Städten liegt die Nachttemperatur bis zu 5-7 °C höher als im ländlich geprägten Umland."
SWISS_NIGHTS_C = (5, 7)
#: Wikipedia, "Thermal effusivity", its table in kJ/(m²·K·√s): brick 1.0-1.6, dense concrete 2.0, granite 2.0-3.0. Here in J.
BRICK, CONCRETE, GRANITE = (1000, 1600), 2000, (2000, 3000)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/warmcity/en.json"


def gap(setup: engine.Setup, hour: float) -> float:
    """The town's air less the meadow's at an hour, °C."""
    f, k = engine.figures(setup), round(hour * 4)
    return f.town.air_c[k] - f.meadow.air_c[k]


def test_the_page_starts_at_a_midnight_4_9_degrees_warmer_in_the_town():
    assert (PAGE.walls, PAGE.stone, PAGE.green, PAGE.wind_m_s, PAGE.sun_w_m2) == (1.0, 2000.0, 0.0, 1.0, 850.0)
    assert f"{FIGURES.midnight_k:.1f}" == "4.9" and FIGURES.midnight_k == pytest.approx(gap(PAGE, 0))
    assert (f"{FIGURES.town.air_c[0]:.1f}", f"{FIGURES.meadow.air_c[0]:.1f}") == ("20.9", "16.0")
    assert f"{gap(PAGE, 12):.1f}" == "1.6"
    assert (f"{FIGURES.widest_k:.1f}", FIGURES.widest_h) == ("4.9", 1.5)
    assert f"{FIGURES.stored_kwh_m2:.1f}" == "2.4"
    # "Up to 5 to 7": the model's night lies just under it, and in still air within.
    assert FIGURES.midnight_k < SWISS_NIGHTS_C[0] < gap(replace(PAGE, wind_m_s=0.0), 0) < SWISS_NIGHTS_C[1]


def test_at_midnight_the_stone_gives_194_watts_to_sky_and_air():
    town, area = FIGURES.town, 3
    given = -town.stored_w_m2[0]
    assert (f"{given:.0f}", f"{-FIGURES.meadow.stored_w_m2[0]:.0f}") == ("194", "37")
    sky, h = -town.net_w_m2[0], 8.3 + 2.5
    above = 20 + 4 * math.cos(2 * math.pi * 15 / 24)
    air = area * h * (town.surface_c[0] - town.air_c[0])
    assert (f"{sky:.0f}", f"{air:.0f}") == ("114", "80") and sky + air == pytest.approx(given)
    # What the air takes from the surfaces it hands on upwards, twice as easily as from one square metre.
    assert 2 * h * (town.air_c[0] - above) == pytest.approx(air)
    assert f"{h:.1f}" == "10.8" and f"{engine.RADIATES:.1f}" == "5.4"


def test_at_noon_the_stone_takes_heat_up():
    assert f"{FIGURES.town.stored_w_m2[48]:.0f}" == "380" and FIGURES.meadow.stored_w_m2[48] > 0


def test_what_goes_into_the_ground_by_day_comes_out_at_night():
    for setup in (PAGE, replace(PAGE, walls=3.0), replace(PAGE, green=0.6)):
        for day in (engine.figures(setup).town, engine.figures(setup).meadow):
            assert sum(day.stored_w_m2) == pytest.approx(0, abs=1e-6)
            assert max(day.stored_w_m2) > 0 > min(day.stored_w_m2)


def test_the_causes_strengthen_each_other():
    c = engine.causes(PAGE)
    alone = (c.stone, c.dry, c.walls, c.dark)
    assert [f"{k:.1f}" for k in alone] == ["0.9", "0.7", "0.8", "0.1"]
    assert max(alone) < 1 and f"{sum(alone):.1f}" == "2.6" and sum(alone) < FIGURES.midnight_k
    # A town as green as the meadow has nothing from the missing evaporation.
    assert engine.causes(replace(PAGE, green=0.6)).dry == 0


def test_a_green_town_and_a_windy_night_shrink_the_gap():
    green = replace(PAGE, green=0.6)
    assert f"{gap(green, 0):.1f}" == "2.3" and f"{gap(replace(PAGE, wind_m_s=8.0), 0):.1f}" == "2.3"
    # The status line's two other cases: cooler at noon, and as warm at eight.
    assert f"{gap(green, 12):.1f}" == "-0.8" and abs(gap(green, 8)) < 0.05
    # The hint's question has an answer: green, low and of poor stone, the town is as cool as the meadow.
    assert abs(gap(engine.Setup(walls=0.0, stone=600.0, green=0.6), 0)) < 0.1


def test_higher_houses_widen_the_gap_less_than_oke_s_formula():
    oke = [7.45 + 3.97 * math.log(r) for r in (0.5, 1.0, 2.0)]
    ours = [engine.figures(engine.Setup(walls=r, wind_m_s=0.0)).widest_k for r in (0.5, 1.0, 2.0)]
    assert [round(k, 2) for k in oke] == [4.70, 7.45, 10.20]
    assert [f"{k:.1f}" for k in ours] == ["5.1", "5.9", "7.0"]


def test_a_street_as_high_as_wide_sees_a_third_of_the_sky():
    assert FIGURES.sky == pytest.approx(1 / 3)
    # Crossed strings: the floor's share and a wall's.
    floor, wall = math.sqrt(2) - 1, 1 - math.sqrt(2) / 2
    assert (f"{100 * floor:.1f}", f"{100 * wall:.1f}") == ("41.4", "29.3")
    assert (floor + 2 * wall) / 3 == pytest.approx(1 / 3)


def test_a_surface_swings_with_its_ground():
    assert f"{100 / (2000 * math.sqrt(OMEGA)):.1f}" == "5.9" and f"{100 / (700 * math.sqrt(OMEGA)):.1f}" == "16.8"


def test_what_the_page_says_was_chosen():
    assert f"{100 * FIGURES.meadow_share:.0f}" == "11" and f"{100 * FIGURES.town_share:.0f}" == "54"
    assert (engine.STEPS, engine.CLEAR_W_M2, engine.MIXED_NIGHT, engine.MIXED_NOON) == (96, 80, 2, 8)
    assert (engine.ABOVE_C - engine.SWING_K, engine.ABOVE_C + engine.SWING_K) == (16, 24)
    meadow, town = engine._MEADOW, engine._TOWN_THROWS_BACK
    assert (meadow.stone, meadow.green, meadow.thrown_back, town) == (700, 0.6, 0.23, 0.15)
    # The clear sky's loss is the cool roof's at a dew point of 12 °C.
    sky = 0.95 * (1 - 0.727 - 0.0060 * 12) * 5.670374419e-8 * 293.15**4
    assert sky == pytest.approx(engine.CLEAR_W_M2, abs=0.5)


def test_the_balance_holds_at_every_quarter_of_an_hour():
    """The surface's heat, worked out anew from its temperature by the ground's own waves."""
    town = FIGURES.town
    for k in (0, 30, 48, 77):
        flows = 0.0
        for n in range(1, 49):
            cos = sum(t * math.cos(2 * math.pi * n * j / 96) for j, t in enumerate(town.surface_c)) / 48
            sin = sum(t * math.sin(2 * math.pi * n * j / 96) for j, t in enumerate(town.surface_c)) / 48
            if n == 48:
                cos, sin = cos / 2, 0.0
            turn = 2 * math.pi * n * k / 96
            ahead = math.pi / 4
            flows += 2000 * math.sqrt(n * OMEGA) * (cos * math.cos(turn + ahead) + sin * math.sin(turn + ahead))
        assert 3 * flows == pytest.approx(town.stored_w_m2[k], abs=1e-6)


def test_the_drawing_s_ranges_hold_at_every_end_of_the_sliders():
    ends = itertools.product(engine.WALLS, engine.STONE, engine.GREEN, engine.WIND_M_S, engine.SUN_W_M2)
    for corner in ends:
        f = engine.figures(engine.Setup(*corner))
        assert 0 < f.meadow_share < 0.2 and 0 < f.town_share < 1.4
        assert max(map(abs, f.town.stored_w_m2)) < 560
        assert min(f.meadow.air_c) > 14 and max(f.town.air_c) < 31


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"walls": 3.1}, "0 to 3 street widths"),
        ({"stone": 500.0}, "600 to 3000"),
        ({"green": 0.7}, "0 to 0.6 of the sunlight"),
        ({"wind_m_s": math.nan}, "0 to 8 m/s"),
        ({"sun_w_m2": 300.0}, "400 to 1000"),
    ],
)
def test_the_engine_refuses_what_it_is_not_made_for(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_stones_of_the_hint_are_the_tables_and_on_the_slider():
    text = json.loads(WORDS.read_text(encoding="utf-8").replace("\u00a0", " "))
    hint = text["experiments"]["warmcity"]["play"]["stone_hint"]
    for said in (
        f"Brick has {BRICK[0]} to {BRICK[1]}",
        f"dense concrete {CONCRETE}",
        f"granite {GRANITE[0]} to {GRANITE[1]}",
        f"ground has {engine._MEADOW.stone:.0f}",
    ):
        assert said in hint
    assert PAGE.stone == CONCRETE
    for stone in (*BRICK, *GRANITE):
        replace(PAGE, stone=float(stone))


def test_the_towns_stone_can_store_less_than_the_meadows_ground():
    # So the bar's label does not say that it stores more.
    assert engine.causes(engine.Setup(stone=600.0)).stone < 0 < engine.causes(PAGE).stone


def test_the_six_checks_hold_and_give_the_figures_their_words_state():
    found = {r.key: r for r in results("warmcity")}
    assert list(found) == ["grass_day", "grass_night", "oke", "swing", "lag", "sky"]
    assert [r.derived for r in found.values()] == [False, False, False, False, False, True]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert (found["grass_day"].expected, found["grass_night"].expected) == (10, 50)
    assert f"{found['grass_night'].measured:.0f}" == "56" and f"{found['grass_day'].measured:.0f}" == "11"
    assert found["oke"].expected == 7.45 and f"{found['oke'].measured:.1f}" == "5.9"
    assert f"{found['swing'].measured:.1f}" == "5.9" and f"{found['lag'].measured:.3f}" == "3.000"
    assert f"{found['sky'].measured:.1f}" == "33.3"
