"""The caught egg's engine (``catching_egg.py``) against the physics its page states.

Every figure in the page's sentences is asserted here: the wall's 1119 N, the sheet's 14.7 and the hands' 7.4, the shortest
ways, the shell's 4.8 mJ against the throw's 2.95 J, the 8.3 mm on a hard floor, the listed toss of 98.51 m, the times of the
trick; the closed form against small steps; the momentum under every curve; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import catching_egg as engine
from staunlabor.domain.experiments import eggcatch_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
#: The paper's eggs lying on their side: how many were pressed; how many were dropped from each height, and how many of
#: them broke, by the height in mm (read off its Fig. 2b: 5, 30 and 45 %).
PRESSED, EGGS_A_HEIGHT, DROPPED = 30, 20, {8: 1, 9: 6, 10: 9}


def run(**change: float | str) -> engine.EggFigures:
    return eggcatch_figures(replace(PAGE, **change))


def test_the_wall_breaks_what_the_sheet_and_the_hands_catch_at_the_same_speed():
    wall, sheet, hands = run(catcher="wall"), run(), run(catcher="hands")
    assert not wall.holds and sheet.holds and hands.holds
    assert f"{wall.force_n:.0f}" == "1119" and f"{wall.force_n / PAGE.break_n:.0f}" == "25"
    assert f"{sheet.force_n:.1f}" == "14.7" and f"{hands.force_n:.1f}" == "7.4"
    assert sheet.force_n / hands.force_n == pytest.approx(2, rel=1e-3)
    assert wall.momentum_ns == sheet.momentum_ns == hands.momentum_ns == pytest.approx(0.59)
    assert wall.energy_j == sheet.energy_j == hands.energy_j == pytest.approx(2.95)


def test_the_throw_is_36_kilometres_an_hour_like_a_fall_of_5_metres():
    assert PAGE.speed_ms * 3.6 == 36
    assert f"{PAGE.speed_ms**2 / 2 / engine.G0:.1f}" == "5.1"


def test_the_shortest_ways_are_13_and_6_5_centimetres():
    f = run()
    assert f"{100 * f.least_sheet_m:.0f}" == "13" and f"{100 * f.least_hands_m:.1f}" == "6.5"
    for catcher, least in (("sheet", f.least_sheet_m), ("hands", f.least_hands_m)):
        assert run(catcher=catcher, give_m=least).force_n == pytest.approx(PAGE.break_n)
        assert run(catcher=catcher, give_m=least + 0.001).holds
        assert not run(catcher=catcher, give_m=least - 0.001).holds
    # Twice as fast asks for four times the way.
    assert f"{100 * run(speed_ms=20).least_sheet_m:.0f}" == "52"
    assert run(speed_ms=20).least_sheet_m / f.least_sheet_m == pytest.approx(4, rel=2e-3)


def test_the_shell_itself_bears_a_600th_of_the_throw_s_energy():
    f = run()
    assert f"{1000 * f.egg_energy_j:.1f}" == "4.8"
    assert 600 < f.energy_j / f.egg_energy_j < 620
    assert f"{engine.STIFFNESS_N_M / 1000:.0f}" == "212"


def test_a_hard_floor_breaks_the_egg_from_8_3_millimetres():
    f = run(catcher="wall")
    assert f"{1000 * f.hard_drop_m:.1f}" == "8.3"
    assert f.most_speed_ms == pytest.approx(math.sqrt(2 * engine.G0 * f.hard_drop_m))
    # The paper's real eggs: one of twenty broke from below that, nine from above, and from 9 mm most held.
    assert min(DROPPED) < 1000 * f.hard_drop_m < max(DROPPED)
    assert (DROPPED[8], DROPPED[10]) == (1, 9) and DROPPED[9] < EGGS_A_HEIGHT / 2 == 10
    assert PRESSED == 30
    assert run(catcher="wall", speed_ms=0.4).holds and not run(catcher="wall", speed_ms=0.5).holds
    assert run(catcher="wall", speed_ms=0.4).least_sheet_m == 0


def test_the_fastest_throw_is_just_borne():
    for catcher, words in (("wall", "0.4"), ("sheet", "17.5"), ("hands", "24.8")):
        most = run(catcher=catcher).most_speed_ms
        assert f"{most:.1f}" == words
        assert run(catcher=catcher, speed_ms=most).force_n == pytest.approx(PAGE.break_n)


def test_the_listed_toss_asks_63_centimetres_of_the_hands_and_126_of_a_sheet():
    speed = math.sqrt(engine.G0 * 98.51)
    assert f"{speed:.0f}" == "31" and f"{speed * 3.6:.0f}" == "112"
    f = run(catcher="hands", speed_ms=speed, give_m=0.64)
    assert f.holds
    assert f"{100 * f.least_hands_m:.0f}" == "63" and f"{100 * f.least_sheet_m:.0f}" == "126"


def test_the_trick_s_three_stops_last_22_63_and_80_milliseconds():
    for change, force, ms in (
        ({"give_m": 0.14}, "42.1", "22"),
        ({}, "14.7", "63"),
        ({"catcher": "hands"}, "7.4", "80"),
    ):
        f = run(**change)
        assert (f"{f.force_n:.1f}", f"{1000 * f.stop_s:.0f}") == (force, ms)
    assert f"{1000 * run(catcher='wall').stop_s:.1f}" == "0.8"


def test_the_weight_left_out_is_0_6_newtons():
    assert f"{PAGE.mass_g / 1000 * engine.G0:.1f}" == "0.6"


SETUPS = [
    PAGE,
    replace(PAGE, catcher="wall"),
    replace(PAGE, catcher="hands"),
    replace(PAGE, catcher="hands", give_m=0),
    engine.Setup("hands", 35, 1, 80, 70),
    engine.Setup("hands", 0.2, 1, 40, 25),
    engine.Setup("sheet", 3, 0.01, 70, 30),
]


@pytest.mark.parametrize("s", SETUPS)
def test_the_area_under_the_force_is_the_momentum_and_the_way_ends_at_the_catcher_s(s: engine.Setup):
    f = eggcatch_figures(s)
    n = 20_000
    area = sum(engine.at(s, (k + 0.5) * f.stop_s / n)[0] for k in range(n)) * f.stop_s / n
    assert area == pytest.approx(f.momentum_ns, rel=1e-5)
    force, way = engine.at(s, f.stop_s)
    assert force == pytest.approx(f.force_n)
    assert way == pytest.approx(engine.way_of(s) + f.force_n / engine.STIFFNESS_N_M)
    # Past the stop all stands still.
    assert engine.at(s, 2 * f.stop_s)[1] == pytest.approx(way)
    assert engine.at(s, 0) == (0, 0)


@pytest.mark.parametrize("s", SETUPS)
def test_the_closed_form_is_what_small_steps_give(s: engine.Setup):
    """``m·x″ = −F(x)``, the hands' force never above ``F``, stepped by the midpoint rule."""
    f = eggcatch_figures(s)
    m, n = s.mass_g / 1000, 200_000
    stiff = f.force_n / (engine.way_of(s) + f.force_n / engine.STIFFNESS_N_M)
    if s.catcher == "hands":
        stiff = engine.STIFFNESS_N_M
    half, x, v = f.stop_s / 2, 0.0, s.speed_ms
    dt = half / n
    for _ in range(n):
        mid = x + v * dt / 2
        v -= min(f.force_n, stiff * mid) / m * dt
        x = mid + v * dt / 2
    assert engine.at(s, half)[1] == pytest.approx(x, rel=1e-4)


def test_a_broken_egg_ends_where_the_force_reaches_the_shell_s():
    for s in (replace(PAGE, catcher="wall"), replace(PAGE, speed_ms=20), engine.Setup("hands", 35, 0.05)):
        f = eggcatch_figures(s)
        assert not f.holds and f.end_s < f.stop_s
        assert engine.at(s, f.end_s)[0] == pytest.approx(s.break_n)
    # The sheet has given 31 cm when an egg thrown twice as fast breaks in it.
    s = replace(PAGE, speed_ms=20)
    assert f"{100 * engine.at(s, eggcatch_figures(s).end_s)[1]:.0f}" == "31"


def test_a_weaker_or_heavier_egg_needs_more_way():
    assert run(break_n=engine.EGG_BREAK_N - 5.52).least_sheet_m > run().least_sheet_m
    assert run(mass_g=70).least_hands_m > run().least_hands_m
    low, high = (run(break_n=engine.EGG_BREAK_N + d).least_sheet_m for d in (5.52, -5.52))
    assert (f"{100 * low:.0f}", f"{100 * high:.0f}") == ("12", "15")


def test_what_is_no_throw_is_refused():
    for change in (
        {"speed_ms": 0.1},
        {"speed_ms": 36},
        {"give_m": -0.1},
        {"give_m": 1.1},
        {"mass_g": 39},
        {"mass_g": 81},
        {"break_n": 24},
        {"break_n": math.nan},
    ):
        with pytest.raises(ValueError, match=" is "):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="stopped by the wall"):
        replace(PAGE, catcher="net")
    for t in (-1.0, math.inf):
        with pytest.raises(ValueError, match="naught or more"):
            engine.at(PAGE, t)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {r.key: r for r in results("eggcatch")}
    assert list(found) == ["drop", "shell", "shock", "impulse", "sheet", "record"]
    assert found["drop"].expected == 8.9 and f"{found['drop'].measured:.1f}" == "8.3"
    assert f"{found['shell'].expected:.1f}" == "4.8"
    assert found["shock"].expected == pytest.approx(10)
    assert found["impulse"].expected == pytest.approx(80)
    assert f"{found['sheet'].expected:.2f}" == "14.75"
    assert f"{found['record'].expected:.0f}" == "63"
