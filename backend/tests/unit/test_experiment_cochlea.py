"""A piano in the ear: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: the map and the piano on
it; the filter that takes up nearly the same piece of the membrane everywhere; the wave
that peaks at the map's place with the amplifier and half an octave nearer the window
without; the wave equation itself; the refusals; and the six checks.
"""

from __future__ import annotations

import cmath
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cochlea_map as m

pytestmark = pytest.mark.unit

#: The highest piano key and the lowest, Hz.
TOP_KEY = 440 * 2 ** (39 / 12)
LOW_KEY = 27.5


def _octave_mm(low: float) -> float:
    return m.place_mm(low) - m.place_mm(2 * low)


def _semitones_wide(hz: float) -> float:
    half = m.erb_hz(hz) / 2
    return 12 * math.log2((hz + half) / (hz - half))


def test_the_map_runs_from_20000_hz_at_the_window_to_20_hz_at_the_tip_and_back():
    assert m.place_mm(20_000) == pytest.approx(0.24, abs=0.01)
    assert m.place_mm(20) == pytest.approx(34.99, abs=0.01)
    for hz in (20.0, 137.0, 1000.0, 20_000.0):
        assert m.frequency_at(m.place_mm(hz)) == pytest.approx(hz)


def test_the_pianos_top_octave_gets_4_8_mm_its_lowest_1_1_and_11_mm_have_no_key():
    assert _octave_mm(TOP_KEY / 2) == pytest.approx(4.8, abs=0.05)
    assert _octave_mm(LOW_KEY) == pytest.approx(1.1, abs=0.05)
    assert m.place_mm(TOP_KEY) == pytest.approx(11.4, abs=0.05)


def test_from_1000_hz_up_an_octave_takes_4_5_to_5_mm():
    lengths = [_octave_mm(1000 * 10 ** (i / 20)) for i in range(21)]
    assert lengths == sorted(lengths)
    assert lengths[0] == pytest.approx(4.54, abs=0.01) and lengths[-1] == pytest.approx(4.97, abs=0.01)


def test_the_nearest_key_and_none_beyond_the_keyboards_ends():
    assert [m.piano_key(hz) for hz in (LOW_KEY, 440, 452, 453, TOP_KEY)] == [1, 49, 49, 50, 88]
    assert m.piano_key(26) is None and m.piano_key(4400) is None


def test_a_filter_is_6_semitones_wide_at_100_hz_2_at_1000_but_nearly_the_same_piece_of_membrane():
    assert _semitones_wide(100) == pytest.approx(6.2, abs=0.05)
    assert _semitones_wide(1000) == pytest.approx(2.3, abs=0.05)
    pieces = [m.erb_mm(100 * 100 ** (i / 40)) for i in range(41)]
    assert min(pieces) == pytest.approx(0.79, abs=0.005) and max(pieces) == pytest.approx(1.05, abs=0.005)
    # At 100 inner hair cells a millimetre: some 80 to 105. Deeper than 100 Hz the piece is longer.
    assert m.erb_mm(LOW_KEY) == pytest.approx(1.16, abs=0.005)
    assert m.INNER_HAIR_CELLS / m.LENGTH_MM == 100


def test_a_major_third_shares_a_filter_far_down_on_the_piano_and_not_further_up():
    # From the C below middle C down, and from the A above it up.
    for hz in (LOW_KEY, 55.0, 110.0, 130.8):
        assert m.figures(m.Setting(hz, 4)).filters < 1
    for hz in (220.0, 440.0, 1046.5, 3000.0):
        assert m.figures(m.Setting(hz, 4)).filters > 1


def test_the_least_audible_step_is_just_over_two_hair_cells_at_1000_hz():
    assert m.STEP_HZ == 3.6
    assert m.STEP_HZ / m.hz_per_mm(1000) * 100 == pytest.approx(2.3, abs=0.05)


def test_with_the_amplifier_the_wave_peaks_within_0_2_mm_of_the_map_just_before_it():
    for i in range(61):
        tone = m.figures(m.Setting(20 * 1000 ** (i / 60), 0)).tones[0]
        assert 0 < tone.place_mm - tone.peak_mm < 0.2


def test_a_middling_tone_makes_about_two_swings_on_its_way():
    for hz in (300, 440, 1000, 2000, 4000):
        assert m.wave(hz, m.Q_ON).periods == pytest.approx(2.1, abs=0.15)


def test_without_the_amplifier_the_hill_is_a_tenth_as_high_and_nearer_the_window():
    for hz in (50, 200, 1000, 4000):
        assert m.figures(m.Setting(hz, 0, False)).tones[0].height_pct == pytest.approx(10, abs=1.5)
    for i in range(61):
        s = m.Setting(20 * 1000 ** (i / 60), 0)
        on, off = (m.figures(m.Setting(s.tone_hz, 0, a)).tones[0] for a in (True, False))
        assert off.peak_mm < on.peak_mm - 0.05 and off.height_pct < 50 and on.height_pct == pytest.approx(100)


def test_at_4000_hz_that_shift_is_half_an_octaves_length():
    shift = m.wave(4000, m.Q_ON).peak_mm - m.wave(4000, m.Q_OFF).peak_mm
    assert shift == pytest.approx(2.5, abs=0.1)
    assert shift == pytest.approx(m.place_mm(4000) - m.place_mm(4000 * 2**0.5), abs=0.15)


def test_50_decibels_are_over_three_hundred_times_the_swing():
    factor = 10 ** (50 / 20)
    assert factor == pytest.approx(316, abs=1)


def test_the_wave_obeys_its_equation_and_a_finer_grid_changes_little(monkeypatch: pytest.MonkeyPatch):
    wave = m.wave(1000, m.Q_ON)
    step = m.LENGTH_MM / m.STEPS
    swing = [complex(a, b) for a, b in zip(wave.real, wave.imag, strict=True)]
    pressure = [v * m.KAPPA**2 / m.wave_number_squared(i * step, 1000, m.Q_ON) for i, v in enumerate(swing)]
    assert pressure[0] == pytest.approx(1) and pressure[-1] == 0
    for i in (1, 400, 830, 900):
        bend = pressure[i - 1] - 2 * pressure[i] + pressure[i + 1]
        assert abs(bend + swing[i] * m.KAPPA**2 * step**2) < 1e-10
    monkeypatch.setattr(m, "STEPS", 4 * m.STEPS)
    finer = m.wave(1000, m.Q_ON)
    assert finer.peak_mm == pytest.approx(wave.peak_mm, abs=0.005)
    assert finer.height == pytest.approx(wave.height, rel=0.01)


def test_beyond_its_place_the_wave_dies_away():
    wave = m.wave(1000, m.Q_ON)
    size = [math.hypot(a, b) for a, b in zip(wave.real, wave.imag, strict=True)]
    beyond = round((wave.peak_mm + 3) / m.LENGTH_MM * m.STEPS)
    assert max(size[beyond:]) < 0.05 * wave.height
    # Far beyond, k² is negative: no wave, only fading.
    assert cmath.sqrt(m.wave_number_squared(30, 1000, 1e9)).real == pytest.approx(0, abs=1e-6)


def test_two_tones_have_their_distance_and_a_second_above_20000_hz_does_not_sound():
    f = m.figures(m.Setting())
    assert [t.hz for t in f.tones] == pytest.approx([440, 880])
    assert f.apart_mm == pytest.approx(4.06, abs=0.01) and f.cells == pytest.approx(406, abs=1)
    assert f.filters == pytest.approx(4.7, abs=0.05) and not f.beyond
    lone = m.figures(m.Setting(15_000, 12))
    assert lone.beyond and len(lone.tones) == 1 and lone.apart_mm == 0
    assert not m.figures(m.Setting(10_000, 12)).beyond


def test_refuses_what_lies_outside_its_bounds():
    for change in ((19.0,), (20_001.0,), (math.nan,), (440.0, -1.0), (440.0, 37.0)):
        with pytest.raises(ValueError):
            m.Setting(*change)


def test_every_check_holds():
    found = {r.key: r for r in results("cochlea")}
    assert set(found) == {"implant", "erb", "octave", "step", "peak", "periods"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert found["erb"].measured == pytest.approx(133, abs=0.5)
    assert found["octave"].deviation == pytest.approx(0.026, abs=0.001)
    assert found["peak"].expected - found["peak"].measured == pytest.approx(0.14, abs=0.005)
    assert found["periods"].measured == pytest.approx(2.19, abs=0.01)
