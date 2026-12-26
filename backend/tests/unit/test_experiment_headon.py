"""Two cars head on (``headon``): the page's crash and the wall beside it worked by hand, unequal cars, the wall that travels with the
wreck, the film held to a small-step sum, the refusals, and every figure the page's words state.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crash_crumple, headon_figures
from staunlabor.domain.experiments import head_on_crash as engine

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/headon"
PAGE = engine.Setup()
CORNERS = [
    engine.Setup(*ends)
    for ends in itertools.product(engine.OWN_KG, engine.OTHER_KG, engine.OWN_KMH, engine.OTHER_KMH, engine.WALL_KMH)
]


def test_two_equal_cars_at_50_each_change_by_50_and_the_wall_at_100_takes_four_times_as_much():
    assert (PAGE.own_kg, PAGE.other_kg, PAGE.own_kmh, PAGE.other_kmh, PAGE.wall_kmh) == (1400, 1400, 50, 50, 100)
    f = headon_figures(PAGE)
    assert f.wreck_kmh == 0 and f.own_change_kmh == f.other_change_kmh == 50
    assert [f"{e:.0f}" for e in (f.own_kj, f.other_kj, f.own_kj + f.other_kj, f.wall_kj)] == [
        "135",
        "135",
        "270",
        "540",
    ]
    assert f.times == pytest.approx(4)
    assert (f"{100 * f.own_crush_m:.0f}", f"{100 * f.wall_crush_m:.0f}", f"{1000 * f.stop_s:.0f}") == ("39", "79", "45")


def test_the_wall_at_50_is_the_same_as_the_equal_car_at_50():
    f = headon_figures(engine.Setup(wall_kmh=50))
    assert (f.own_kj, f.own_crush_m, f.times) == pytest.approx((f.wall_kj, f.wall_crush_m, 1))


def test_an_equal_parked_car_hit_at_100_changes_the_speed_by_50():
    f = headon_figures(engine.Setup(own_kmh=100, other_kmh=0))
    assert f.own_change_kmh == f.wreck_kmh == 50


def test_the_lighter_car_is_hit_harder_and_a_lorry_comes_near_the_100():
    f = headon_figures(engine.Setup(1000, 2000))
    assert (f"{f.own_change_kmh:.1f}", f"{f.other_change_kmh:.1f}") == ("66.7", "33.3")
    assert f.own_kj > f.other_kj
    lorry = headon_figures(engine.Setup(1800, 12000))
    assert (f"{lorry.own_change_kmh:.1f}", f"{lorry.other_change_kmh:.1f}") == ("87.0", "13.0")
    assert f"{lorry.wreck_kmh:.1f}" == "-37.0"
    assert f"{headon_figures(engine.Setup(900, 12000)).own_change_kmh:.1f}" == "93.0"
    # Two at 50 each never reach the 100, whatever comes the other way.
    assert all(headon_figures(engine.Setup(own, 12000)).own_change_kmh < 100 for own in (800, 1400, 3000))


def test_momentum_and_energy_are_kept_at_every_corner():
    for s in CORNERS:
        f = headon_figures(s)
        total = s.own_kg + s.other_kg
        assert s.own_kg * s.own_kmh - s.other_kg * s.other_kmh == pytest.approx(total * f.wreck_kmh)
        assert s.own_kmh - f.own_change_kmh == pytest.approx(f.wreck_kmh)
        assert f.other_change_kmh - s.other_kmh == pytest.approx(f.wreck_kmh)
        moving = (s.own_kg * s.own_kmh**2 + s.other_kg * s.other_kmh**2 - total * f.wreck_kmh**2) / 2000 / 3.6**2
        assert f.own_kj + f.other_kj == pytest.approx(moving)


def test_each_front_takes_what_a_wall_at_its_change_of_speed_would_give_it():
    for s in CORNERS:
        f = headon_figures(s)
        # A front twice as heavy a car is twice as stiff, so the two push back equally hard.
        assert s.own_kg * f.own_crush_m == pytest.approx(s.other_kg * f.other_crush_m)
        for kg, kj, crush in ((s.own_kg, f.own_kj, f.own_crush_m), (s.other_kg, f.other_kj, f.other_crush_m)):
            assert kj == pytest.approx(kg * engine.RATE_S**2 * crush**2 / 2 / 1000)


def test_the_film_is_what_small_steps_of_newton_s_law_give():
    s = engine.Setup(1000, 2000, 60, 40, 80)
    step, stop = 1e-6, headon_figures(s).stop_s
    own, other, v1, v2 = 0.0, 0.0, 60 / 3.6, -40 / 3.6
    k1, k2 = s.own_kg * engine.RATE_S**2, s.other_kg * engine.RATE_S**2
    for _ in range(round(stop / step)):
        # Two springs in a row share the overlap: the force that makes both crushes add up to it.
        push = (own - other) * k1 * k2 / (k1 + k2)
        v1, v2 = v1 - push / s.own_kg * step, v2 + push / s.other_kg * step
        own, other = own + v1 * step, other + v2 * step
    at = engine.moment(s, stop)
    assert (at.own_m, at.other_m) == pytest.approx((own, other), abs=1e-4)
    assert (at.own_kmh, at.other_kmh) == pytest.approx((3.6 * v1, 3.6 * v2), abs=0.01)


def test_the_film_joins_at_the_touch_and_stays_as_one_wreck():
    for s in CORNERS:
        f = headon_figures(s)
        before, touch, after = (engine.moment(s, at) for at in (-1e-9, 0.0, 0.1))
        assert touch.own_m == touch.other_m == touch.touch_m == touch.wall_m == 0
        assert (before.own_kmh, before.other_kmh) == pytest.approx((touch.own_kmh, touch.other_kmh))
        assert after.own_kmh == after.other_kmh == f.wreck_kmh and after.wall_kmh == 0
        assert after.own_m - after.other_m == pytest.approx(f.own_crush_m + f.other_crush_m)
        assert after.wall_m == pytest.approx(f.wall_crush_m)


def test_the_fronts_are_as_stiff_as_the_one_the_airbag_s_page_has_from_a_real_test():
    assert (engine.TEST_KMH, engine.TEST_CRUSH_M) == (crash_crumple.TEST_KMH, crash_crumple.TEST_CRUMPLE_M)
    assert headon_figures(engine.Setup(wall_kmh=56.66)).wall_crush_m == pytest.approx(0.447)


def test_the_engine_refuses_what_lies_outside_its_bounds():
    for change, says in (
        ({"own_kg": 799}, "your car weighs"),
        ({"other_kg": 12001}, "the other one weighs"),
        ({"own_kmh": 9}, "your car does"),
        ({"other_kmh": -1}, "the other one does"),
        ({"wall_kmh": math.nan}, "against the wall"),
    ):
        with pytest.raises(ValueError, match=says):
            engine.Setup(**change)
    with pytest.raises(ValueError, match="number of seconds"):
        engine.moment(PAGE, math.nan)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("headon")}
    assert list(found) == ["forty", "truck", "small", "double", "parked", "energy"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert [f"{found[k].measured:.2f}" for k in ("truck", "small")] == ["86.96", "93.02"]
    assert f"{found['double'].measured:.1f}" == "53.3" and f"{found['energy'].measured:.1f}" == "270.1"
    assert f"{40 * 1.609344:.1f}" == "64.4" and f"{100 / 3.6:.2f}" == "27.78"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_state_the_engine_s_figures(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["headon"]
    comma = code in ("es", "fr", "it", "hu")

    def said(section: str, key: str, *figures: str) -> None:
        text = words[section][key].replace("\u00a0", " ")
        for figure in figures:
            assert (figure.replace(".", ",") if comma else figure) in text, (code, key, figure)

    said("model", "numbers", "1400 kg", "50 km/h", "100 km/h")
    said("model", "lighter", "66.7 km/h", "33.3 km/h", "12 t", "1800 kg", "87.0 km/h", "13.0 km/h")
    said("model", "share", "270 kJ", "135 kJ", "100 km/h", "540 kJ")
    said("computed", "stiff", "56.66 km/h", "44.7 cm", "39 cm", "79 cm", "45 ms")
