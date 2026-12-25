"""Hearing with 20 wires: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: 4 channels of 6.3 mm each and 20 of 1.3, some 30 of the healthy ear's
filters in the same range; the tune from 523.3 Hz in one channel of four, 5 of its 7 changes left with 20; 96 % of the
vowels and 12 % of the changes on average with 4 channels, all and 62 % with 20, 86 % with 32; two channels enough for the
comparison at 120 Hz; an electrode 25 mm deep at the place of 513 Hz; that a note's place inside its band does not matter;
that only the pattern counts, not the loudness; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cochlea_map, implant_curve, implant_figures
from staunlabor.domain.experiments import cochlear_implant as implant

pytestmark = pytest.mark.unit

PAGE = implant.Setup()


def _with(channels: int, note_hz: float = PAGE.note_hz, voice_hz: float = PAGE.voice_hz) -> implant.ImplantFigures:
    return implant_figures(implant.Setup(channels, note_hz, voice_hz))


def test_the_page_starts_with_four_channels_the_c_above_the_a_and_a_voice_of_120_hz():
    assert (PAGE.channels, PAGE.note_hz, PAGE.voice_hz) == (4, 523.3, 120.0)
    assert f"{440 * 2 ** (3 / 12):.1f}" == "523.3"


def test_the_bands_are_equal_pieces_of_the_membrane_from_100_to_8000_hz():
    four, twenty = _with(4), _with(20)
    assert f"{four.wide_mm:.1f}" == "6.3" and f"{twenty.wide_mm:.1f}" == "1.3"
    for f in (four, twenty):
        assert f.edges_hz[0] == pytest.approx(100) and f.edges_hz[-1] == pytest.approx(8000)
        places = [cochlea_map.place_mm(hz) for hz in f.edges_hz]
        for deep, shallow in itertools.pairwise(places):
            assert deep - shallow == pytest.approx(f.wide_mm)
    # The step of the check case, from the inner end.
    assert f"{1 - cochlea_map.place_mm(100) / 35:.4f}" == "0.0817"
    assert f"{1 - cochlea_map.place_mm(8000) / 35:.4f}" == "0.8059"


def test_some_30_of_the_healthy_ear_s_filters_fit_into_the_range():
    # Laid side by side, one after the other.
    hz, count = 100.0, 0
    while hz < 8000:
        width = cochlea_map.erb_hz(hz)
        hz += width * (1 + 4.37 * 24.7 / 2000)  # to the next one's middle, half its width and half the next's
        count += 1
    assert 28 <= count <= 32
    assert round(PAGE_FIGURES.ear_filters) == 30


PAGE_FIGURES = implant_figures(PAGE)


def test_through_four_channels_the_whole_tune_lands_in_one():
    assert set(PAGE_FIGURES.note_channels) == {1}
    assert PAGE_FIGURES.pitches_kept == 1 and PAGE_FIGURES.changes_kept == 0
    assert f"{PAGE_FIGURES.off_semitones:.2f}" == "6.63"
    assert f"{PAGE_FIGURES.centres_hz[1]:.1f}" == "767.4" and f"{767.4 / 523.3:.3f}" == "1.466"
    # The second band's edges, as the check case on the vowel names them.
    assert [round(hz) for hz in PAGE_FIGURES.edges_hz[1:3]] == [444, 1269]


def test_through_twenty_channels_five_of_the_seven_changes_are_left():
    f = _with(20)
    assert [f.note_channels[i] for i in (0, 2, 4, 6, 7, 9, 11, 13)] == [5, 7, 8, 7, 7, 6, 6, 5]
    assert f.changes_kept == 5 and f.pitches_kept == 4
    # The tune: two lines of seven notes, seven changes of pitch among them.
    assert len(implant.TUNE) == 14 and len(set(implant.TUNE)) == 6
    assert sum(a != b for a, b in itertools.pairwise(implant.TUNE)) == implant.CHANGES == 7


def test_a_change_of_pitch_is_never_invented_and_one_channel_keeps_none():
    for n in range(1, 33):
        for note in (200.0, 523.3, 880.0, 2000.0):
            f = _with(n, note)
            assert f.changes_kept <= implant.CHANGES and (n > 1 or f.changes_kept == 0)
            # Nothing kept means one channel for the whole tune: the status line says so.
            assert (f.changes_kept == 0) == (f.pitches_kept == 1)
            for (hz, into), (after, then) in itertools.pairwise(zip(f.notes_hz, f.note_channels, strict=True)):
                assert (after - hz) * (then - into) >= 0


def test_somewhere_on_the_sliders_all_seven_changes_are_left():
    assert _with(32, 758.0).changes_kept == 7


def test_vowels_survive_and_the_tune_does_not():
    at = {p.channels: p for p in implant_curve()}
    assert list(at) == list(range(1, 33))
    assert (round(at[4].vowels_pct), round(at[4].changes_pct)) == (96, 12)
    assert (at[20].vowels_pct, round(at[20].changes_pct)) == (100, 62)
    assert (at[32].vowels_pct, round(at[32].changes_pct)) == (100, 86)
    assert (at[1].vowels_pct, at[1].changes_pct) == (0, 0)
    # The caption's 12 keys and 11 voices.
    assert len(implant.CHART_VOICES_HZ) == 11 and implant.CHART_VOICES_HZ[-1] == 300


def test_two_channels_are_enough_for_the_calculator_at_120_hz_and_one_tells_it_nothing():
    for n in range(2, 33):
        assert _with(n).right == 5, n
    assert _with(1).named == ("",) * 5 and _with(1).right == 0
    # Not at every pitch: the status line has a case for it.
    assert 0 < _with(4, voice_hz=206.0).right < 5


def test_a_channel_s_share_is_of_the_power_and_only_the_pattern_counts():
    for shares in _with(20).vowel_shares:
        assert sum(shares) == pytest.approx(1)
    powers = implant._powers(implant.vowel_partials("a", 120.0), 20)
    assert implant._nearest(powers, 20) == implant._nearest([7.3 * p for p in powers], 20) == "a"


def test_two_whistled_notes_in_one_band_cannot_be_told_apart():
    low, high = _with(4, 450.0), _with(4, 700.0)
    assert set(low.note_channels) == set(high.note_channels) == {1}


def test_an_electrode_25_mm_deep_sits_at_the_place_of_some_513_hz():
    assert cochlea_map.frequency_at(25.0) == pytest.approx(513, abs=0.5)


def test_what_is_out_of_range_is_refused():
    for change in ((0, 523.3, 120.0), (33, 523.3, 120.0), (4, 199.0, 120.0), (4, 2001.0, 120.0), (4, 523.3, 79.0)):
        with pytest.raises(ValueError):
            implant.Setup(*change)
    with pytest.raises(ValueError):
        implant.Setup(4, math.nan, 120.0)
    assert implant.channel_of(99.0, 4) is None and implant.channel_of(8000.0, 4) == 3


def test_the_checks_hold_and_say_what_the_page_says():
    held = {r.key: r for r in results("implant")}
    words = {"wide": "6.337", "ear": "29.925", "sixth": "880.000", "changes": "5.000", "off": "6.627", "power": "0.899"}
    assert {key: f"{r.expected:.3f}" for key, r in held.items()} == words
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['ear'].deviation:.3f}" == "0.003"
    # Why the source's 21.4 is not the page's: the integral gives 21.33.
    assert f"{math.log(10) * 1000 / (24.7 * 4.37):.2f}" == "21.33"
