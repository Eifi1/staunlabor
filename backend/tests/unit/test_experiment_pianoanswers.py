"""The string nobody plucks (``sympathetic_string.py``): the figures its page states, the model's limits, a string worked out as
an echo, Helmholtz's table, and what the engine refuses."""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import pianoanswers as checks
from staunlabor.domain.experiments import sympathetic_string as engine
from staunlabor.domain.experiments.sympathetic_string import Song, answers, beside_db, figures, voice_levels

PAGE = Song()
C4, E4, A3, A4, D2, CIS6 = 40, 44, 37, 49, 18, 65


def answering(song: Song) -> set[int]:
    return {answer.key for answer in answers(song, song.sing_s) if answer.db >= engine.ANSWERS_DB}


def test_the_page_starts_with_an_ah_on_a3_that_wakes_e4_most() -> None:
    shown = figures(PAGE)
    assert shown.sung_hz == pytest.approx(220.0)
    assert (shown.answering, shown.loudest.key) == (7, E4)
    assert (shown.loudest.string_partial, shown.loudest.voice_partial) == (2, 3)
    assert (round(shown.loudest.db), round(shown.own_db)) == (-2, -10)
    # E3, A3, E4, A4, E5, A5 and A2: octaves and twelfths of the note.
    assert answering(PAGE) == {25, 32, 37, 44, 49, 56, 61}


@pytest.mark.parametrize(("voice", "loudest"), [("i", A3), ("u", A4), ("a", E4)])
def test_the_same_note_wakes_another_string_with_every_vowel(voice: str, loudest: int) -> None:
    assert figures(replace(PAGE, voice=voice)).loudest.key == loudest


def test_a_whistle_wakes_its_own_string_and_the_undertones() -> None:
    whistle = replace(PAGE, voice="whistle")
    assert voice_levels(whistle) == (1.0,)
    # A3, A2, A1 and D2, of which A3 is the first, second, fourth and third partial.
    assert answering(whistle) == {A3, 25, 13, D2}
    shown = figures(whistle)
    assert shown.loudest.key == A3
    assert shown.loudest.db == pytest.approx(0.0, abs=0.01)


def test_between_two_keys_no_string_answers() -> None:
    for voice in engine.VOICES:
        assert figures(replace(PAGE, voice=voice, cents=50.0)).answering == 0


@pytest.mark.parametrize(("ring_s", "cents"), [(0.3, 28.6), (3.4, 2.5), (10.0, 0.9)])
def test_the_longer_a_string_rings_the_nearer_it_must_be_met(ring_s: float, cents: float) -> None:
    assert round(figures(Song("whistle", A3, 0.0, 10.0, ring_s)).tenth_cents, 1) == cents


def test_a_short_song_leaves_the_window_wider() -> None:
    assert round(figures(PAGE).tenth_cents, 1) == 3.2
    widths = [figures(replace(PAGE, sing_s=seconds)).tenth_cents for seconds in (0.5, 1.0, 2.0, 5.0)]
    assert widths == sorted(widths, reverse=True)


@pytest.mark.parametrize(("vibrations", "eighths"), [(38.0, 1), (19.0, 2), (9.5, 4)])
def test_helmholtzs_table_holds(vibrations: float, eighths: int) -> None:
    """The window as a share of the pitch is 3·ln 10/(4πN), 0.55/N."""
    share = 3 * math.log(10) / (4 * math.pi * vibrations)
    assert 3 * math.log(10) / (4 * math.pi) == pytest.approx(0.55, abs=0.001)
    assert 1200 * math.log2(1 + share) == pytest.approx(25 * eighths, rel=0.03)


def test_the_engines_window_is_the_formulas_for_a_long_song() -> None:
    song = Song("whistle", 25, sing_s=10.0, ring_s=0.691)
    vibrations = 110.0 * song.ring_s / 2
    assert vibrations == pytest.approx(38, abs=0.01)
    share = 3 * math.log(10) / (4 * math.pi * vibrations)
    assert figures(song).tenth_cents == pytest.approx(1200 * math.log2(1 + share), rel=1e-6)


def test_the_keys_third_passes_the_fifth_partial_by() -> None:
    held = figures(replace(PAGE, free="one", held=CIS6))
    assert held.loudest.voice_partial == 5
    assert held.loudest.gap_cents == pytest.approx(13.69, abs=0.01)
    assert round(held.loudest.db) == -38
    assert held.answering == 0


def test_the_shared_overtone_of_a4_and_e4_is_missed_by_a_string_that_rings_long() -> None:
    song = Song("a", A4, free="one", held=E4)
    assert round(figures(song).loudest.db) == -34
    short = figures(replace(song, ring_s=0.3))
    assert (short.loudest.voice_partial, short.loudest.string_partial) == (3, 4)
    assert round(short.loudest.gap_cents, 1) == 3.8
    assert short.answering == 1


def test_a_string_that_is_met_and_stays_still_is_told_from_one_that_is_missed() -> None:
    missed = figures(replace(PAGE, free="one", held=CIS6))
    assert missed.loudest.db < engine.ANSWERS_DB < missed.met_db
    # A weak partial that meets the string, and a low string that gains little.
    for song, gap in ((Song("i", 20, ring_s=0.3, free="one", held=68), 0.0), (Song("a", 20, free="one", held=5), 0.02)):
        weak = figures(song)
        assert abs(weak.loudest.gap_cents) == pytest.approx(gap, abs=0.005)
        assert weak.loudest.db <= weak.met_db < engine.ANSWERS_DB
    # With one partial only, meeting it exactly is the same as holding the string of the note.
    beside = figures(Song("whistle", A3, 10.0, free="one", held=A3))
    assert beside.met_db == pytest.approx(0.0, abs=0.1)


def test_the_string_is_an_echo_of_its_pushes() -> None:
    """440 round trips in two seconds on A3, each push a little weaker and out of step by the tone's error."""
    tone, trips = 220.0 * 2 ** (10 / 1200), round(2.0 * 220.0)
    assert trips == 440
    kept = 10 ** (-1 / (3.4 * 220.0))
    swing = abs(sum((kept * cmath.exp(-2j * math.pi * tone / 220.0)) ** k for k in range(trips)))
    met = sum(10 ** (-k / (3.4 * tone)) for k in range(round(2.0 * tone)))
    shown = figures(Song("whistle", A3, 10.0, free="one", held=A3))
    assert shown.loudest.db == pytest.approx(20 * math.log10(swing / met), abs=0.01)
    assert round(shown.loudest.db, 1) == -17.0


def test_every_bar_grows_with_the_song_and_falls_twenty_decibels_in_the_ringing_time() -> None:
    song = Song("whistle", A3, free="one", held=A3)
    levels = [answers(song, seconds)[0].db for seconds in (0.0, 0.5, 1.0, 2.0)]
    assert levels[0] == engine.FLOOR_DB
    assert levels == sorted(levels)
    assert answers(song, 2.0 + 3.4)[0].db == pytest.approx(levels[-1] - 20)


def test_a_string_an_octave_below_gains_half_as_much() -> None:
    found = {answer.key: answer.db for answer in answers(replace(PAGE, voice="whistle"), 2.0)}
    assert found[A3] - found[25] == pytest.approx(20 * math.log10(2), abs=0.2)


def test_the_curve_is_at_naught_where_the_string_is_met() -> None:
    assert beside_db(PAGE, 0.0) == 0.0
    assert beside_db(PAGE, figures(PAGE).tenth_cents) == pytest.approx(-10)
    assert max(beside_db(PAGE, cents) for cents in (-50.0, -20.0, -5.0, 5.0, 20.0, 50.0)) < -10


def test_no_setting_leaves_the_picture_at_the_top() -> None:
    songs = [
        Song(v, k, c, s, r)
        for v in "aiu"
        for k in (20, 25, 37, 49)
        for c in (-50.0, 0.0)
        for s, r in ((0.5, 0.3), (10, 10))
    ]
    assert max(figures(song).loudest.db for song in songs) < 20


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"voice": "o"}, "whistle or sings"),
        ({"free": "none"}, "dampers are up"),
        ({"key": 19}, "key is a whole number from 20 to 49"),
        ({"held": 89}, "held is a whole number from 1 to 88"),
        ({"cents": 51.0}, "cents must be -50 to 50"),
        ({"sing_s": 0.0}, "sing_s must be 0.5 to 10"),
        ({"ring_s": math.nan}, "ring_s must be 0.3 to 10"),
    ],
)
def test_refuses_what_the_page_cannot_set(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_refuses_a_time_before_the_song() -> None:
    with pytest.raises(ValueError, match="time is naught or more"):
        answers(PAGE, -0.1)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case: checks.Case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
