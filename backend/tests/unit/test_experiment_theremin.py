"""The theremin's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
instrument and its fixed oscillator at 284.4 kHz; the hand's capacitance at
80 cm, 30 cm, 10 cm, 1 cm and 5 mm, under a picofarad from 12 cm out; the
tones there, middle C at 30 cm, 103 Hz to 3.86 kHz and 5.2 octaves; where the
A's sound; the variable oscillator's fall; the tone nearly in proportion to
the hand's capacitance; the far hand's first image; Maxwell's series against
a sum of image charges placed one by one; the names of tones; the refusals;
and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import theremin

pytestmark = pytest.mark.unit

PAGE = theremin.Theremin()
PF = 1e-12


def _figures(gap_m: float) -> theremin.ThereminFigures:
    return theremin.figures(PAGE, gap_m)


def _name(hz: float) -> str:
    n = theremin.note(hz)
    names = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"]
    return f"{names[n.key]}{n.octave}"


def _images_f(hand_m: float, gap_m: float, images: int = 400) -> float:
    """Kelvin's images, placed one by one: a ball at potential 1 before a
    grounded wall, its middle ``d`` off. The ball's own charge ``q₀ = 4πε₀a``
    at its middle; each charge's image in the wall, and that image's image in
    the ball (``−q·a/r`` at ``a²/r`` from the middle), back and forth. The
    charges inside the ball, summed, are its capacitance; the first is the
    ball's own, which the hand does not add."""
    d = hand_m + gap_m
    charge, place = 4 * math.pi * theremin.EPSILON_0 * hand_m, 0.0
    added = 0.0
    for _ in range(images):
        # The wall's image of the charge at ``place`` (from the ball's middle,
        # towards the wall) stands at ``2d − place``; its image in the ball:
        distance = 2 * d - place
        charge, place = charge * hand_m / distance, hand_m**2 / distance
        added += charge
    return added


def test_the_page_s_instrument_is_1_35_mh_220_pf_an_antenna_of_12_pf_and_a_hand_10_cm_across():
    assert (PAGE.coil_h, PAGE.tank_f, PAGE.antenna_f, PAGE.hand_m) == (1.35e-3, 220e-12, 12e-12, 0.05)
    # Moog's antenna "typically 10-15 picofarads".
    assert 10 * PF <= PAGE.antenna_f <= 15 * PF
    assert theremin.START_GAP_M == 0.3
    assert (theremin.NEAREST_GAP_M, theremin.FARTHEST_GAP_M) == (0.005, 0.8)


def test_the_fixed_oscillator_swings_at_284_4_khz_near_the_etherwave_s_285():
    fixed = theremin.fixed_hz(PAGE)
    assert fixed == pytest.approx(1 / (2 * math.pi * math.sqrt(1.35e-3 * 232e-12)), rel=1e-15)
    assert f"{fixed / 1000:.1f}" == "284.4"
    assert theremin.frequency_hz(1.35e-3, 232e-12) == fixed
    # With no hand near, the two agree: no tone.
    assert theremin.variable_hz(PAGE, 0.0) == fixed
    assert theremin.tone_hz(PAGE, 0.0) == 0.0


def test_the_hand_adds_0_17_pf_at_80_cm_0_43_at_30_1_12_at_10_4_81_at_1_cm_and_6_43_at_5_mm():
    pf = {gap: _figures(gap).hand_f / PF for gap in (0.8, 0.3, 0.1, 0.01, 0.005)}
    assert [f"{pf[g]:.2f}" for g in (0.8, 0.3, 0.1, 0.01, 0.005)] == ["0.17", "0.43", "1.12", "4.81", "6.43"]


def test_under_one_picofarad_from_12_cm_out_as_moog_s_normal_playing():
    assert theremin.hand_f(0.05, 0.12) < PF < theremin.hand_f(0.05, 0.11)


def test_the_tone_is_103_hz_at_80_cm_middle_c_at_30_cm_683_hz_at_10_2_9_khz_at_1_cm_and_3_86_khz_at_5_mm():
    assert f"{_figures(0.8).tone_hz:.1f}" == "103.3"
    assert f"{_figures(0.3).tone_hz:.1f}" == "262.0"
    assert f"{_figures(0.1).tone_hz:.0f}" == "683"
    assert f"{_figures(0.01).tone_hz / 1000:.1f}" == "2.9"
    assert f"{_figures(0.005).tone_hz / 1000:.2f}" == "3.86"
    # Middle C, 3 cents up; and G♯2 at 80 cm.
    assert _name(_figures(0.3).tone_hz) == "C4"
    assert f"{_figures(0.3).note.cents:.0f}" == "3"  # type: ignore[union-attr]
    assert _name(_figures(0.8).tone_hz) == "G♯2"
    # Under the 4 kHz the speaker plays.
    assert _figures(theremin.NEAREST_GAP_M).tone_hz < 4000


def test_the_hand_s_reach_plays_5_2_octaves():
    octaves = math.log2(_figures(0.005).tone_hz / _figures(0.8).tone_hz)
    assert f"{octaves:.1f}" == "5.2"


def test_the_tone_rises_and_the_capacitance_grows_all_the_way_to_the_antenna():
    gaps = [0.8 * (0.005 / 0.8) ** (k / 200) for k in range(201)]
    tones = [_figures(g).tone_hz for g in gaps]
    added = [_figures(g).hand_f for g in gaps]
    assert all(b > a for a, b in itertools.pairwise(tones))
    assert all(b > a for a, b in itertools.pairwise(added))


def test_the_a_s_sound_at_75_36_17_7_and_2_6_cm_crowding_towards_the_antenna():
    cm = [100 * theremin.gap_for_tone(PAGE, 110.0 * 2**k) for k in range(5)]  # type: ignore[operator]
    assert [f"{c:.0f}" for c in cm[:4]] == ["75", "36", "17", "7"]
    assert f"{cm[4]:.1f}" == "2.6"
    steps = [a - b for a, b in itertools.pairwise(cm)]
    assert all(b < a for a, b in itertools.pairwise(steps))
    for k, gap in enumerate(cm):
        assert _figures(gap / 100).tone_hz == pytest.approx(110.0 * 2**k, rel=1e-12)
    # The octave from A2 to A3 takes 39 cm of the hand's way, from A5 to A6 under 5.
    assert f"{cm[0] - cm[1]:.0f}" == "39"
    assert cm[3] - cm[4] < 5
    # Beyond the reach either way, none.
    assert theremin.gap_for_tone(PAGE, 100.0) is None
    assert theremin.gap_for_tone(PAGE, 4000.0) is None


def test_the_variable_oscillator_falls_from_284_28_to_280_53_khz_at_most_1_4_percent():
    assert f"{_figures(0.8).variable_hz / 1000:.2f}" == "284.28"
    assert f"{_figures(0.005).variable_hz / 1000:.2f}" == "280.53"
    assert f"{100 * _figures(0.005).detuning:.1f}" == "1.4"
    # 3.9 kHz of 284.4 kHz.
    assert f"{(_figures(0.005).fixed_hz - _figures(0.005).variable_hz) / 1000:.1f}" == "3.9"
    for gap in (0.8, 0.1, 0.005):
        f = _figures(gap)
        assert f.fixed_hz - f.variable_hz == pytest.approx(f.tone_hz, rel=1e-9)
        assert f.detuning == pytest.approx(f.tone_hz / f.fixed_hz, rel=1e-15)


def test_the_tone_follows_the_hand_s_capacitance_almost_in_proportion_at_most_2_1_percent_high():
    """``f₀·C_h/(2C)``: the first term of ``f₀·(1 − 1/√(1 + C_h/C))``."""
    fixed, circuit = theremin.fixed_hz(PAGE), PAGE.tank_f + PAGE.antenna_f
    over = []
    for k in range(101):
        gap = 0.8 * (0.005 / 0.8) ** (k / 100)
        f = _figures(gap)
        linear = fixed * f.hand_f / (2 * circuit)
        assert linear > f.tone_hz
        over.append(linear / f.tone_hz - 1)
    # Most with the hand nearest, 5 mm off.
    assert max(over) == over[-1]
    assert f"{100 * max(over):.1f}" == "2.1"


def test_the_far_hand_is_its_first_image_3_percent_short_at_80_cm():
    """``2πε₀b²/d``: the ball's charge and its image ``2d`` away."""
    first = 2 * math.pi * theremin.EPSILON_0 * 0.05**2 / 0.85
    assert f"{100 * (1 - first / theremin.hand_f(0.05, 0.8)):.0f}" == "3"


def test_maxwell_s_series_is_the_sum_of_the_images_placed_one_by_one():
    for gap in (0.005, 0.02, 0.1, 0.8):
        assert theremin.hand_f(0.05, gap) == pytest.approx(_images_f(0.05, gap), rel=1e-12)
    for hand in (0.01, 0.1):
        assert theremin.hand_f(hand, 0.05) == pytest.approx(_images_f(hand, 0.05), rel=1e-12)


def test_near_the_antenna_the_capacitance_grows_as_the_logarithm_of_the_gap():
    """``4πε₀b·(ln 2 + γ − ½·ln(2D − 2)) − 4πε₀b``, the near end of the same
    series; within 8 % at 5 mm, the dropped terms of order ``2D − 2 = 0.2``."""
    euler = 0.5772156649015329
    b, gap = 0.05, 0.005
    big_d = (b + gap) / b
    near = 4 * math.pi * theremin.EPSILON_0 * b * (math.log(2) + euler - 0.5 * math.log(2 * big_d - 2) - 1)
    assert near == pytest.approx(theremin.hand_f(b, gap), rel=0.08)


def test_a_tone_is_named_by_the_nearest_equal_tempered_note_a4_at_440_hz():
    assert theremin.note(440.0) == theremin.Note(key=9, octave=4, cents=0.0)
    assert _name(261.63) == "C4"
    assert _name(27.5) == "A0"
    assert theremin.note(466.16).key == 10
    assert theremin.note(452.0).cents == pytest.approx(1200 * math.log2(452 / 440), rel=1e-12)
    # A quarter tone up rounds to the next note.
    assert theremin.note(440 * 2 ** (51 / 1200)).key == 10


def test_half_the_capacitor_plays_more_than_twice_as_high_a_smaller_coil_higher_a_larger_hand_adds_more():
    small = theremin.Theremin(tank_f=110e-12)
    for gap in (0.005, 0.05, 0.3, 0.8):
        assert theremin.figures(small, gap).tone_hz > 2 * _figures(gap).tone_hz
    less_coil = theremin.Theremin(coil_h=1e-3)
    assert theremin.fixed_hz(less_coil) > theremin.fixed_hz(PAGE)
    assert theremin.figures(less_coil, 0.3).tone_hz > _figures(0.3).tone_hz
    big_hand = theremin.Theremin(hand_m=0.08)
    assert theremin.figures(big_hand, 0.3).hand_f > _figures(0.3).hand_f


def test_maxwell_s_sum_takes_some_80_terms_with_the_hand_5_mm_off_fewer_farther_out():
    def terms(gap: float) -> int:
        x = gap / 0.05
        u = math.log1p(x + math.sqrt(x * (2 + x)))
        total, n = 0.0, 2
        while total + math.sinh(u) / math.sinh(n * u) != total:
            total += math.sinh(u) / math.sinh(n * u)
            n += 1
        assert 4 * math.pi * theremin.EPSILON_0 * 0.05 * total == theremin.hand_f(0.05, gap)
        return n - 2

    assert terms(0.005) == 81
    assert terms(0.1) < terms(0.01) < terms(0.005)


def test_the_engine_refuses_what_no_instrument_can_be():
    with pytest.raises(ValueError, match="coil"):
        theremin.Theremin(coil_h=0.0)
    with pytest.raises(ValueError, match="capacitor"):
        theremin.Theremin(tank_f=1.0)
    with pytest.raises(ValueError, match="antenna has"):
        theremin.Theremin(antenna_f=0.0)
    with pytest.raises(ValueError, match="ball"):
        theremin.Theremin(hand_m=0.5)
    with pytest.raises(ValueError, match="from the antenna"):
        theremin.hand_f(0.05, 0.0)
    with pytest.raises(ValueError, match="from the antenna"):
        theremin.figures(PAGE, 0.81)
    with pytest.raises(ValueError, match="more than nothing"):
        theremin.frequency_hz(0.0, 1e-10)
    with pytest.raises(ValueError, match="never takes"):
        theremin.tone_hz(PAGE, -1e-12)
    with pytest.raises(ValueError, match="never takes"):
        theremin.variable_hz(PAGE, -1e-12)
    with pytest.raises(ValueError, match="above nothing"):
        theremin.note(0.0)
    with pytest.raises(ValueError, match="above nothing"):
        theremin.gap_for_tone(PAGE, math.nan)


def test_the_four_checks_hold():
    found = results("theremin")
    assert [r.key for r in found] == ["fixed", "etherwave", "hand", "far"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("theremin")}
    assert f"{found['fixed'].measured / 1000:.2f}" == "284.39"
    assert found["etherwave"].expected == 3000.0
    assert f"{found['etherwave'].measured:.6f}" == "3000.000000"
    etherwave = found["etherwave"].setting
    assert f"{1000 * etherwave['coil_h']:.3f}" == "1.344"  # type: ignore[operator]
    assert f"{1000 * etherwave['gap_m']:.1f}" == "9.4"  # type: ignore[operator]
    coil = float(etherwave["coil_h"])
    added = 1 / ((2 * math.pi * 282e3) ** 2 * coil) - 232e-12
    assert f"{added / PF:.2f}" == "4.96"
    assert f"{found['hand'].measured:.3f}" == "1.119"
    assert found["hand"].setting["gap_m"] == 0.1
    assert f"{found['far'].measured:.3f}" == "0.169"
    assert found["far"].setting["gap_m"] == 0.8
