"""The endless scale's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the tuning
and the envelope, C2 to C8 round C5; the C and the A key's partials and their
weights; a step a semitone, twelve the first spectrum again; the intensities'
sum of 3; the spectrum's centre and how far it strays at two, six and ten
octaves; the ear's shorter way round; the keys reached the shorter way. The
checks' figures are held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import shepard

pytestmark = pytest.mark.unit

ENVELOPE = shepard.Envelope()
C, F_SHARP, A, B = 0, 6, 9, 11


def _hz(step: float, envelope: shepard.Envelope = ENVELOPE) -> list[float]:
    return [p.hz for p in shepard.partials(envelope, step)]


def _weights(step: float, envelope: shepard.Envelope = ENVELOPE) -> list[float]:
    return [p.weight for p in shepard.partials(envelope, step)]


def _scanned_wobble_cents(envelope: shepard.Envelope, per_step: int = 200) -> float:
    """The farthest the centre strays from the peak, read every
    ``1/per_step`` of a semitone over a whole round."""
    return max(
        abs(1200 * math.log2(shepard.centre_hz(envelope, j / per_step) / envelope.peak_hz))
        for j in range(12 * per_step)
    )


def test_the_notes_are_tuned_to_a4_at_440_hz_c0_at_16_35_hz():
    assert shepard.A4_HZ == 440.0
    assert round(shepard.C0_HZ, 2) == 16.35
    assert pytest.approx(440.0, rel=1e-14) == shepard.C0_HZ * 2 ** (4 + 9 / 12)
    assert (shepard.SEMITONES, shepard.HALF_ROUND) == (12, 6)


def test_the_page_s_envelope_peaks_at_c5_523_hz_and_spans_six_octaves_from_c2_65_hz_to_c8_4186_hz():
    assert ENVELOPE.peak_hz == shepard.PEAK_HZ == shepard.C0_HZ * 32
    assert round(ENVELOPE.peak_hz, 2) == 523.25
    assert ENVELOPE.octaves == 6
    assert shepard.bottom_hz(ENVELOPE) == shepard.C0_HZ * 4
    assert round(shepard.bottom_hz(ENVELOPE)) == 65
    assert round(shepard.top_hz(ENVELOPE)) == 4186
    # Shepard's own had ten partials: the widest the page allows.
    assert (shepard.FEWEST_OCTAVES, shepard.MOST_OCTAVES) == (2, 10)
    assert (shepard.LOWEST_PEAK_HZ, shepard.HIGHEST_PEAK_HZ) == (250.0, 1000.0)


def test_the_c_key_plays_six_cs_from_65_to_2093_hz_weighted_0_a_quarter_three_quarters_1_three_quarters_a_quarter():
    assert [round(f, 2) for f in _hz(C)] == [65.41, 130.81, 261.63, 523.25, 1046.5, 2093.0]
    assert _weights(C) == pytest.approx([0, 0.25, 0.75, 1, 0.75, 0.25], abs=1e-15)


def test_the_a_key_plays_six_as_from_110_to_3520_hz_loudest_a4_at_440():
    assert _hz(A) == pytest.approx([110, 220, 440, 880, 1760, 3520], rel=1e-14)
    assert shepard.figures(ENVELOPE, A).loudest_hz == pytest.approx(440.0, rel=1e-14)
    tone = shepard.partials(ENVELOPE, A)
    assert all(hi.hz / lo.hz == pytest.approx(2, rel=1e-14) for lo, hi in itertools.pairwise(tone))


def test_the_envelope_is_a_raised_cosine_of_the_distance_from_its_peak_nothing_beyond_its_edges():
    peak = ENVELOPE.peak_hz
    assert shepard.weight(ENVELOPE, peak) == pytest.approx(1, abs=1e-15)
    for octaves_off in (-2.5, -1, -0.3, 0.7, 2):
        expected = 0.5 * (1 + math.cos(math.pi * octaves_off / 3))
        assert shepard.weight(ENVELOPE, peak * 2**octaves_off) == pytest.approx(expected, abs=1e-14)
    assert shepard.weight(ENVELOPE, peak * 2**-3.01) == 0.0
    assert shepard.weight(ENVELOPE, peak * 2**3.01) == 0.0
    assert shepard.weight(ENVELOPE, shepard.bottom_hz(ENVELOPE)) == 0.0
    # The bars stand on the curve.
    for step in (0, 2.5, 7, 10.9):
        for p in shepard.partials(ENVELOPE, step):
            assert p.weight == pytest.approx(shepard.weight(ENVELOPE, p.hz), abs=1e-12)


def test_a_step_up_raises_every_partial_a_semitone_1_0595_times():
    assert round(2 ** (1 / 12), 4) == 1.0595
    before, after = _hz(C), _hz(1)
    assert [b / a for a, b in zip(before, after, strict=True)] == pytest.approx([2 ** (1 / 12)] * 6, rel=1e-14)


def test_after_twelve_steps_the_spectrum_is_exactly_the_first_again_and_after_any_twelve():
    assert shepard.partials(ENVELOPE, 12) == shepard.partials(ENVELOPE, 0)
    assert shepard.partials(ENVELOPE, -12) == shepard.partials(ENVELOPE, 0)
    for step in (1, 2.4, 6, 9, 11.7):
        for a, b in zip(shepard.partials(ENVELOPE, step), shepard.partials(ENVELOPE, step + 24), strict=True):
            assert b.hz == pytest.approx(a.hz, rel=1e-13)
            assert b.weight == pytest.approx(a.weight, abs=1e-12)


def test_going_up_the_top_partial_fades_and_a_new_one_grows_from_the_bottom():
    tops = [shepard.partials(ENVELOPE, s)[-1].weight for s in range(12)]
    assert all(b < a for a, b in itertools.pairwise(tops))
    bottoms = [shepard.partials(ENVELOPE, s)[0].weight for s in range(12)]
    assert all(b > a for a, b in itertools.pairwise(bottoms))
    # At B the top one is all but gone, and one step on it has left: C's
    # bottom partial is silent.
    assert shepard.partials(ENVELOPE, B)[-1].weight < 0.002
    assert shepard.partials(ENVELOPE, C)[0].weight == 0.0


def test_the_intensities_add_up_to_3_half_the_partials_at_every_step_and_between():
    for step in [k / 7 for k in range(-30, 90)]:
        assert shepard.loudness(ENVELOPE, step) == pytest.approx(3, abs=1e-12)
    for octaves in range(shepard.FEWEST_OCTAVES, shepard.MOST_OCTAVES + 1):
        envelope = shepard.Envelope(octaves=octaves, peak_hz=700.0)
        assert len(shepard.partials(envelope, 3.3)) == octaves
        assert shepard.loudness(envelope, 3.3) == pytest.approx(octaves / 2, abs=1e-12)


def test_the_centre_never_strays_more_than_10_8_cents_from_c5_at_six_octaves_126_at_two_3_8_at_ten():
    assert round(shepard.wobble_cents(ENVELOPE), 1) == 10.8
    assert round(shepard.wobble_cents(shepard.Envelope(octaves=2))) == 126
    assert round(shepard.wobble_cents(shepard.Envelope(octaves=10)), 1) == 3.8
    for octaves in (2, 3, 6, 10):
        envelope = shepard.Envelope(octaves=octaves)
        assert _scanned_wobble_cents(envelope) == pytest.approx(shepard.wobble_cents(envelope), rel=1e-4)
    # Every partial climbs an octave in a round, 1200 cents.
    assert 1200 * math.log2(_hz(12 - 1e-9)[2] / _hz(0)[2]) == pytest.approx(1200, abs=1e-6)


def test_at_c_and_f_sharp_the_centre_stands_on_the_peak_itself():
    assert shepard.centre_hz(ENVELOPE, C) == pytest.approx(ENVELOPE.peak_hz, rel=1e-14)
    assert shepard.centre_hz(ENVELOPE, F_SHARP) == pytest.approx(ENVELOPE.peak_hz, rel=1e-14)
    # F♯'s two middle partials, half an octave either side of C5, equally strong.
    middle = shepard.partials(ENVELOPE, F_SHARP)[2:4]
    assert middle[0].weight == pytest.approx(middle[1].weight, abs=1e-15)
    assert middle[0].weight == pytest.approx((2 + math.sqrt(3)) / 4, abs=1e-15)


def test_moving_the_peak_moves_the_centre_and_keeps_the_note():
    high = shepard.Envelope(peak_hz=900.0)
    for step in (0, 4, 9):
        assert shepard.note(step) == step
        assert shepard.centre_hz(high, step) > shepard.centre_hz(ENVELOPE, step)
        # The same note: every partial an octave multiple of the C-based note.
        for p in shepard.partials(high, step):
            octaves = math.log2(p.hz / shepard.C0_HZ) - step / 12
            assert octaves == pytest.approx(round(octaves), abs=1e-12)


def test_the_figures_are_the_page_s():
    f = shepard.figures(ENVELOPE, A)
    assert f.note == A
    assert (f.bottom_hz, f.top_hz) == (shepard.bottom_hz(ENVELOPE), shepard.top_hz(ENVELOPE))
    assert f.centre_hz == shepard.centre_hz(ENVELOPE, A)
    assert f.centre_cents == pytest.approx(1200 * math.log2(f.centre_hz / ENVELOPE.peak_hz), rel=1e-14)
    assert -10.9 < f.centre_cents < 0
    assert f.loudness == pytest.approx(3)
    assert f.wobble_cents == shepard.wobble_cents(ENVELOPE)


def test_the_ear_takes_the_shorter_way_round_up_for_one_to_five_down_for_seven_to_eleven():
    assert [shepard.direction(C, k) for k in range(12)] == [
        "same",
        *["up"] * 5,
        "either",
        *["down"] * 5,
    ]
    # From B to C is a step up, and from C to B one down: no key is the top.
    assert shepard.direction(B, C) == "up"
    assert shepard.direction(C, B) == "down"
    assert shepard.direction(25, 26) == "up"


def test_a_key_is_reached_the_shorter_way_up_at_half_a_round():
    assert shepard.nearest_step(0, 2) == 2
    assert shepard.nearest_step(0, 9) == -3
    assert shepard.nearest_step(0, 6) == 6
    assert shepard.nearest_step(11, 0) == 12
    assert shepard.nearest_step(25.4, 1) == 25
    assert shepard.nearest_step(-13, 11) == -13
    assert shepard.nearest_step(2.5, 4) == 4
    for here in (-14, -3, 0, 7, 30):
        for key in range(12):
            to = shepard.nearest_step(here, key)
            assert shepard.note(to) == key
            assert -5 <= to - here <= 6


def test_the_note_is_the_nearest_key_while_gliding():
    assert [shepard.note(s) for s in (0, 0.49, 0.5, 11.6, 12, -0.6, -12.2)] == [0, 0, 1, 0, 0, 11, 0]


def test_the_engine_refuses_what_is_no_shepard_tone():
    for bad in (
        {"peak_hz": 249.0},
        {"peak_hz": 1001.0},
        {"octaves": 1},
        {"octaves": 11},
        {"octaves": 6.0},
        {"octaves": True},
    ):
        with pytest.raises(ValueError, match="envelope"):
            shepard.Envelope(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="above nothing"):
        shepard.weight(ENVELOPE, 0.0)
    with pytest.raises(ValueError, match="semitones"):
        shepard.partials(ENVELOPE, math.nan)
    with pytest.raises(ValueError, match="semitones"):
        shepard.note(math.inf)
    with pytest.raises(ValueError, match="whole steps"):
        shepard.direction(0, 1.5)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="one of the 12 notes"):
        shepard.nearest_step(0, 12)


def test_the_six_checks_hold():
    found = results("shepard")
    assert [r.key for r in found] == ["octaves", "semitone", "cycle", "weights", "middle", "half_octave"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False] * 5 + [True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("shepard")}
    assert found["octaves"].measured == pytest.approx(2, rel=1e-14)
    assert f"{found['semitone'].measured:.4f}" == "1.0595"
    assert found["cycle"].measured == 0.0
    assert found["weights"].expected == pytest.approx(0.75, abs=1e-15)
    assert found["middle"].measured == pytest.approx(1, rel=1e-14)
    # Wikipedia's example: two partials, F♯4 and F♯5, each at half the peak.
    two = shepard.Envelope(octaves=2)
    assert _weights(F_SHARP, two) == pytest.approx([0.5, 0.5], abs=1e-15)
    assert [round(f) for f in _hz(F_SHARP, two)] == [370, 740]
    # And its first tone: C4 inaudible, C5 at the peak.
    assert _weights(C, two) == pytest.approx([0, 1], abs=1e-15)
    assert found["half_octave"].measured == pytest.approx(1, rel=1e-14)
    assert found["middle"].setting == {"step": 6.0, "octaves": 2.0, "peak_hz": shepard.PEAK_HZ}
