"""Why the clarinet sounds so low: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: 292 and 146 Hz at 60 cm, an octave apart; the real instruments'
262 and 147 Hz, ten semitones; two laps in the flute and the cone, four in the clarinet; the tones the clarinet lacks;
36 % of the shutting pressure for the first tone, a third without losses, 100 % for silence; the reed shut almost half
of the time; the partials at 37 and at 60 %; the 94 % a wave keeps. The reed's time loop is held to the flow through the
slit, the cone's wave to its two ends, and the checks' figures to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import clarinet_figures
from staunlabor.domain.experiments import reed_clarinet as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()


def test_the_same_length_sounds_an_octave_lower_shut_at_one_end():
    assert (PAGE.length_m, PAGE.blow, PAGE.opening) == (0.6, 0.6, 0.4)
    assert engine.COMPARED_M == 0.6 and engine.SOUND_M_S == 350.0
    f = clarinet_figures(PAGE)
    assert (f"{f.flute_hz:.0f}", f"{f.tone_hz:.0f}", f"{f.tone_hz:.1f}") == ("292", "146", "145.8")
    assert f.below_semitones == pytest.approx(12, abs=1e-12)
    # Overblown: an octave in the flute, an octave and a fifth (19 semitones, 3 : 1) in the clarinet.
    assert f.flute_next_hz / f.flute_hz == pytest.approx(2)
    assert f.next_hz / f.tone_hz == pytest.approx(3) and round(12 * math.log2(3)) == 19


def test_real_instruments_are_ten_semitones_apart():
    # C4 and D3 of the equal-tempered scale, A4 at 440 Hz: 9 and 19 semitones below it.
    c4, d3 = 440 * 2 ** (-9 / 12), 440 * 2 ** (-19 / 12)
    assert (f"{c4:.0f}", f"{d3:.0f}") == ("262", "147")
    assert 12 * math.log2(c4 / d3) == pytest.approx(10)


def test_half_the_clarinet_sounds_as_high_as_the_whole_flute():
    f = clarinet_figures(replace(PAGE, length_m=0.3))
    assert f.tone_hz == pytest.approx(f.flute_hz) and f.below_semitones == pytest.approx(0, abs=1e-12)
    assert clarinet_figures(replace(PAGE, length_m=0.2)).below_semitones < 0


def test_the_clarinet_lacks_exactly_the_flute_s_tones():
    lowest = engine.closed_hz(0.6, 1)
    held = {round(engine.closed_hz(0.6, n) / lowest) for n in range(1, 6)}
    flute = {round(engine.open_hz(0.6, n) / lowest) for n in range(1, 6)}
    assert held == {1, 3, 5, 7, 9} and flute == {2, 4, 6, 8, 10}


def test_a_puff_comes_home_after_two_laps_in_the_flute_and_the_cone_and_four_in_the_clarinet():
    for tube, laps in (("flute", 2), ("cone", 2), ("clarinet", 4)):
        first = next(n for n in range(1, 9) if engine.pulse(tube, n).at == 0 and engine.pulse(tube, n).sign == 1)
        assert first == laps and engine.pulse(tube, laps).cycles == 1 and engine.pulse(tube, laps - 0.01).cycles == 0
    # Two laps on, the clarinet's is back at the reed, but as thinned air.
    assert engine.pulse("clarinet", 2) == engine.Pulse(at=0, sign=-1, cycles=0)
    assert engine.pulse("clarinet", 1.25) == engine.Pulse(at=0.75, sign=-1, cycles=0)
    # A lap takes L/c: two in the flute and four in the clarinet are the tones' periods.
    assert 1 / engine.open_hz(0.6, 1) == pytest.approx(2 * 0.6 / 350)
    assert 1 / engine.closed_hz(0.6, 1) == pytest.approx(4 * 0.6 / 350)


def test_the_cone_s_wave_is_naught_at_the_open_end_and_swings_most_at_the_tip():
    for n in (1, 2, 3):
        k = 2 * math.pi * engine.open_hz(0.6, n) / engine.SOUND_M_S
        assert math.sin(k * 0.6) == pytest.approx(0, abs=1e-12)
        along = [abs(math.sin(k * r) / r) for r in (0.0001 + 0.6 * i / 100 for i in range(100))]
        assert max(along) == along[0] == pytest.approx(k, rel=1e-3)


def test_a_tone_grows_from_36_per_cent_of_the_shutting_pressure_and_none_from_100():
    assert f"{100 * engine.threshold(PAGE):.0f}" == "36"
    states = {blow: clarinet_figures(replace(PAGE, blow=blow)) for blow in (0.3, 0.355, 0.37, 0.6, 0.99, 1.0, 1.2)}
    assert [f.state for f in states.values()] == ["hiss", "hiss", "sounds", "sounds", "sounds", "shut", "shut"]
    # The time loop finds the same border, and the same silence.
    assert states[0.355].swing < 0.001 < 0.15 < states[0.37].swing
    assert states[0.3].partials == states[1.0].partials == []
    assert states[1.0].swing < 1e-9 and states[1.2].shut_share == 1.0


def test_without_losses_the_border_is_a_third_and_there_the_slit_lets_the_most_air_through(monkeypatch):
    flows = [engine.flow(i / 3000, 0.4) for i in range(3001)]
    assert flows.index(max(flows)) == 1000 and flows[-1] == 0
    assert engine.flow(-0.2, 0.4) < 0
    monkeypatch.setattr(engine, "WALL_LOSS", 0.0)
    assert engine.threshold(PAGE) == pytest.approx(1 / 3)


def test_blown_hard_the_reed_lies_shut_almost_half_of_the_time():
    assert f"{clarinet_figures(PAGE).shut_share:.2f}" == "0.49"
    assert clarinet_figures(replace(PAGE, blow=0.45)).shut_share == 0


def test_played_softly_it_has_weaker_high_partials_and_never_an_even_one():
    soft, loud = clarinet_figures(replace(PAGE, blow=0.37)), clarinet_figures(PAGE)
    assert [f"{100 * soft.partials[k]:.0f}" for k in (2, 4)] == ["20", "5"]
    assert [f"{100 * loud.partials[k]:.0f}" for k in (2, 4)] == ["33", "20"]
    for f in (soft, loud):
        assert len(f.partials) == 9 and f.partials[0] == 1
        assert all(f.partials[k] < 0.001 for k in (1, 3, 5, 7))


def test_a_wave_keeps_94_per_cent_on_its_way_there_and_back():
    assert f"{100 * math.exp(-2 * engine.wall_loss(0.6)):.0f}" == "94"
    assert (engine.STEPS, engine.PERIODS, engine.ROUNDING) == (60, 120, 0.25)


def test_the_wave_repeats_and_the_slit_gives_what_the_tube_takes():
    """The steady wave worked through once more: outgoing and incoming from the pressure and the flow alone."""
    f, n = clarinet_figures(PAGE), engine.STEPS
    wave = f.wave
    assert len(wave) == 2 * n
    out = [(p + engine.flow(PAGE.blow - p, PAGE.opening)) / 2 for p in wave]
    back = [(p - engine.flow(PAGE.blow - p, PAGE.opening)) / 2 for p in wave]
    kept = math.exp(-2 * engine.wall_loss(PAGE.length_m))
    for i in range(2 * n):
        came = -kept * (out[i - n - 1] / 4 + out[i - n] / 2 + out[(i - n + 1) % (2 * n)] / 4)
        assert back[i] == pytest.approx(came, abs=1e-6)


def test_the_engine_refuses_what_no_exhibit_can_be():
    for field, bad, words in (
        ("length_m", 0.1, r"0\.2 to 0\.7 m long"),
        ("blow", math.nan, r"0\.1 to 1\.2 times"),
        ("opening", 0.6, r"between 0\.1 and 0\.5"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **{field: bad})
    with pytest.raises(ValueError, match="the flute, the clarinet or the cone"):
        engine.pulse("oboe", 1)
    with pytest.raises(ValueError, match="no lap or more"):
        engine.pulse("flute", -1)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("clarinet")}
    assert list(found) == ["lowest", "half", "twelfth", "least", "swing", "third"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["swing", "third"]
    assert f"{found['lowest'].measured:.1f}" == "145.8" and f"{100 * found['lowest'].deviation:.0f}" == "4"
    assert f"{found['half'].measured:.1f}" == "291.7" and f"{found['twelfth'].measured:.0f}" == "525"
    assert f"{found['least'].expected:.0f}" == f"{found['least'].measured:.0f}" == "39"
    assert (f"{3.9811:.2f}", f"{10.1249:.2f}") == ("3.98", "10.12")
    assert found["swing"].expected == pytest.approx(1.2) and f"{found['swing'].measured:.3f}" == "1.186"
    assert f"{found['third'].measured:.1f}" == "33.0"
