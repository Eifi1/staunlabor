"""The echo tube's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
tube, 50 m long and 40 cm across at 20 °C; 343.2 m/s and the echo after
0.291 s, 0.2865 s on a day at 30 °C; the cut-off 503 Hz (2011 Hz in a 10 cm
tube, 4023 Hz in a 5 cm one); at 250 Hz ka 0.92, the walls 2.02 dB, the open
end 2.89 dB, 4.91 dB together, the wave turning 0.53 of the radius beyond the
end; at 1 kHz the walls 4.04 dB, the open end 15.0 dB, the cross mode back
after 0.337 s; the walls' damping doubling at four times the frequency; the
open end's limits, ``1 − |R| = (ka)²/2`` and 0.6133·a; total reflection at the
cut-off; the cross mode's speed and its parts' times; the clap's knock 13 dB
under the clap, nothing before it, the whistle after it at the rim and none in
the middle; the whistle back twice; the calls' shapes; the transform against a
sum written out; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    echo_cross,
    echo_plane,
    echo_round_trip,
    echo_spectrum,
    echo_sweep,
    echo_trace,
    echo_tube,
)

pytestmark = pytest.mark.unit

PAGE = echo_tube.Tube()
BLOCK_S = echo_tube.BLOCK / echo_tube.SAMPLE_HZ


def _db(x: float) -> float:
    return 20 * math.log10(x)


def _block(t_after_call_s: float) -> int:
    """The block holding the moment ``t`` after the call."""
    return int((t_after_call_s + echo_tube.CALL_AT_S) / BLOCK_S)


@pytest.fixture(scope="module")
def clap_rim() -> echo_tube.Trace:
    return echo_trace(PAGE, "clap", "rim")


@pytest.fixture(scope="module")
def clap_middle() -> echo_tube.Trace:
    return echo_trace(PAGE, "clap", "middle")


def test_the_page_s_tube_is_50_m_long_and_40_cm_across_in_air_at_20_degrees():
    assert (PAGE.length_m, PAGE.diameter_m, PAGE.air_c) == (50.0, 0.4, 20.0)
    assert (echo_tube.CHOSEN_HZ, echo_tube.START_CALL, echo_tube.START_PLACE) == (250.0, "clap", "rim")


def test_the_echo_comes_back_after_the_round_trip_sooner_on_a_warm_day():
    assert f"{echo_tube.sound_m_s(20):.1f}" == "343.2"
    assert f"{echo_tube.delay_s(PAGE):.3f}" == "0.291"
    assert echo_tube.delay_s(PAGE) == 2 * 50 / echo_tube.sound_m_s(20)
    hot = replace(PAGE, air_c=30.0)
    assert f"{echo_tube.sound_m_s(30):.1f}" == "349.0"
    assert f"{echo_tube.delay_s(hot):.4f}" == "0.2865"
    assert echo_tube.delay_s(replace(PAGE, length_m=100.0)) == 2 * echo_tube.delay_s(PAGE)


def test_the_walls_damp_as_the_root_of_the_frequency_kirchhoff_s_formula():
    # Rienstra and Hirschberg's air, and Silva et al.'s fit.
    assert (echo_tube.VISCOSITY_M2_S, echo_tube.GAMMA, echo_tube.PRANDTL) == (1.5e-5, 1.4, 0.72)
    assert (echo_tube.END_ALPHA, echo_tube.END_NU) == (1.2266, 0.504)
    a, c = 0.2, echo_tube.sound_m_s(20)
    expected = math.sqrt(math.pi * 1000 * 1.5e-5) * (1 + 0.4 / math.sqrt(0.72)) / (a * c)
    assert echo_tube.wall_np_m(PAGE, 1000) == pytest.approx(expected, rel=1e-14)
    assert echo_tube.wall_np_m(PAGE, 1000) / echo_tube.wall_np_m(PAGE, 250) == pytest.approx(2, rel=1e-14)
    # Half as wide, twice the damping.
    assert echo_tube.wall_np_m(replace(PAGE, diameter_m=0.2), 250) == pytest.approx(
        2 * echo_tube.wall_np_m(PAGE, 250), rel=1e-14
    )


def test_at_250_hz_the_walls_take_2_02_db_and_the_open_end_2_89_db():
    f = echo_tube.figures(PAGE, 250)
    assert f"{f.ka:.2f}" == "0.92"
    assert (f"{f.wall_db:.2f}", f"{f.end_db:.2f}", f"{f.plane_db:.2f}") == ("2.02", "2.89", "4.91")
    assert f"{f.end_correction_m / 0.2:.2f}" == "0.53"
    assert f.group_speed_m_s is None and f.cross_arrival_s is None
    assert f.plane_db == pytest.approx(-_db(abs(echo_plane(PAGE, 250))), rel=1e-12)


def test_at_1_khz_the_open_end_lets_most_out_and_the_cross_mode_comes_back_later():
    f = echo_tube.figures(PAGE, 1000)
    assert (f"{f.wall_db:.2f}", f"{f.end_db:.1f}") == ("4.04", "15.0")
    assert f"{f.cross_arrival_s:.3f}" == "0.337"
    assert f.group_speed_m_s == pytest.approx(343.2146 * math.sqrt(1 - (502.867 / 1000) ** 2), rel=1e-5)


def test_the_open_end_keeps_the_lows_and_turns_the_wave_0_6133_radii_beyond_it():
    narrow = replace(PAGE, diameter_m=0.05)
    ka = 2 * math.pi * 50 / echo_tube.sound_m_s(20) * 0.025
    assert 1 - abs(echo_tube.end_reflection(narrow, 50)) == pytest.approx(ka * ka / 2, rel=1e-3)
    assert echo_tube.end_correction_m(narrow, 20) / 0.025 == pytest.approx(0.6133, rel=5e-4)
    # The fit's own limits: (ν + 1)/(2α²) and (ν + 1)/(2α).
    assert f"{1.504 / (2 * 1.2266**2):.5f}" == "0.49982"
    assert f"{1.504 / (2 * 1.2266):.5f}" == "0.61308"
    # Pressure turned over at a low tone, the modulus falling with the frequency.
    assert echo_tube.reflection(0.0) == -1
    sizes = [abs(echo_tube.reflection(ka)) for ka in (0.1, 0.5, 1, 2, 4)]
    assert sizes == sorted(sizes, reverse=True)
    assert echo_tube.end_reflection(PAGE, 20).real < -0.99


def test_the_fit_is_silva_s_conjugated_for_the_engine_s_time_factor():
    for ka in (0.3, 1.0, 2.5):
        theirs = -((1 - 1j * ka / 1.2266) ** (-1.504))
        assert echo_tube.reflection(ka) == pytest.approx(theirs.conjugate(), rel=1e-13)


def test_the_cross_mode_starts_at_1_841_c_over_pi_d():
    assert echo_tube.cross_zero() == pytest.approx(1.8411837813406593, abs=1e-15)
    assert f"{echo_tube.cross_zero():.5f}" == "1.84118"
    assert echo_tube.bessel_j(0, 1) == pytest.approx(0.7651976865579666, abs=1e-15)
    assert echo_tube.bessel_j(1, 1) == pytest.approx(0.44005058574493355, abs=1e-15)
    assert echo_tube.bessel_j(2, 1) == pytest.approx(0.11490348493190049, abs=1e-15)
    assert f"{echo_tube.cutoff_hz(PAGE):.0f}" == "503"
    assert f"{echo_tube.cutoff_hz(replace(PAGE, diameter_m=0.1)):.0f}" == "2011"
    assert f"{echo_tube.cutoff_hz(replace(PAGE, diameter_m=0.05)):.0f}" == "4023"


def test_the_cross_mode_is_the_slower_the_nearer_its_cut_off_and_reflected_whole_there():
    f_c = echo_tube.cutoff_hz(PAGE)
    speeds = [echo_tube.group_speed_m_s(PAGE, f) for f in (510, 550, 700, 1000, 4000)]
    assert speeds == sorted(speeds) and speeds[-1] < echo_tube.sound_m_s(20)
    assert echo_tube.group_speed_m_s(PAGE, 500) == 0.0 and echo_tube.cross_arrival_s(PAGE, 500) is None
    assert echo_cross(PAGE, 500) == 0
    q = math.sqrt(1 - (f_c / 700) ** 2)
    assert echo_tube.cross_arrival_s(PAGE, 700) == pytest.approx(0.2913628773 / q, rel=1e-9)
    # Its reflection at its own wave number along the tube: whole at the cut-off.
    assert abs(echo_tube.reflection(0.0)) == 1.0
    k_z = 2 * math.pi * 700 / echo_tube.sound_m_s(20) * q
    alpha = echo_tube.wall_np_m(PAGE, 700) / q
    expected = echo_tube.reflection(k_z * 0.2) * cmath.exp(complex(-100 * alpha, -100 * (k_z + alpha)))
    assert echo_cross(PAGE, 700) == pytest.approx(expected, rel=1e-12)


def test_the_window_fades_out_what_would_come_back_after_1_65_s():
    assert echo_tube.fade(1.0) == 1.0 and echo_tube.fade(1.35) == 1.0
    assert echo_tube.fade(1.5) == pytest.approx(0.5, rel=1e-12)
    assert echo_tube.fade(1.65) == 0.0 and echo_tube.fade(3.0) == 0.0


def test_the_round_trip_adds_the_cross_mode_only_at_the_rim():
    assert echo_round_trip(PAGE, "middle", 800) == echo_plane(PAGE, 800)
    assert echo_round_trip(PAGE, "rim", 800) == echo_plane(PAGE, 800) + echo_cross(PAGE, 800)
    assert echo_round_trip(PAGE, "rim", 300) == echo_plane(PAGE, 300)


def test_the_transform_is_the_sum_written_out():
    values = [complex(math.sin(3 * k + 1), math.cos(k * k)) for k in range(16)]
    by_hand = [sum(x * cmath.exp(2j * math.pi * k * n / 16) for k, x in enumerate(values)) for n in range(16)]
    for got, want in zip(echo_tube.inverse_fft(values), by_hand, strict=True):
        assert got == pytest.approx(want, abs=1e-12)
    assert echo_tube.inverse_fft([1, 0, 0, 0]) == [1, 1, 1, 1]


def test_the_clap_comes_back_as_a_knock_13_db_under_it_after_the_delay_and_nothing_before(clap_rim, clap_middle):
    assert len(clap_rim.call) == len(clap_rim.echo) == len(clap_rim.times_s) == 512
    assert max(clap_rim.call) == 1.0 and clap_rim.call.index(1.0) == _block(0.0)
    peak = max(clap_rim.echo)
    assert f"{-_db(peak):.0f}" == "13"
    # At the delay, to a block (3.9 ms).
    assert abs(clap_rim.echo.index(peak) - _block(echo_tube.delay_s(PAGE))) <= 1
    # Causal: up to 5 ms before the delay, more than 80 dB under the knock.
    before = max(clap_rim.echo[: _block(echo_tube.delay_s(PAGE) - 0.005)])
    assert _db(before / peak) < -80
    assert max(clap_middle.echo) == pytest.approx(peak, rel=1e-3)


def test_at_the_rim_a_whistle_follows_the_knock_in_the_middle_none(clap_rim, clap_middle):
    for t in (0.5, 0.75, 1.0):
        at_rim, in_middle = clap_rim.echo[_block(t)], clap_middle.echo[_block(t)]
        assert _db(at_rim) > -60 > -100 > _db(in_middle)
    # It fades: weaker the later.
    assert clap_rim.echo[_block(0.5)] > clap_rim.echo[_block(0.75)] > clap_rim.echo[_block(1.0)]


def test_the_clap_s_whistle_falls_towards_the_cut_off():
    parts = echo_sweep(PAGE, "clap", "rim")
    assert [f"{p.hz:.0f}" for p in parts] == ["1207", "838", "675", "581", "549", "533", "519", "513"]
    assert [f"{p.arrival_s:.3f}" for p in parts] == [
        "0.320",
        "0.364",
        "0.437",
        "0.583",
        "0.728",
        "0.874",
        "1.165",
        "1.457",
    ]
    assert [p.arrival_s / echo_tube.delay_s(PAGE) for p in parts] == pytest.approx(echo_tube.SWEEP_LATER, rel=1e-12)
    assert all(p.hz > echo_tube.cutoff_hz(PAGE) and p.level > 0 for p in parts)
    assert all(p.level == 0 for p in echo_sweep(PAGE, "clap", "middle"))
    # A tone's parts: its lines above the cut-off.
    assert [p.hz for p in echo_sweep(PAGE, "whistle", "rim")] == [1000.0, 2000.0]
    assert [p.hz for p in echo_sweep(PAGE, "shout", "rim")][:3] == [600.0, 800.0, 1000.0]


def test_the_whistle_comes_back_twice_46_ms_apart():
    plane, cross = echo_tube.delay_s(PAGE), echo_tube.cross_arrival_s(PAGE, 1000)
    assert cross is not None and f"{(cross - plane) * 1000:.0f}" == "46"
    rim, middle = echo_trace(PAGE, "whistle", "rim"), echo_trace(PAGE, "whistle", "middle")
    # In the middle the echo swells and fades once; at the rim the second
    # arrival draws it out.
    late = _block(cross + 0.08)
    assert rim.echo[late] > 3 * middle.echo[late]


def test_the_transform_runs_2_s_at_8192_samples_a_second_on_8193_frequencies_half_a_hertz_apart():
    assert (echo_tube.SAMPLES, echo_tube.SAMPLE_HZ) == (16384, 8192.0)
    assert echo_tube.SAMPLES / echo_tube.SAMPLE_HZ == 2.0
    assert echo_tube.SAMPLE_HZ / echo_tube.SAMPLES == 0.5 and echo_tube.SAMPLES // 2 + 1 == 8193
    assert echo_tube.SAMPLE_HZ / 2 == 4096.0
    assert (echo_tube.CALL_AT_S, echo_tube.FADE_FROM_S, echo_tube.LATEST_S) == (0.15, 1.35, 1.65)
    assert echo_tube.BLOCK == 32 and f"{BLOCK_S * 1000:.1f}" == "3.9"


def test_the_calls_are_a_click_a_vowel_and_a_tone():
    # The clap: its spectrum at 1/e by 1.88 kHz.
    edge = math.sqrt(2) / (2 * math.pi * echo_tube.CLAP_S)
    assert f"{edge:.0f}" == "1876" and echo_tube.CLAP_S == 1.2e-4
    assert (echo_tube.SHOUT_HZ, echo_tube.WHISTLE_HZ) == (200.0, 1000.0)
    assert abs(echo_tube.call_spectrum("clap", edge)) == pytest.approx(math.exp(-1), rel=1e-12)
    # The shout: harmonics of 200 Hz to 4 kHz, the strongest at 800 Hz, by the
    # first formant, a second bump at 1600 Hz by the second.
    shout = echo_tube.lines("shout")
    assert len(shout) == 20 and shout[0][0] == 200.0 and shout[-1][0] == 4000.0
    levels = [level for _, level in shout]
    assert shout[levels.index(max(levels))][0] == 800.0
    assert levels[7] > levels[6] and levels[7] > levels[8]
    assert echo_tube.FORMANTS_HZ == (850.0, 1610.0)
    assert echo_tube.lines("whistle") == ((1000.0, 1.0), (2000.0, 0.1))
    assert echo_tube.lines("clap") == ()


def test_the_spectrum_chart_holds_a_clap_s_band_and_a_tone_s_lines():
    clap = echo_spectrum(PAGE, "clap", "rim")
    assert len(clap) == 121 and clap[0].hz == 20.0 and clap[-1].hz == pytest.approx(4000.0, rel=1e-14)
    assert all(level.cross == 0 for level in clap if level.hz <= echo_tube.cutoff_hz(PAGE))
    assert any(level.cross > 0 for level in clap)
    shout = echo_spectrum(PAGE, "shout", "middle")
    assert max(level.call for level in shout) == 1.0 and all(level.cross == 0 for level in shout)
    for level in shout:
        assert level.plane == pytest.approx(level.call * abs(echo_plane(PAGE, level.hz)), rel=1e-12)


def test_the_engine_refuses_a_tube_a_frequency_a_call_and_a_place_it_does_not_model():
    with pytest.raises(ValueError, match="10 to 100 m long"):
        echo_tube.Tube(length_m=5)
    with pytest.raises(ValueError, match="5 to 60 cm across"):
        echo_tube.Tube(diameter_m=0.7)
    with pytest.raises(ValueError, match="-10 to 40 °C"):
        echo_tube.Tube(air_c=45)
    with pytest.raises(ValueError, match="20 to 4000 Hz"):
        echo_tube.figures(PAGE, 10)
    with pytest.raises(ValueError, match="a clap, a shout or a whistle"):
        echo_tube.lines("song")
    with pytest.raises(ValueError, match="rim or in its middle"):
        echo_round_trip(PAGE, "side", 300)
    with pytest.raises(ValueError, match="power of two"):
        echo_tube.inverse_fft([1, 2, 3])
    with pytest.raises(ValueError, match="orders here"):
        echo_tube.bessel_j(3, 1)
    with pytest.raises(ValueError, match="from 0 to 3"):
        echo_tube.bessel_j(0, 4)
    with pytest.raises(ValueError, match="naught or more"):
        echo_tube.reflection(-1)
    with pytest.raises(ValueError, match="absolute zero"):
        echo_tube.sound_m_s(-300)
    with pytest.raises(ValueError, match="naught or more"):
        echo_tube.call_spectrum("clap", -1)


def test_the_checks_hold_within_their_tolerances():
    found = results("echo")
    assert [r.key for r in found] == ["delay", "wall", "reflection", "end", "cutoff", "damping"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [True, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("echo")}
    assert f"{found['delay'].expected:.4f}" == "0.2865"
    assert f"{found['wall'].expected * 1000:.4f}" == "4.6535"
    assert f"{found['reflection'].expected * 1e4:.3f}" == "2.619"
    assert f"{found['end'].expected * 1000:.2f}" == "15.33"
    assert f"{found['cutoff'].expected:.2f}" == "502.84"
    assert f"{found['damping'].expected:.2f}" == "4.91"
    assert found["delay"].setting["air_c"] == 30.0
    assert found["reflection"].setting["diameter_m"] == 0.05 and found["reflection"].setting["hz"] == 50.0
    assert found["damping"].setting["hz"] == 250.0
