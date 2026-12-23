"""The waggle dance's engine against its sources and the figures its page states.

Every figure in the page's catalogue sentences is asserted here: 40° left of the sun and a
quarter turn at true noon, 13:27 on 21 June; 500 m for a second, a kilometre for 1.7 s and 1.5 km
for every second more, 4.1 s for 4.5 km, and 4.4 km read from 4 s; 200 m and over 900 m to the side, 890 to 1190 m in distance, 47 % of
the dances in the patch; 10° an hour in the early morning, 33° at noon, 570 m off with an old
angle, 20° at most in September; the formula's 33.8°; the numbers the page quotes from its
sources, kept by name; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    waggle_course,
    waggle_dance,
    waggle_distance_of_m,
    waggle_figures,
    waggle_miss,
    waggle_run_s,
)
from staunlabor.domain.experiments.waggle_dance import Flowers

PAGE = Flowers()
JUNE, SEPTEMBER = 172, 266

#: Kohl and Rutschmann 2021, Results: metres, the run's mean and standard deviation, seconds.
KOHL = ((100, 0.41, 0.10), (1700, 2.20, 0.19))
#: Kohl and Rutschmann 2021, Methods: "a sample of 56 dances (5–8 dances per distance), each performed by
#: a different bee".
DANCES, PER_DISTANCE = 56, (5, 8)
#: The 4 s that the linear calibration of Schürch and others (2019) reads as 2.8 km (theirs, Discussion).
OTHER_CALIBRATION = (4.0, 2800)
#: Wang and others 2023, Methods: recruits released at the hive, and those that found the feeder.
RECRUITS, FOUND = 47, 3
#: Wang and others 2025, abstract: the runs whose mean explains the recruits' search.
AVERAGED_RUNS = 8


def at(**changes: float) -> waggle_dance.DanceFigures:
    return waggle_figures(replace(PAGE, **changes))  # type: ignore[arg-type]


# --- the direction ----------------------------------------------------------


def test_straight_up_stands_for_the_sun_and_right_stays_right():
    azimuth = at().azimuth_deg
    for beside in (0.0, 40.0, -40.0, 120.0, -170.0, 180.0):
        assert at(bearing_deg=(azimuth + beside) % 360).dance_deg == pytest.approx(beside)


def test_a_dance_is_never_more_than_half_a_turn_from_up():
    for bearing in range(0, 361, 15):
        for clock in (5.0, 9.0, 13.45, 18.0, 22.0):
            assert -180 < at(bearing_deg=float(bearing), clock_h=clock).dance_deg <= 180


def test_true_noon_on_21_june_is_at_13_27_and_the_sun_then_in_the_south():
    noon = 13 + 27 / 60
    assert at(clock_h=noon).azimuth_deg == pytest.approx(180, abs=0.3)
    assert at(clock_h=9.0).azimuth_deg == pytest.approx(89.9, abs=0.05)


def test_another_year_moves_the_sun_by_less_than_a_degree(monkeypatch: pytest.MonkeyPatch):
    moments = [(day, clock) for day in (60, 100, JUNE, SEPTEMBER, 304) for clock in (8.0, 11.0, 13.0, 16.0)]
    here = [waggle_dance.sun_at(day, clock)[0] for day, clock in moments]
    for year in (2025, 2027, 2029):
        monkeypatch.setattr(waggle_dance, "YEAR", year)
        waggle_dance.sun_at.cache_clear()
        there = [waggle_dance.sun_at(day, clock)[0] for day, clock in moments]
        assert max(abs(a - b) for a, b in zip(here, there, strict=True)) < 1
    monkeypatch.undo()
    waggle_dance.sun_at.cache_clear()


# --- the distance -----------------------------------------------------------


def test_the_run_lasts_as_long_as_measured():
    for metres, mean, sd in KOHL:
        assert abs(waggle_run_s(metres) - mean) < sd / 3
    assert f"{waggle_run_s(4500):.1f}" == "4.1"


def test_a_second_is_500_m_1_7_s_a_kilometre_and_every_second_more_1_5_km():
    assert round(waggle_distance_of_m(1.0), -1) == 500
    assert f"{waggle_run_s(1000):.1f}" == "1.7"
    for seconds in (1.8, 2.5, 3.0):
        more = waggle_distance_of_m(seconds + 1) - waggle_distance_of_m(seconds)
        assert f"{more / 1000:.1f}" == "1.5"


def test_the_formula_on_the_page_is_the_engines_rounded():
    assert [f"{x:.2f}" for x in (waggle_dance.NEAR_S, waggle_dance.NEAR_S_KM)] == ["0.29", "1.43"]
    assert [f"{x:.2f}" for x in (waggle_dance.FAR_S, waggle_dance.FAR_S_KM)] == ["1.08", "0.67"]
    assert f"{waggle_dance.BREAK_KM:.2f}" == "1.03"
    # The two lines meet there, to a fifth of a thousandth of a second.
    bend = 1000 * waggle_dance.BREAK_KM
    assert waggle_run_s(bend + 1e-6) == pytest.approx(waggle_run_s(bend), abs=2e-4)


def test_a_time_read_back_gives_the_distance():
    for metres in (100.0, 640.0, 1032.0, 1034.0, 2500.0, 4500.0):
        assert waggle_distance_of_m(waggle_run_s(metres)) == pytest.approx(metres)
    assert waggle_distance_of_m(0.1) == 0.0


def test_four_seconds_are_4_4_km_here_and_2_8_by_another_calibration():
    seconds, theirs = OTHER_CALIBRATION
    here = waggle_distance_of_m(seconds)
    assert f"{here / 1000:.1f}" == "4.4"
    assert f"{theirs / 1000:.1f}" == "2.8"


# --- how exact --------------------------------------------------------------


def test_dances_scatter_by_11_6_degrees_200_m_to_the_side_at_a_kilometre():
    assert f"{waggle_dance.SPREAD_DEG:.1f}" == "11.6"
    assert f"{at().aside_m:.0f}" == "202"
    assert 900 < at(distance_m=4500.0).aside_m < 920


def test_in_distance_the_scatter_at_a_kilometre_runs_from_890_to_1190_m():
    f = at()
    assert (round(f.from_m, -1), round(f.to_m, -1)) == (890, 1190)
    # Closer than to the side, on either hand.
    assert max(PAGE.distance_m - f.from_m, f.to_m - PAGE.distance_m) < f.aside_m


def test_the_scatter_in_time_goes_through_the_two_measured():
    for metres, _, sd in KOHL:
        assert waggle_dance.run_sd_s(metres) == pytest.approx(sd)


def test_nearly_half_of_the_dances_point_into_the_patch():
    one = math.erf(1 / math.sqrt(2))
    assert f"{100 * one**2:.0f}" == "47"


def test_a_guess_is_inside_while_neither_direction_nor_time_is_off_by_more_than_the_scatter():
    b, spread = PAGE.bearing_deg, waggle_dance.SPREAD_DEG
    assert waggle_miss(PAGE, 1000, b).inside and waggle_miss(PAGE, 1000, b).apart_m == 0
    assert waggle_miss(PAGE, 1000, b + spread - 0.1).inside
    assert not waggle_miss(PAGE, 1000, b + spread + 0.1).inside
    f = at()
    assert waggle_miss(PAGE, f.from_m + 1, b).inside and waggle_miss(PAGE, f.to_m - 1, b).inside
    assert not waggle_miss(PAGE, f.from_m - 1, b).inside
    assert not waggle_miss(PAGE, f.to_m + 1, b).inside


def test_ten_degrees_off_are_almost_200_m_at_one_kilometre():
    """Schürch and Couvillon 2013: "off by almost 200 m", "over 800 m at 5 km"."""
    miss = waggle_miss(PAGE, 1000, PAGE.bearing_deg + 10)
    assert miss.aside_deg == pytest.approx(10)
    assert 170 < miss.apart_m < 200
    assert 800 < waggle_dance.apart_m(5000, 10) < 900


def test_a_guess_across_north_is_measured_the_short_way():
    north = replace(PAGE, bearing_deg=355.0)
    assert waggle_miss(north, 1300, 5).aside_deg == pytest.approx(10)
    assert waggle_miss(north, 1300, 5).beyond_m == 300
    assert waggle_miss(north, 1300, 175).apart_m == pytest.approx(2300)


def test_the_numbers_quoted_of_the_recruits_and_of_the_measured_dances():
    assert (RECRUITS, FOUND, AVERAGED_RUNS) == (47, 3, 8)
    assert DANCES == 56 and PER_DISTANCE[0] < DANCES / 8 < PER_DISTANCE[1]


# --- the trick --------------------------------------------------------------


def test_the_dance_turns_as_far_as_the_sun_and_the_other_way():
    now, later = at(), at(clock_h=PAGE.clock_h + 1)
    assert later.dance_deg - now.dance_deg == pytest.approx(now.turn_deg)
    assert now.turn_deg == pytest.approx(-(later.azimuth_deg - now.azimuth_deg))
    assert now.turn_deg < 0


def test_the_dance_turns_10_degrees_an_hour_early_in_june_and_33_at_noon():
    june = dict(waggle_course(JUNE))
    early = [turn for hour, turn in june.items() if hour < 8]
    assert len(early) >= 7 and all(abs(turn - 10) < 0.6 for turn in early)
    assert f"{max(june.values()):.0f}" == "33"
    assert 13 <= max(june, key=june.__getitem__) <= 14
    assert f"{at(clock_h=13.0).stale_m:.0f}" == "571"


def test_in_september_it_is_20_degrees_an_hour_at_most():
    assert f"{max(turn for _, turn in waggle_course(SEPTEMBER)):.0f}" == "20"


def test_the_course_keeps_to_daylight():
    for day in (60, JUNE, 304):
        for middle, turn in waggle_course(day):
            assert turn > 0
            assert min(waggle_dance.sun_at(day, middle - 0.5)[1], waggle_dance.sun_at(day, middle + 0.5)[1]) > 0


# --- refusals and checks ----------------------------------------------------


def test_the_engine_refuses_what_no_dance_can_be():
    for field, bad in (
        ("distance_m", 99.0),
        ("distance_m", 4501.0),
        ("distance_m", math.nan),
        ("bearing_deg", -1.0),
        ("bearing_deg", 361.0),
        ("day", 59),
        ("day", 305),
        ("day", 100.5),
        ("clock_h", 4.9),
        ("clock_h", 22.1),
    ):
        with pytest.raises(ValueError):
            replace(PAGE, **{field: bad})  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="100 to 4500 m"):
        waggle_miss(PAGE, 50, 0)
    with pytest.raises(ValueError, match="60 to 304"):
        waggle_course(1)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("waggle")}
    assert list(found) == ["left", "west", "run", "far", "noon", "aside"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [key for key, r in found.items() if r.derived] == ["noon", "aside"]
    assert (found["left"].expected, found["west"].expected) == (-40, 90)
    assert found["left"].tolerance == 0.5 / 40
    assert f"{100 * found['run'].tolerance:.1f}" == "8.6"
    assert found["far"].tolerance == 0.5 / 4
    assert f"{-found['noon'].expected:.1f} {-found['noon'].measured:.1f}" == "33.8 33.2"
    assert f"{found['aside'].measured:.0f}" == "202"
    assert f"{1 / math.sqrt(24.5):.3f}" == "0.202"
