"""The tuning fork in the watch: the engine, its checks and every figure the page's prose states."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.quartz import CASES
from staunlabor.domain.experiments import quartz_watch as engine
from staunlabor.domain.experiments.quartz_watch import Watch, figures

PAGE = Watch()


def at(temperature_c: float) -> engine.Figures:
    return figures(replace(PAGE, temperature_c=temperature_c))


def longer(by_m: float) -> engine.Figures:
    return figures(replace(PAGE, length_m=PAGE.length_m + by_m))


def test_the_page_s_fork_swings_32768_times_a_second_and_steps_the_hand_once() -> None:
    f = figures(PAGE)
    assert 2**15 == 32768 == engine.WATCH_HZ
    assert PAGE.stages == 15
    assert f.hz == pytest.approx(32768, rel=1e-12)
    assert f.steps_hz == pytest.approx(1, rel=1e-12)
    assert f.gain_day_s == f.gain_month_s == f.gain_year_s == 0
    assert 1e3 * PAGE.length_m == pytest.approx(3.284, abs=5e-4)
    assert 1e3 * PAGE.thickness_m == pytest.approx(0.402)
    assert 1e6 / f.hz == pytest.approx(30.5, abs=0.05)
    assert engine.steps(PAGE, 60) == 60
    assert engine.steps(PAGE, 3600) == 3600


def test_the_formula_is_the_beam_s_and_its_root_the_first() -> None:
    assert math.cos(engine.ROOT) * math.cosh(engine.ROOT) == pytest.approx(-1, abs=1e-5)
    # Wikipedia's quartz, 100 GPa and 2625 kg/m³, 3 mm long and 0.3 mm thick: "around 33 kHz".
    other = math.sqrt(1e11 / 2625) / math.sqrt(engine.YOUNGS_PA / engine.DENSITY_KG_M3)
    assert engine.room_hz(Watch(length_m=3e-3, thickness_m=0.3e-3)) * other == pytest.approx(33e3, rel=0.01)


def test_the_measured_fork_is_reckoned_11_per_cent_too_high() -> None:
    f = figures(Watch(length_m=3.12e-3))
    assert round(f.hz) == 36_293
    assert f.hz / engine.WATCH_HZ - 1 == pytest.approx(0.11, abs=0.005)


def test_a_thousandth_of_a_millimetre_costs_52_6_seconds_a_day() -> None:
    assert longer(1e-6).gain_day_s == pytest.approx(-52.6, abs=0.05)
    # One millionth of the frequency is half a millionth of the length: 1.64 nm.
    assert 1e9 * figures(PAGE).ppm_m == pytest.approx(1.64, abs=0.005)
    assert longer(figures(PAGE).ppm_m).hz / engine.WATCH_HZ - 1 == pytest.approx(-1e-6, rel=1e-3)
    assert longer(PAGE.length_m * 1e-6).hz / engine.WATCH_HZ - 1 == pytest.approx(-2e-6, rel=1e-3)


def test_each_switch_flips_half_as_often_as_the_one_before() -> None:
    def flips(stage: int) -> int:
        levels = [engine.level(count, stage) for count in range(2**15 + 1)]
        return sum(a != b for a, b in pairwise(levels))

    # The first at every swing, the second at every second one, the third at every fourth.
    assert [flips(k) for k in (1, 2, 3)] == [2**15, 2**14, 2**13]
    assert flips(15) == 2
    assert [2**15 // 2**k for k in (1, 2, 14, 15)] == [16_384, 8192, 2, 1]
    # A switch flips just when the one before it flips back.
    for count in range(1, 300):
        for stage in range(2, 9):
            flipped = engine.level(count, stage) != engine.level(count - 1, stage)
            back = (engine.level(count - 1, stage - 1), engine.level(count, stage - 1)) == (1, 0)
            assert flipped == back


def test_one_switch_fewer_doubles_the_hand_s_pace_and_one_more_halves_it() -> None:
    assert figures(replace(PAGE, stages=14)).steps_hz == pytest.approx(2)
    assert figures(replace(PAGE, stages=16)).steps_hz == pytest.approx(0.5)


def test_warm_and_cold_the_watch_loses_alike() -> None:
    assert at(5).shift_ppm == pytest.approx(-13.6)
    assert at(5).gain_month_s == pytest.approx(-35.3, abs=0.05)
    assert at(45).gain_month_s == pytest.approx(at(5).gain_month_s)
    assert at(35).gain_year_s == pytest.approx(-107, abs=0.5)
    assert all(at(c).gain_day_s <= 0 for c in range(-40, 86))


def test_a_degree_costs_quartz_next_to_nothing_and_steel_seconds() -> None:
    def steel_day_s(temperature_c: float) -> float:
        return engine.STEEL_PPM_K * (temperature_c - engine.TURNOVER_C) * 1e-6 * engine.DAY_S

    assert at(26).gain_day_s == pytest.approx(-0.003, abs=5e-4)
    assert at(35).gain_day_s == pytest.approx(-0.29, abs=0.005)
    assert at(35).shift_ppm / at(26).shift_ppm == pytest.approx(100)
    assert steel_day_s(26) == pytest.approx(-7.4, abs=0.05)
    assert steel_day_s(35) == pytest.approx(-74, abs=0.5)
    # The chart's axis reaches 280 s either way: the steel's line stays on it from -10 to 60 °C.
    assert steel_day_s(-10) == -steel_day_s(60) and 250 < steel_day_s(-10) < 280


def test_the_data_sheet_s_twenty_millionths_are_52_seconds_in_30_days() -> None:
    lost_s = 20e-6 * engine.DAY_S * engine.MONTH_DAYS
    assert lost_s == pytest.approx(52, abs=0.5)


def test_every_thickness_on_the_slider_can_be_tuned_within_the_lengths() -> None:
    for thick in (0.25e-3, 0.5e-3):
        long = engine.trimmed_length_m(thick)
        assert 2.5e-3 < long < 4.5e-3
        assert figures(Watch(length_m=long, thickness_m=thick)).gain_year_s == 0


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"length_m": 0.0}, "2 to 6 mm"),
        ({"thickness_m": 1e-3}, "0.2 to 0.6 mm"),
        ({"temperature_c": math.nan}, "-40 to 85"),
        ({"stages": 0}, "1 to 20 times"),
        ({"stages": 1.5}, "1 to 20 times"),
    ],
)
def test_it_refuses_what_is_no_watch(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_it_refuses_a_time_a_switch_and_a_thickness_out_of_range() -> None:
    with pytest.raises(ValueError, match="time runs on"):
        engine.swings(PAGE, -1)
    with pytest.raises(ValueError, match="1 to 20 times"):
        engine.level(1, 0)
    with pytest.raises(ValueError, match="mm thick"):
        engine.trimmed_length_m(0)


def test_the_checks_hold_and_say_what_the_page_says() -> None:
    values = {case.key: (case.expected(), case.measured(), case.tolerance) for case in CASES}
    assert list(values) == ["chain", "real_fork", "example", "year", "cold_month", "micron"]
    for expected, measured, tolerance in values.values():
        assert measured == pytest.approx(expected, rel=tolerance)
    assert values["cold_month"][0] == pytest.approx(-35.25, abs=0.005)
    assert values["micron"][0] == pytest.approx(-52.6, abs=0.05)
