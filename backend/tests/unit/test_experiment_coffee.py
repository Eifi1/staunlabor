"""Milk now or later?: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import coffee as c
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit


def _stepped(cups: c.Cups, pour_s: float, step_s: float = 0.5) -> tuple[float, float, float]:
    """The two bodies of the exhibit, mug and milk, stepped by the tests' own
    Runge–Kutta from their differential equations: the mug's ``C·dT/dt =
    −hA·(T − T_R)`` (its ``C`` the coffee's, then both), the milk's
    ``dT/dt = −(ln 2/t½)·(T − T_R)`` on the table, poured at ``pour_s`` by heat:
    a second way to the engine's closed forms that shares nothing with them
    but the inputs. Gives the mug at the end, the heat it gave off, and the
    heat the milk took in while it waited."""
    black, milk = c.coffee_j_k(cups), c.milk_j_k(cups)
    warming = {"fridge": 0.0, "table": math.log(2) / cups.milk_half_s, "room": 0.0}[cups.milk]
    milk_start = cups.room_c if cups.milk == "room" else cups.fridge_c

    def rhs(heat: float):
        # State: the mug's temperature, the milk's, and the heat given off.
        def f(_t: float, y: list[float]) -> list[float]:
            loss = cups.mug_w_k * (y[0] - cups.room_c)
            return [-loss / heat, -warming * (y[1] - cups.room_c), loss]

        return f

    before = rk4(rhs(black), [cups.coffee_c, milk_start, 0.0], step_s, pour_s) if pour_s > 0 else None
    mug, milk_c, lost = (cups.coffee_c, milk_start, 0.0) if before is None else (s[-1] for s in before.states)
    gained = milk * (milk_c - milk_start)
    mixed = (black * mug + milk * milk_c) / (black + milk)
    if pour_s < cups.wait_s:
        after = rk4(rhs(black + milk), [mixed, milk_c, lost], step_s, cups.wait_s - pour_s)
        mixed, _, lost = (s[-1] for s in after.states)
    return mixed, lost, gained


def test_the_closed_forms_are_the_differential_equations_stepped():
    for cups, pour in itertools.product(
        (c.Cups(), c.Cups(milk="table"), c.Cups(milk="room", coffee_kg=0.35, milk_kg=0.12, room_c=28.0)),
        (0.0, 210.0, 600.0),
    ):
        end, lost, gained = _stepped(cups, pour)
        assert c.mug_c(cups, pour, cups.wait_s) == pytest.approx(end, abs=1e-9)
        assert c.lost_j(cups, pour, cups.wait_s) == pytest.approx(lost, abs=1e-6)
        assert c.gained_j(cups, pour, cups.wait_s) == pytest.approx(gained, abs=1e-6)


def test_the_end_is_the_heat_brought_less_the_heat_given_off():
    for cups in (c.Cups(), c.Cups(milk="table", wait_s=1500.0, milk_half_s=300.0), c.Cups(milk="room")):
        black, milk = c.coffee_j_k(cups), c.milk_j_k(cups)
        start_milk = cups.room_c if cups.milk == "room" else cups.fridge_c
        brought = black * (cups.coffee_c - cups.room_c) + milk * (start_milk - cups.room_c)
        for pour, t in itertools.product((0.0, 333.0, cups.wait_s), (0.0, 100.0, 450.0, cups.wait_s)):
            if t > cups.wait_s or pour > cups.wait_s:
                continue
            held = black * (c.black_c(cups, t) - cups.room_c) + milk * (c.milk_c(cups, t) - cups.room_c)
            if t >= pour:
                held = (black + milk) * (c.mug_c(cups, pour, t) - cups.room_c)
            assert held == pytest.approx(brought - c.lost_j(cups, pour, t) + c.gained_j(cups, pour, t), abs=1e-7)


def test_pouring_loses_no_heat_and_newton_s_solution_heads_for_the_room():
    cups = c.Cups()
    # Richmann: the heat before is the heat after.
    black, milk = c.coffee_j_k(cups), c.milk_j_k(cups)
    assert (black + milk) * c.mug_c(cups, 0.0, 0.0) == pytest.approx(black * 90.0 + milk * 5.0)
    # The rate is hA over the heat capacity, and the half-time ln 2 over it.
    assert c.rate_per_s(0.5, black) == pytest.approx(0.5 / (0.2 * 4184))
    assert c.cooled_c(90.0, 20.0, c.rate_per_s(0.5, black), 1e6) == pytest.approx(20.0)
    half = math.log(2) / c.rate_per_s(0.5, black)
    assert c.cooled_c(90.0, 20.0, c.rate_per_s(0.5, black), half) == pytest.approx(55.0)
    # The same law warms the milk on the table from below.
    table = c.Cups(milk="table")
    assert c.milk_c(table, 1200.0 / 2) == pytest.approx(20.0 - 15.0 / math.sqrt(2))
    assert c.milk_c(c.Cups(), 600.0) == 5.0
    assert c.milk_c(c.Cups(milk="room"), 600.0) == 20.0


def test_the_figures_the_page_states():
    f = c.figures(c.Cups())
    # 74.4 °C as the milk goes in at once; a plain mean of the masses, 73.0.
    assert round(f.mixed_c, 1) == 74.4
    assert (0.2 * 90 + 0.05 * 5) / 0.25 == 73.0
    # After ten minutes: milk now 60.6 °C, milk at the end 57.2 °C, 3.4 warmer;
    # the black coffee 68.9 °C just before its milk.
    assert round(f.now_c, 1) == 60.6
    assert round(f.later_c, 1) == 57.2
    assert round(f.warmer_k, 1) == 3.4
    assert round(f.black_end_c, 1) == 68.9
    # The cases' words, to two decimals.
    assert (round(f.black_end_c, 2), round(f.mixed_c, 2)) == (68.91, 74.37)
    assert (round(f.now_c, 2), round(f.later_c, 2)) == (60.58, 57.16)
    assert round(f.warmer_k, 2) == 3.42
    # Of the 3.4: 2.7 from the mass, about four fifths, and 0.7 from the milk's cold.
    assert round(f.mass_k, 1) == 2.7
    assert round(f.milk_k, 1) == 0.7
    assert round(f.mass_k / f.warmer_k, 1) == 0.8
    # Heat given off: 14.1 kJ with the milk in at once, 17.6 kJ black, 3.5 kJ apart.
    assert round(f.now_lost_j / 1000, 1) == 14.1
    assert round(f.later_lost_j / 1000, 1) == 17.6
    assert round((f.later_lost_j - f.now_lost_j) / 1000, 1) == 3.5
    assert f.later_gained_j == 0.0
    # The rates: 0.036 a minute black, 0.029 with the milk; half way in 19.3 and 23.7 minutes.
    assert round(f.black_rate_per_min, 3) == 0.036
    # The docs' 0.0359, against Kurzweg's 0.036 the mug's hA is set to.
    assert round(f.black_rate_per_min, 4) == 0.0359
    assert round(f.mixed_rate_per_min, 3) == 0.029
    assert round(f.black_half_s / 60, 1) == 19.3
    assert round(math.log(2) / (f.mixed_rate_per_min / 60) / 60, 1) == 23.7
    # Milk on the table starts at about the black coffee's own half-time.
    assert round(c.MILK_HALF_S / 60) == round(f.black_half_s / 60) + 1 == 20
    assert f.turning_half_s is None


def test_milk_as_warm_as_the_room_still_loses_by_the_mass_alone():
    room = c.figures(c.Cups(milk="room"))
    assert (round(room.now_c, 1), round(room.later_c, 1)) == (62.6, 59.9)
    assert room.warmer_k == pytest.approx(c.figures(c.Cups()).mass_k)
    assert room.milk_k == pytest.approx(0.0, abs=1e-12)
    # The textbook's one k for both, the black coffee's: room milk is a tie, and
    # cold milk later loses by 0.83 °C only.
    cups = c.Cups()
    k = c.rate_per_s(cups.mug_w_k, c.coffee_j_k(cups))
    poured = c.mixed_c(c.coffee_j_k(cups), 90.0, c.milk_j_k(cups), 20.0)
    black = c.cooled_c(90.0, 20.0, k, 600.0)
    assert c.cooled_c(poured, 20.0, k, 600.0) == pytest.approx(
        c.mixed_c(c.coffee_j_k(cups), black, c.milk_j_k(cups), 20.0)
    )
    one_k_now = c.cooled_c(c.figures(cups).mixed_c, 20.0, k, 600.0)
    assert round(one_k_now, 2) == 57.99
    assert round(one_k_now - c.figures(cups).later_c, 2) == 0.83


def test_milk_from_the_fridge_always_ends_warmer_poured_sooner():
    for coffee, milk, room, wait in itertools.product((0.1, 0.3), (0.01, 0.15), (12.0, 33.0), (120.0, 3000.0)):
        cups = c.Cups(coffee_kg=coffee, milk_kg=milk, room_c=room, wait_s=wait)
        ends = [c.mug_c(cups, wait * k / 8, wait) for k in range(9)]
        assert all(a > b for a, b in itertools.pairwise(ends)), (coffee, milk, room, wait)
        assert c.turning_half_s(cups) is None or c.turning_half_s(cups) > 0


def test_milk_on_the_table_narrows_the_gap_and_turns_it_only_warming_fast():
    table = c.figures(c.Cups(milk="table"))
    # It has warmed to 9.4 °C; the mug with it ends at 58.0 °C, still 2.6 behind.
    assert round(c.milk_c(c.Cups(milk="table"), 600.0), 1) == 9.4
    assert round(table.later_c, 1) == 58.0
    assert round(table.warmer_k, 1) == 2.6
    assert round(table.later_gained_j) == 828
    assert table.turning_half_s is None
    # Five minutes to wait: milk that warms half way in under 165 s, 2.75
    # minutes, turns it; some seven times as fast as the black coffee cools.
    short = c.Cups(milk="table", wait_s=300.0)
    half = c.turning_half_s(short)
    assert half is not None
    assert round(half) == 165
    assert round(half / 60, 2) == 2.75
    assert round(c.figures(short).black_half_s / half) == 7
    at = replace(short, milk_half_s=half)
    assert c.mug_c(at, 0.0, 300.0) == pytest.approx(c.mug_c(at, 300.0, 300.0), abs=1e-9)
    faster, slower = replace(short, milk_half_s=0.9 * half), replace(short, milk_half_s=1.1 * half)
    assert c.mug_c(faster, 300.0, 300.0) > c.mug_c(faster, 0.0, 300.0)
    assert c.mug_c(slower, 300.0, 300.0) < c.mug_c(slower, 0.0, 300.0)
    # A room at 30 °C: under 4.8 minutes.
    warm = c.turning_half_s(c.Cups(room_c=30.0))
    assert warm is not None
    assert round(warm / 60, 1) == 4.8
    # The answer at the turning point does not hang on where the milk waits.
    assert c.turning_half_s(c.Cups(wait_s=300.0)) == half


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    for bad in (
        {"coffee_kg": 0.01},
        {"milk_kg": 0.5},
        {"room_c": 40.0},
        {"coffee_c": 25.0},
        {"fridge_c": 19.0},
        {"wait_s": 10.0},
        {"mug_w_k": 0.0},
        {"milk_half_s": 10.0},
        {"milk": "cream"},
    ):
        with pytest.raises(ValueError):
            c.Cups(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="within the wait"):
        c.mug_c(c.Cups(), 0.0, 700.0)
    with pytest.raises(ValueError, match="within the wait"):
        c.mug_c(c.Cups(), -1.0, 100.0)
    with pytest.raises(ValueError, match="naught"):
        c.cooled_c(90.0, 20.0, 1e-3, -1.0)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("coffee")
    assert [r.key for r in results] == ["black", "mix", "now", "later", "room", "turn"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The words of the cases.
    assert round(by_key["black"].measured, 2) == 68.91
    assert round(by_key["mix"].measured, 2) == 74.37
    assert round(by_key["now"].measured, 2) == 60.58
    assert round(by_key["later"].measured, 2) == 57.16
    assert round(by_key["room"].measured, 2) == 2.72
    assert round(by_key["turn"].measured) == 165
    # The black coffee with the rate's e in the wrong place: the room's 20 °C
    # plus 70 times e^{+0.36} would pass 90; a forgotten heat capacity of the
    # milk in the mix gives the masses' plain 73.0.
    assert 20 + 70 * math.exp(0.3585) > 90
    # Milk now with the black coffee's k, 57.99 (the textbook's one k).
    k = c.rate_per_s(0.5, 0.2 * 4184)
    assert round(c.cooled_c(by_key["mix"].measured, 20.0, k, 600.0), 2) == 57.99
    setting = by_key["turn"].setting
    assert (setting["milk"], setting["wait_s"], setting["pour_s"]) == ("table", 300.0, 300.0)
    assert setting["milk_half_s"] == pytest.approx(by_key["turn"].expected)
