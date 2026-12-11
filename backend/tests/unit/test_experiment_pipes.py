"""The organ pipes' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the wooden
pipe's 281.3 Hz open and 145.0 Hz capped, 1147 cents and the 53 short of an
octave; the end corrections, 1.8 cm at the top and 9.2 cm at the mouth, 1.53
diameters; 343.2 m/s and 1.204 kg/m³ at 20 °C; the jet's 11.5 m/s at 80 Pa;
the lowest tone's windows, 47 to 423 Pa open and 12.5 to 112 Pa capped, the
nine to one, the octave's 562.6 Hz and the twelfth's 435.1 Hz; the tin pipes'
notes; the resonances' series against the wave equation; the warmer air and
the higher cut-up; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    organ_pipes,
    pipes_cents,
    pipes_motion_share,
    pipes_normal_diameter_m,
    pipes_pressure_share,
)

pytestmark = pytest.mark.unit

OPEN = organ_pipes.Pipe()
STOPPED = replace(OPEN, stopped=True)
START = organ_pipes.START_PA


def _edge(pipe: organ_pipes.Pipe, low: float, high: float) -> float:
    """Where the sounding resonance changes between ``low`` and ``high``."""
    below = organ_pipes.speaking(pipe, low)
    for _ in range(80):
        middle = (low + high) / 2
        if organ_pipes.speaking(pipe, middle) == below:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def test_the_page_s_wooden_pipe_is_50_cm_long_6_cm_across_open_and_blown_at_80_pa():
    assert (OPEN.length_m, OPEN.diameter_m, OPEN.stopped, OPEN.cut_up, OPEN.air_c) == (0.5, 0.06, False, 0.25, 20.0)
    assert START == 80.0


def test_the_air_at_20_c_carries_sound_at_343_2_m_s_and_weighs_1_204_kg_per_cubic_metre():
    assert f"{organ_pipes.sound_m_s(20.0):.1f}" == "343.2"
    assert organ_pipes.sound_m_s(0.0) == 331.3
    assert f"{organ_pipes.density_kg_m3(20.0):.3f}" == "1.204"
    # Wikipedia's 1.2041 kg/m³ at 20 °C and one atmosphere.
    assert organ_pipes.density_kg_m3(20.0) == pytest.approx(1.2041, abs=5e-5)


def test_the_end_corrections_are_1_8_cm_at_the_top_and_9_2_cm_at_the_mouth_1_53_diameters():
    f = organ_pipes.figures(OPEN, START)
    assert f"{100 * f.open_end_m:.1f}" == "1.8"
    assert f.open_end_m == pytest.approx(0.6133 * 0.03, rel=1e-15)
    assert f"{100 * f.mouth_end_m:.1f}" == "9.2"
    assert f"{f.mouth_end_m / OPEN.diameter_m:.2f}" == "1.53"
    # A quarter of the circumference wide, cut up a quarter: 4.8/π diameters
    # whatever the pipe's size, Fletcher's "nearly 1.5".
    for d in (0.01, 0.0327, 0.08):
        pipe = organ_pipes.Pipe(length_m=0.5, diameter_m=d)
        assert organ_pipes.mouth_end_m(pipe) == pytest.approx(4.8 / math.pi * d, rel=1e-14)
    # Capped, the top has none.
    assert organ_pipes.open_end_m(STOPPED) == 0.0
    assert organ_pipes.acoustic_m(OPEN) - organ_pipes.acoustic_m(STOPPED) == pytest.approx(0.6133 * 0.03, rel=1e-12)


def test_open_the_pipe_sounds_281_3_hz_capped_145_0_hz_1147_cents_lower_53_short_of_an_octave():
    open_hz, stopped_hz = organ_pipes.mode_hz(OPEN, 1), organ_pipes.mode_hz(STOPPED, 1)
    assert f"{open_hz:.1f}" == "281.3"
    assert f"{stopped_hz:.1f}" == "145.0"
    apart = pipes_cents(stopped_hz, open_hz)
    assert f"{apart:.0f}" == "1147"
    assert f"{1200 - apart:.0f}" == "53"
    # Less than an octave because only the open pipe has the top's correction.
    assert open_hz / stopped_hz == pytest.approx(
        2 * organ_pipes.acoustic_m(STOPPED) / organ_pipes.acoustic_m(OPEN), rel=1e-14
    )
    assert open_hz / stopped_hz < 2


def test_an_open_pipe_has_every_harmonic_a_stopped_one_only_the_odd_ones():
    for pipe in (OPEN, organ_pipes.Pipe(length_m=1.2, diameter_m=0.01), *organ_pipes.TIN):
        lowest = organ_pipes.mode_hz(pipe, 1)
        capped = replace(pipe, stopped=True)
        for n in range(1, organ_pipes.MODES + 1):
            assert organ_pipes.partial(pipe, n) == n
            assert organ_pipes.mode_hz(pipe, n) == pytest.approx(n * lowest, rel=1e-14)
            assert organ_pipes.partial(capped, n) == 2 * n - 1
            assert organ_pipes.mode_hz(capped, n) == pytest.approx(
                (2 * n - 1) * organ_pipes.mode_hz(capped, 1), rel=1e-14
            )


def test_the_standing_waves_solve_the_wave_equation_with_the_ends_the_page_draws():
    step = 1e-4
    for pipe in (OPEN, STOPPED):
        c = organ_pipes.sound_m_s(pipe.air_c)
        top = pipe.length_m + organ_pipes.open_end_m(pipe)
        for n in (1, 2, 3):
            k = 2 * math.pi * organ_pipes.mode_hz(pipe, n) / c
            for x in (0.0, 0.1, 0.27, 0.43):
                for share in (pipes_pressure_share, pipes_motion_share):
                    second = (share(pipe, n, x + step) - 2 * share(pipe, n, x) + share(pipe, n, x - step)) / step**2
                    assert second == pytest.approx(-(k**2) * share(pipe, n, x), abs=1e-3 * k**2)
            # The pressure is still at the sound's end beyond the mouth.
            assert pipes_pressure_share(pipe, n, -organ_pipes.mouth_end_m(pipe)) == 0.0
            assert abs(pipes_motion_share(pipe, n, -organ_pipes.mouth_end_m(pipe))) == 1.0
            if pipe.stopped:
                # At the cap the air stands still and the pressure swings most.
                assert abs(pipes_pressure_share(pipe, n, top)) == pytest.approx(1.0, abs=1e-12)
                assert pipes_motion_share(pipe, n, top) == pytest.approx(0.0, abs=1e-12)
            else:
                assert pipes_pressure_share(pipe, n, top) == pytest.approx(0.0, abs=1e-12)
                assert abs(pipes_motion_share(pipe, n, top)) == pytest.approx(1.0, abs=1e-12)


def test_the_bellows_at_80_pa_drives_the_jet_at_11_5_m_s_as_bernoulli_has_it():
    f = organ_pipes.figures(OPEN, START)
    assert f"{f.jet_m_s:.1f}" == "11.5"
    assert f.jet_m_s == pytest.approx(math.sqrt(2 * START / organ_pipes.density_kg_m3(20.0)), rel=1e-15)
    assert f.water_cm == pytest.approx(START / 98.0665, rel=1e-15)
    # Fletcher's 13√p m/s, p in centimetres of water: 13 is 12.76 rounded.
    assert f"{organ_pipes.jet_m_s(98.0665, 20.0):.2f}" == "12.76"
    assert f"{organ_pipes.jet_m_s(980.665, 20.0):.1f}" == "40.4"
    assert f"{13 * math.sqrt(10):.1f}" == "41.1"


def test_at_80_pa_the_pipe_sounds_its_lowest_tone_open_and_capped():
    for pipe in (OPEN, STOPPED, *organ_pipes.TIN, *(replace(t, stopped=True) for t in organ_pipes.TIN)):
        f = organ_pipes.figures(pipe, START)
        assert (f.mode, f.partial, f.tone_hz) == (1, 1, f.lowest_hz)
        assert organ_pipes.FEWEST_WAVES <= f.lowest_waves <= organ_pipes.MOST_WAVES
    assert f"{organ_pipes.figures(OPEN, START).lowest_waves:.2f}" == "0.57"


def test_the_open_pipe_s_lowest_tone_holds_from_47_to_423_pa_then_jumps_an_octave_to_562_6_hz():
    low, high = organ_pipes.window_pa(OPEN, 1)
    assert (f"{low:.0f}", f"{high:.0f}") == ("47", "423")
    assert _edge(OPEN, 1.0, START) == pytest.approx(low, rel=1e-12)
    assert _edge(OPEN, START, organ_pipes.MOST_PA) == pytest.approx(high, rel=1e-12)
    assert organ_pipes.speaking(OPEN, high * (1 - 1e-9)) == 1
    above = organ_pipes.figures(OPEN, high * (1 + 1e-9))
    assert (above.mode, above.partial) == (2, 2)
    assert f"{above.tone_hz:.1f}" == "562.6"
    assert above.tone_hz == pytest.approx(2 * organ_pipes.mode_hz(OPEN, 1), rel=1e-14)
    # On to the third resonance where the second's window ends, 1693 Pa.
    assert f"{organ_pipes.window_pa(OPEN, 2)[1]:.0f}" == "1693"
    assert organ_pipes.speaking(OPEN, 1700.0) == 3


def test_capped_it_holds_from_12_5_to_112_pa_then_jumps_a_twelfth_to_435_1_hz():
    low, high = organ_pipes.window_pa(STOPPED, 1)
    assert (f"{low:.1f}", f"{high:.0f}") == ("12.5", "112")
    above = organ_pipes.figures(STOPPED, high * (1 + 1e-9))
    assert (above.mode, above.partial) == (2, 3)
    assert f"{above.tone_hz:.1f}" == "435.1"
    assert pipes_cents(organ_pipes.mode_hz(STOPPED, 1), above.tone_hz) == pytest.approx(1200 * math.log2(3), rel=1e-14)
    # The fifth harmonic from 1012 Pa.
    assert f"{organ_pipes.window_pa(STOPPED, 2)[1]:.0f}" == "1012"
    assert organ_pipes.figures(STOPPED, 1100.0).partial == 5


def test_every_window_spans_nine_to_one_and_the_windows_overlap_so_the_tone_only_ever_climbs():
    for pipe in (OPEN, STOPPED, organ_pipes.TIN[3], organ_pipes.Pipe(length_m=1.2, diameter_m=0.08, cut_up=0.45)):
        for n in range(1, organ_pipes.MODES + 1):
            low, high = organ_pipes.window_pa(pipe, n)
            assert high / low == pytest.approx(9.0, rel=1e-14)
            if n < organ_pipes.MODES:
                assert organ_pipes.window_pa(pipe, n + 1)[0] <= high * (1 + 1e-12)
        sounded = [
            organ_pipes.speaking(pipe, 10 ** (0.5 + 3 * j / 400))
            for j in range(401)
            if 10 ** (0.5 + 3 * j / 400) <= organ_pipes.MOST_PA
        ]
        modes = [m for m in sounded if m is not None]
        assert modes == sorted(modes)
        # Once it sounds, it never falls silent until too much wind.
        first = sounded.index(modes[0])
        assert all(m is not None for m in sounded[first : first + len(modes)])


def test_too_little_wind_leaves_it_silent_and_too_much_for_eight_resonances_too():
    hushed = organ_pipes.figures(OPEN, 5.0)
    assert (hushed.mode, hushed.tone_hz, hushed.note, hushed.too_little) == (None, None, None, True)
    narrow = organ_pipes.Pipe(length_m=1.2, diameter_m=0.01, cut_up=0.15)
    loud = organ_pipes.figures(narrow, organ_pipes.MOST_PA)
    assert (loud.mode, loud.too_little) == (None, False)
    assert loud.lowest_waves < organ_pipes.FEWEST_WAVES


def test_the_tin_pipes_are_c5_e5_g5_and_c6_within_five_cents_as_wide_as_topfer_s_scale():
    for pipe, number in zip(organ_pipes.TIN, (72, 76, 79, 84), strict=True):
        n = organ_pipes.note(organ_pipes.mode_hz(pipe, 1))
        assert (n.key, n.octave) == (number % 12, number // 12 - 1)
        assert abs(n.cents) < 5
        # 155.5 mm at 8′ C, halving on the 17th note; C2 is 36.
        assert pipe.diameter_m == pytest.approx(pipes_normal_diameter_m(number - 36), abs=5e-5)
    assert [round(100 * p.length_m, 1) for p in organ_pipes.TIN] == [26.8, 21.0, 17.5, 12.8]
    assert [round(100 * p.diameter_m, 2) for p in organ_pipes.TIN] == [3.27, 2.75, 2.41, 1.94]
    assert pipes_normal_diameter_m(0) == 0.1555
    assert pipes_normal_diameter_m(16) == pytest.approx(0.1555 / 2, rel=1e-15)


def test_warmer_air_raises_the_tone_and_a_higher_cut_up_needs_more_wind():
    tones = [organ_pipes.mode_hz(replace(OPEN, air_c=t), 1) for t in (-10.0, 0.0, 20.0, 40.0)]
    assert tones == sorted(tones)
    assert tones[3] / tones[2] == pytest.approx(math.sqrt(313.15 / 293.15), rel=1e-14)
    windows = [organ_pipes.window_pa(replace(OPEN, cut_up=h), 1) for h in (0.15, 0.25, 0.35, 0.45)]
    assert [w[0] for w in windows] == sorted(w[0] for w in windows)
    assert [w[1] for w in windows] == sorted(w[1] for w in windows)


def test_a_note_is_named_by_the_nearest_key_and_its_cents():
    assert organ_pipes.note(440.0) == organ_pipes.Note(key=9, octave=4, cents=0.0)
    open_note, capped_note = organ_pipes.note(281.29014575406194), organ_pipes.note(145.01865019866744)
    assert (open_note.key, open_note.octave, f"{open_note.cents:.0f}") == (1, 4, "25")
    assert (capped_note.key, capped_note.octave, f"{capped_note.cents:.0f}") == (2, 3, "-22")
    assert organ_pipes.note(16.351597831287414).octave == 0
    assert pipes_cents(220.0, 440.0) == 1200.0


def test_the_engine_refuses_what_no_pipe_can_be():
    for bad in (
        {"length_m": 0.05},
        {"length_m": 1.5},
        {"diameter_m": 0.005},
        {"diameter_m": 0.09},
        {"length_m": 0.2, "diameter_m": 0.06},
        {"cut_up": 0.1},
        {"cut_up": 0.5},
        {"air_c": -20.0},
        {"air_c": 50.0},
        {"stopped": 1},
    ):
        with pytest.raises(ValueError):
            organ_pipes.Pipe(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="more than nothing"):
        organ_pipes.jet_m_s(0.0, 20.0)
    with pytest.raises(ValueError, match="more than nothing"):
        organ_pipes.speaking(OPEN, 3001.0)
    with pytest.raises(ValueError, match="more than nothing"):
        organ_pipes.figures(OPEN, math.nan)
    with pytest.raises(ValueError, match="counted 1 to 8"):
        organ_pipes.mode_hz(OPEN, 0)
    with pytest.raises(ValueError, match="counted 1 to 8"):
        organ_pipes.partial(OPEN, 9)
    with pytest.raises(ValueError, match="counted 1 to 8"):
        organ_pipes.mode_hz(OPEN, True)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="place in the sound"):
        pipes_pressure_share(OPEN, 1, -0.2)
    with pytest.raises(ValueError, match="place in the sound"):
        pipes_motion_share(STOPPED, 1, 0.51)
    with pytest.raises(ValueError, match="absolute zero"):
        organ_pipes.sound_m_s(-300.0)
    with pytest.raises(ValueError, match="absolute zero"):
        organ_pipes.density_kg_m3(-273.15)
    with pytest.raises(ValueError, match="above nothing"):
        organ_pipes.note(0.0)
    with pytest.raises(ValueError, match="above nothing"):
        pipes_cents(0.0, 440.0)


def test_the_six_checks_hold():
    found = results("pipes")
    assert [r.key for r in found] == ["tone", "stopped", "twelfth", "jet", "jump", "range"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False] * 4 + [True] * 2


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("pipes")}
    assert f"{found['tone'].expected:.2f}" == "281.28"
    assert f"{found['tone'].measured:.2f}" == "281.29"
    assert f"{organ_pipes.sound_m_s(20.0):.2f}" == "343.21"
    # Without the end corrections: half a wave in the bare 50 cm.
    assert f"{343.2 / (2 * OPEN.length_m):.0f}" == "343"
    assert f"{10 * organ_pipes.WATER_CM_PA:.1f}" == "980.7"
    assert organ_pipes.MODES == 8
    assert f"{found['stopped'].expected:.2f}" == "145.01"
    assert f"{found['stopped'].measured:.2f}" == "145.02"
    assert found["twelfth"].measured == pytest.approx(3.0, rel=1e-14)
    assert found["twelfth"].setting["pressure_pa"] == 200.0
    # 200 Pa is past the capped pipe's first window, 112 Pa.
    assert organ_pipes.window_pa(STOPPED, 1)[1] < 200.0 < organ_pipes.window_pa(STOPPED, 2)[1]
    assert found["jet"].setting["pressure_pa"] == pytest.approx(980.665)
    assert f"{found['jet'].expected:.2f}" == "40.36"
    assert f"{found['jump'].expected:.1f}" == "423.1"
    assert f"{found['jump'].measured:.1f}" == "423.1"
    # The case's setting stands just past the jump: the octave sounds.
    assert organ_pipes.speaking(OPEN, float(found["jump"].setting["pressure_pa"])) == 2
    assert found["range"].expected == 9.0
    # The range's setting stands just inside the lowest window.
    assert organ_pipes.speaking(OPEN, float(found["range"].setting["pressure_pa"])) == 1
    for r in found.values():
        assert r.setting["length_m"] == 0.5 and r.setting["diameter_m"] == 0.06
        assert r.setting["stopped"] == ("stopped" if r.key in ("stopped", "twelfth") else "open")
