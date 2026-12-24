"""The echo that chirps: the staircase echo's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the pyramid's
92 steps, 26.2 cm deep and 26.4 cm high (both some 26 cm), the clapper 10 m in
front at 1.8 m; the first echo after 59.2 ms, the last after 236.1 ms; the tone
from 795 to 471 Hz in 176.8 ms, under a fifth of a second, an echo every
1.94 ms; 26.2 cm there and back, 52.4 cm, 1.53 ms, 654.6 Hz (655); the slope
37.2 cm, 2.17 ms, 461.1 Hz; 45° steep; steps below the ear above ``c/(2T)``;
Lubman's ``c/T`` and ``c/√(T² + H²)``, 1310 and 922 Hz, twice the page's; the
tone falling at every step; the far rule against the exact gaps; Bilsen's
equations against the page's; Huygens' 45.9 cm, 373.6 Hz; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import staircase_echo as echo
from staunlabor.domain.experiments import stairs_figures

pytestmark = pytest.mark.unit

PAGE = echo.Stairs()
C = 343.0


def test_the_page_s_stairs_are_the_pyramid_s_92_steps_of_some_26_cm_seen_from_10_m():
    assert PAGE.steps == 92 and PAGE.tread_m == 0.262 and PAGE.riser_m == 0.264
    assert PAGE.distance_m == 10.0 and PAGE.ear_m == 1.8
    assert f"{100 * PAGE.tread_m:.0f}" == f"{100 * PAGE.riser_m:.0f}" == "26"
    assert echo.SOUND_M_S == C
    f = stairs_figures(PAGE)
    assert f"{f.slope_deg:.0f}" == "45"
    assert f"{f.height_m:.1f}" == "24.3" and f"{f.depth_m:.1f}" == "24.1"


def test_the_first_echo_comes_after_59_2_ms_the_last_after_236_1_ms():
    f = stairs_figures(PAGE)
    assert f"{1000 * f.first_s:.1f}" == "59.2"
    assert f"{1000 * f.last_s:.1f}" == "236.1"
    # From the foot, 10.16 m off there and back.
    assert f.first_s == pytest.approx(2 * math.hypot(10.0, 1.8) / C, rel=1e-15)
    arrivals = echo.arrivals_s(PAGE)
    assert len(arrivals) == 92 and all(b > a for a, b in itertools.pairwise(arrivals))


def test_the_tone_falls_from_795_to_471_hz_in_176_8_ms_an_echo_every_1_94_ms():
    f = stairs_figures(PAGE)
    assert f"{f.first_hz:.0f}" == "795" and f"{f.last_hz:.0f}" == "471"
    assert f"{1000 * f.span_s:.1f}" == "176.8"
    # Under a fifth of a second.
    assert 0.15 < f.span_s < 0.2
    assert f"{1000 * f.mean_gap_s:.2f}" == "1.94"
    # The span is the sum of all the gaps.
    gaps = sum(1 / tone for _, tone in echo.glide(PAGE))
    assert gaps == pytest.approx(f.span_s, rel=1e-12)


def test_the_tone_falls_at_every_step_and_its_harmonics_are_its_multiples():
    for stairs in (PAGE, echo.Stairs(tread_m=0.459, steps=10), echo.Stairs(distance_m=0.5, ear_m=0.4)):
        moments, tones = zip(*echo.glide(stairs), strict=True)
        assert all(b < a for a, b in itertools.pairwise(tones))
        assert echo.pitch_hz(stairs, 3, 2) == pytest.approx(2 * tones[3], rel=1e-15)
        # Heard halfway between its two echoes, later and later.
        assert echo.arrival_s(stairs, 3) < moments[3] < echo.arrival_s(stairs, 4)
        assert all(b > a for a, b in itertools.pairwise(moments))


def test_a_tread_there_and_back_is_52_4_cm_1_53_ms_655_hz_the_slope_37_2_cm_2_17_ms_461_hz():
    f = stairs_figures(PAGE)
    assert f"{200 * PAGE.tread_m:.1f}" == "52.4"
    assert f"{1000 * 2 * PAGE.tread_m / C:.2f}" == "1.53"
    assert f"{f.level_hz:.1f}" == "654.6" and f"{f.level_hz:.0f}" == "655"
    slope = math.hypot(PAGE.tread_m, PAGE.riser_m)
    assert f"{100 * slope:.1f}" == "37.2" and f"{100 * slope:.2f}" == "37.19"
    assert f"{1000 * 2 * slope / C:.2f}" == "2.17"
    assert f"{f.slope_hz:.1f}" == "461.1" and f"{f.slope_hz:.0f}" == "461"
    # The tone lies between the two, but starts above c/(2T): the foot is seen below the ear.
    assert f.slope_hz < f.last_hz < f.level_hz < f.first_hz
    assert echo.elevation_deg(PAGE, 0) < 0 < echo.elevation_deg(PAGE, 91) < f.slope_deg
    assert f"{echo.elevation_deg(PAGE, 0):.0f}" == "-10"


def test_lubman_s_c_over_t_and_over_the_slope_are_twice_the_page_s_1310_and_922_hz():
    assert abs(C / PAGE.tread_m - 1310) < 1
    assert echo.level_hz(PAGE, 2) == pytest.approx(C / PAGE.tread_m, rel=1e-15)
    assert f"{echo.slope_hz(PAGE, 2):.0f}" == "922"
    assert echo.slope_hz(PAGE, 2) == pytest.approx(2 * echo.slope_hz(PAGE), rel=1e-15)


def test_far_off_the_gap_is_the_step_projected_on_the_line_of_sight():
    for distance in (10.0, 50.0, 100.0):
        stairs = echo.Stairs(distance_m=distance)
        for k in (0, 30, 90):
            rule = echo.far_pitch_hz(stairs, echo.elevation_deg(stairs, k + 0.5))
            # The rule leaves out terms of the order (L/r)².
            r = echo.path_m(stairs, k)
            assert echo.pitch_hz(stairs, k) == pytest.approx(rule, rel=(0.372 / r) ** 2)
    assert echo.far_pitch_hz(PAGE, echo.slope_deg(PAGE)) == pytest.approx(echo.slope_hz(PAGE), rel=1e-12)


def test_bilsen_s_equations_are_the_page_s_with_his_step_0_at_the_ear():
    stairs = echo.Stairs(tread_m=0.263, riser_m=0.263, distance_m=11.8 - 7 * 0.263, ear_m=7 * 0.263)
    assert f"{stairs.distance_m:.3f}" == "9.959" and f"{stairs.ear_m:.3f}" == "1.841"
    for n in range(-7, 85):
        s = math.sqrt((11.8 + n * 0.263) ** 2 + (n * 0.263) ** 2)
        assert echo.path_m(stairs, n + 7) == pytest.approx(s, rel=1e-14)
    f = stairs_figures(stairs)
    assert f"{f.first_hz:.0f}" == "796" and f"{f.last_hz:.0f}" == "471" and f"{1000 * f.span_s:.0f}" == "177"


def test_huygens_17_inch_steps_seen_level_ring_at_373_6_hz():
    stairs = echo.Stairs(tread_m=17 * 0.027, steps=10)
    assert f"{100 * stairs.tread_m:.1f}" == "45.9"
    assert f"{stairs_figures(stairs).level_hz:.1f}" == "373.6"
    # Bilsen's recording at Chantilly: nine gaps in 24.337 ms, 370 Hz.
    assert f"{9 / 24.337e-3:.0f}" == "370"


def test_the_engine_refuses_what_no_staircase_can_be():
    with pytest.raises(ValueError, match="10 cm to 1 m deep"):
        echo.Stairs(tread_m=0.05)
    with pytest.raises(ValueError, match="5 to 50 cm high"):
        echo.Stairs(riser_m=math.nan)
    with pytest.raises(ValueError, match="whole steps"):
        echo.Stairs(steps=1)
    with pytest.raises(ValueError, match="whole steps"):
        echo.Stairs(steps=True)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match=r"0\.5 to 100 m in front"):
        echo.Stairs(distance_m=200.0)
    with pytest.raises(ValueError, match="naught to 3 m"):
        echo.Stairs(ear_m=-1.0)
    with pytest.raises(ValueError, match="nearer than the foot"):
        echo.Stairs(distance_m=1.0, ear_m=2.0, tread_m=0.2, riser_m=0.3)
    with pytest.raises(ValueError, match="a step is one of"):
        echo.path_m(PAGE, 92)
    with pytest.raises(ValueError, match="a pair of echoes"):
        echo.pitch_hz(PAGE, 91)
    with pytest.raises(ValueError, match="a harmonic"):
        echo.pitch_hz(PAGE, 0, 0)
    with pytest.raises(ValueError, match="a harmonic"):
        echo.far_pitch_hz(PAGE, 0.0, 9)
    with pytest.raises(ValueError, match="right angle below"):
        echo.far_pitch_hz(PAGE, -60.0)
    with pytest.raises(ValueError, match="a point on the stairs"):
        echo.elevation_deg(PAGE, 91.5)


def test_the_six_checks_hold():
    found = results("stairs")
    assert [r.key for r in found] == ["bilsen", "bilsen_end", "span", "lubman", "chantilly", "far_field"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("stairs")}
    assert f"{found['bilsen'].expected:.2f}" == "796.38"
    assert f"{found['bilsen_end'].expected:.2f}" == "471.32"
    assert f"{found['span'].expected:.2f}" == "176.84"
    for key in ("bilsen", "bilsen_end", "span"):
        setting = found[key].setting
        assert f"{setting['distance_m']:.3f}" == "9.959" and f"{setting['ear_m']:.3f}" == "1.841"
        assert setting["tread_m"] == setting["riser_m"] == 0.263 and setting["steps"] == 92.0
    assert f"{found['lubman'].expected:.2f}" == "922.19"
    chantilly = found["chantilly"]
    assert f"{chantilly.expected:.1f}" == "369.8" and f"{chantilly.measured:.1f}" == "373.6"
    assert f"{24.337 / 9:.3f}" == "2.704"
    assert f"{100 * chantilly.deviation:.1f}" == "1.0"
    assert f"{100 * (C / 340 - 1):.1f}" == "0.9"
    assert f"{100 * chantilly.setting['tread_m']:.1f}" == "45.9" and chantilly.setting["steps"] == 10.0
    far = found["far_field"]
    assert f"{far.expected:.2f}" == "524.84" and far.setting["distance_m"] == 50.0
    top = echo.path_m(echo.Stairs(distance_m=50.0), 91)
    assert f"{top:.0f}" == "77"
    assert f"{(0.37 / 77) ** 2:.0e}" == "2e-05" and far.deviation < (0.37 / 77) ** 2 < far.tolerance
    assert f"{far.deviation:.0e}" == "7e-07"
