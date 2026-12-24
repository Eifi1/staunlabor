"""The day longer than the year, its engine against the physics its page states.

Every figure in the page's sentences is asserted here: Mercury's 176 (175.9) earth days, two of its years; the days,
turns and years of the four planets; the sun standing still 4.05 days before and after the nearest point, 1.11° back in
8.1 days, two thirds of its 1.73°, three times as wide as from the earth; highest three times in 14.3 days, rising
twice half a degree beside the horizon's place; the eccentricity of 0.191 it takes; Venus's sun going east; one side
to the sun; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import mercury_figures
from staunlabor.domain.experiments import spin_orbit as engine

pytestmark = pytest.mark.unit

MERCURY = engine.PLANETS["mercury"]
VENUS = engine.PLANETS["venus"]
#: The tilt of Mercury's axis, degrees (NASA's Mercury fact sheet, "Obliquity to orbit").
TILT_DEG = 0.034


def altitude_of_the_top(place: str, days: float) -> float:
    """How high the sun's upper edge stands, degrees, ``days`` after the nearest point."""
    f = mercury_figures(engine.Setup(place=place, laps=0.5 + days / MERCURY.year_d))
    return 90 - abs(f.angle_deg) + f.width_deg / 2


def test_mercury_s_day_is_two_of_its_years():
    f = mercury_figures(engine.Setup())
    assert f.day_years == 2
    assert f"{f.day_d:.1f}" == "175.9" and round(f.day_d) == 176
    assert f"{MERCURY.year_d:.2f}" == "87.97" and f"{f.turn_d:.2f}" == "58.65"
    # Three turns less two rounds: one day.
    assert MERCURY.turns * 2 - engine.rounds(MERCURY.e, 2.0) == pytest.approx(1)


def test_one_of_mercury_s_years_is_light_and_the_next_dark():
    for lap in (0.01, 0.3, 0.5, 0.7, 0.99):
        assert abs(mercury_figures(engine.Setup(laps=lap)).angle_deg) < 90
        assert abs(mercury_figures(engine.Setup(laps=lap + 1)).angle_deg) > 90


def test_the_four_planets_days_turns_and_years():
    days = {name: p.year_d * engine.day_years(p.turns) for name, p in engine.PLANETS.items()}
    assert f"{days['venus']:.1f}" == "116.8" and round(days["venus"]) == 117
    assert f"{days['earth'] * 24:.2f}" == "24.00" and f"{days['mars'] * 24:.2f}" == "24.66"
    assert f"{VENUS.turns:.2f}" == "-0.92" and f"{1 / engine.day_years(VENUS.turns):.2f}" == "1.92"
    # Venus's day is shorter than one of its turns.
    assert days["venus"] < VENUS.year_d / abs(VENUS.turns)
    earth = engine.PLANETS["earth"]
    assert f"{earth.turns:.2f}" == "366.26" and f"{1 / engine.day_years(earth.turns):.2f}" == "365.26"
    assert min(earth.turns, engine.PLANETS["mars"].turns) > 200
    assert (MERCURY.e, VENUS.e, earth.e) == (0.2056, 0.0068, 0.0167)


def test_near_the_sun_it_stands_still_and_goes_back_by_two_thirds_of_its_width():
    f = mercury_figures(engine.Setup())
    assert f.way == "loop"
    assert f"{f.still_d:.2f}" == "4.05" and f"{f.loop_d:.1f}" == "8.1" and f"{f.loop_deg:.2f}" == "1.11"
    assert f"{f.near_deg:.2f}" == "1.73" and f.loop_deg / f.near_deg == pytest.approx(2 / 3, abs=0.03)
    from_the_earth = 2 * math.degrees(math.asin(engine.SUN_RADIUS_KM / engine.AU_KM))
    assert 3.2 < f.near_deg / from_the_earth < 3.3
    # The closed form's two places are where the sun's angle turns round.
    late = f.still_d / MERCURY.year_d
    before, after = (engine.sun_angle_deg(1.5, 0.2056, "noon", 0.5 + side * late) for side in (-1, 1))
    assert before - after == pytest.approx(f.loop_deg)
    for side, still in ((-1, before), (1, after)):
        beside = [engine.sun_angle_deg(1.5, 0.2056, "noon", 0.5 + side * late + d) for d in (-0.002, 0.002)]
        assert max(beside) < still if side < 0 else min(beside) > still


def test_where_the_sun_is_high_then_it_is_highest_three_times_in_14_days():
    f = mercury_figures(engine.Setup())
    assert f"{f.thrice_d:.1f}" == "14.3"
    for days in (-f.thrice_d / 2, 0, f.thrice_d / 2):
        at = mercury_figures(engine.Setup(laps=0.5 + days / MERCURY.year_d))
        assert at.angle_deg == pytest.approx(0, abs=1e-9)


def test_half_a_degree_beside_the_horizon_s_place_it_rises_twice_and_opposite_sets_twice():
    assert engine.PLACES["east"] == -90.5 and engine.PLACES["west"] == 90.5
    assert mercury_figures(engine.Setup(place="east")).twice
    assert [altitude_of_the_top("east", d) > 0 for d in (-20, -4, 4, 20)] == [False, True, False, True]
    assert [altitude_of_the_top("west", d) > 0 for d in (-20, -4, 4, 20)] == [True, False, True, False]


def test_at_one_and_a_half_turns_it_takes_an_eccentricity_above_0_191():
    assert mercury_figures(engine.Setup(e=0.190)).way == "west"
    assert mercury_figures(engine.Setup(e=0.192)).way == "loop"
    # By hand: at the nearest point the planet goes round 1.5 times as fast as on average.
    low, high = 0.1, 0.3
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if (1 + middle) ** 2 < 1.5 * (1 - middle**2) ** 1.5 else (low, middle)
    assert f"{low:.3f}" == "0.191"
    # So small a loop is lost in the sun's width: it rises once.
    assert not mercury_figures(engine.Setup(e=0.192, place="east")).twice


def test_mercury_s_axis_leans_too_little_to_move_the_sun_off_its_way():
    # The page's 0.034° is a fiftieth of the sun's width there, so the figure may stand on the equator.
    assert f"{TILT_DEG:.3f}" == "0.034" and mercury_figures(engine.Setup()).near_deg / TILT_DEG > 50


def test_at_two_three_and_four_turns_the_sun_is_overhead_at_the_second_nearest_point_too():
    # There the film slows down as at the first; at Mercury's 1.5 the sun is under the figure's feet.
    for turns in (2.0, 3.0, 4.0):
        assert engine.sun_angle_deg(turns, 0.2056, "noon", 1.5) % 360 == pytest.approx(0, abs=1e-9)
    assert engine.sun_angle_deg(1.5, 0.2056, "noon", 1.5) % 360 == pytest.approx(180)


def test_on_venus_the_sun_goes_east():
    f = mercury_figures(engine.Setup("venus", VENUS.turns, VENUS.e))
    assert f.way == "east" and f.still_d is None and f.loop_deg is None and not f.twice
    angles = [engine.sun_angle_deg(VENUS.turns, VENUS.e, "noon", lap / 10) for lap in range(21)]
    assert angles == sorted(angles, reverse=True)


def test_with_one_side_to_the_sun_there_is_no_day_and_the_sun_only_swings():
    f = mercury_figures(engine.Setup(turns=1.0))
    assert f.way == "swing" and f.day_d is None and f.day_years is None
    angles = [engine.sun_angle_deg(1.0, 0.2056, "noon", lap / 2000) for lap in range(4001)]
    assert max(angles) - min(angles) == pytest.approx(f.loop_deg, abs=1e-3)
    still = mercury_figures(engine.Setup(turns=1.0, e=0.0, laps=0.37))
    assert still.way == "still" and still.angle_deg == pytest.approx(0) and still.loop_deg is None


def test_with_fewer_turns_than_laps_the_sun_goes_east_and_turns_round_far_out():
    f = mercury_figures(engine.Setup(turns=0.8))
    assert f.way == "loop" and f.thrice_d is None and not f.twice
    late = f.still_d / MERCURY.year_d
    start, end = (engine.sun_angle_deg(0.8, 0.2056, "noon", lap) for lap in (0.5 + late, 1.5 - late))
    assert end - start == pytest.approx(f.loop_deg) and f.loop_deg > 0
    assert f.loop_d == pytest.approx((1 - 2 * late) * MERCURY.year_d)


def test_a_planet_that_does_not_turn_has_a_day_as_long_as_its_year():
    f = mercury_figures(engine.Setup(turns=0.0))
    assert f.day_years == 1 and f.turn_d is None and f.way == "east"


@pytest.mark.parametrize("laps", [0.0, 0.31, 0.5, 1.2, 1.77])
@pytest.mark.parametrize("turns", [-0.92, 0.6, 1.5, 3.0])
def test_the_place_looks_out_as_far_as_the_planet_has_turned(turns, laps):
    start, now = (mercury_figures(engine.Setup(turns=turns, laps=lap)) for lap in (0.0, laps))
    turned = (now.looks_deg - start.looks_deg - 360 * turns * laps) % 360
    assert min(turned, 360 - turned) == pytest.approx(0, abs=1e-9)
    # And its way to the sun differs from that by the sun's angle.
    sun = math.degrees(math.atan2(-now.y, -now.x))
    off = (now.looks_deg - sun - now.angle_deg) % 360
    assert min(off, 360 - off) == pytest.approx(0, abs=1e-9)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"body": "earth"}, "Mercury's or Venus's"),
        ({"place": "pole"}, "one stands"),
        ({"turns": -2.1}, "-2 to 4 times"),
        ({"turns": math.nan}, "-2 to 4 times"),
        ({"e": -0.1}, "0 to 0.4"),
        ({"e": 0.41}, "0 to 0.4"),
        ({"laps": 2.1}, "0 to 2 laps"),
        ({"laps": -0.1}, "0 to 2 laps"),
    ],
)
def test_a_setup_outside_the_page_s_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Setup(**change)


def test_the_checks_hold_and_say_what_they_say():
    by_key = {r.key: r for r in results("mercury")}
    assert list(by_key) == ["day", "venus", "still", "width", "swing", "back"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{by_key['day'].expected:.1f}" == f"{by_key['day'].measured:.1f}" == "175.9"
    assert f"{by_key['venus'].measured:.1f}" == "116.8"
    assert f"{by_key['width'].measured:.3f}" == "1.733"
    assert f"{by_key['swing'].expected:.2f}" == "23.65"
    assert f"{by_key['back'].measured:.2f}" == "1.11"
