"""The radio's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the capacitor
from 449 to 49 pF over the medium wave's 531 to 1602 kHz; at 972 kHz and a quality of
100 a swing 9.7 kHz wide that takes 32 swings, 33 millionths of a second, to
die, the station 207 kHz off left at 2 %, the neighbour 9 kHz on at 48 % and the
station's own 4.5 kHz at 73 %; at 300 the neighbour at 18 % and the treble at
34 %; at 30 the neighbour at 88 % and the treble at 96 %; the treble never more
than about twice the neighbour; the closed form against the circuit's equation
stepped in time; the first-order tone against the exact envelope; the refusals;
and the checks' figures held to their words.
"""

from __future__ import annotations

import cmath
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import radio_figures
from staunlabor.domain.experiments import tuned_circuit as engine

pytestmark = pytest.mark.unit

NEAR, NEXT, FAR = 2, 3, 1


def at(dial_khz: float, quality: float = 100.0) -> engine.RadioFigures:
    return radio_figures(engine.Setup(dial_khz, quality))


def percent(share: float) -> str:
    return f"{100 * share:.0f}"


def test_the_capacitor_goes_from_449_to_49_pf_over_the_medium_wave():
    assert engine.COIL_UH == 200.0
    assert f"{at(531.0).capacitor_pf:.0f}" == "449" and f"{at(1602.0).capacitor_pf:.0f}" == "49"
    assert f"{at(972.0).capacitor_pf:.0f}" == "134"
    # The whole dial fits the variable capacitor pictured in Wikipedia, 29 to 520 pF.
    assert 29 < at(1620.0).capacitor_pf < at(520.0).capacitor_pf < 520
    # Four times the capacitance halves the beat.
    assert at(800.0).capacitor_pf == pytest.approx(4 * at(1600.0).capacitor_pf, rel=1e-12)


def test_the_stations_stand_on_the_grid_of_120_channels_two_of_them_side_by_side():
    assert (1602 - 531) / 9 + 1 == 120
    for khz in engine.STATIONS_KHZ:
        assert (khz - 531) % 9 == 0
    assert engine.STATIONS_KHZ[NEXT] - engine.STATIONS_KHZ[NEAR] == 9 == 2 * engine.TREBLE_HZ / 1000
    assert engine.STATIONS_KHZ[NEAR] == 972 and engine.STATIONS_KHZ[NEXT] == 981
    assert engine.STATIONS_KHZ[NEAR] - engine.STATIONS_KHZ[FAR] == 207
    # Every note's overtone has room in the channel.
    assert len(engine.NOTES_HZ) == len(engine.STATIONS_KHZ) == 5
    assert engine.OVERTONE == 2**3 and max(engine.NOTES_HZ) * engine.OVERTONE < engine.TREBLE_HZ


def test_tuned_at_quality_100_the_far_stations_vanish_and_the_neighbour_stays():
    f = at(972.0)
    assert f.first == NEAR and f.second == NEXT and f.first_share == 1.0
    assert percent(f.shares[FAR]) == "2"
    assert max(f.shares[i] for i in (0, 1, 4)) < 0.021
    assert percent(f.second_share) == percent(f.beside) == "48"
    assert percent(f.treble_share) == "73"
    assert f"{f.bandwidth_khz:.1f}" == "9.7" and f"{f.resistance_kohm:.0f}" == "122"
    assert f"{f.ring_us:.0f}" == "33" and f"{f.ring_swings:.0f}" == "32"
    assert f.heard == "two"


def test_a_sharper_circuit_shuts_the_neighbour_out_and_takes_the_treble_with_it():
    sharp, dull = at(972.0, 300.0), at(972.0, 30.0)
    assert percent(sharp.beside) == "18" and percent(sharp.treble_share) == "34" and sharp.heard == "one"
    assert percent(dull.beside) == "88" and percent(dull.treble_share) == "96" and dull.heard == "two"
    assert f"{sharp.bandwidth_khz:.1f}" == "3.2" and f"{dull.bandwidth_khz:.0f}" == "32"
    # The neighbour is twice as far as the treble: at best it is pressed down to half of it.
    ratios = [at(972.0, q).treble_share / at(972.0, q).second_share for q in range(20, 501, 10)]
    assert ratios == sorted(ratios) and 1.9 < ratios[-1] < 2


def test_a_sharp_circuit_follows_no_faster_than_its_treble_changes():
    # Q = 300 dies to 1/e, 37 %, in 98 µs; a tone of 4.5 kHz goes from loud to quiet in 111 µs.
    assert f"{at(972.0, 300.0).ring_us:.0f}" == "98"
    assert f"{1e6 / engine.TREBLE_HZ / 2:.0f}" == "111"
    assert percent(1 / math.e) == "37" and percent(math.sqrt(0.5)) == "71"
    # Two neighbours in one real diode whistle at the distance of their carriers: 9 kHz.
    assert engine.STATIONS_KHZ[NEXT] - engine.STATIONS_KHZ[NEAR] == 9


def test_between_the_stations_none_is_heard_and_between_the_neighbours_both():
    start = radio_figures(engine.Setup())
    assert engine.Setup() == engine.Setup(870.0, 100.0)
    assert start.heard == "none" and start.first_share < 0.05
    middle = at(976.5)
    assert middle.heard == "two" and middle.beside > 0.99
    assert [at(khz).heard for khz in (549.0, 765.0, 1413.0)] == ["one"] * 3
    assert engine.FAINT == 0.2 and engine.DISTURBS == 0.25


def test_at_the_edges_the_power_is_half_and_the_edges_are_f0_over_q_apart():
    for dial, quality in ((520.0, 20.0), (972.0, 100.0), (1620.0, 500.0)):
        s = engine.Setup(dial, quality)
        f = radio_figures(s)
        for edge in (f.low_khz, f.high_khz):
            assert abs(engine.response(s, edge)) ** 2 == pytest.approx(0.5, rel=1e-9)
        assert f.bandwidth_khz == pytest.approx(dial / quality, rel=1e-9)


def test_the_closed_form_is_the_circuit_s_equation_stepped_until_it_has_settled():
    """``u″ + (ω₀/Q)·u′ + ω₀²·u = (ω₀/Q)·ω·cos ωt`` by Runge–Kutta from rest, in units of ω₀ = 1: a push of ``sin ωt``
    beside the coil. After 20 decay times the swing's height over a round is the response, and it built up
    in ``Q/π`` swings to all but ``1/e``."""
    s = engine.Setup(1000.0, 20.0)
    for khz in (1000.0, 1040.0, 900.0):
        w, damp = khz / 1000, 1 / s.quality

        def rate(t: float, u: float, v: float, w: float = w, damp: float = damp) -> tuple[float, float]:
            return v, damp * w * math.cos(w * t) - damp * v - u

        steps = 200
        h = 2 * math.pi / w / steps
        t, u, v = 0.0, 0.0, 0.0
        highs: list[float] = []
        for _ in range(130):
            high = 0.0
            for _ in range(steps):
                a1, b1 = rate(t, u, v)
                a2, b2 = rate(t + h / 2, u + h / 2 * a1, v + h / 2 * b1)
                a3, b3 = rate(t + h / 2, u + h / 2 * a2, v + h / 2 * b2)
                a4, b4 = rate(t + h, u + h * a3, v + h * b3)
                u += h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
                v += h / 6 * (b1 + 2 * b2 + 2 * b3 + b4)
                t += h
                high = max(high, abs(u))
            highs.append(high)
        assert highs[-1] == pytest.approx(abs(engine.response(s, khz)), rel=1e-3)
        if khz == 1000.0:
            # Q/π = 6.4 swings: 1 − 1/e of the height is reached between the sixth and the seventh.
            assert highs[5] < 1 - 1 / math.e < highs[7]


def test_the_tones_are_the_envelope_s_to_the_first_order_and_the_carrier_alone_keeps_its_height():
    s = engine.Setup(972.0, 100.0)
    f = radio_figures(s)
    count = 2000
    span = 1000 / 110  # ms: three rounds of the station's 330 Hz
    rounds = 3
    heard = [engine.envelope(s, NEAR, k * span / count) for k in range(count)]
    for index, times in enumerate((1, engine.OVERTONE)):
        for which, share in ((0, 1.0), (1, f.tones[NEAR][index])):
            part = sum(h[which] * cmath.rect(1, -2 * math.pi * rounds * times * k / count) for k, h in enumerate(heard))
            assert 2 * abs(part) / count / engine.DEPTH == pytest.approx(share, rel=2e-2)
    # Without a circuit's losses of treble the envelope never touches naught.
    assert min(h[0] for h in heard) > 0 and 2 * engine.DEPTH < 1


def test_no_tone_is_ever_louder_than_it_was_sent():
    for quality in (20.0, 100.0, 500.0):
        for dial in range(520, 1621, 7):
            f = at(float(dial), quality)
            assert all(0 < tone <= 1 for pair in f.tones for tone in pair)
            assert 0 < f.treble_share <= 1 and f.first_share >= f.second_share


def test_the_engine_refuses_what_the_page_cannot_set():
    for dial in (519.9, 1620.1, math.nan):
        with pytest.raises(ValueError, match="520 to 1620 kHz"):
            engine.Setup(dial_khz=dial)
    for quality in (19.0, 501.0, math.inf):
        with pytest.raises(ValueError, match="20 to 500"):
            engine.Setup(quality=quality)


def test_the_six_checks_hold():
    found = results("radio")
    assert [r.key for r in found] == ["capacitor", "bandwidth", "losses", "dying", "neighbour", "treble"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r.expected for r in results("radio")}
    assert f"{found['capacitor']:.1f}" == "449.2"
    assert found["bandwidth"] == 9.0
    assert f"{found['losses']:.1f}" == "122.1"
    assert f"{found['dying']:.1f}" == "32.7"
    assert f"{found['neighbour']:.1f}" == "47.7"
    assert f"{found['treble']:.1f}" == "33.9"
    # The steps' own numbers: a coil's and a capacitor's conductance at 981 kHz, in µS, and the losses'.
    omega = 2 * math.pi * 981e3
    coil, capacitor = 1e6 / (omega * 200e-6), 1e6 * omega * at(972.0).capacitor_pf * 1e-12
    assert f"{coil:.1f}" == "811.2" and f"{capacitor:.1f}" == "826.3"
    assert f"{1e3 / at(972.0).resistance_kohm:.2f}" == "8.19"
    assert f"{capacitor - coil:.1f}" == "15.1"
    # And for the treble: each side alone.
    sharp = engine.Setup(972.0, 300.0)
    assert percent(abs(engine.response(sharp, 976.5))) == percent(abs(engine.response(sharp, 967.5))) == "34"
