"""Seeing with the ears: every figure the page's prose states, and the engine's own bounds."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import bat_echolocation as bat

HUNT = bat.Hunt()

#: Surlykke and Kalko 2008 (PLoS ONE 3, e2036), Table 1: the search calls' average source levels
#: 5 to 10 m from the microphones, dB at 10 cm, ten species.
MEASURED_DB = (118.0, 120.5, 123.7, 121.8, 126.8, 123.9, 117.5, 114.3, 132.6, 133.7)
#: The same, Results: "the level at a loud rock concert is 115–120 dB".
ROCK_CONCERT_DB = (115, 120)


def at(**change: float) -> bat.EchoFigures:
    return bat.figures(bat.Hunt(**{"distance_m": 2.5, **change}))


def best(prey_mm: float) -> tuple[float, float]:
    """The pitch that carries furthest for this insect, kHz, and how far, m."""
    return max(bat.pitch_course(prey_mm, 120.0), key=lambda point: point[1])


def test_a_metre_costs_the_echo_nearly_six_milliseconds() -> None:
    assert pytest.approx(340.3, abs=0.05) == bat.SOUND_MS
    assert 1000 * bat.delay_s(1.0, 0.0) == pytest.approx(5.9, abs=0.05)
    assert at().delay_ms == pytest.approx(14.5, abs=0.05)


def test_half_a_millimetre_is_three_millionths_of_a_second() -> None:
    """The least difference in distance the bats of Simmons told apart."""
    assert 1e6 * bat.delay_s(0.0005, 0.0) == pytest.approx(3, abs=0.1)


def test_the_echo_meets_a_bat_that_has_flown_on() -> None:
    """Worked out as a meeting: the sound leaves the insect at d/c, the bat comes at v."""
    d, v, c = 3.0, 8.0, bat.SOUND_MS
    t = bat.delay_s(d, v)
    assert c * (t - d / c) == pytest.approx(d - v * t)


def test_the_page_starts_out_of_hearing_and_hears_at_three_metres() -> None:
    start = bat.figures(HUNT)
    assert not start.heard
    assert start.range_m == pytest.approx(3.07, abs=0.005)
    assert start.echo_db == pytest.approx(12.8, abs=0.05)
    assert start.rate_hz == pytest.approx(10)
    assert at().echo_db == pytest.approx(25.2, abs=0.05)
    assert bat.figures(bat.Hunt(distance_m=start.range_m)).echo_db == pytest.approx(bat.THRESHOLD_DB)


def test_double_the_distance_costs_twelve_decibels_and_the_airs_share() -> None:
    near, far = at(distance_m=1.0).echo_db, at(distance_m=2.0).echo_db
    air = 2 * bat.air_db_per_m(45.0)
    assert near - far == pytest.approx(40 * math.log10(2) + air)
    assert 40 * math.log10(2) == pytest.approx(12, abs=0.05)
    assert near == pytest.approx(45, abs=0.5)
    assert air == pytest.approx(2.8, abs=0.05)


def test_the_air_swallows_high_tones() -> None:
    """In decibels a metre: next to nothing for a voice's 1 kHz, 1.4 at 45 kHz, 3.3 at 100 kHz."""
    assert bat.air_db_per_m(1.0) < 0.01
    assert bat.air_db_per_m(45.0) == pytest.approx(1.4, abs=0.05)
    assert bat.air_db_per_m(100.0) == pytest.approx(3.3, abs=0.06)


def test_twenty_decibels_more_only_double_the_range() -> None:
    assert 10 ** (20 / 20) == 10
    assert bat.range_m(45.0, 10.0, 140.0) == pytest.approx(6.0, abs=0.05)
    assert bat.range_m(45.0, 10.0, 140.0) / bat.range_m(45.0, 10.0, 120.0) == pytest.approx(2, abs=0.05)


def test_hunting_bats_were_measured_at_114_to_134_decibels() -> None:
    assert (round(min(MEASURED_DB)), round(max(MEASURED_DB))) == (114, 134)
    # Even the least loud is about as loud as the concert.
    assert ROCK_CONCERT_DB == (115, 120)
    assert min(MEASURED_DB) == pytest.approx(ROCK_CONCERT_DB[0], abs=1)


def test_the_wave_at_forty_five_kilohertz_is_shorter_than_the_insect() -> None:
    assert at().wave_mm == pytest.approx(7.6, abs=0.05)
    assert pytest.approx(10.0, abs=0.05) == bat.SOUND_MS / 34


def test_a_small_ball_reflects_as_rayleigh_and_a_large_one_as_its_size() -> None:
    a, khz = 0.001, 1.0
    ka = 2 * math.pi * 1000 * khz * a / bat.SOUND_MS
    assert bat.strength_db(khz, 2000 * a) == pytest.approx(20 * math.log10(5 / 6 * ka**2 * a / 0.1), abs=1e-3)
    assert bat.strength_db(150.0, 40.0) == pytest.approx(-20.0, abs=1e-3)
    # At twice the pitch a small ball throws back 12 dB more.
    assert bat.strength_db(2.0, 2.0) - bat.strength_db(1.0, 2.0) == pytest.approx(12.04, abs=0.01)


def test_the_ranges_of_surlykke_and_kalko_come_out_in_their_air() -> None:
    """Their Table 2: nine bats, a mealworm, a small and a large moth; 28 °C and 100 % humidity."""
    table = {
        (39.5, 121.7): (3, 6, 11),
        (28.0, 126.7): (4, 10, 17),
        (43.5, 128.0): (3, 7, 11),
        (46.5, 133.6): (4, 8, 12),
        (54.0, 133.4): (4, 7, 10),
        (55.0, 130.5): (3, 6, 9),
        (32.0, 123.4): (3, 7, 12),
        (56.0, 142.7): (5, 8, 11),
        (70.0, 143.5): (4, 6, 9),
    }
    for (khz, level), metres in table.items():
        air = bat.air_db_per_m(khz, 28.0, 100.0)
        for strength, there in zip((-40, -20, -5), metres, strict=True):
            here = bat.reach_m(level + strength - bat.THRESHOLD_DB, 2, air)
            assert here == pytest.approx(there, rel=0.13)


def test_the_moth_hears_the_bat_five_times_as_far_away() -> None:
    """Its ear's threshold 54 dB, Surlykke and Kalko's Table 2 at 43.5 to 48 kHz."""
    heard = bat.reach_m(120.0 - 54.0, 1, bat.air_db_per_m(45.0))
    assert heard == pytest.approx(16, abs=0.5)
    assert heard / bat.range_m(45.0, 10.0, 120.0) == pytest.approx(5, abs=0.2)


def test_the_echo_of_a_flying_bat_comes_back_higher() -> None:
    assert at().shift_khz == pytest.approx(1.3, abs=0.05)
    assert at().shift_khz / 45 == pytest.approx(0.03, abs=0.001)


def test_a_horseshoe_bat_at_five_metres_a_second_calls_2_4_kilohertz_lower() -> None:
    """The call whose echo comes back at 83 kHz."""
    call = 83 * (bat.SOUND_MS - 5) / (bat.SOUND_MS + 5)
    assert 83 - call == pytest.approx(2.4, abs=0.05)
    assert call + bat.figures(bat.Hunt(speed_ms=5.0, pitch_khz=call)).shift_khz == pytest.approx(83)


def test_the_calls_come_at_the_rates_moss_and_surlykke_name() -> None:
    """20 to 80 a second on the approach, up to about 170 in the buzz."""
    assert at(distance_m=2.8).rate_hz == pytest.approx(20, abs=1)
    assert at(distance_m=0.72).rate_hz == pytest.approx(80, abs=1)
    assert at(distance_m=1.0).rate_hz == pytest.approx(58, abs=1)
    assert at(distance_m=0.33).rate_hz == bat.MOST_HZ


def test_nearer_than_34_cm_three_delays_would_take_more_than_170_calls_a_second() -> None:
    """The model's own waiting rule sets the 34 cm, not the echo, at every speed of the slider."""
    assert (bat.WAIT, bat.MOST_HZ) == (3, 170)
    for speed in (bat.LEAST_SPEED, 5.0, bat.MOST_SPEED):
        assert pytest.approx(0.34, abs=0.006) == (bat.SOUND_MS + speed) / (2 * bat.WAIT * bat.MOST_HZ)
    # Further out, too, the echo would allow three times as many calls.
    for distance in (0.5, 1.0, 2.0, 3.0):
        assert 1 / bat.delay_s(distance, 5.0) == pytest.approx(3 * at(distance_m=distance).rate_hz)


def test_the_page_s_chase_takes_thirty_five_calls_and_three_quarters_of_a_second() -> None:
    chase = bat.chase(HUNT)
    assert chase.caught
    assert len(chase.calls) == 35
    assert chase.end_s == pytest.approx(0.78, abs=0.005)
    assert [call.heard for call in chase.calls[:3]] == [False, False, True]
    assert sum(call.at_s > chase.end_s - 0.2 for call in chase.calls) == 21


def test_every_call_is_over_before_its_echo_and_every_echo_before_the_next_call() -> None:
    for hunt in (HUNT, bat.Hunt(6.0, 1.0, 45.0, 40.0, 140.0), bat.Hunt(3.0, 10.0, 90.0, 5.0, 130.0)):
        calls = bat.chase(hunt).calls
        for call, after in pairwise(calls):
            assert call.length_s < call.delay_s
            assert call.at_s + call.delay_s < after.at_s
            assert call.distance_m == pytest.approx(hunt.distance_m - hunt.speed_ms * call.at_s)


def test_a_bat_that_hears_nothing_flies_past() -> None:
    assert not bat.chase(bat.Hunt(2.0, 10.0, 120.0, 2.0, 100.0)).caught


def test_for_each_insect_one_pitch_carries_furthest() -> None:
    small, middle, large = best(3.0), best(10.0), best(20.0)
    assert small[0] == pytest.approx(33, abs=1.5)
    assert small[1] == pytest.approx(2.0, abs=0.05)
    assert middle[0] == pytest.approx(12.5, abs=0.7)
    assert middle[1] == pytest.approx(4.3, abs=0.06)
    assert large[0] == pytest.approx(7.5, abs=0.5)
    # At a voice's pitch the gnat all but vanishes; at 150 kHz the air has the echo.
    assert bat.range_m(4.0, 3.0, 120.0) < 0.5
    assert bat.range_m(150.0, 3.0, 120.0) == pytest.approx(1.3, abs=0.05)


def test_the_course_starts_and_ends_where_the_chart_does() -> None:
    line = bat.pitch_course(10.0, 120.0)
    assert (line[0][0], line[-1][0]) == pytest.approx(bat.COURSE_KHZ)
    assert len(line) == bat.COURSE_STEPS + 1


def test_nothing_to_spare_reaches_nowhere() -> None:
    assert bat.reach_m(0.0, 2, 1.0) == bat.REF_M


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"distance_m": 0.05}, "0.1 to 6 m"),
        ({"distance_m": 6.1}, "0.1 to 6 m"),
        ({"speed_ms": 0.0}, "1 to 10 m/s"),
        ({"pitch_khz": 121.0}, "10 to 120 kHz"),
        ({"prey_mm": 1.0}, "2 to 40 mm"),
        ({"level_db": math.nan}, "100 to 140 dB"),
    ],
)
def test_refuses_what_the_sliders_cannot_set(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        bat.Hunt(**change)


def test_the_course_refuses_what_a_hunt_refuses() -> None:
    with pytest.raises(ValueError, match="2 to 40 mm"):
        bat.pitch_course(50.0, 120.0)
    with pytest.raises(ValueError, match="100 to 140 dB"):
        bat.pitch_course(10.0, 90.0)


def test_the_checks_hold() -> None:
    results = {r.key: r for r in checks.results("bat")}
    assert list(results) == ["near", "pause", "range", "shift", "ball", "echo"]
    for result in results.values():
        assert result.deviation <= result.tolerance
    assert results["near"].measured == pytest.approx(4.98, abs=0.005)
    assert results["pause"].measured == pytest.approx(17.01, abs=0.005)
    assert results["range"].measured == pytest.approx(6.3, abs=0.05)
    assert results["shift"].measured == pytest.approx(0.644, abs=0.0005)
    assert results["ball"].expected == pytest.approx(-20)
    assert results["echo"].measured == pytest.approx(38.0, abs=0.06)
    # The tropical air of the source swallows a third less at 32 kHz than this night's.
    assert bat.air_db_per_m(32.0, 28.0, 100.0) / bat.air_db_per_m(32.0) == pytest.approx(0.67, abs=0.02)


def test_the_echo_by_hand_and_the_check_cards_words() -> None:
    spread = 20 * math.log10(2.5 / bat.REF_M)
    swallowed = 2.4 * bat.air_db_per_m(100.0)
    assert spread == pytest.approx(28.0, abs=0.05)
    assert bat.air_db_per_m(100.0) == pytest.approx(3.35, abs=0.005)
    assert swallowed == pytest.approx(8.0, abs=0.05)
    assert 130 - 20 - 2 * spread - 2 * swallowed == pytest.approx(38.0, abs=0.05)
    # The wave at that pitch, and what the bat's own flight changes in the first case.
    assert bat.figures(bat.Hunt(pitch_khz=100.0)).wave_mm == pytest.approx(3.4, abs=0.05)
    assert 1 - bat.delay_s(0.85, 1.0) / bat.delay_s(0.85, 0.0) == pytest.approx(0.003, abs=0.0005)
    # Half a metre in the 34 the second case speaks of.
    assert pytest.approx(0.5, abs=0.05) == 0.015 * bat.SOUND_MS * bat.SEARCH_S
