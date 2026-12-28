"""The chain that will not pass some tones: the engine against the sources and the words of the page ``silentchain``.

Asserted here is every figure the page states: the cord as a spring of 20 N/m; the bands up to 2.60 Hz and from 4.50 to
5.20 Hz; a third from pair to pair in the middle of the gap, at 3.68 Hz, and less than two hundred-thousandths after ten;
92, under 0.1 and 76 % of the hand's swing at the last ball at 1.5, 3.5 and 5 Hz, and 93 and 89 % in the chain of equal
balls; what the hand gives, 6.9 mW and 0.08 mW; the heavy balls' ten times the hand's swing at the lower band's end; the
friction's 14 s; a hundredfold pull for tenfold frequencies; the sculpture's 1670 Hz beside 1715 Hz from half a wave of 10 cm; and the checks held to their words. The steady swing is
held to Newton's law, ball by ball, and to a chain of 300 balls stepped through time, not to the engine's own formulas.
"""

from __future__ import annotations

import cmath
import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import phonon_gap as engine
from staunlabor.domain.experiments.phonon_gap import Setup, figures, swings

pytestmark = pytest.mark.unit

PAGE = Setup()
GAP = Setup(beat_hz=3.5)
FAST = Setup(beat_hz=5.0)
K = engine.TENSION_N / engine.SPACING_M


def _stepped(masses_kg: tuple[float, float], beat_hz: float, *, balls: int, seconds: float) -> list[float]:
    """How far each ball swings for each 1 of the hand's, after ``seconds`` of shaking, by small steps through time."""
    omega, dt = 2 * math.pi * beat_hz, 0.004
    mass = [masses_kg[j % 2] for j in range(balls)]
    x, v = [0.0] * balls, [0.0] * balls
    widest = [0.0] * balls
    steps = round(seconds / dt)
    for n in range(steps):
        # The hand sets in gently, over the first 4 s, so that no other beat is stirred.
        t = n * dt
        x[0] = min(1.0, t / 4) * math.sin(omega * t)
        for j in range(1, balls - 1):
            pull = K * (x[j - 1] + x[j + 1] - 2 * x[j]) / mass[j]
            v[j] += dt * (pull - engine.FRICTION_PER_S * v[j])
        for j in range(1, balls - 1):
            x[j] += dt * v[j]
        if t > seconds - 3 / beat_hz:
            widest = [max(a, abs(b)) for a, b in zip(widest, x, strict=True)]
    return widest


def test_the_page_s_chain_has_two_bands_and_a_gap_between():
    assert (PAGE.light_g, PAGE.heavy_g, PAGE.beat_hz) == (50.0, 150.0, 1.5)
    assert pytest.approx(20.0) == K and engine.BALLS == 20 and engine.HAND_M == 0.01 and engine.SPACING_M == 0.1
    f = figures(PAGE)
    assert [f"{hz:.2f}" for hz in (f.low_end_hz, f.high_start_hz, f.top_hz)] == ["2.60", "4.50", "5.20"]
    # The equal balls weigh 100 g each; their one band has no gap below its end.
    assert f"{f.even_top_hz:.2f}" == "4.50"
    regions = [(1.5, "low"), (2.59, "low"), (2.6, "gap"), (4.5, "gap"), (4.51, "high"), (5.19, "high"), (5.2, "above")]
    for beat, region in regions:
        assert figures(replace(PAGE, beat_hz=beat)).region == region


def test_slow_and_fast_run_through_and_the_middle_does_not():
    assert [f"{100 * figures(s).arrives:.0f}" for s in (PAGE, FAST)] == ["92", "76"]
    assert figures(GAP).arrives < 0.001
    # The equal balls of the same weight let the gap's beat through.
    assert [f"{100 * figures(s).even_arrives:.0f}" for s in (PAGE, GAP)] == ["93", "89"]
    assert figures(FAST).even_arrives < 0.001


def test_each_ball_obeys_newton_s_law_at_its_neighbours_pull():
    for setup, even in itertools.product((PAGE, GAP, FAST, Setup(30, 300, 7.5), Setup(100, 100, 3.0)), (False, True)):
        chain = [complex(*parts) for parts in swings(setup, even)]
        assert len(chain) == engine.BALLS + 1 and chain[0] == 1
        mean = (setup.light_g + setup.heavy_g) / 2
        omega = 2 * math.pi * setup.beat_hz
        for j in range(1, engine.BALLS):
            kg = (mean if even else setup.heavy_g if j % 2 else setup.light_g) / 1000
            pull = K * (chain[j - 1] + chain[j + 1] - 2 * chain[j]) - engine.FRICTION_PER_S * kg * 1j * omega * chain[j]
            assert pull == pytest.approx(-kg * omega**2 * chain[j], abs=1e-9 * K), (setup, even, j)


def test_a_chain_stepped_through_time_settles_to_the_same_swings():
    # 300 balls: the wave is not back from the far end within the time looked at.
    for setup in (PAGE, GAP, Setup(beat_hz=4.8)):
        stepped = _stepped((0.05, 0.15), setup.beat_hz, balls=300, seconds=30)
        for ball, parts in enumerate(swings(setup, False)):
            assert stepped[ball] == pytest.approx(abs(complex(*parts)), abs=0.03), (setup, ball)
    # And the equal balls pass the beat that the mixed chain does not.
    equal = _stepped((0.1, 0.1), 3.5, balls=300, seconds=30)
    assert equal[20] == pytest.approx(figures(GAP).even_arrives, abs=0.03) and equal[20] > 0.8


def test_in_the_middle_of_the_gap_a_pair_keeps_a_third_and_ten_pairs_next_to_nothing():
    middle = math.sqrt(K * (1 / 0.05 + 1 / 0.15)) / (2 * math.pi)
    assert f"{middle:.2f}" == "3.68"
    f = figures(replace(PAGE, beat_hz=middle))
    assert f.per_pair == pytest.approx(1 / 3, rel=1e-4)
    assert f.arrives < 2e-5 and f.arrives == pytest.approx(3**-10, rel=1e-3)
    # The heavy one between two light ones moves against the light one before it, as far as the next light one.
    chain = [complex(*parts) for parts in swings(replace(PAGE, beat_hz=middle), False)]
    assert chain[1] == pytest.approx(-1 / 3, abs=5e-3) and chain[2] == pytest.approx(-1 / 3, abs=5e-3)


def test_in_the_gap_the_hand_gives_next_to_nothing_so_the_chain_does_not_swallow_the_beat():
    assert f"{figures(PAGE).power_mw:.1f}" == "6.9" and f"{figures(GAP).power_mw:.2f}" == "0.08"
    # What the hand gives is what friction takes in all the balls: ½·γ·m·v² each, here summed over the chain drawn.
    omega = 2 * math.pi * GAP.beat_hz
    lost = sum(
        engine.FRICTION_PER_S * (0.15 if j % 2 else 0.05) * (omega * engine.HAND_M * abs(complex(*parts))) ** 2 / 2
        for j, parts in enumerate(swings(GAP, False))
        if j
    )
    assert figures(GAP).power_mw == pytest.approx(1000 * lost, rel=1e-6)


def test_at_the_edges_one_kind_rests_and_the_wave_creeps():
    f = figures(PAGE)
    # Four places are one wave there: each light ball is half a beat behind the one before.
    assert figures(replace(PAGE, beat_hz=2.65)).lag_deg == pytest.approx(180, abs=2)
    # At the lower band's end the heavy ones swing up to ten times as far as the hand, at the upper's start hardly at all.
    most = max(figures(replace(PAGE, beat_hz=0.5 + 0.01 * n)).heavy_swing for n in range(701))
    assert 9.5 < most < 10.5
    assert figures(replace(PAGE, beat_hz=f.high_start_hz)).heavy_swing < 0.05

    def seconds_a_pair(beat: float) -> float:
        lags = [figures(replace(PAGE, beat_hz=beat + d)).lag_deg for d in (-1e-4, 1e-4)]
        return (lags[1] - lags[0]) / 360 / 2e-4

    assert seconds_a_pair(2.59) > 5 * seconds_a_pair(1.5) > 0


def test_the_gap_opens_with_the_unevenness_alone_and_shuts_for_equal_balls():
    same = figures(Setup(100, 100, 3.18))
    assert same.low_end_hz == same.high_start_hz and same.top_hz == pytest.approx(same.even_top_hz)
    assert same.arrives == pytest.approx(same.even_arrives) and same.arrives > 0.9
    gaps = [figures(Setup(50, heavy)) for heavy in (100.0, 150.0, 200.0, 300.0)]
    widths = [g.high_start_hz - g.low_end_hz for g in gaps]
    assert widths == sorted(widths)
    # A hardly uneven chain: in its gap, and yet more than half arrives after 20 balls.
    thin = Setup(98, 102, 3.18)
    assert figures(thin).region == "gap" and figures(thin).arrives > 0.5


def test_the_pull_moves_all_the_edges_by_its_root():
    # ω² = 2T/(d·m): a hundred times the pull, ten times the frequency.
    assert math.sqrt(100 * engine.TENSION_N / engine.SPACING_M / K) == pytest.approx(10)
    # A free ball's swing falls as e^{−γt/2}: to a half in 14 s.
    assert f"{2 * math.log(2) / engine.FRICTION_PER_S:.0f}" == "14"


def test_the_sculpture_s_tone_is_about_the_one_whose_half_wave_is_the_tubes_distance():
    # Tubes 10 cm apart (Meseguer, 1998); strongly attenuated at 1670 Hz (Gorishnyy and others, 2005). Sound: 343 m/s.
    bragg_hz = 343 / (2 * 0.1)
    assert f"{bragg_hz:.0f}" == "1715" and bragg_hz == pytest.approx(1670, rel=0.03)


def test_no_setting_lets_a_swing_grow_along_the_chain():
    for light, heavy, beat in itertools.product((30, 65, 100), (100, 170, 300), [0.5 + 0.1 * n for n in range(71)]):
        setup = Setup(light, heavy, min(beat, 7.5))
        f = figures(setup)
        assert 0 < f.per_pair < 1 and f.power_mw > 0 and 0 <= f.lag_deg < 360
        assert f.low_end_hz <= f.high_start_hz < f.top_hz
        z = complex(*swings(setup, False)[2])
        assert abs(z) == pytest.approx(f.per_pair) and cmath.isfinite(z)


def test_the_engine_refuses_what_is_no_such_chain():
    for field, value in (("light_g", 29.0), ("heavy_g", 301.0), ("beat_hz", 0.4), ("beat_hz", math.nan)):
        with pytest.raises(ValueError, match=f"{field} is"):
            replace(PAGE, **{field: value})


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("silentchain")}
    assert list(found) == ["low_end", "high_start", "top", "middle", "equal", "lag"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["lag"]
    said = [f"{found[key].expected:.2f}" for key in ("low_end", "high_start", "top", "equal")]
    assert said == ["2.60", "4.50", "5.20", "4.50"]
    assert found["middle"].expected == pytest.approx(1 / 3)
    assert f"{found['lag'].expected:.1f}" == "51.7"
    # Its words: some seven pairs to a wave.
    assert f"{360 / found['lag'].expected:.0f}" == "7"
