"""The train that floats on current (``inductrack_levitation.py``): every figure the page's words state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import maglev as checks
from staunlabor.domain.experiments import inductrack_levitation as engine

PAGE = engine.Setup()


def at(speed_kmh: float, s: engine.Setup = PAGE) -> engine.MaglevFigures:
    return engine.figures(s, speed_kmh)


def test_the_page_s_car_is_the_paper_s_on_two_square_metres_of_magnets():
    assert (PAGE.mass_t, PAGE.decay_ms, PAGE.wave_m) == (40, 80, 0.5)
    assert (engine.AREA_M2, engine.FIELD_T, engine.WHEEL_M) == (2, 1, 0.03)
    assert at(0).gap_cm == pytest.approx(3)


def test_a_current_left_to_itself_falls_to_37_per_cent_in_the_decay_time():
    assert round(100 * math.exp(-1)) == 37
    # In that time, at the transition speed, the magnets move on by one radian of their wave.
    way = at(0).transition_kmh / 3.6 * PAGE.decay_ms / 1000
    assert 2 * math.pi * way / PAGE.wave_m == pytest.approx(1)


def test_it_lifts_off_at_a_walking_pace():
    f = at(3.7)
    assert round(f.transition_kmh, 1) == 3.6
    assert round(f.transition_kmh, 3) == 3.581
    assert round(f.liftoff_kmh or 0, 1) == 3.8
    assert round(f.liftoff_kmh or 0, 3) == 3.756
    assert not f.floats
    assert at(3.8).floats
    # The steps of the derived check: 76.36 t over 40 t, less one.
    assert round(f.most_t, 2) == 76.36
    assert round(f.most_t / 40 - 1, 3) == 0.909


def test_the_lift_is_half_its_limit_at_the_transition_and_80_per_cent_at_twice_that():
    v = at(0).transition_kmh
    assert at(v).lift_share == pytest.approx(0.5)
    assert at(2 * v).lift_share == pytest.approx(0.8)


def test_a_third_one_and_eight_times_the_transition_speed_lift_and_brake_as_the_trick_says():
    heavy = replace(PAGE, mass_t=100.0)
    limit = engine.limit_n(heavy, engine.WHEEL_M)
    v = at(0).transition_kmh
    shares = [(at(v * n, heavy).lift_n / limit, at(v * n, heavy).drag_n / limit) for n in (1 / 3, 1, 8)]
    assert [(round(100 * a), round(100 * b)) for a, b in shares] == [(10, 30), (50, 50), (98, 12)]


def test_the_magnets_brake_like_38_tonnes_at_first_and_hardly_at_full_speed():
    assert round(at(3.6).drag_n / 1000) == 374
    assert round(at(3.6).drag_n / engine.G / 1000) == 38
    assert round(at(500).drag_n / 1000, 1) == 2.8
    assert round(at(500).air_n / 1000) == 58
    assert at(500).air_n * 500 / 3.6 == pytest.approx(8e6)
    assert at(250).air_n == pytest.approx(at(500).air_n / 4)
    assert [round(at(v).power_kw) for v in (3.8, 36, 500)] == [390, 390, 390]


def test_wheels_that_hold_it_higher_at_the_start_get_round_the_hump():
    # Held at 10 cm the drag is at most half the limit there; lowered at 36 km/h the car floats.
    assert round(engine.limit_n(PAGE, 0.1) / 2 / 1000) == 64
    assert at(36).floats
    assert round(at(36).drag_n / 1000) == 39


@pytest.mark.parametrize("mass_t", [10.0, 25.0, 40.0, 60.0, 76.0, 90.0])
def test_the_hump_is_the_strongest_drag_and_at_least_half_the_weight_of_any_car_that_floats(mass_t: float):
    s = replace(PAGE, mass_t=mass_t)
    f = at(0, s)
    swept = max(at(v / 100, s).drag_n for v in range(1, 5000))
    assert f.hump_n == pytest.approx(swept, rel=1e-3)
    assert at(f.hump_kmh, s).drag_n == pytest.approx(f.hump_n)
    if f.liftoff_kmh is not None:
        assert f.hump_n > 1000 * mass_t * engine.G / 2


def test_two_square_metres_carry_76_tonnes_and_25_with_a_short_wave():
    assert round(at(0).most_t) == 76
    short = replace(PAGE, wave_m=0.2)
    assert round(at(0, short).most_t) == 25
    assert at(500, short).liftoff_kmh is None
    assert at(500, short).top_cm is None
    assert not at(500, short).floats
    assert round(engine.AREA_M2 * engine.FIELD_T**2 / engine.MU0 / engine.G / 1000, 1) == 162.3
    assert round(162.3 / 40, 2) == 4.06
    assert round(4 * math.pi / PAGE.wave_m, 2) == 25.13


def test_it_floats_where_the_lift_is_the_weight():
    assert [round(at(v).gap_cm, 1) for v in (10, 500)] == [5.1, 5.6]
    assert round(at(500).gap_cm, 2) == 5.57
    for v in (3.8, 10, 500):
        f = at(v)
        there = engine.limit_n(PAGE, f.gap_cm / 100) * f.lift_share
        assert there == pytest.approx(40_000 * engine.G)
        assert f.lift_n == pytest.approx(there)
        assert f.top_cm is not None
        assert f.gap_cm < f.top_cm
    assert 1 - at(500).gap_cm / (at(500).top_cm or 0) == pytest.approx(0.00004, abs=5e-6)


def test_pushed_down_it_comes_back_two_and_a_half_times_a_second_whatever_it_weighs():
    for mass_t in (20.0, 40.0, 70.0):
        s = replace(PAGE, mass_t=mass_t)
        f = at(100, s)
        gap, step = f.gap_cm / 100, 1e-6
        slope = (engine.limit_n(s, gap - step) - engine.limit_n(s, gap + step)) / (2 * step) * f.lift_share
        assert f.bounce_hz == pytest.approx(math.sqrt(slope / (1000 * mass_t)) / (2 * math.pi), rel=1e-6)
        assert round(f.bounce_hz or 0, 1) == 2.5
    assert at(2).bounce_hz is None


def test_the_current_comes_a_quarter_wave_late_and_carries_and_brakes_with_its_two_parts():
    steps = 400
    places = [PAGE.wave_m * i / steps for i in range(steps)]

    def strongest(speed_kmh: float) -> float:
        return max(places, key=lambda x: engine.current_share(PAGE, speed_kmh, x)) / PAGE.wave_m

    # Slow: below the upright magnets (0 of a wave); fast: a quarter of a wave back, below the level ones.
    assert strongest(0.02) == pytest.approx(0.0, abs=0.01)
    assert strongest(500) == pytest.approx(0.75, abs=0.01)
    assert engine.current_share(PAGE, 0, 0.1) == 0
    # The force on the wires from the field sin(kx) along the track and −cos(kx) up through it.
    k = 2 * math.pi / PAGE.wave_m
    for v in (1.0, 3.0, 20.0):
        shares = [(x, engine.current_share(PAGE, v, x)) for x in places]
        lift = -2 * sum(i * math.sin(k * x) for x, i in shares) / steps
        drag = 2 * sum(i * math.cos(k * x) for x, i in shares) / steps
        f = at(v)
        assert lift == pytest.approx(f.lift_share)
        assert drag / lift == pytest.approx(f.transition_kmh / v)


def test_it_refuses_what_is_out_of_bounds():
    for change in ({"mass_t": 9.0}, {"mass_t": 101.0}, {"decay_ms": 9.0}, {"decay_ms": 201.0}, {"wave_m": 0.1}):
        with pytest.raises(ValueError, match="is "):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="is 10 to 100"):
        engine.Setup(mass_t=math.nan)
    for speed in (-1.0, 501.0, math.nan):
        with pytest.raises(ValueError, match="naught to 500"):
            at(speed)
        with pytest.raises(ValueError, match="naught to 500"):
            engine.current_share(PAGE, speed, 0.0)


def test_the_checks_hold_and_the_words_quote_their_sources():
    for case in checks.CASES:
        expected = case.expected()
        assert abs(case.measured() - expected) / expected <= case.tolerance, case.key
    by_key = {case.key: case for case in checks.CASES}
    assert round(by_key["power"].expected()) == 272
    assert round(float(by_key["power"].setting["decay_ms"])) == 115
    assert round(float(by_key["walk"].setting["decay_ms"]), 1) == 79.6
    assert round(by_key["most"].expected(), 1) == 76.4
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for words in ("200:1", "less than 300 kilowatts", "40,000 kilograms", "150 km/h", "100 mm", "80 percent"):
        assert words in quotes
