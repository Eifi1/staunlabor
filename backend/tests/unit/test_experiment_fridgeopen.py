"""The open fridge's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: what is drawn, given off and left in the kitchen; the
kitchen after an hour and a day in the three set-ups; the coefficient that changes nothing behind an open door and saves
electricity behind a closed one; the store of cold the
model leaves out; the temperature stepped in minutes; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fridgeopen_figures as figures
from staunlabor.domain.experiments import fridgeopen_temperature as temperature
from staunlabor.domain.experiments import open_fridge as engine

pytestmark = pytest.mark.unit

PAGE = engine.Kitchen()
#: Water's heat capacity, J/(kg·K), which the page takes for the food's.
WATER_J = 4186.0


def at(**change: float | str) -> engine.KitchenFigures:
    return figures(replace(PAGE, **change))  # type: ignore[arg-type]


def test_the_page_s_open_fridge_draws_200_w_gives_off_300_and_leaves_100():
    f = figures(PAGE)
    assert (PAGE.setup, PAGE.power_w, PAGE.cop, PAGE.area_m2, PAGE.loss_w_k) == ("open", 100, 2, 12, 20)
    assert (f.electric_w, f.drawn_w, f.released_w, f.gain_w) == (100, 200, 300, 100)
    assert (engine.SURROUND_C, engine.FRIDGE_C, engine.SEEPS_W, engine.HEAT_J, engine.DAY_H) == (20, 5, 40, 165_000, 24)
    assert f"{f.capacity_mj_k:.2f} {f.lag_h:.1f} {f.settles_c:.0f} {f.day_kwh:.1f}" == "1.98 27.5 25 2.4"


def test_after_an_hour_0_2_k_and_after_a_day_22_9_c_against_20_6_and_14_2():
    assert f"{at().first_hour_k:.1f}" == "0.2"
    days = {s: f"{at(setup=s).day_c:.1f}" for s in engine.SETUPS}
    assert days == {"open": "22.9", "closed": "20.6", "outside": "14.2"}
    settled = {s: f"{at(setup=s).settles_c:.0f}" for s in engine.SETUPS}
    assert settled == {"open": "25", "closed": "21", "outside": "10"}
    closed = at(setup="closed")
    assert closed.gain_w == 20 and at().gain_w == 5 * closed.gain_w
    assert f"{closed.day_kwh:.2f}" == "0.48"


def test_open_indoors_the_coefficient_changes_nothing_and_outdoors_everything():
    for cop in (0.5, 3.5, 5):
        f, page = at(cop=cop), at()
        assert f.gain_w == page.gain_w and f.day_c == page.day_c
        assert f.released_w - f.drawn_w == pytest.approx(f.gain_w, rel=1e-12)
    assert (at(cop=0.5).drawn_w, at(cop=0.5).released_w, at(cop=5).drawn_w, at(cop=5).released_w) == (50, 150, 500, 600)
    assert [at(setup="outside", cop=c).gain_w for c in (0.5, 5)] == [-50, -500]


def test_closed_a_better_machine_takes_less_and_a_stronger_one_only_rests_longer():
    closed = at(setup="closed")
    # The page's machine runs a fifth of the time; at a coefficient of 4 it takes 10 W.
    assert closed.electric_w / PAGE.power_w == pytest.approx(0.2) and closed.drawn_w == 40
    assert at(setup="closed", cop=4).gain_w == 10 and at(setup="closed", cop=4).day_c < closed.day_c
    for power in (50, 100, 200):
        assert at(setup="closed", power_w=power) == closed
    for cop in (0.5, 1, 3.5, 5):
        f = at(setup="closed", cop=cop)
        assert f.drawn_w == pytest.approx(40, rel=1e-12)
        assert f.released_w - f.drawn_w == pytest.approx(f.gain_w, rel=1e-12)


def test_a_machine_too_weak_for_what_seeps_in_never_rests():
    weak = at(setup="closed", cop=0.5, power_w=50)
    assert (weak.electric_w, weak.drawn_w, weak.gain_w) == (50, 25, 50)
    assert weak == at(cop=0.5, power_w=50)


def test_an_open_fridge_indoors_never_cools_at_any_slider():
    for setup in ("open", "closed"):
        for power in engine.POWERS_W:
            for area in engine.AREAS_M2:
                for loss in engine.LOSSES_W_K:
                    f = at(setup=setup, power_w=power, area_m2=area, loss_w_k=loss)
                    assert f.gain_w > 0 and f.first_hour_k > 0 and f.day_c > 20 and f.rests_h is None


def test_the_cold_in_10_kg_of_food_lasts_for_1_7_hours_of_the_machine():
    cold_j = 10 * WATER_J * (engine.SURROUND_C - engine.FRIDGE_C)
    assert f"{cold_j / 3.6e6:.2f} {cold_j / PAGE.power_w / 3600:.1f}" == "0.17 1.7"


@pytest.mark.parametrize("setup", engine.SETUPS)
def test_stepped_in_minutes_the_kitchen_ends_at_the_same_temperature(setup: str):
    k = replace(PAGE, setup=setup)
    gain, capacity = figures(k).gain_w, 165_000 * 12
    now = 20.0
    for minute in range(24 * 60):
        if minute == 6 * 60:
            assert temperature(k, 6) == pytest.approx(now, abs=2e-3)
        now += (gain - 20 * (now - 20)) * 60 / capacity
    assert figures(k).day_c == pytest.approx(now, abs=2e-3)


def test_a_strong_machine_stops_at_5_c_and_then_only_carries_out_what_leaks_in():
    strong = {"setup": "outside", "power_w": 200, "cop": 5, "area_m2": 8}
    sealed, leaky = at(**strong, loss_w_k=0), at(**strong, loss_w_k=60)
    assert sealed.rests_h == pytest.approx(5.5) and sealed.day_kwh == pytest.approx(1.1)
    assert sealed.day_c == leaky.day_c == leaky.settles_c == 5 and sealed.settles_c is None and sealed.lag_h is None
    k = replace(PAGE, **strong, loss_w_k=60)  # type: ignore[arg-type]
    assert temperature(k, leaky.rests_h) == pytest.approx(5, abs=1e-9)
    assert temperature(k, leaky.rests_h - 0.1) > 5
    assert leaky.day_kwh == pytest.approx(0.2 * leaky.rests_h + 60 * 15 / 5 / 1000 * (24 - leaky.rests_h))


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"setup": "ajar"}, "one of closed, open, outside"),
        ({"power_w": 49}, "power in watts is 50 to 200"),
        ({"cop": math.nan}, r"coefficient of performance is 0\.5 to 5"),
        ({"area_m2": 31}, "square metres is 8 to 30"),
        ({"loss_w_k": -1}, "watts per kelvin is 0 to 60"),
    ],
)
def test_refuses_what_no_slider_sets(change: dict[str, float | str], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_refuses_an_hour_after_the_day():
    with pytest.raises(ValueError, match="time in hours is 0 to 24"):
        temperature(PAGE, 24.1)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("fridgeopen")}
    assert set(found) == {"moved", "economical", "sealed", "day", "outdoors", "rests"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert found["moved"].expected == 300
    assert f"{found['economical'].measured:.2f} {100 * found['economical'].deviation:.0f}" == "0.48 4"
    assert f"{found['sealed'].expected:.3f} {100 * 86_400 / 1e6:.2f}" == "4.364 8.64"
    assert f"{found['day'].expected:.3f} {found['outdoors'].expected:.3f}" == "22.911 14.178"
    assert f"{math.exp(-24 / 27.5):.4f} {found['rests'].expected:.1f}" == "0.4178 5.5"
    assert f"{165_000 * 8 / 1e6:.2f} {15 * 165_000 * 8 / 1e6:.1f}" == "1.32 19.8"
