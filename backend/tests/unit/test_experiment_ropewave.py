"""A hump at a rope's end: the engine against the sources and the words of the page ``ropewave``.

Asserted here is every figure the page states: 6 m of rope at 100 g a metre under 10 N, 10 m/s, the end after 0.6 s and
back after 1.2 s; the hump 10 cm high and 1.5 m long; the wall's flat moment in full motion, the ring at 20 cm; a third
and two thirds of the height, 11 and 89 % of the energy at a rope four times as heavy, 0.75 m of hump on it; the higher
hump on a lighter rope; the steepest hump, 32°; the 44 cm the rope would sag; and the checks held to their words. The wave equation, the knot's two
conditions and the energy are tested by differences and sums, not by the engine's own formulas.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rope_reflection as engine
from staunlabor.domain.experiments.rope_reflection import Setup, displacement_m, figures, waves_m

pytestmark = pytest.mark.unit

PAGE = Setup()
FOUR = Setup(end="rope")
SETUPS = [
    PAGE,
    Setup(end="ring"),
    FOUR,
    Setup(end="rope", second_g_m=25.0),
    Setup(end="rope", tension_n=20.0, rope_g_m=50.0, second_g_m=5000.0, flick_s=0.2),
]


def _energy_j(setup: Setup, t_s: float) -> float:
    """``∫ ½·μ·y_t² + ½·T·y_x² dx`` over both ropes, by central differences and the midpoint rule."""
    f, total, h = figures(setup), 0.0, 1e-6
    parts = [(0.0, engine.LENGTH_M, setup.rope_g_m)]
    if f.second_m_s is not None:
        parts.append((engine.LENGTH_M, engine.LENGTH_M + f.second_m_s * f.home_s, setup.second_g_m))
    for low, high, g_m in parts:
        n = 6000
        dx = (high - low) / n
        for k in range(n):
            x = low + (k + 0.5) * dx
            y_t = (displacement_m(setup, x, t_s + h) - displacement_m(setup, x, t_s - h)) / (2 * h)
            y_x = (displacement_m(setup, x + h, t_s) - displacement_m(setup, x - h, t_s)) / (2 * h)
            total += (g_m / 1000 * y_t**2 + setup.tension_n * y_x**2) / 2 * dx
    return total


def test_the_page_s_rope_carries_a_hump_at_10_m_s_there_in_0_6_s_and_back_in_1_2():
    assert (PAGE.end, PAGE.tension_n, PAGE.rope_g_m, PAGE.second_g_m, PAGE.flick_s) == (
        "wall",
        10.0,
        100.0,
        400.0,
        0.15,
    )
    assert engine.LENGTH_M == 6.0 and engine.HEIGHT_M == 0.1
    f = figures(PAGE)
    assert f.speed_m_s == pytest.approx(10.0, rel=1e-12)
    assert f.arrive_s == pytest.approx(0.6, rel=1e-12) and f.home_s == pytest.approx(1.2, rel=1e-12)
    assert f.turned_s == pytest.approx(0.75, rel=1e-12) and f.hump_m == pytest.approx(1.5, rel=1e-12)
    # 10 N is about the weight of a kilogram.
    assert 1.0 < 10 / 9.80665 < 1.03


def test_the_page_s_rope_would_sag_by_44_cm_in_the_middle_far_more_than_the_hump_is_high():
    # The parabola of a taut rope, μ·g·L²/(8T); the page draws the rope straight and says so.
    sag_m = PAGE.rope_g_m / 1000 * 9.81 * engine.LENGTH_M**2 / (8 * PAGE.tension_n)
    assert f"{100 * sag_m:.0f}" == "44" and sag_m > 4 * engine.HEIGHT_M


def test_the_hump_obeys_the_wave_equation_on_both_ropes():
    h = 1e-4
    for setup in SETUPS:
        f = figures(setup)
        places = [(x, f.speed_m_s) for x in (1.0, 3.3, 5.7)]
        if f.second_m_s is not None:
            places += [(engine.LENGTH_M + f.second_m_s * s, f.second_m_s) for s in (0.05, 0.11)]
        for (x, v), t in itertools.product(places, (0.31, 0.55, 0.68, 0.71)):

            def y(dx: float, dt: float, *, x: float = x, t: float = t, setup: Setup = setup) -> float:
                return displacement_m(setup, x + dx, t + dt)

            y_tt = (y(0, h) - 2 * y(0, 0) + y(0, -h)) / h**2
            y_xx = (y(h * v, 0) - 2 * y(0, 0) + y(-h * v, 0)) / (h * v) ** 2
            # Of a hump's largest y_tt, some 88 m/s² at 0.15 s; its jump at the hump's ends is out of the way here.
            assert y_tt == pytest.approx(v**2 * y_xx, abs=0.5), (setup, x, t)


def test_the_knot_is_one_height_and_one_slope_and_the_ring_without_a_slope():
    h = 1e-7
    end = engine.LENGTH_M
    for setup in SETUPS:
        f = figures(setup)
        for share in (0.1, 0.35, 0.5, 0.8):
            t = f.arrive_s + share * setup.flick_s
            before = (displacement_m(setup, end, t) - displacement_m(setup, end - h, t)) / h
            if setup.end == "wall":
                assert abs(displacement_m(setup, end, t)) < 1e-12
            elif setup.end == "ring":
                assert abs(before) < 1e-5
            else:
                after = (displacement_m(setup, end + h, t) - displacement_m(setup, end, t)) / h
                assert after == pytest.approx(before, abs=1e-4)


def test_no_energy_is_lost_at_the_end_and_it_splits_as_the_figures_say():
    for setup in (PAGE, Setup(end="ring"), FOUR, Setup(end="rope", second_g_m=25.0)):
        f = figures(setup)
        assert f.energy_back + (f.energy_on if setup.end == "rope" else 0.0) == pytest.approx(1.0, rel=1e-12)
        sent = _energy_j(setup, 0.4)
        assert _energy_j(setup, f.arrive_s + 0.4 * setup.flick_s) == pytest.approx(sent, rel=2e-3)
        assert _energy_j(setup, 1.0) == pytest.approx(sent, rel=2e-3)


def test_from_the_wall_it_returns_upside_down_and_the_rope_lies_straight_in_the_middle_of_the_turn():
    f = figures(PAGE)
    assert f.back == -1.0 and f.end_m == 0.0 and f.on is None and f.energy_back == 1.0 and f.energy_on == 0.0
    turn = f.arrive_s + PAGE.flick_s / 2
    heights = [displacement_m(PAGE, 0.01 * k, turn) for k in range(601)]
    assert max(map(abs, heights)) < 1e-12
    # Straight, but in full motion: all the energy is in it.
    h = 1e-6
    fastest = max(
        abs(displacement_m(PAGE, 0.01 * k, turn + h) - displacement_m(PAGE, 0.01 * k, turn - h)) / (2 * h)
        for k in range(601)
    )
    assert fastest > 4.0
    after = [displacement_m(PAGE, 0.01 * k, 1.08) for k in range(601)]
    assert min(after) == pytest.approx(-0.1, abs=1e-4) and max(after) == pytest.approx(0.0, abs=1e-12)


def test_the_mirror_s_wave_cancels_the_hump_at_the_wall_and_doubles_it_at_the_ring():
    for t in (0.61, 0.65, 0.675, 0.72):
        forth, back = waves_m(PAGE, 6.0, t)
        assert forth > 0 and back == pytest.approx(-forth, rel=1e-12)
    ring = Setup(end="ring")
    f = figures(ring)
    assert f.back == 1.0 and f.end_m == pytest.approx(0.2, rel=1e-15)
    highest = max(displacement_m(ring, 6.0, 0.001 * k) for k in range(1201))
    assert highest == pytest.approx(0.2, rel=1e-9)
    # As from a second hand 6 m behind the end: its wave is there, 12 m from ours, as ours sets out.
    assert waves_m(ring, 12.0, 0.075)[1] == pytest.approx(0.1, rel=1e-9)


def test_a_rope_four_times_as_heavy_sends_a_third_back_and_lets_two_thirds_on():
    f = figures(FOUR)
    assert f.second_m_s == pytest.approx(f.speed_m_s / 2, rel=1e-12)
    assert f.back == pytest.approx(-1 / 3, rel=1e-12) and f.on == pytest.approx(2 / 3, rel=1e-12)
    assert f"{100 * f.energy_back:.0f}" == "11" and f"{100 * f.energy_on:.0f}" == "89"
    assert f.second_hump_m == pytest.approx(0.75, rel=1e-12)
    assert f.end_m == pytest.approx(0.2 / 3, rel=1e-12)


def test_onto_a_lighter_rope_it_goes_higher_and_an_equal_one_sends_nothing_back():
    f = figures(Setup(end="rope", second_g_m=25.0))
    assert f.back == pytest.approx(1 / 3, rel=1e-12)
    assert f.on is not None and f.on == pytest.approx(4 / 3, rel=1e-12)
    assert f"{100 * f.energy_back:.0f}" == "11" and f"{100 * f.energy_on:.0f}" == "89"
    same = figures(Setup(end="rope", second_g_m=100.0))
    assert same.back == 0.0 and same.on == 1.0 and same.energy_on == 1.0
    # The status line's "or nearly": half a percent of the height is about 2 % of the mass.
    assert (
        abs(figures(Setup(end="rope", second_g_m=102.0)).back)
        < 0.005
        < abs(figures(Setup(end="rope", second_g_m=102.1)).back)
    )


def test_what_returns_falls_with_the_second_rope_s_mass_between_the_ring_and_the_wall():
    shares = [figures(Setup(end="rope", second_g_m=float(g))).back for g in (5, 25, 100, 400, 5000)]
    assert all(a > b for a, b in itertools.pairwise(shares)) and shares[0] < 1 and shares[-1] > -1
    # It is the masses' ratio that counts, not the pull.
    assert figures(replace(FOUR, tension_n=20.0)).back == pytest.approx(figures(FOUR).back, rel=1e-12)


def test_every_setting_s_hump_fits_on_the_rope_and_the_steepest_is_32_degrees():
    low, high = (dict(zip(engine.BOUNDS, ends, strict=True)) for ends in zip(*engine.BOUNDS.values(), strict=True))
    longest = figures(Setup(tension_n=high["tension_n"], rope_g_m=low["rope_g_m"], flick_s=high["flick_s"]))
    assert longest.speed_m_s == pytest.approx(20.0) and longest.hump_m == pytest.approx(4.0)
    # What the page shows after a change, nine tenths of the run: the turn is over.
    assert longest.turned_s < 0.9 * longest.home_s
    steepest = Setup(tension_n=low["tension_n"], rope_g_m=high["rope_g_m"], flick_s=low["flick_s"])
    assert figures(steepest).speed_m_s == pytest.approx(5.0)
    slopes = [
        (displacement_m(steepest, x + 1e-6, 0.5) - displacement_m(steepest, x - 1e-6, 0.5)) / 2e-6
        for x in [0.002 * k + 1 for k in range(1000)]
    ]
    assert f"{max(slopes):.2f}" == "0.63" and f"{math.degrees(math.atan(max(slopes))):.0f}" == "32"


def test_the_engine_refuses_what_is_no_rope():
    with pytest.raises(ValueError, match="a wall, a ring or a second rope"):
        Setup(end="hand")
    for field, value in (("tension_n", 4.9), ("rope_g_m", 201.0), ("second_g_m", 4.0), ("flick_s", math.nan)):
        with pytest.raises(ValueError, match=f"{field} is"):
            replace(PAGE, **{field: value})
    for x, t in ((-0.1, 0.0), (1.0, -1.0), (math.nan, 0.0)):
        with pytest.raises(ValueError, match="naught or more"):
            displacement_m(PAGE, x, t)
    # Behind the wall there is no rope.
    assert displacement_m(PAGE, 6.5, 0.7) == 0.0


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("ropewave")}
    assert list(found) == ["speed", "heavier", "energy", "wall", "ring", "straight"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["ring", "straight"]
    assert f"{found['speed'].expected:.2f}" == "14.14"
    assert found["heavier"].expected == pytest.approx(-1 / 3)
    assert f"{found['energy'].expected:.3f}" == "0.889"
    # Its words: twice the pull is 1.41 times the speed, and the squares of the heights alone leave four ninths missing.
    assert f"{found['speed'].expected / 10:.2f}" == "1.41"
    f = figures(FOUR)
    assert f.on is not None and 1 - f.back**2 - f.on**2 == pytest.approx(4 / 9)
    assert found["wall"].expected == -0.1 and found["ring"].expected == 0.2 and found["straight"].expected == 0.0
    # The wall's case looks at 1.95 m from the hand at 1.08 s.
    assert pytest.approx(1.95) == 12 - 10 * (1.08 - 0.075)
    assert found["ring"].setting["time_s"] == 0.675 == found["straight"].setting["time_s"]
