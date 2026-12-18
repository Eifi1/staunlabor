"""The tuning fork's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
steel fork, tines 50 cm long and 4 cm thick, at 130.0 Hz, its clang at
815.0 Hz and its third mode at 2282 Hz; the roots 1.8751, 4.6941, 7.8548 and
the ratios 6.267 and 17.547 (Tyndall's 6¼ 0.27 % under); 50.4 cm for 128 Hz;
the clang's node at 0.783 of the tine, 0.217 from its tip, the third's at
0.504 and 0.868; the decay times 2.45, 0.39 and 0.14 s and the 3.5, 22.2 and
62.3 dB a second; a hard blow at the tip giving every mode the same energy and
the tone pure after 2.14 s, a soft one leaving the clang 27.1 dB and the third
51.7 dB under and pure after 0.69 s, a blow on the node leaving no clang; the
sound field 5 cm away, kr 0.119, quiet at 54.6° and 6.0 dB quieter across the
tines, at 70 cm quiet at 54.2°, at 2 m at 73.4° and 14.2 dB down; 54.7° and 90°
as the limits; and the checks' figures. The shapes' normalisation (their square
averaging 1, the tip ±2), the pulse against its Fourier integral, Russell's
equation against four point sources, and the quietest direction against a
search are summed or searched here, not taken from the engine.
"""

from __future__ import annotations

import cmath
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tuning_fork as tf
from staunlabor.domain.experiments import tuningfork_figures

pytestmark = pytest.mark.unit

PAGE = tf.Fork()
HARD = tf.Strike()
SOFT = tf.Strike(contact_s=tf.SOFT_S)
NEAR = tf.Ear()


def _midpoint(f, n: int = 20_000) -> float:
    """``∫₀¹ f`` by the midpoint rule."""
    return sum(f((j + 0.5) / n) for j in range(n)) / n


def _kr(fork: tf.Fork, distance_m: float, n: int = 1) -> float:
    return tf.wavenumber(tf.frequency_hz(fork, n)) * distance_m


def test_the_page_s_fork_is_steel_with_tines_50_cm_long_and_4_cm_thick_at_130_hz():
    assert (PAGE.length_m, PAGE.thickness_m, PAGE.youngs_pa, PAGE.density_kg_m3) == (0.5, 0.04, 200e9, 7900.0)
    tones = [tf.frequency_hz(PAGE, n) for n in (1, 2, 3)]
    assert [f"{tones[0]:.1f}", f"{tones[0]:.2f}", f"{tones[1]:.1f}", f"{tones[2]:.0f}"] == [
        "130.0",
        "130.05",
        "815.0",
        "2282",
    ]
    assert (HARD.at, HARD.contact_s, NEAR.distance_m, NEAR.turn_deg) == (1.0, 5e-5, 0.05, 0.0)
    assert (tf.QUALITY, tf.SOUND_M_S, tf.SOFT_S) == (1000.0, 343.0, 2e-3)


def test_the_roots_are_the_clamped_beam_s_and_the_overtones_stand_at_6_267_and_17_547():
    roots = [tf.root(n) for n in (1, 2, 3)]
    assert [f"{b:.4f}" for b in roots] == ["1.8751", "4.6941", "7.8548"]
    for b in roots:
        assert abs(math.cosh(b) * math.cos(b) + 1) < 1e-9 * math.cosh(b)
    # The source's roots over π, to six figures.
    assert [round(b / math.pi, 6) for b in roots] == [0.596864, 1.494176, 2.500247]
    assert [f"{tf.ratio(n):.3f}" for n in (2, 3)] == ["6.267", "17.547"]
    assert [f"{tf.ratio(n):.2f}" for n in (2, 3)] == ["6.27", "17.55"]
    # The scans the page describes: quarters for the roots, hundredths of the tine for the nodes.
    assert (tf._SCAN, tf._NODE_SCAN) == (0.25, 0.01)
    # Tyndall's 5²/2² = 6¼, from the roots' (2n − 1)·π/2: 0.27 % under.
    assert f"{(tf.ratio(2) - 6.25) / tf.ratio(2):.4f}" == "0.0027"
    # Far up, the roots tend to (2n − 1)·π/2.
    assert abs(tf.root(6) - 11 * math.pi / 2) < 1e-6


def test_a_tone_falls_with_the_square_of_the_tine_s_length_50_4_cm_for_128_hz():
    k = tf.frequency_hz(PAGE, 1) * PAGE.length_m**2
    assert f"{math.sqrt(k / 128) * 100:.1f}" == "50.4"
    assert f"{math.sqrt(k / 426) * 100:.2f}" == "27.63"
    twice = tf.Fork(length_m=1.0)
    assert tf.frequency_hz(twice, 1) == pytest.approx(tf.frequency_hz(PAGE, 1) / 4, rel=1e-14)
    thicker = tf.Fork(thickness_m=0.08)
    assert tf.frequency_hz(thicker, 2) == pytest.approx(2 * tf.frequency_hz(PAGE, 2), rel=1e-14)
    # The slider's ends: 20 and 80 cm.
    ends = [tf.frequency_hz(tf.Fork(length_m=x), 1) for x in (0.2, 0.8)]
    assert [f"{f:.0f}" for f in ends] == ["813", "51"]


def test_every_shape_s_square_averages_one_its_tip_swings_two_and_the_shapes_are_orthogonal():
    for n in (1, 2, 3):
        assert _midpoint(lambda xi, n=n: tf.shape(n, xi) ** 2) == pytest.approx(1.0, abs=1e-7)
        assert abs(tf.shape(n, 1.0)) == pytest.approx(2.0, abs=1e-12)
        assert tf.shape(n, 0.0) == pytest.approx(0.0, abs=1e-12)
    assert _midpoint(lambda xi: tf.shape(1, xi) * tf.shape(2, xi)) == pytest.approx(0.0, abs=1e-7)
    assert _midpoint(lambda xi: tf.shape(2, xi) * tf.shape(3, xi)) == pytest.approx(0.0, abs=1e-7)


def test_the_shape_is_wikipedia_s_written_without_cancelling():
    for n in (1, 2, 3):
        b = tf.root(n)
        sigma = (math.cosh(b) + math.cos(b)) / (math.sinh(b) + math.sin(b))
        for xi in (0.1, 0.37, 0.5, 0.8, 1.0):
            z = b * xi
            plain = math.cosh(z) - math.cos(z) - sigma * (math.sinh(z) - math.sin(z))
            assert tf.shape(n, xi) == pytest.approx(plain, abs=1e-9)


def test_the_clang_s_node_lies_at_0_783_of_the_tine_the_third_s_at_0_504_and_0_868():
    (clang,) = tf.nodes(2)
    assert f"{clang:.3f}" == "0.783" and f"{1 - clang:.3f}" == "0.217"
    # The slider's mark.
    assert f"{clang * 100:.1f}" == "78.3"
    assert [f"{x:.3f}" for x in tf.nodes(3)] == ["0.504", "0.868"]
    assert tf.nodes(1) == ()
    for n in (2, 3):
        for x in tf.nodes(n):
            assert abs(tf.shape(n, x)) < 1e-12


def test_the_pulse_is_the_half_sine_s_fourier_integral_and_pi_over_four_at_its_hole():
    def by_sum(f: float, t: float, steps: int = 4000) -> float:
        h = t / steps
        total = sum(
            math.sin(math.pi * (j + 0.5) * h / t) * cmath.exp(-2j * math.pi * f * (j + 0.5) * h) for j in range(steps)
        )
        return abs(total * h) / (2 * t / math.pi)

    for f, t in ((130.0, 2e-3), (815.0, 2e-3), (2282.0, 2e-3), (815.0, 5e-5), (300.0, 1e-3), (1e4, 1e-3)):
        assert tf.pulse(f, t) == pytest.approx(by_sum(f, t), abs=2e-6)
    assert tf.pulse(250.0, 2e-3) == pytest.approx(math.pi / 4, rel=1e-15)
    assert tf.pulse(250.0 * (1 + 1e-9), 2e-3) == pytest.approx(math.pi / 4, rel=1e-8)
    assert tf.pulse(0.0, 1e-3) == pytest.approx(1.0, rel=1e-15)
    # Naught where the half sine holds nothing: 2fT = 3, 5, 7 …
    assert tf.pulse(750.0, 2e-3) == pytest.approx(0.0, abs=1e-15)


def test_a_hard_blow_at_the_tip_gives_every_mode_the_same_energy_a_soft_one_leaves_the_clang_27_1_db_under():
    # A swing 0.2 % and 1.2 % short of the fundamental's: the hard mallet's 50 µs.
    assert [f"{x:.3f}" for x in tf.swings(PAGE, HARD, 0.0)] == ["1.000", "0.998", "0.988"]
    instant = tf.Strike(contact_s=1e-6)
    assert all(x == pytest.approx(1.0, abs=1e-5) for x in tf.swings(PAGE, instant, 0.0))
    levels = tf.figures(PAGE, SOFT, NEAR).levels_db
    assert [f"{x:.1f}" for x in levels] == ["0.0", "-27.1", "-51.7"]
    # Struck lower down, the clang takes more than the fundamental: at mid-tine 6.4 dB.
    mid = tf.swings(PAGE, tf.Strike(at=0.5), 0.0)
    assert f"{tf.decibels(mid[1]):.1f}" == "6.4"


def test_struck_on_the_clang_s_node_the_clang_is_missing():
    on_node = tf.Strike(at=tf.nodes(2)[0])
    swings = tf.swings(PAGE, on_node, 0.0)
    assert swings[1] < 1e-14
    assert tf.figures(PAGE, on_node, NEAR).levels_db[1] == tf.FLOOR_DB
    assert f"{tf.figures(PAGE, on_node, NEAR).levels_db[2]:.1f}" == "-3.6"


def test_every_mode_keeps_q_so_its_swing_falls_to_1_over_e_in_2_45_0_39_and_0_14_s():
    taus = [tf.decay_s(PAGE, n) for n in (1, 2, 3)]
    assert [f"{t:.2f}" for t in taus] == ["2.45", "0.39", "0.14"]
    # Energy: 20·log₁₀(e)/τ decibels a second.
    per_s = [20 / math.log(10) / t for t in taus]
    assert [f"{x:.1f}" for x in per_s] == ["3.5", "22.2", "62.3"]
    # The clang dies 6.27 times as fast as the fundamental.
    assert taus[0] / taus[1] == pytest.approx(tf.ratio(2), rel=1e-14)
    # 60 dB down: 16.9, 2.7 and 0.96 s.
    assert [f"{t * math.log(1000):.2g}" for t in taus] == ["17", "2.7", "0.96"]
    start, later = tf.swings(PAGE, HARD, 0.0), tf.swings(PAGE, HARD, 1.0)
    for n in range(3):
        assert later[n] == pytest.approx(start[n] * math.exp(-1 / taus[n]), rel=1e-13)


def test_the_tone_is_pure_after_2_14_s_struck_hard_and_0_69_s_struck_soft():
    assert tf.PURE_DB == 40.0
    hard = tf.pure_s(PAGE, HARD, NEAR)
    soft = tf.pure_s(PAGE, SOFT, NEAR)
    assert (f"{hard:.2f}", f"{soft:.2f}") == ("2.14", "0.69")
    # At that moment the slowest overtone is just 40 dB under the fundamental.
    at = tf.heard(PAGE, HARD, NEAR, hard)
    assert max(tf.decibels(a / at[0]) for a in at[1:]) == pytest.approx(-tf.PURE_DB, abs=1e-9)
    # Struck on the node, only the third is left to die: 0.62 s.
    assert f"{tf.pure_s(PAGE, tf.Strike(at=tf.nodes(2)[0]), NEAR):.2f}" == "0.62"


def test_russell_s_quadrupole_is_two_opposed_dipoles_four_point_sources_in_a_row():
    # Four point sources +, −, −, + spaced d apart on the tines' line, far smaller
    # than the distance: their sum, over its value along the line, is the pattern.
    k, d = 7.8, 1e-4
    for r in (0.05, 0.2, 1.0):

        def field(theta: float, r: float = r) -> complex:
            total = 0j
            for x, q in ((-1.5 * d, 1), (-0.5 * d, -1), (0.5 * d, -1), (1.5 * d, 1)):
                dist = math.hypot(r * math.cos(theta) - x, r * math.sin(theta))
                total += q * cmath.exp(-1j * k * dist) / dist
            return total

        for deg in (0.0, 30.0, 54.0, 75.0, 90.0):
            exact = abs(field(math.radians(deg))) / abs(field(0.0))
            assert tf.pattern(k * r, deg) == pytest.approx(exact, abs=2e-5)


def test_close_by_the_fork_is_quiet_at_54_6_degrees_and_6_0_db_quieter_across_its_tines():
    kr = _kr(PAGE, 0.05)
    assert f"{kr:.3f}" == "0.119"
    f = tuningfork_figures(PAGE, HARD, NEAR)
    assert (f"{f.quietest_deg:.1f}", f"{f.quietest_db:.0f}") == ("54.6", "-71")
    assert f"{tf.decibels(tf.pattern(kr, 90.0)):.1f}" == "-6.0"
    # The limit: 3cos²θ = 1, 54.7°, and half as loud across the tines.
    assert f"{tf.quietest_deg(1e-6):.1f}" == "54.7"
    assert tf.pattern(1e-6, 90.0) == pytest.approx(0.5, rel=1e-9)
    assert f.at_ear_db == 0.0 and f.kr == kr


def test_farther_off_the_quiet_moves_across_the_tines_54_2_degrees_at_70_cm_73_4_at_2_m():
    arm = tf.figures(PAGE, HARD, tf.Ear(distance_m=0.7))
    assert (f"{arm.kr:.2f}", f"{arm.quietest_deg:.1f}", f"{arm.quietest_db:.1f}") == ("1.67", "54.2", "-11.4")
    assert f"{tf.decibels(tf.pattern(arm.kr, 90.0)):.1f}" == "-4.9"
    far = tf.figures(PAGE, HARD, tf.Ear(distance_m=2.0))
    assert (f"{far.kr:.2f}", f"{far.quietest_deg:.1f}", f"{far.quietest_db:.1f}") == ("4.76", "73.4", "-14.2")
    # Far off, cos²θ: quiet across the tines.
    assert tf.quietest_deg(1e4) == pytest.approx(90.0, abs=0.01)
    assert tf.pattern(1e4, 60.0) == pytest.approx(0.25, rel=1e-3)


def test_the_quietest_direction_is_the_least_of_the_pattern_found_by_a_search():
    for kr in (0.05, 0.39, 1.0, 1.67, 3.0, 6.13, 28.0):
        best = min(range(9001), key=lambda i, kr=kr: tf.pattern(kr, i / 100)) / 100
        assert tf.quietest_deg(kr) == pytest.approx(best, abs=0.011)
        # Along the tines is always the loudest.
        assert all(tf.pattern(kr, deg) <= 1 + 1e-12 for deg in range(0, 181, 5))


def test_turned_into_its_quiet_the_overtones_are_heard_and_the_tone_is_pure_later():
    quiet = tf.Ear(turn_deg=tf.quietest_deg(_kr(PAGE, 0.05)))
    f = tf.figures(PAGE, HARD, quiet)
    assert f.at_ear_db == pytest.approx(f.quietest_db, abs=1e-9)
    assert f.levels_db[1] > f.levels_db[0] + 40
    assert f"{f.pure_s:.1f}" == "4.8"
    # The pattern is the same a quarter or a half turn on, mirrored.
    kr = _kr(PAGE, 0.05)
    for deg in (20.0, 54.0, 80.0):
        assert tf.pattern(kr, 180 - deg) == pytest.approx(tf.pattern(kr, deg), rel=1e-12)
        assert tf.pattern(kr, -deg) == pytest.approx(tf.pattern(kr, deg), rel=1e-12)


def test_the_figures_gather_the_page_s_numbers():
    f = tuningfork_figures(PAGE, HARD, NEAR)
    assert f.frequencies_hz == tuple(tf.frequency_hz(PAGE, n) for n in (1, 2, 3))
    assert f.ratios[0] == 1.0 and f.ratios[1] == tf.ratio(2)
    assert f.decay_s == tuple(tf.decay_s(PAGE, n) for n in (1, 2, 3))
    assert f.levels_db[0] == 0.0
    assert f"{f.pure_s:.2f}" == "2.14"
    assert tf.decibels(0.0) == tf.FLOOR_DB and tf.decibels(1e-7) == tf.FLOOR_DB
    assert tf.decibels(10.0) == pytest.approx(20.0, rel=1e-15)


def test_the_engine_refuses_a_fork_a_blow_an_ear_or_a_time_it_cannot_take():
    with pytest.raises(ValueError, match="5 cm to 2 m"):
        tf.Fork(length_m=3.0)
    with pytest.raises(ValueError, match="1 mm to 20 cm"):
        tf.Fork(thickness_m=0.3)
    with pytest.raises(ValueError, match="5 times as long"):
        tf.Fork(length_m=0.15)
    with pytest.raises(ValueError, match="1 to 1000 GPa"):
        tf.Fork(youngs_pa=1e6)
    with pytest.raises(ValueError, match="500 to 25,000"):
        tf.Fork(density_kg_m3=100.0)
    with pytest.raises(ValueError, match="to its tip"):
        tf.Strike(at=1.2)
    with pytest.raises(ValueError, match="1 µs to 50 ms"):
        tf.Strike(contact_s=1.0)
    with pytest.raises(ValueError, match="1 cm to 10 m"):
        tf.Ear(distance_m=20.0)
    with pytest.raises(ValueError, match="finite angle"):
        tf.Ear(turn_deg=math.inf)
    with pytest.raises(ValueError, match="counted from 1"):
        tf.root(0)
    with pytest.raises(ValueError, match="counted from 1"):
        tf.root(True)
    with pytest.raises(ValueError, match="from the yoke to the tip"):
        tf.shape(1, 1.5)
    with pytest.raises(ValueError, match="from the blow on"):
        tf.swings(PAGE, HARD, -1.0)
    with pytest.raises(ValueError, match="kr is above naught"):
        tf.pattern(0.0, 10.0)
    with pytest.raises(ValueError, match="kr is above naught"):
        tf.quietest_deg(-1.0)
    with pytest.raises(ValueError, match="an angle is finite"):
        tf.pattern(1.0, math.nan)
    with pytest.raises(ValueError, match="above naught"):
        tf.wavenumber(0.0)
    with pytest.raises(ValueError, match="naught or more"):
        tf.pulse(-1.0, 1e-3)
    with pytest.raises(ValueError, match="longer than naught"):
        tf.pulse(1.0, 0.0)
    with pytest.raises(ValueError, match="naught or more"):
        tf.decibels(-0.1)


def test_the_six_checks_hold():
    found = results("tuningfork")
    assert [r.key for r in found] == ["fundamental", "clang", "node", "decay", "quiet_near", "across"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("tuningfork")}
    assert f"{found['fundamental'].expected:.3f}" == "130.047"
    assert f"{found['clang'].expected:.5f}" == "6.26693"
    assert f"{found['node'].expected:.5f}" == "0.78344"
    assert f"{found['decay'].expected:.4f}" == "2.4476"
    assert (found["quiet_near"].expected, f"{found['quiet_near'].measured:.2f}") == (54.0, "53.81")
    assert (found["across"].expected, f"{found['across'].measured:.2f}") == (5.0, "5.43")
    assert f"{found['quiet_near'].deviation:.4f}" == "0.0034"
    assert f"{found['across'].deviation:.3f}" == "0.086"
    near = tf.Fork(length_m=found["quiet_near"].setting["length_m"])
    assert f"{tf.frequency_hz(near, 1):.1f}" == "425.9"
    assert f"{_kr(near, found['quiet_near'].setting['distance_m']):.3f}" == "0.390"
    assert f"{found['node'].setting['at']:.4f}" == "0.7834"
    for r in found.values():
        assert r.setting["distance_m"] == 0.05
