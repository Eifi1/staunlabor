"""A finger lifts a car: the engine, its checks and every figure the page's prose states."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.press import CASES
from staunlabor.domain.experiments import hydraulic_press as engine
from staunlabor.domain.experiments.hydraulic_press import Press, figures

PAGE = Press()


def test_the_pages_car_takes_34_newtons_and_1153_strokes() -> None:
    f = figures(PAGE, 0)
    assert f.ratio == pytest.approx(576)
    assert f.force_n == pytest.approx(34.05, abs=0.005)
    assert f.force_kg == pytest.approx(3.5, abs=0.05)
    assert f.weight_n == pytest.approx(19_600, abs=50)
    assert f.pressure_pa / 1e5 == pytest.approx(4.3, abs=0.05)
    assert f.lift_m * 1000 == pytest.approx(0.17, abs=0.005)
    assert (f.top_strokes, f.top_path_m) == (1153, pytest.approx(115, abs=0.5))
    assert f.down_j == pytest.approx(3.4, abs=0.05) and f.gain_j == pytest.approx(3.4, abs=0.05)
    assert f.force_n * f.ratio == pytest.approx(f.weight_n)


def test_a_pump_twice_as_wide_takes_four_times_the_push_and_a_quarter_of_the_strokes() -> None:
    wide = figures(replace(PAGE, narrow_m=0.02), 0)
    assert wide.force_n == pytest.approx(136, abs=0.5)
    assert wide.force_n == pytest.approx(4 * figures(PAGE, 0).force_n)
    assert wide.top_strokes == 289


def test_a_garage_jacks_thin_piston_needs_100_bar_and_785_newtons() -> None:
    f = figures(replace(PAGE, wide_m=0.05), 0)
    assert f.pressure_pa / 1e5 == pytest.approx(100, abs=0.5)
    assert f.force_n == pytest.approx(785, abs=0.5)


def test_the_oil_gives_what_the_source_says_and_little_under_the_pages_car() -> None:
    assert engine.KPSI_PA / 1e5 == pytest.approx(69, abs=0.5)
    assert pytest.approx(1.53, abs=0.005) == engine.BULK_PA / 1e9
    assert 100 * engine.GIVE_PER_KPSI == pytest.approx((0.4 + 0.5) / 2)
    assert 100 * engine.give(PAGE) == pytest.approx(0.03, abs=0.005)
    assert 100 * 1e7 / engine.BULK_PA == pytest.approx(0.65, abs=0.005)
    hundred = replace(PAGE, wide_m=0.1)
    assert engine.pressure_pa(hundred) / 1e5 == pytest.approx(25, abs=0.05)
    assert 100 * engine.give(hundred) == pytest.approx(0.16, abs=0.005)


def test_three_millilitres_of_air_cost_a_third_of_the_stroke_and_ten_all_of_it() -> None:
    some = figures(replace(PAGE, air_ml=3.0), 0)
    assert some.lost_ml == pytest.approx(2.4317, abs=5e-5)
    assert 3.0 - some.lost_ml == pytest.approx(0.568, abs=5e-4)
    assert 100 * some.lost_share == pytest.approx(31, abs=0.5)
    assert some.top_strokes == 1670
    assert figures(replace(PAGE, air_ml=9.5), 0).lifts
    much = figures(replace(PAGE, air_ml=10.0), 500)
    assert not much.lifts and much.top_strokes is None and much.height_m == 0
    assert much.end_push_n == pytest.approx(29, abs=0.5)
    assert much.gain_j == 0 < much.down_j


@pytest.mark.parametrize("air_ml", [0.5, 3.0, 9.0, 10.0, 15.0])
def test_the_push_follows_boyle_and_its_area_is_the_work(air_ml: float) -> None:
    p = replace(PAGE, air_ml=air_ml)
    area = math.pi * 0.005**2
    for x in (0.01, 0.03, 0.05):
        air = engine.bubble_ml(p, x)
        if air_ml - air < engine.lost_ml(p):
            inside = engine.AIR_PA + engine.push_n(p, x) / area
            assert inside * air == pytest.approx(engine.AIR_PA * air_ml)
    n = 20_000
    strip = p.stroke_m / n
    summed = sum(engine.push_n(p, (k + 0.5) * strip) for k in range(n)) * strip
    assert summed == pytest.approx(engine.down_j(p), rel=1e-6)


def test_without_air_and_give_the_works_are_equal_and_the_strokes_reach_the_top() -> None:
    f = figures(PAGE, 0)
    assert f.gain_j == pytest.approx(f.down_j * (1 - f.give))
    assert engine.push_n(PAGE, 0) == 0
    assert figures(PAGE, 1152).height_m < engine.TOP_M == figures(PAGE, 1153).height_m
    assert figures(PAGE, 5000).height_m == engine.TOP_M


def test_the_oils_own_column_is_less_than_half_a_per_cent_even_if_it_weighed_as_water() -> None:
    assert 1000 * engine.G0 * 0.2 < 0.005 * engine.pressure_pa(PAGE)


def test_strokes_past_counting_are_none() -> None:
    assert figures(Press(narrow_m=0.002, wide_m=1.0, stroke_m=0.01), 0).top_strokes is None


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"narrow_m": 0.001}, "2 mm to 10 cm"),
        ({"wide_m": 0.009}, "as wide as the pump's"),
        ({"stroke_m": 2.0}, "1 cm to 1 m"),
        ({"load_kg": math.nan}, "1 kg to 100 t"),
        ({"air_ml": -1.0}, "naught to a litre"),
        ({"load_kg": 100_000.0, "wide_m": 0.05}, "4000 psi"),
    ],
)
def test_the_engine_refuses_what_it_does_not_model(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_the_engine_refuses_broken_strokes_and_places() -> None:
    for strokes in (-1, 1.5, True, engine.MOST_STROKES + 1):
        with pytest.raises(ValueError, match="whole strokes"):
            figures(PAGE, strokes)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="top and the bottom"):
        engine.bubble_ml(PAGE, 0.2)


def test_the_checks_hold_and_say_what_the_page_says() -> None:
    worked = {c.key: c.expected() for c in CASES}
    assert worked == {
        "car": pytest.approx(136.2, abs=0.05),
        "hundred": 100.0,
        "path": 1.0,
        "oil": 0.45,
        "air": pytest.approx(2.4317, abs=5e-5),
        "work": pytest.approx(3405, abs=0.5),
    }
    for c in CASES:
        assert c.measured() == pytest.approx(c.expected(), rel=c.tolerance), c.key
    setting = {c.key: c.setting for c in CASES}
    assert setting["oil"]["load_kg"] == pytest.approx(1380, abs=0.5)
    under = engine.AIR_PA + engine.pressure_pa(PAGE)
    assert (round(under), round(engine.pressure_pa(PAGE))) == (534_874, 433_549)
