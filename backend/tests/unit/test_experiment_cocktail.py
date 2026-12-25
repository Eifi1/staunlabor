"""One voice in the crowd, against the physics its page states: every figure of the prose is asserted here."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import cocktail as checks
from staunlabor.domain.experiments import sound_location
from staunlabor.domain.experiments import two_ear_unmasking as engine

pytestmark = pytest.mark.unit

PAGE = engine.Party()
F = engine.figures(PAGE)

#: Hirsh (1948), table I, the three listeners' thresholds with the same noise in both ears, dB re 0.1 volt: the tone the
#: same in both, and flipped in one; and the noise's level in one hertz, dB.
HIRSH = {
    200: ((-37.8, -49.6), (-30.2, -44.4), (-34.0, -48.8)),
    500: ((-35.6, -46.8), (-29.8, -40.0), (-34.0, -44.8)),
    1000: ((-41.2, -49.0), (-26.0, -32.0), (-31.2, -40.2)),
}
SAME = (74.9, 74.0, 74.9, 74.2, 75.9, 81.3)
#: The tone in one ear only, the noise still in both (condition 1).
ONE_EAR = (73.2, 65.7, 69.3, 72.1, 74.4, 80.4)
FLIPPED = (69.4, 60.4, 64.1, 66.6, 73.4, 78.7)
NOISE_DB = 59.1
#: Bronkhorst (2015), after Bronkhorst and Plomp (1988): what the comparison of the ears brings speech at most, dB.
SPEECH_DB = 4
#: Srinivasan (2026): 45 listeners, two disturbing voices from ahead (3.72 dB) or from ±30° (−1.85 dB).
LISTENERS, AHEAD_DB, APART_DB, SIDE_DEG = 45, 3.72, -1.85, 30


def flipped(pitch_hz: float, alike: float = 1.0) -> engine.CocktailFigures:
    return engine.figures(engine.Party(kind="flipped", pitch_hz=pitch_hz, alike=alike))


def test_the_page_starts_with_the_voice_ahead_and_the_noise_60_degrees_beside_it():
    assert (PAGE.kind, PAGE.voice_deg, PAGE.noise_deg, PAGE.pitch_hz) == ("room", 0, 60, 500)
    assert (PAGE.level_db, PAGE.alike) == (-6, 1)


def test_there_the_tone_may_be_9_6_db_weaker_as_if_the_noise_had_a_ninth_of_its_power():
    assert f"{F.gain_db:.1f}" == "9.6"
    assert f"{F.weaker:.0f}" == "9"
    assert f"{F.spare_db:.1f}" == "3.6"
    assert (f"{F.noise_us:.0f}", f"{F.apart_deg:.0f}") == ("668", "120")
    assert F.voice_us == pytest.approx(0, abs=1e-9)


def test_the_model_gives_14_9_14_1_10_7_and_6_1_db_for_the_flipped_tone_and_nearly_nothing_high_up():
    assert [f"{flipped(hz).gain_db:.1f}" for hz in (100, 200, 500, 1000)] == ["14.9", "14.1", "10.7", "6.1"]
    assert flipped(2000).gain_db < 1.5
    assert flipped(5000).gain_db < 0.01


def test_hirsh_measured_5_5_13_6_10_8_and_7_6_db_and_about_2_5_for_high_tones():
    gains = [round(same - other, 1) for same, other in zip(SAME, FLIPPED, strict=True)]
    assert gains == [5.5, 13.6, 10.8, 7.6, 2.5, 2.6]
    assert [db for _, db in engine.MEASURED] == gains
    assert [hz for hz, _ in engine.MEASURED] == [100, 200, 500, 1000, 2000, 5000]


def test_against_the_tone_in_one_ear_the_flipped_one_gained_only_5_3_5_2_and_5_5_db():
    assert [round(one - other, 1) for one, other in zip(ONE_EAR, FLIPPED, strict=True)][1:4] == [5.3, 5.2, 5.5]
    # The same tone in both ears was heard worse than in one, a loss the theory does not have.
    assert [round(same - one, 1) for same, one in zip(SAME, ONE_EAR, strict=True)][1:4] == [8.3, 5.6, 2.1]
    assert engine.gain_db(500, 0, 1.0) == 0


@pytest.mark.parametrize(("pitch", "least", "most"), [(200, 11.8, 14.8), (500, 10.2, 11.2), (1000, 6.0, 9.0)])
def test_his_three_listeners_lay_between_these(pitch: int, least: float, most: float):
    gains = [round(same - other, 1) for same, other in HIRSH[pitch]]
    assert len(gains) == 3
    assert (min(gains), max(gains)) == (least, most)


def test_at_1000_hz_the_model_gives_a_fifth_too_little():
    assert flipped(1000).gain_db / 7.6 == pytest.approx(0.8, abs=0.01)


def test_the_sound_is_set_by_the_threshold_15_8_db_above_the_noise_in_one_hertz():
    # Noise and tone the same in both ears; the page takes it as one ear's limit, which Hirsh found 5.6 dB lower.
    assert pytest.approx(SAME[2] - NOISE_DB) == engine.JUST_HEARD_DB


def test_the_two_errors_are_a_quarter_of_the_loudness_and_105_microseconds():
    assert (engine.OFF_LEVEL, engine.OFF_US) == (0.25, 105)
    assert f"{F.jitter:.4f}" == "1.1846"
    # At 2000 Hz the error in time is a fifth of a swing, at 500 Hz a twentieth.
    assert engine.jitter(2000) > 5 * engine.jitter(500)


def test_speech_gains_less_and_two_voices_moved_aside_could_be_5_6_db_louder():
    assert SPEECH_DB == 4
    assert (LISTENERS, SIDE_DEG) == (45, 30)
    assert f"{AHEAD_DB - APART_DB:.1f}" == "5.6"


@pytest.mark.parametrize("pitch", [100, 500, 1500, 5000])
def test_a_noise_with_the_voice_s_delay_hides_it_as_well_as_for_one_ear(pitch: int):
    for voice, noise in ((0, 0), (0, 180), (40, 140), (-70, -110)):
        party = engine.Party(voice_deg=voice, noise_deg=noise, pitch_hz=pitch)
        assert engine.figures(party).gain_db == pytest.approx(0, abs=1e-6)


def test_walking_round_the_noise_uncovers_the_tone_at_the_sides_and_hides_it_ahead_and_behind():
    spare = {deg: engine.figures(replace(PAGE, noise_deg=deg)).spare_db for deg in range(-180, 181, 10)}
    assert all(spare[deg] > 0 for deg in range(30, 151, 10))
    assert all(spare[-deg] > 0 for deg in range(30, 151, 10))
    assert all(spare[deg] < 0 for deg in (-180, -170, -160, -20, -10, 0, 10, 20, 160, 170, 180))


def test_half_a_swing_is_best_and_whole_swings_do_not_count():
    gains = [engine.gain_db(500, apart, 1.0) for apart in range(0, 181, 10)]
    assert gains == sorted(gains)
    assert engine.apart_deg(0, 2000, 500) == pytest.approx(0, abs=1e-9)
    assert engine.apart_deg(0, 1500, 500) == pytest.approx(180 - 90)
    assert engine.apart_deg(-500, 500, 500) == pytest.approx(180)


def test_the_gain_falls_with_the_pitch_and_with_the_echo_and_is_never_negative():
    by_pitch = [flipped(hz).gain_db for hz in (100, 200, 400, 800, 1600, 3200)]
    assert by_pitch == sorted(by_pitch, reverse=True)
    by_echo = [engine.figures(replace(PAGE, alike=share / 10)).gain_db for share in range(11)]
    assert by_echo == sorted(by_echo)
    assert engine.gain_db(500, 0, 0.0) == 0


def test_without_anything_in_common_the_flipped_tone_still_gains_2_7_db():
    assert f"{flipped(500, alike=0).gain_db:.1f}" == "2.7"


def test_the_delays_are_the_page_locate_s_for_a_steady_tone():
    for deg in (-120.0, 25.0, 90.0):
        assert engine.delay_us(deg, 700) == sound_location.tone(deg, 8.75, 700).late_us


def test_errors_as_large_as_the_theory_s_leave_what_the_formula_says_when_drawn_at_random():
    import random

    drawn = random.Random(1948)
    # Each ear its own size and its own delay, a hundred thousand times; tone and noise as swings of size 1.
    turn = 2 * math.pi * 500 * 105e-6
    left = {0.0: 0.0, F.apart_deg: 0.0}
    for _ in range(100_000):
        a, b = 1 + drawn.gauss(0, 0.25), 1 + drawn.gauss(0, 0.25)
        late = drawn.gauss(0, turn) - drawn.gauss(0, turn)
        for apart in left:
            left[apart] += a * a + b * b - 2 * a * b * math.cos(math.radians(apart) + late)
    assert 10 * math.log10(left[F.apart_deg] / left[0.0]) == pytest.approx(F.gain_db, abs=0.05)


def test_it_refuses_what_lies_outside():
    for change, words in (
        ({"kind": "bar"}, "room or in headphones"),
        ({"voice_deg": 181}, "-180 to 180"),
        ({"noise_deg": math.nan}, "-180 to 180"),
        ({"pitch_hz": 99}, "100 to 5000"),
        ({"level_db": 10.5}, "-20 to 10"),
        ({"alike": -0.1}, "0 to 1"),
    ):
        with pytest.raises(ValueError, match=words):
            engine.Party(**change)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_holds_within_its_tolerance(case):
    expected, measured = case.expected(), case.measured()
    assert abs(measured - expected) <= case.tolerance * (abs(expected) or 1)
    assert engine.figures(engine.Party(**case.setting)).gain_db == measured
