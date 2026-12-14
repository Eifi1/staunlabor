"""Galileo's bells' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the track's
2 m at 2°, the ball's 4 cm and 260 g; five sevenths, 0.2445 m/s² and 4.05 s;
six bells evenly spaced, 33.3 cm apart, ringing after 1.65, 2.34, 2.86, 3.30,
3.69 and 4.05 s, the intervals 1.65, 0.68, 0.52, 0.44, 0.39 and 0.35 s; six
spaced for an even beat at 5.6, 22.2, 50, 88.9, 138.9 and 200 cm, every 0.674 s,
their gaps 1 : 3 : 5 : 7 : 9 : 11; the quarter in half the time, 2.02 s; the
push of 0.99 m/s, the beat backwards, the top after 4.05 s and the foot again
after 8.09 s; the groove half the ball wide, 15/23 and 4.23 s, and the widest,
0.32; the force of 0.064 N, 0.043 kg·m/s a beat and 0.26 at the foot, and the
mass changing none of the motion; the bells' C6 to D7 and their fading; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    galileo_ramp,
    ramp_bell_hz,
    ramp_equal_bells,
    ramp_ring_level,
    ramp_speed_m_s,
)

pytestmark = pytest.mark.unit

RAMP = galileo_ramp.Ramp()
EVEN = galileo_ramp.even_bells(RAMP, 6)
EQUAL = ramp_equal_bells(RAMP, 6)
G = 9.80665


def test_the_page_s_track_is_2_m_at_2_degrees_the_ball_4_cm_and_260_g_on_a_flat_track():
    assert (RAMP.length_m, RAMP.angle_deg, RAMP.ball_m, RAMP.mass_kg, RAMP.groove_m) == (2.0, 2.0, 0.04, 0.26, 0.0)
    assert galileo_ramp.BELLS == 6
    assert (galileo_ramp.FEWEST_BELLS, galileo_ramp.MOST_BELLS) == (1, 7)


def test_on_a_flat_track_the_ball_speeds_up_with_five_sevenths_of_the_slope_s_pull():
    assert galileo_ramp.share(RAMP) == pytest.approx(5 / 7, rel=1e-15)
    a = galileo_ramp.acceleration_m_s2(RAMP)
    assert a == pytest.approx(G * math.sin(math.radians(2)) * 5 / 7, rel=1e-15)
    assert f"{a:.4f}" == "0.2445"
    assert galileo_ramp.contact_radius_m(RAMP) == 0.02
    assert f"{galileo_ramp.run_s(RAMP):.2f}" == "4.05"


def test_the_ball_covers_half_a_t_squared_and_its_speed_grows_as_a_t():
    a, run = galileo_ramp.acceleration_m_s2(RAMP), galileo_ramp.run_s(RAMP)
    for t in (0.0, 0.3, 1.0, 2.5, run):
        assert galileo_ramp.place_m(RAMP, t) == pytest.approx(0.5 * a * t * t, rel=1e-14, abs=1e-15)
        assert ramp_speed_m_s(RAMP, t) == pytest.approx(a * t, rel=1e-14, abs=1e-15)
    # At the foot it stops, and stays.
    assert galileo_ramp.place_m(RAMP, run + 1) == 2.0
    assert ramp_speed_m_s(RAMP, run + 1) == 0.0
    # The speed is the slope of the place, numerically.
    h = 1e-6
    for t in (0.5, 2.0, 3.5):
        slope = (galileo_ramp.place_m(RAMP, t + h) - galileo_ramp.place_m(RAMP, t - h)) / (2 * h)
        assert slope == pytest.approx(ramp_speed_m_s(RAMP, t), rel=1e-8)


def test_six_bells_evenly_spaced_ring_faster_and_faster():
    assert [round(s * 100, 1) for s in EQUAL] == [33.3, 66.7, 100.0, 133.3, 166.7, 200.0]
    f = galileo_ramp.figures(RAMP, EQUAL)
    assert [f"{t:.2f}" for t in f.rings_s] == ["1.65", "2.34", "2.86", "3.30", "3.69", "4.05"]
    assert [f"{t:.2f}" for t in f.intervals_s] == ["1.65", "0.68", "0.52", "0.44", "0.39", "0.35"]
    assert all(b < a for a, b in itertools.pairwise(f.intervals_s))
    assert all(r == pytest.approx(1.0, rel=1e-12) for r in f.gap_ratios)
    assert f.unevenness > 1


def test_spaced_for_an_even_beat_the_gaps_grow_as_the_odd_numbers():
    assert [f"{s * 100:.1f}" for s in EVEN] == ["5.6", "22.2", "50.0", "88.9", "138.9", "200.0"]
    f = galileo_ramp.figures(RAMP, EVEN)
    assert [round(r, 12) for r in f.gap_ratios] == [1, 3, 5, 7, 9, 11]
    assert all(t == pytest.approx(f.run_s / 6, rel=1e-13) for t in f.intervals_s)
    assert f"{f.intervals_s[0]:.3f}" == "0.674"
    assert f.unevenness < 1e-13
    # At any slope and in any groove, the places stay; only the beat changes.
    steep = galileo_ramp.Ramp(angle_deg=8.0, groove_m=0.02)
    assert galileo_ramp.even_bells(steep, 6) == EVEN
    assert galileo_ramp.figures(steep, EVEN).intervals_s[0] < f.intervals_s[0]
    # For any count of bells, on any track.
    for count in range(1, 8):
        for ramp in (RAMP, galileo_ramp.Ramp(angle_deg=7.5, length_m=0.5, groove_m=0.03)):
            spaced = galileo_ramp.figures(ramp, galileo_ramp.even_bells(ramp, count))
            assert spaced.gap_ratios == pytest.approx([2 * k + 1 for k in range(count)], rel=1e-12)
            assert spaced.unevenness < 1e-12


def test_galileo_s_quarter_of_the_track_takes_half_the_time():
    quarter = galileo_ramp.ring_s(RAMP, RAMP.length_m / 4)
    assert quarter == pytest.approx(galileo_ramp.run_s(RAMP) / 2, rel=1e-15)
    assert f"{quarter:.2f}" == "2.02"
    assert EVEN[2] == 0.5
    # The distances are as the squares of the times, at any slope.
    for angle in (0.5, 2.0, 10.0):
        ramp = galileo_ramp.Ramp(angle_deg=angle)
        t = galileo_ramp.run_s(ramp)
        for share in (1 / 3, 1 / 2, 3 / 4):
            assert galileo_ramp.place_m(ramp, share * t) == pytest.approx(share**2 * ramp.length_m, rel=1e-14)


def test_pushed_up_just_to_the_top_it_rings_the_beat_backwards_then_forwards():
    f = galileo_ramp.figures(RAMP, EVEN)
    assert f"{f.foot_speed_m_s:.2f}" == "0.99"
    run = f.run_s
    pushed = galileo_ramp.rings(RAMP, EVEN, pushed=True)
    assert [r.bell for r in pushed] == [5, 4, 3, 2, 1, 0, 0, 1, 2, 3, 4, 5]
    times = [r.time_s for r in pushed]
    assert times[0] == 0.0 and times[-1] == pytest.approx(2 * run, rel=1e-15)
    assert all(b - a == pytest.approx(run / 6, rel=1e-12) for a, b in itertools.pairwise(times[:6]))
    # Equally spaced, the climb's intervals are the descent's, reversed.
    down = galileo_ramp.intervals_s(RAMP, EQUAL)
    up = [r.time_s for r in galileo_ramp.rings(RAMP, EQUAL, pushed=True)][:6]
    climb = [b - a for a, b in zip([*up, run], [*up[1:], run], strict=False)][:5]
    assert climb == pytest.approx(list(reversed(down[1:])), rel=1e-12)
    # At the top it stops after 4.05 s, back at the foot after 8.09 s.
    assert galileo_ramp.place_m(RAMP, 0.0, pushed=True) == pytest.approx(2.0, rel=1e-15)
    assert galileo_ramp.place_m(RAMP, run, pushed=True) == 0.0
    assert ramp_speed_m_s(RAMP, run, pushed=True) == 0.0
    assert ramp_speed_m_s(RAMP, 0.0, pushed=True) == pytest.approx(-f.foot_speed_m_s, rel=1e-15)
    assert f"{2 * run:.2f}" == "8.09"
    assert galileo_ramp.place_m(RAMP, 2 * run + 1, pushed=True) == 2.0
    # The push is the speed the ball has at the foot, let go from the top: v² = 2aL.
    assert f.foot_speed_m_s**2 == pytest.approx(2 * f.acceleration_m_s2 * RAMP.length_m, rel=1e-14)


def test_in_a_groove_half_the_ball_wide_it_rolls_on_a_smaller_radius_and_speeds_up_less():
    groove = galileo_ramp.Ramp(groove_m=0.02)
    assert galileo_ramp.contact_radius_m(groove) == pytest.approx(0.02 * math.sqrt(3) / 2, rel=1e-15)
    assert galileo_ramp.share(groove) == pytest.approx(15 / 23, rel=1e-15)
    assert f"{galileo_ramp.share(groove):.3f}" == "0.652"
    assert f"{galileo_ramp.run_s(groove):.2f}" == "4.23"
    widest = galileo_ramp.Ramp(groove_m=0.036)
    assert f"{galileo_ramp.share(widest):.2f}" == "0.32"
    # Energy kept: ½mv²·(1 + (2/5)(r/r_c)²) = m·g·L·sin α at the foot.
    for ramp in (RAMP, groove, widest):
        f = galileo_ramp.figures(ramp, EVEN)
        r, rc = ramp.ball_m / 2, f.contact_radius_m
        kinetic = 0.5 * ramp.mass_kg * f.foot_speed_m_s**2 * (1 + 0.4 * (r / rc) ** 2)
        assert kinetic == pytest.approx(ramp.mass_kg * G * ramp.length_m * math.sin(math.radians(2)), rel=1e-13)


def test_the_slope_s_pull_adds_the_same_momentum_in_every_beat_and_the_mass_changes_no_motion():
    f = galileo_ramp.figures(RAMP, EVEN)
    assert f"{f.force_n:.3f}" == "0.064"
    beat = f.intervals_s[0]
    assert f"{f.force_n * beat:.3f}" == "0.043"
    assert f"{f.foot_momentum:.2f}" == "0.26"
    momenta = [RAMP.mass_kg * ramp_speed_m_s(RAMP, k * beat) for k in range(7)]
    steps = [b - a for a, b in itertools.pairwise(momenta)]
    assert steps == pytest.approx([f.force_n * beat] * 6, rel=1e-12)
    heavy = galileo_ramp.figures(galileo_ramp.Ramp(mass_kg=2.0), EVEN)
    assert heavy.rings_s == pytest.approx(f.rings_s, rel=1e-15)
    assert heavy.foot_momentum == pytest.approx(f.foot_momentum * 2 / 0.26, rel=1e-14)


def test_the_bells_are_a_pentatonic_scale_from_c6_to_d7_and_fade_in_0_3_s():
    hz = [ramp_bell_hz(k) for k in range(7)]
    assert [f"{h:.1f}" for h in hz] == ["1046.5", "1174.7", "1318.5", "1568.0", "1760.0", "2093.0", "2349.3"]
    assert ramp_bell_hz(4) == 1760.0
    assert ramp_ring_level(0.0) == 1.0
    assert ramp_ring_level(0.3) == pytest.approx(math.exp(-1), rel=1e-15)


def test_the_engine_refuses_what_no_track_can_be():
    with pytest.raises(ValueError, match="slope"):
        galileo_ramp.Ramp(angle_deg=0.4)
    with pytest.raises(ValueError, match="slope"):
        galileo_ramp.Ramp(angle_deg=10.5)
    with pytest.raises(ValueError, match="track runs"):
        galileo_ramp.Ramp(length_m=7.0)
    with pytest.raises(ValueError, match="across"):
        galileo_ramp.Ramp(ball_m=0.2)
    with pytest.raises(ValueError, match="groove"):
        galileo_ramp.Ramp(groove_m=0.037)
    with pytest.raises(ValueError, match="weighs"):
        galileo_ramp.Ramp(mass_kg=0.0)
    with pytest.raises(ValueError, match="counted"):
        galileo_ramp.place_m(RAMP, -0.1)
    with pytest.raises(ValueError, match="counted"):
        ramp_speed_m_s(RAMP, math.nan, pushed=True)
    with pytest.raises(ValueError, match="counted"):
        ramp_ring_level(-1.0)
    with pytest.raises(ValueError, match="in order"):
        galileo_ramp.rings(RAMP, (0.5, 0.4))
    with pytest.raises(ValueError, match="in order"):
        galileo_ramp.rings(RAMP, (0.5, 0.505))
    with pytest.raises(ValueError, match="in order"):
        galileo_ramp.rings(RAMP, (0.005, 1.0))
    with pytest.raises(ValueError, match="in order"):
        galileo_ramp.rings(RAMP, (0.5, 2.1))
    with pytest.raises(ValueError, match="1 to 7 bells"):
        galileo_ramp.rings(RAMP, ())
    with pytest.raises(ValueError, match="1 to 7 bells"):
        galileo_ramp.even_bells(RAMP, 8)
    with pytest.raises(ValueError, match="1 to 7 bells"):
        ramp_equal_bells(RAMP, True)
    with pytest.raises(ValueError, match="between the top and the foot"):
        galileo_ramp.ring_s(RAMP, -0.1)
    with pytest.raises(ValueError, match="numbered"):
        ramp_bell_hz(7)


def test_the_six_checks_hold():
    found = results("ramp")
    assert [r.key for r in found] == ["quarter", "odd", "rolling", "groove", "beat", "push"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("ramp")}
    assert found["quarter"].expected == 0.5
    assert found["odd"].expected == 7.0
    assert f"{found['rolling'].measured:.5f}" == "0.24446"
    assert f"{found['groove'].measured:.5f}" == "0.22320"
    assert found["groove"].setting["groove_m"] == 0.02
    assert f"{found['beat'].measured:.4f}" == "0.6742"
    assert f"{found['push'].measured:.4f}" == "3.3709"
    assert found["push"].measured == pytest.approx(5 / 6 * galileo_ramp.run_s(RAMP), rel=1e-14)
    assert found["push"].setting["run"] == "push"
    assert {r.setting["count"] for r in found.values()} == {6}
    assert {r.setting["spacing"] for r in found.values()} == {"even", "equal"}
