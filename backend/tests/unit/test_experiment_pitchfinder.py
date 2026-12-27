"""Which note was that (the page ``pitchfinder``): the figures its texts state, the match worked out the long way, the two
mistakes of an octave, the bounds, and the check cases."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pitch_detection as engine
from staunlabor.domain.experiments import pitchfinder_figures, pitchfinder_tally
from staunlabor.domain.experiments.pitch_detection import Setup

STRINGS = (20, 25, 30, 35, 39, 44)


def test_a_tuner_hears_22050_numbers_a_second_and_compares_25_milliseconds():
    assert engine.RATE_HZ == 22050
    assert engine.WINDOW == 551
    assert pytest.approx(25, abs=0.02) == 1000 * engine.WINDOW / engine.RATE_HZ
    # Nothing below 40 Hz has its period within the longest shift.
    assert pytest.approx(40, abs=0.05) == engine.RATE_HZ / engine.WINDOW


def test_the_match_is_what_its_formula_says():
    samples = engine.snippet(Setup())
    curve = engine.match_curve(samples)
    for lag in (0, 1, 66, 200, 551):
        pairs = [(samples[j], samples[j + lag]) for j in range(engine.WINDOW)]
        fit = 2 * sum(a * b for a, b in pairs) / sum(a * a + b * b for a, b in pairs)
        assert curve[lag] == pytest.approx(fit, abs=1e-12)
    assert curve[0] == pytest.approx(1, abs=1e-12)
    assert all(-1 - 1e-12 <= fit <= 1 + 1e-12 for fit in curve)


def test_the_a_string_repeats_after_9_1_milliseconds():
    shown = pitchfinder_figures(Setup())
    assert shown.true_hz == pytest.approx(110)
    assert (round(shown.found_ms, 1), shown.verdict, shown.key, shown.periods) == (9.1, "right", 25, 1)
    assert abs(shown.cents) < 1


@pytest.mark.parametrize("key", STRINGS)
@pytest.mark.parametrize("sound", engine.SOUNDS)
def test_every_string_with_every_sound_is_named_rightly(key: int, sound: str):
    for cents in (-45.0, 0.0, 45.0):
        shown = pitchfinder_figures(Setup(key=key, cents=cents, sound=sound, hiss_pct=0.0))
        assert (shown.verdict, shown.key) == ("right", key)
        assert shown.cents == pytest.approx(cents, abs=0.5)


def test_a_strong_octave_fits_by_85_per_cent_after_half_a_vibration_and_a_modest_tuner_takes_it():
    strengths = engine.SOUNDS["octave"]
    assert strengths[1] == 4 * strengths[0]
    shown = pitchfinder_figures(Setup(hiss_pct=0.0, enough_pct=80.0))
    assert round(100 * shown.found_match) == 85
    assert (shown.verdict, shown.key) == ("high", 25 + 12)


def test_the_highest_peak_alone_is_a_guess_and_the_first_good_one_is_not():
    enough = [50.0 + 2 * i for i in range(26)]
    counts = dict(zip(enough, pitchfinder_tally(Setup(hiss_pct=20.0), enough), strict=True))
    assert engine.SNIPPETS == 100
    assert all(counts[share] == (0, 100, 0) for share in enough if share <= 82)
    assert all(counts[share] == (100, 0, 0) for share in enough if 88 <= share <= 98)
    assert counts[100.0] == (52, 0, 48)


def test_two_vibrations_fit_as_well_as_one():
    tops = engine.peaks(engine.match_curve(engine.snippet(Setup(sound="full", hiss_pct=0.0))))
    assert [round(top.lag * 110 / engine.RATE_HZ, 2) for top in tops if top.match > 0.99] == [1.0, 2.0]


def test_whole_samples_miss_the_b_string_by_5_7_cents_and_the_parabola_by_less_than_a_tenth():
    shown = pitchfinder_figures(Setup(key=39, sound="full", hiss_pct=0.0))
    assert round(shown.whole_cents, 1) == 5.7
    assert abs(shown.cents) < 0.1
    # What the check's step says on the way.
    assert round(22050 / 246.9417, 2) == 89.29
    assert round(22050 / 89, 2) == 247.75


def test_a_third_of_hiss_leaves_nine_tenths_of_the_match():
    assert pytest.approx(0.9) == 1 / (1 + (1 / 3) ** 2)
    fits = [pitchfinder_figures(Setup(sound="full", hiss_pct=100 / 3, seed=seed)).found_match for seed in range(20)]
    assert sum(fits) / len(fits) == pytest.approx(0.9, abs=0.01)


def test_the_steps_of_the_keys_are_a_hundred_cents_and_twelve_are_an_octave():
    assert engine.key_hz(49) == 440
    assert engine.key_hz(37) == pytest.approx(220)
    assert engine.key_hz(26) == pytest.approx(engine.key_hz(25, 100.0))
    assert 1200 * math.log2(engine.key_hz(32) / engine.key_hz(20)) == pytest.approx(1200)


def test_a_loud_hiss_can_move_the_note_to_its_neighbour_or_off_altogether():
    loud = Setup(key=44, cents=40.0, sound="pure", hiss_pct=100.0)
    said = {pitchfinder_figures(replace(loud, seed=seed)).verdict for seed in range(30)}
    assert {"right", "edge", "pushed"} <= said


def test_the_visitor_s_own_shift_is_read_at_the_nearest_sample():
    shown = pitchfinder_figures(Setup(shift_ms=9.1))
    assert shown.hand_match == engine.match_curve(engine.snippet(Setup()))[201]
    assert shown.hand_hz == pytest.approx(22050 / 201)
    still = pitchfinder_figures(Setup(shift_ms=0.0))
    assert (still.hand_hz, round(still.hand_match, 9)) == (0.0, 1.0)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"key": 19}, "a key from 20"),
        ({"key": 50}, "a key from 20"),
        ({"sound": "drum"}, "pure, full, octave or missing"),
        ({"seed": -1}, "whole number from 0 on"),
        ({"cents": 46.0}, "out of tune by -45 to 45"),
        ({"hiss_pct": math.nan}, "hiss, %, is 0 to 100"),
        ({"enough_pct": 49.0}, "good enough, %, is 50 to 100"),
        ({"shift_ms": 25.0}, "shift, ms, is 0 to 24.9"),
    ],
)
def test_a_setup_that_cannot_be_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        replace(Setup(), **change)


def test_the_check_cases_hold():
    found = {result.key: result for result in results("pitchfinder")}
    assert set(found) == {"lowe", "missing", "half", "hiss", "second", "whole"}
    for result in found.values():
        assert result.measured == pytest.approx(result.expected, rel=result.tolerance), result.key
