"""The chimney's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the two columns of eight metres, 10.2 against 6.7 kg on
a square metre, 34 Pa and 109 g on the flue's opening; 2.3 m/s and 3.7 kg a minute; the same chimney at 16 and 64 m, twice
as wide and without end; the best heat, 283 °C, how flat it is, and Rankine's 318 °C; the summer's day; the solar tower;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chimney_draught as engine

pytestmark = pytest.mark.unit

PAGE = engine.Chimney()
TOWER = engine.Chimney(194.6, 10.16, 37.0, 20.0, 1.0, "sheet")
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/chimneydraft"
#: Schlaich and Schiel on Manzanares, m/s: "the wind speed up to 12", and "can attain a maximum of 15".
REPORTED_M_S = (12, 15)
#: Rankine's formula of Péclet's: the grate, "according to the experiments of Peclet", and the leaving air.
GRATE, LEAVING = 12, 1


def test_eight_metres_of_warm_air_weigh_3_5_kg_less_on_a_square_metre():
    f = engine.figures(PAGE)
    assert (PAGE.height_m, PAGE.diameter_m, PAGE.inside_c, PAGE.outside_c, PAGE.losses) == (8.0, 0.2, 150.0, 5.0, 13.0)
    assert PAGE.wall == "soot"
    assert f"{f.outside_kg_m2:.1f}" == "10.2" and f"{f.inside_kg_m2:.1f}" == "6.7"
    lighter = f.outside_kg_m2 - f.inside_kg_m2
    assert f"{lighter:.1f}" == "3.5" and f"{f.pull_pa:.0f}" == "34"
    assert f.pull_pa == pytest.approx(lighter * engine.G0, rel=1e-12)
    assert f"{1000 * lighter * math.pi * 0.2**2 / 4:.0f}" == "109"


def test_that_drives_3_7_kg_of_air_a_minute_at_2_3_m_s():
    f = engine.figures(PAGE)
    assert f"{f.speed_m_s:.1f}" == "2.3" and f"{f.flow_kg_min:.1f}" == "3.7"
    assert f"{100 * f.wall_share:.0f}" == "13"
    # The pull is used up by the resistance.
    used = engine.density_kg_m3(150.0) * f.speed_m_s**2 / 2 * (13 + 0.048 * 8 / 0.2)
    assert used == pytest.approx(f.pull_pa, rel=1e-12)


def test_taller_pulls_in_step_but_lets_ever_less_more_through():
    one, two, eight = (engine.figures(replace(PAGE, height_m=h)) for h in (8.0, 16.0, 64.0))
    assert two.pull_pa == pytest.approx(2 * one.pull_pa, rel=1e-12) and f"{two.pull_pa:.0f}" == "68"
    assert two.flow_kg_min / one.flow_kg_min == pytest.approx(4 / 3, abs=0.005)
    assert 2.0 < eight.flow_kg_min / one.flow_kg_min < 2.1
    # At every setting twice the height lets less than twice the air through.
    for chimney in (PAGE, TOWER, engine.Chimney(losses=30.0, diameter_m=12.0)):
        half = replace(chimney, height_m=chimney.height_m / 2)
        assert engine.flow_kg_min(chimney) < 1.42 * engine.flow_kg_min(half)


def test_no_height_makes_it_faster_than_6_5_m_s():
    f = engine.figures(PAGE)
    assert f"{f.limit_m_s:.1f}" == "6.5"
    speeds = [engine.speed_m_s(replace(PAGE, height_m=h)) for h in (2.0, 8.0, 32.0, 200.0)]
    assert speeds == sorted(speeds) and speeds[-1] < f.limit_m_s
    # A chimney without end, by hand: the hearth no longer counts.
    endless = 1e9
    pull = engine.G0 * endless * (engine.density_kg_m3(5.0) - engine.density_kg_m3(150.0))
    fast = math.sqrt(2 * pull / (engine.density_kg_m3(150.0) * (13 + 0.048 * endless / 0.2)))
    assert fast == pytest.approx(f.limit_m_s, rel=1e-6)
    assert engine.figures(replace(PAGE, height_m=200.0)).limit_m_s == f.limit_m_s


def test_twice_as_wide_lets_four_times_as_much_through():
    wide = engine.figures(replace(PAGE, diameter_m=0.4))
    assert f"{wide.flow_kg_min:.1f}" == "15.2"
    assert 4.0 < wide.flow_kg_min / engine.flow_kg_min(PAGE) < 4.2


def test_the_best_heat_is_283_degrees_and_the_maximum_is_flat():
    best = engine.figures(PAGE).best_c
    assert f"{best:.0f}" == "283"
    searched = max(range(0, 801), key=lambda c: engine.flow_kg_min(replace(PAGE, inside_c=float(c))))
    assert searched == 283
    assert f"{100 * engine.figures(PAGE).best_share:.0f}" == "95"
    assert f"{100 * engine.figures(replace(PAGE, inside_c=800.0)).best_share:.0f}" == "88"
    assert engine.density_kg_m3(best) == pytest.approx(engine.density_kg_m3(5.0) / 2, rel=1e-12)
    # Past it the air goes faster still, and less of it gets through.
    hot = replace(PAGE, inside_c=800.0)
    assert engine.speed_m_s(hot) > engine.speed_m_s(replace(PAGE, inside_c=best))


@pytest.mark.parametrize("outside_c", [*range(-30, 46, 15), 45])
@pytest.mark.parametrize("wall", ["soot", "sheet"])
def test_the_best_heat_is_the_best_at_every_setting_and_within_the_slider(outside_c: int, wall: str):
    chimney = engine.Chimney(60.0, 0.5, 100.0, float(outside_c), 3.0, wall)
    best = engine.figures(chimney).best_c
    assert engine.OUTSIDE_C[1] < best < engine.INSIDE_C[1]
    most = engine.flow_kg_min(replace(chimney, inside_c=best))
    for inside in (0.0, best - 5, best + 5, 800.0):
        there = replace(chimney, inside_c=inside)
        assert abs(engine.flow_kg_min(there)) < most
        assert 0 <= engine.figures(there).best_share < 1


def test_rankine_s_heavier_gas_has_its_best_at_318_degrees():
    """His equation 10: 25 to 12, at 50 °F outside, 603.8 °F inside on his absolute zero of −461.2 °F."""
    assert pytest.approx(25 / 12, rel=1e-12) == 2 / 0.96
    fahrenheit = 25 / 12 * (50 + 461.2) - 461.2
    assert f"{fahrenheit:.1f}" == "603.8"
    assert f"{(fahrenheit - 32) / 1.8:.0f}" == "318" and pytest.approx(10.0) == (50 - 32) / 1.8
    # The gas is four hundredths heavier than air.
    assert f"{1 / 0.96:.2f}" == "1.04"


def test_on_a_summer_s_day_the_air_comes_down():
    f = engine.figures(replace(PAGE, inside_c=20.0, outside_c=30.0))
    assert f"{f.pull_pa:.1f}" == "-3.1" and f"{f.speed_m_s:.2f}" == "-0.59"
    assert f.flow_kg_min < 0 < f.best_share
    assert f.inside_kg_m2 > f.outside_kg_m2


def test_as_warm_inside_as_outside_nothing_moves():
    f = engine.figures(replace(PAGE, inside_c=5.0))
    assert f.pull_pa == f.speed_m_s == f.flow_kg_min == f.best_share == f.limit_m_s == 0.0


def test_the_solar_tower_reaches_12_7_m_s_on_17_degrees():
    assert TOWER.inside_c - TOWER.outside_c == 17.0 and TOWER.diameter_m == 2 * 5.08
    assert f"{engine.speed_m_s(TOWER):.1f}" == "12.7"
    assert REPORTED_M_S[0] < engine.speed_m_s(TOWER) < REPORTED_M_S[1]


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_have_both_of_the_source_s_speeds_and_the_grate_s_share(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]
    case = words["checks"]["cases"]["chimneydraft"]["tower"]
    for text in (words["chimneydraft"]["model"]["tower"], case["title"], case["why"]):
        assert all(str(speed) in text for speed in REPORTED_M_S)
    assert PAGE.losses == GRATE + LEAVING
    assert str(GRATE) in words["chimneydraft"]["computed"]["assumed"]


def test_the_constants_are_the_ones_the_page_names():
    assert {"soot": pytest.approx(4 * 0.012), "sheet": 0.019} == engine.FRICTION
    assert f"{engine.G0:.2f}" == "9.81" and engine.SEA_PA == 101_325.0
    assert f"{engine.MOLAR_KG_MOL:.5f}" == "0.02896" and f"{engine.GAS_J_MOL_K:.3f}" == "8.314"
    assert f"{engine.G0 * engine.MOLAR_KG_MOL / engine.GAS_J_MOL_K:.4f}" == "0.0342"


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"height_m": 1.9}, "height, m, is 2 to 200"),
        ({"height_m": math.nan}, "height, m, is 2 to 200"),
        ({"diameter_m": 13.0}, "width, m, is 0.1 to 12"),
        ({"inside_c": 801.0}, "inside, °C, is 0 to 800"),
        ({"outside_c": 46.0}, "outside, °C, is -30 to 45"),
        ({"losses": 0.9}, "resistance is 1 to 30"),
        ({"wall": "brick"}, "soot or sheet"),
    ],
)
def test_what_the_engine_refuses(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_the_checks_hold_and_say_these_figures():
    found = {r.key: r for r in results("chimneydraft")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    shown = {key: (f"{r.expected:.4g}", f"{r.measured:.4g}") for key, r in found.items()}
    assert shown == {
        "inches": ("166.9", "167.6"),
        "peclet": ("2.341", "2.341"),
        "tower": ("13.5", "12.74"),
        "summer": ("-3.12", "-3.116"),
        "best": ("293.1", "293.1"),
        "duct": ("3.188", "3.188"),
    }
    tower = found["tower"]
    assert all(abs(speed / tower.expected - 1) <= tower.tolerance for speed in REPORTED_M_S)
    assert [key for key, r in found.items() if r.derived] == ["best", "duct"]
    assert f"{found['duct'].expected:.2f}" == "3.19" and f"{found['peclet'].expected:.2f}" == "2.34"
    assert f"{found['inches'].setting['height_m']:.2f}" == "30.48"
    assert f"{found['inches'].setting['inside_c']:.0f}" == "260"
    assert f"{found['inches'].setting['outside_c']:.1f}" == "15.6"


def test_the_checks_words_worked_by_hand():
    assert f"{293.15 / 263.15 - 1:.3f}" == "0.114"
    assert f"{math.sqrt(2 * 9.81 * 0.114 * 8 / (0.019 * 8 / 0.2 + 1)):.2f}" == "3.19"
    assert f"{2 * 283.15:.1f}" == "566.3"
    # The source's own duct is 3.5 m long, the column 8 m high.
    assert f"{math.sqrt(2 * 9.81 * 0.114 * 8 / (0.019 * 3.5 / 0.2 + 1)):.1f}" == "3.7"
    # Its formula with the source's rounded numbers gives the boiler maker's 0.67 inches.
    assert f"{0.52 * 100 * 14.7 * (1 / 521 - 1 / 961):.2f}" == "0.67"
