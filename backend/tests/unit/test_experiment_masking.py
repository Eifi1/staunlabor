"""What can be left out (the page ``masking``): the threshold in quiet, the ear's own scale, the
threshold a tone raises, who is heard, the bits, and every figure the page's texts state."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import cases
from staunlabor.domain.experiments import auditory_masking as p

PAGE = p.Sound()
CHORD = p.Sound(kind="chord")


def _under_80(hz: float, level: float = 80.0) -> float:
    return p.threshold_db(hz, ((1000.0, level),))


def test_the_ear_hears_best_near_3300_hz_and_a_low_tone_must_be_loud():
    quietest = min(range(200, 15_000, 10), key=p.quiet_db)
    assert 3200 < quietest < 3400
    assert f"{p.quiet_db(3300):.0f}" == "-5"
    assert f"{p.quiet_db(50):.0f}" == "40"
    assert f"{p.quiet_db(1000):.1f}" == "3.4"


def test_the_ears_scale_climbs_and_its_bands_are_about_a_bark_wide():
    places = [p.bark(hz) for hz in p.EDGES_HZ]
    assert places == sorted(places)
    assert len(p.EDGES_HZ) - 1 == 24
    assert all(0.75 < b - a < 1.25 for a, b in pairwise(places))
    # The bands near 100 Hz are 100 Hz wide, the last one 3500 Hz.
    assert p.EDGES_HZ[2] - p.EDGES_HZ[1] == 100
    assert p.EDGES_HZ[-1] - p.EDGES_HZ[-2] == 3500


def test_the_pieces_of_the_spreading_meet():
    for level in (0, 40, 60, 90):
        for at in (-1.0, 0.0, 1.0):
            assert p.spread_db(at - 1e-9, level) == pytest.approx(p.spread_db(at, level), abs=1e-6)


def test_a_tone_hides_the_softer_one_above_it_and_not_the_one_below():
    a, b = p.figures(PAGE).tones
    assert (a.state, b.state) == ("heard", "masked")
    assert f"{b.threshold_db:.1f}" == "53.7"
    assert f"{b.threshold_db - b.db:.1f}" == "3.7"
    # The pitches swapped, everything else as before.
    a, b = p.figures(p.Sound(a_hz=1200.0, b_hz=1000.0)).tones
    assert (a.state, b.state) == ("heard", "heard")
    assert f"{b.threshold_db:.1f}" == "30.1"
    assert f"{b.db - b.threshold_db:.1f}" == "19.9"


def test_the_threshold_beside_1000_hz_reaches_far_up_and_hardly_down():
    assert f"{_under_80(1000):.1f}" == "71.6"
    assert f"{_under_80(2000):.1f}" == "36.7"
    # An octave below, only the threshold in quiet is left.
    assert f"{_under_80(500):.1f}" == "6.3" == f"{p.quiet_db(500):.1f}"
    # 20 dB louder raises it by 30 dB an octave above.
    assert f"{_under_80(2000, 60):.1f}" == "6.8"
    assert f"{_under_80(2000) - _under_80(2000, 60):.0f}" == "30"
    # At 40 dB nothing is left of it there.
    assert _under_80(2000, 40) - p.quiet_db(2000) < 0.1


def test_the_measured_noise_at_56_db_stays_hidden_with_the_bits_the_page_gives():
    # Painter and Spanias, Fig. 8(b): 1 kHz at 80 dB just hides a band of noise at 56 dB.
    f = p.figures(p.Sound(b_db=0.0))
    assert f.most_bits == 5
    assert p.NOISE_HIDDEN_DB == 56
    assert f"{80 - 5 * p.DB_PER_BIT:.0f}" == "50"
    assert 80 - 5 * p.DB_PER_BIT < p.NOISE_HIDDEN_DB < _under_80(1000)
    # The lowest threshold in the tone's band, at 920 Hz.
    assert f"{_under_80(920):.1f}" == "51.7"


def test_the_low_chord_keeps_18_of_30_partials_and_its_lowest_note_only_one():
    f = p.figures(CHORD)
    assert (len(f.tones), f.heard, f.left_out) == (30, 18, 12)
    assert [t.state for t in f.tones[:10]].count("heard") == 1
    assert {t.state for t in f.tones} == {"heard", "masked"}


def test_two_octaves_higher_the_same_chord_loses_nothing():
    f = p.figures(p.Sound(kind="chord", root_hz=261.6))
    assert (f.heard, f.left_out) == (30, 0)
    assert f.most_bits == 5
    # Twice twice 65.4 Hz.
    assert pytest.approx(4 * CHORD.root_hz) == 261.6


def test_the_low_chord_needs_three_bits_at_most():
    f = p.figures(CHORD)
    assert (f.most_bits, f.bands) == (3, 9)
    assert f"{f.rate_kbit:.1f}" == "3.7"
    # Every band at three bits: 93 of the CD's 706 kbit/s for one channel, about an eighth.
    assert f"{f.filled_kbit:.0f}" == "93"
    assert f"{p.cd_kbit(1):.0f}" == "706"
    assert f"{f.filled_kbit / p.cd_kbit(1):.2f}" == "0.13"


def test_a_cd_and_an_mp3():
    assert p.cd_kbit() == 1411.2
    assert f"{100 * p.MP3_KBIT / p.cd_kbit():.0f}" == "9"
    assert f"{p.cd_kbit() / p.MP3_KBIT:.0f}" == "11"
    # Shared over the CD's numbers, an mp3 of 128 kbit/s has 1.5 bits for each instead of 16.
    assert f"{1000 * p.MP3_KBIT / (p.CD_HZ * p.CD_CHANNELS):.1f}" == "1.5"
    # Four minutes: 42 MB against 3.8 MB.
    assert f"{p.cd_kbit() * 240 / 8000:.0f}" == "42"
    assert f"{p.MP3_KBIT * 240 / 8000:.1f}" == "3.8"


def test_a_bit_is_six_decibels_and_sixteen_are_96():
    assert f"{p.DB_PER_BIT:.2f}" == "6.02"
    assert f"{16 * p.DB_PER_BIT:.0f}" == "96"


def test_the_times_the_text_gives():
    assert p.BEFORE_MS == (1, 2)
    assert p.AFTER_MS == (50, 300)


def test_what_is_left_out_is_hidden_by_what_remains():
    for root in (50.0, 65.4, 130.8, 261.6, 800.0):
        for level in (20.0, 50.0, 80.0, 90.0):
            for fall in (3.0, 6.0, 12.0, 18.0, 24.0):
                f = p.figures(p.Sound(kind="chord", root_hz=root, chord_db=level, fall_db=fall))
                heard = tuple((t.hz, t.db) for t in f.tones if t.state == "heard")
                assert all(t.db < p.threshold_db(t.hz, heard) for t in f.tones if t.state != "heard")
                assert all((t.db >= t.threshold_db) == (t.state == "heard") for t in f.tones)
                assert max(f.bits) <= p.CD_BITS


def test_the_steps_the_checks_write_out():
    assert f"{p.bark(1000):.2f}" == "8.51"
    assert f"{p.bark(2000) - p.bark(1000):.2f}" == "4.59"
    assert f"{p.bark(1000) - p.bark(800):.2f}" == "1.37"
    lowest = 80 - _under_80(920)
    assert f"{lowest:.2f}" == "28.33"
    assert f"{lowest / 6.02:.1f}" == "4.7"
    below = next(case for case in cases("masking") if case.key == "below")
    assert f"{below.measured() - below.expected():.2f}" == "0.02"


def test_a_heard_tone_lies_at_most_about_a_decibel_under_the_drawn_curve():
    deepest = 0.0
    for root in (50.0, 65.4, 100.0, 130.8, 261.6, 523.0, 800.0):
        for level in (20.0, 50.0, 80.0, 90.0):
            for fall in range(3, 25):
                f = p.figures(p.Sound(kind="chord", root_hz=root, chord_db=level, fall_db=float(fall)))
                heard = tuple((t.hz, t.db) for t in f.tones if t.state == "heard")
                deepest = max([deepest, *(p.threshold_db(hz, heard) - db for hz, db in heard)])
    assert 0.5 < deepest < 1.5


def test_a_tone_under_the_threshold_in_quiet_is_heard_by_nobody_and_hides_nothing():
    f = p.figures(p.Sound(a_hz=50.0, a_db=30.0, b_hz=100.0, b_db=29.0))
    assert [t.state for t in f.tones] == ["quiet", "heard"]
    f = p.figures(p.Sound(a_db=0.0, b_db=0.0))
    assert [t.state for t in f.tones] == ["quiet", "quiet"]
    assert (f.most_bits, f.rate_kbit, f.filled_kbit) == (0, 0, 0)


def test_two_tones_of_one_pitch_and_level_do_not_hide_each_other():
    f = p.figures(p.Sound(b_hz=1000.0, b_db=80.0))
    assert [t.state for t in f.tones] == ["heard", "heard"]


@pytest.mark.parametrize(
    "wrong",
    [
        {"kind": "noise"},
        {"a_hz": 49.0},
        {"b_hz": 15_001.0},
        {"a_db": -1.0},
        {"b_db": 91.0},
        {"chord_db": math.nan},
        {"root_hz": 801.0},
        {"fall_db": 2.0},
    ],
)
def test_it_refuses_what_is_out_of_bounds(wrong):
    with pytest.raises(ValueError):
        p.Sound(**wrong)


def test_the_checks_hold():
    for case in cases("masking"):
        expected, measured = case.expected(), case.measured()
        assert abs(measured - expected) <= case.tolerance * abs(expected), case.key
