"""The siren's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the tone as
holes times turns, the E 57's 420 Hz and the page's 264 Hz; the chord's four
tones at 5, 11 and 22 turns a second, its just third and fifth in cents and
the piano's; the names of 264 and 330 Hz; the lines of the page's puffs, the
fifth one missing; the rectangle and the triangle at the ends of the puff's
shapes, both against a Fourier sum of the open share; Seebeck's ring, its
lower tone's line at 5 %, 10 % and a sixth, the odd lines above it; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import siren, siren_open_share

pytestmark = pytest.mark.unit

DISC = siren.Disc()
PAGE_TURNS = siren.TURNS_PER_S


def _fourier_lines(disc: siren.Disc, holes: int, count: int, points: int = 20_000) -> list[float]:
    """The open share's Fourier amplitudes over one pattern, by a midpoint
    sum: the engine's open share, independent of its closed form."""
    ring = next(r for r in disc.rings if r.holes == holes)
    period = 1.0 if ring.shift == 0 else 2.0
    xs = [period * (j + 0.5) / points for j in range(points)]
    shares = [siren_open_share(disc, holes, x) for x in xs]
    out = []
    for m in range(1, count + 1):
        w = 2 * math.pi * m / period
        re = sum(g * math.cos(w * x) for g, x in zip(shares, xs, strict=True))
        im = sum(g * math.sin(w * x) for g, x in zip(shares, xs, strict=True))
        out.append(2 * math.hypot(re, im) / points)
    return out


def _amplitudes(disc: siren.Disc, holes: int, count: int = siren.HARMONICS) -> list[float]:
    return [line.amplitude for line in siren.lines(disc, holes, PAGE_TURNS, count)]


def test_the_page_s_disc_has_seebeck_s_ring_of_18_inside_the_chord_s_24_30_36_and_48():
    assert [(r.holes, r.shift) for r in DISC.rings] == [(18, 0.1), (24, 0.0), (30, 0.0), (36, 0.0), (48, 0.0)]
    assert (DISC.hole, DISC.nozzle) == (0.2, 0.1)
    assert PAGE_TURNS == 11.0
    # 11 turns a second, 660 a minute, within Seebeck's 6 to 12 (360 to 720).
    assert siren.figures(DISC, 24, PAGE_TURNS).rpm == 660
    assert 6 <= PAGE_TURNS <= 12


def test_a_ring_puffs_holes_times_turns_a_second_264_hz_on_the_page():
    assert siren.tone_hz(24, 11.0) == 264.0
    assert siren.figures(DISC, 24, PAGE_TURNS).tone_hz == 264.0
    for holes in (1, 9, 24, 48, 120):
        for turns in (0.5, 7.25, 40.0):
            assert siren.tone_hz(holes, turns) == pytest.approx(holes * turns, rel=1e-15)


def test_the_e57_with_9_ports_at_2800_a_minute_sounds_420_hz_as_the_ring_of_36_at_700():
    assert siren.tone_hz(9, 2800 / 60) == pytest.approx(420.0, rel=1e-15)
    assert siren.tone_hz(36, 700 / 60) == pytest.approx(420.0, rel=1e-15)


def test_the_chord_is_264_330_396_528_hz_at_11_turns_4_5_6_8_at_every_speed():
    at_page = siren.chord(DISC, PAGE_TURNS)
    assert at_page.holes == (24, 30, 36, 48)
    assert at_page.tones_hz == (264.0, 330.0, 396.0, 528.0)
    assert siren.chord(DISC, 5.0).tones_hz == (120.0, 150.0, 180.0, 240.0)
    assert siren.chord(DISC, 22.0).tones_hz == (528.0, 660.0, 792.0, 1056.0)
    for turns in (1.0, 5.0, 11.0, 17.3, 22.0, 40.0):
        assert siren.chord(DISC, turns).ratios == pytest.approx((1.0, 1.25, 1.5, 2.0), rel=1e-15)


def test_the_just_third_is_386_3_cents_the_fifth_702_0_the_piano_s_400_and_700():
    played = siren.chord(DISC, PAGE_TURNS)
    assert f"{played.cents[1]:.1f}" == "386.3"
    assert f"{played.cents[2]:.1f}" == "702.0"
    assert played.cents[3] == pytest.approx(1200.0, rel=1e-15)
    assert siren.cents(1.0, 2 ** (4 / 12)) == pytest.approx(400.0, rel=1e-12)
    assert siren.cents(1.0, 2 ** (7 / 12)) == pytest.approx(700.0, rel=1e-12)
    # The equal-tempered third 13.7 cents wider than the just one.
    assert f"{400 - played.cents[1]:.1f}" == "13.7"


def test_264_hz_is_c4_15_6_cents_up_330_hz_e4_2_0_cents_up():
    c4, e4 = siren.note(264.0), siren.note(330.0)
    assert (c4.key, c4.octave, f"{c4.cents:.1f}") == (0, 4, "15.6")
    assert (e4.key, e4.octave, f"{e4.cents:.1f}") == (4, 4, "2.0")
    g4, c5 = siren.note(396.0), siren.note(528.0)
    assert (g4.key, g4.octave) == (7, 4) and (c5.key, c5.octave) == (0, 5)
    assert siren.note(440.0) == siren.Note(key=9, octave=4, cents=0.0)
    assert siren.note(16.351597831287414).octave == 0
    # Seebeck's ring at the page's speed: G3 and, an octave lower, G2.
    assert (siren.note(198.0).key, siren.note(198.0).octave) == (7, 3)
    assert (siren.note(99.0).key, siren.note(99.0).octave) == (7, 2)


def test_the_page_s_puffs_lines_are_0_37_0_28_0_17_0_07_and_the_fifth_is_missing():
    a = _amplitudes(DISC, 24)
    assert [f"{x:.2f}" for x in a[:4]] == ["0.37", "0.28", "0.17", "0.07"]
    assert a[4] == pytest.approx(0.0, abs=1e-16)
    # Five holes' widths fit a spacing: the tenth is missing too.
    assert a[9] == pytest.approx(0.0, abs=1e-16)
    # Every evenly spaced ring has the same lines, at its own tone's multiples.
    for holes in (30, 36, 48):
        assert _amplitudes(DISC, holes) == pytest.approx(a, rel=1e-15)
        assert [line.hz for line in siren.lines(DISC, holes, PAGE_TURNS)] == pytest.approx(
            [k * holes * PAGE_TURNS for k in range(1, 13)], rel=1e-15
        )


def test_the_lines_are_the_fourier_series_of_the_open_share_hole_and_nozzle_as_slits():
    for disc in (DISC, siren.Disc(hole=0.35, nozzle=0.5), siren.Disc(hole=0.05, nozzle=0.0)):
        assert _amplitudes(disc, 24, 8) == pytest.approx(_fourier_lines(disc, 24, 8), abs=2e-6)
    assert siren.puff(DISC, 0) == pytest.approx(0.2)


def test_a_nozzle_narrower_than_anything_gives_the_rectangular_pulse_wave():
    narrow = siren.Disc(hole=0.2, nozzle=0.0)
    for k, amplitude in enumerate(_amplitudes(narrow, 24), start=1):
        assert amplitude == pytest.approx(2 / math.pi * abs(math.sin(math.pi * k * 0.2)) / k, rel=1e-12, abs=1e-16)
    assert f"{_amplitudes(narrow, 24)[2]:.4f}" == "0.2018"
    # Open a fifth of the time.
    assert [siren_open_share(narrow, 24, x) for x in (0.0, 0.09, 0.11, 0.5, 0.95)] == [1, 1, 0, 0, 1]


def test_hole_and_nozzle_each_half_the_spacing_give_a_triangle_with_odd_lines_falling_as_one_over_k_squared():
    halves = siren.Disc(hole=0.5, nozzle=0.5)
    a = _amplitudes(halves, 24)
    for k in range(1, 13):
        if k % 2:
            assert a[k - 1] / a[0] == pytest.approx(1 / k**2, rel=1e-12)
        else:
            assert a[k - 1] == pytest.approx(0.0, abs=1e-16)
    # The open share a triangle without pause: full at a hole, shut between.
    assert [siren_open_share(halves, 24, x) for x in (0.0, 0.25, 0.5, 0.75)] == pytest.approx([1, 0.5, 0, 0.5])


def test_seebeck_s_ring_repeats_every_two_holes_99_hz_beside_198_hz():
    seebeck = siren.figures(DISC, 18, PAGE_TURNS)
    assert (seebeck.tone_hz, seebeck.repeat_hz) == (198.0, 99.0)
    lines = siren.lines(DISC, 18, PAGE_TURNS)
    assert len(lines) == 24 and [line.hz for line in lines[:4]] == [99.0, 198.0, 297.0, 396.0]
    assert _amplitudes(DISC, 18, 12) == pytest.approx(_fourier_lines(DISC, 18, 24), abs=2e-6)


def test_the_lower_tone_s_line_is_17_5_percent_of_the_higher_s_8_5_at_5_percent_31_8_at_a_sixth():
    def lower(shift: float) -> float:
        disc = siren.Disc(rings=(siren.Ring(18, shift), siren.Ring(24)))
        share = siren.figures(disc, 18, PAGE_TURNS).lower_share
        assert share is not None
        return share

    assert f"{100 * siren.figures(DISC, 18, PAGE_TURNS).lower_share:.1f}" == "17.5"  # type: ignore[operator]
    assert f"{100 * lower(0.05):.1f}" == "8.5"
    assert f"{100 * lower(1 / 6):.1f}" == "31.8"
    # Far weaker than the higher's on all three of Seebeck's rings, and the
    # wider the gaps differ, the stronger.
    assert lower(0.05) < lower(0.1) < lower(1 / 6) < 0.35
    assert siren.figures(DISC, 24, PAGE_TURNS).lower_share is None


def test_the_odd_line_at_297_hz_is_more_than_twice_the_one_at_99_hz():
    lines = siren.lines(DISC, 18, PAGE_TURNS)
    assert lines[2].hz == 297.0 and lines[0].hz == 99.0
    assert lines[2].amplitude > 2 * lines[0].amplitude


def test_with_equal_gaps_the_lower_lines_vanish_and_the_ring_is_an_even_one():
    for m, line in enumerate(siren.lines(siren.Disc(rings=(siren.Ring(18, 1e-12),)), 18, PAGE_TURNS), start=1):
        if m % 2:
            assert line.amplitude < 1e-11
    even = siren.Disc(rings=(siren.Ring(18),))
    assert _amplitudes(even, 18, 6) == pytest.approx(
        [line.amplitude for line in siren.lines(siren.Disc(rings=(siren.Ring(18, 1e-12),)), 18, PAGE_TURNS)][1::2][:6],
        abs=1e-11,
    )


def test_the_engine_refuses_what_no_disc_can_be():
    for bad in ({"holes": 1}, {"holes": 121}, {"holes": 24.0}, {"holes": True}, {"holes": 19, "shift": 0.1}):
        with pytest.raises(ValueError, match="holes"):
            siren.Ring(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="shorter by"):
        siren.Ring(18, 0.3)
    with pytest.raises(ValueError, match="own number"):
        siren.Disc(rings=(siren.Ring(24), siren.Ring(24)))
    with pytest.raises(ValueError, match="at least one ring"):
        siren.Disc(rings=())
    with pytest.raises(ValueError, match="hole is"):
        siren.Disc(hole=0.6)
    with pytest.raises(ValueError, match="nozzle"):
        siren.Disc(nozzle=-0.1)
    with pytest.raises(ValueError, match="no ring of 25"):
        siren.lines(DISC, 25, PAGE_TURNS)
    with pytest.raises(ValueError, match="0 to 40"):
        siren.repeat_hz(DISC.rings[1], 41.0)
    with pytest.raises(ValueError, match="whole number of holes"):
        siren.tone_hz(0, 11.0)
    with pytest.raises(ValueError, match="turning"):
        siren.figures(DISC, 24, 0.0)
    with pytest.raises(ValueError, match="above nothing"):
        siren.note(0.0)
    with pytest.raises(ValueError, match="whole harmonics"):
        siren.lines(DISC, 24, PAGE_TURNS, 0)
    with pytest.raises(ValueError, match="stands somewhere"):
        siren_open_share(DISC, 24, math.inf)
    with pytest.raises(ValueError, match="evenly spaced"):
        siren.chord(siren.Disc(rings=(siren.Ring(18, 0.1),)), PAGE_TURNS)


def test_the_six_checks_hold():
    found = results("siren")
    assert [r.key for r in found] == ["ports", "tone", "chord", "pulse", "triangle", "seebeck"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False] * 5 + [True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("siren")}
    assert found["ports"].expected == pytest.approx(420.0, rel=1e-15)
    assert found["ports"].setting["turns_per_s"] * 60 == pytest.approx(700.0)
    assert found["tone"].measured == 264.0
    assert found["chord"].measured == 1.25
    # 660 Hz against 528 Hz at 22 turns.
    assert siren.chord(DISC, found["chord"].setting["turns_per_s"]).tones_hz[:2] == (528.0, 660.0)  # type: ignore[arg-type]
    assert f"{found['pulse'].measured:.4f}" == "0.2018"
    assert found["triangle"].expected == pytest.approx(1 / 9)
    assert f"{100 * found['seebeck'].measured:.1f}" == "17.5"
    assert found["seebeck"].setting == {
        "holes": 18.0,
        "turns_per_s": 11.0,
        "hole": 0.2,
        "nozzle": 0.1,
        "nozzles": "one",
        "shift": 0.1,
    }
