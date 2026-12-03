"""The Pulfrich pendulum: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import pulfrich as e

pytestmark = pytest.mark.unit

EXHIBIT = e.Pulfrich()
TIMES = tuple(k * 0.0371 - 0.9 for k in range(120))
PENDULUMS = (
    EXHIBIT,
    e.Pulfrich(eye="right"),
    e.Pulfrich(length_m=0.6, amplitude_m=0.3, distance_m=4.0, density=2.0),
    e.Pulfrich(length_m=2.0, amplitude_m=0.05, distance_m=1.0, density=0.3, eye="right"),
)


def _on_line(eye_x: float, through_x: float, distance: float, point: tuple[float, float]) -> float:
    """How far ``point`` lies off the line from the eye at ``(eye_x, 0)``
    through ``(through_x, distance)``: the cross product over the line's length."""
    dx, dz = through_x - eye_x, distance
    px, pz = point[0] - eye_x, point[1]
    return abs(dx * pz - dz * px) / math.hypot(dx, dz)


@pytest.mark.parametrize("p", PENDULUMS)
def test_the_bob_is_seen_where_both_lines_of_sight_pass(p: e.Pulfrich):
    for t in TIMES:
        left, right = e.eyes_see_m(p, t)
        seen = e.seen_m(p, t)
        assert _on_line(-e.EYES_M / 2, left, p.distance_m, seen) < 1e-12, t
        assert _on_line(e.EYES_M / 2, right, p.distance_m, seen) < 1e-12, t


@pytest.mark.parametrize("p", PENDULUMS)
def test_the_eye_behind_the_glass_sees_the_bob_where_it_was_the_delay_before(p: e.Pulfrich):
    lag = e.delay_s(p.density)
    for t in TIMES:
        left, right = e.eyes_see_m(p, t)
        late, bare = (left, right) if p.eye == "left" else (right, left)
        assert bare == e.swing_m(p, t)
        assert late == e.swing_m(p, t - lag)


def test_with_the_glass_on_the_left_eye_the_bob_is_seen_behind_going_right_and_in_front_going_left():
    period = e.period_s(EXHIBIT.length_m)
    for k in range(1, 40):
        t = period * k / 80  # a moment of the first half of a swing ...
        if abs(t - period / 4) < 0.02:
            continue  # ... away from where it turns
        going_right = math.cos(e.omega_rad_s(EXHIBIT.length_m) * (t - e.lag_s(EXHIBIT) / 2)) > 0
        assert (e.depth_m(EXHIBIT, t) > 0) == going_right, t
        # On the right eye the other way round.
        assert (e.depth_m(e.Pulfrich(eye="right"), t) < 0) == going_right, t


def test_the_glass_on_the_other_eye_mirrors_the_path_half_a_swing_on():
    right = e.Pulfrich(eye="right")
    half = e.period_s(EXHIBIT.length_m) / 2
    for t in TIMES:
        x, z = e.seen_m(right, t)
        mx, mz = e.seen_m(EXHIBIT, t + half)
        assert x == pytest.approx(-mx, abs=1e-12)
        assert z == pytest.approx(mz, abs=1e-12)
    assert e.turn_m2(right) == pytest.approx(-e.turn_m2(EXHIBIT), rel=1e-12)


def test_without_a_glass_or_with_a_clear_one_the_bob_is_seen_on_its_straight_path():
    for p in (e.Pulfrich(eye="none"), e.Pulfrich(density=0.0), e.Pulfrich(density=0.0, eye="right")):
        for t in TIMES:
            x, z = e.seen_m(p, t)
            # Sideways by way of the left eye's line, −b/2 + (x + b/2): to a rounding.
            assert x == pytest.approx(e.swing_m(p, t), abs=1e-15)
            assert z == p.distance_m
        assert e.turn_m2(p) == 0.0
        shown = e.figures(p)
        assert (shown.sense, shown.delay_s, shown.shift_m, shown.depth_m) == ("none", 0.0, 0.0, 0.0)


@pytest.mark.parametrize("p", PENDULUMS)
def test_the_oval_s_far_and_near_ends_are_the_deepest_and_shallowest_seen_over_a_swing(p: e.Pulfrich):
    period = e.period_s(p.length_m)
    depths = [e.depth_m(p, period * k / 20000) for k in range(20000)]
    shown = e.figures(p)
    assert max(depths) == pytest.approx(shown.farthest_m, rel=1e-6)
    assert min(depths) == pytest.approx(-shown.nearest_m, rel=1e-6)
    # The largest shift, 2A·sin(ωΔt/2), found as the largest over the swing.
    shifts = [abs(e.swing_m(p, t) - e.swing_m(p, t - e.lag_s(p))) for t in (period * k / 20000 for k in range(20000))]
    assert max(shifts) == pytest.approx(shown.shift_m, rel=1e-6)


def test_the_page_s_pendulum_swings_in_2_01_s_and_passes_the_middle_at_0_63_m_s():
    shown = e.figures(EXHIBIT)
    assert round(shown.period_s, 2) == 2.01
    assert round(shown.speed_m_s, 2) == 0.63
    # From end to end, 40 cm.
    assert 2 * EXHIBIT.amplitude_m == 0.4


def test_a_glass_of_density_1_lets_a_tenth_through_and_delays_15_ms_one_of_2_a_hundredth_and_30_ms():
    assert e.light_share(1.0) == pytest.approx(0.1)
    assert e.delay_s(1.0) == 0.015
    assert e.light_share(2.0) == pytest.approx(0.01)
    assert e.delay_s(2.0) == pytest.approx(0.030)
    # Straight in the density: the model's line.
    assert e.delay_s(0.5) == pytest.approx(e.delay_s(1.0) / 2)
    # A light glass of density 0.1 lets 79 % through.
    assert round(100 * e.light_share(0.1)) == 79


def test_the_page_s_oval_is_35_cm_behind_and_26_cm_in_front_61_cm_deep_clockwise_from_above():
    shown = e.figures(EXHIBIT)
    # In 15 ms the bob in the middle moves 9.4 mm.
    assert round(shown.shift_m * 1000, 1) == 9.4
    assert round(shown.farthest_m * 100) == 35
    assert round(shown.nearest_m * 100) == 26
    assert round(shown.depth_m * 100) == 61
    assert shown.sense == "clockwise"
    # The moment the bare eye sees the bob in the middle, swinging right: 35 cm behind.
    assert round(e.depth_m(EXHIBIT, 0.0) * 100) == 35
    # Half a swing later, swinging left: 26 cm in front.
    assert round(e.depth_m(EXHIBIT, e.period_s(1.0) / 2) * 100) == -26
    assert e.figures(e.Pulfrich(eye="right")).sense == "anticlockwise"


def test_under_a_glass_of_density_2_the_oval_reaches_85_cm_behind_and_46_cm_in_front():
    shown = e.figures(e.Pulfrich(density=2.0))
    assert round(shown.delay_s * 1000) == 30
    assert round(shown.farthest_m * 100) == 85
    assert round(shown.nearest_m * 100) == 46


def test_the_depth_is_naught_where_the_bob_turns_at_the_end_of_its_swing():
    period = e.period_s(EXHIBIT.length_m)
    turn = period / 4 + e.lag_s(EXHIBIT) / 2
    assert e.depth_m(EXHIBIT, turn) == pytest.approx(0.0, abs=1e-12)
    assert e.depth_m(EXHIBIT, turn + period / 2) == pytest.approx(0.0, abs=1e-12)


def test_for_a_light_glass_the_depth_is_the_speed_times_the_delay_over_the_eyes_distance_times_d():
    light = e.Pulfrich(density=0.1)
    shown = e.figures(light)
    law = light.distance_m * shown.speed_m_s * shown.delay_s / e.EYES_M
    assert (shown.farthest_m + shown.nearest_m) / 2 == pytest.approx(law, rel=1e-3)
    # Its oval 6.0 cm deep.
    assert round(shown.depth_m * 100, 1) == 6.0


def test_the_lines_of_sight_cross_behind_for_uncrossed_pictures_in_front_for_crossed_ones():
    # The left eye's picture left of the right eye's: behind.
    assert e.crossing_m(-0.01, 0.0, 2.0)[1] > 2.0
    assert e.crossing_m(0.0, -0.01, 2.0)[1] < 2.0
    assert e.crossing_m(0.2, 0.2, 2.0) == (0.2, 2.0)
    with pytest.raises(ValueError, match="cross"):
        e.crossing_m(-0.07, 0.0, 2.0)


def test_the_engine_refuses_what_no_pendulum_or_glass_is():
    for bad in (
        {"length_m": 0.1},
        {"length_m": 11.0},
        {"amplitude_m": 0.0},
        {"amplitude_m": 0.6},
        {"distance_m": 0.4},
        {"distance_m": 21.0},
        {"density": -0.1},
        {"density": 4.5},
        {"eye": "both"},
        # A wide, fast swing under a dark glass: the pictures 10 cm apart, more than the eyes.
        {"length_m": 2.0, "amplitude_m": 1.0, "density": 3.0},
    ):
        with pytest.raises(ValueError):
            e.Pulfrich(**bad)  # type: ignore[arg-type]


def test_the_six_check_cases_hold_with_the_numbers_their_words_give():
    found = checks.results("pulfrich")
    assert [r.key for r in found] == ["clockwise", "anticlockwise", "delay", "middle", "small_delay", "ends"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in found}
    assert by_key["clockwise"].expected == -1.0 and by_key["clockwise"].setting["eye"] == "left"
    assert by_key["anticlockwise"].expected == 1.0 and by_key["anticlockwise"].setting["eye"] == "right"
    assert by_key["delay"].expected == 15.0
    # The bob in the middle, the dark eye's picture 9.4 mm behind: 35 cm behind the plane.
    assert round(by_key["middle"].expected * 100, 1) == 35.0
    assert by_key["middle"].setting["t_s"] == 0.0
    # 2 m · 0.63 m/s · 1.5 ms / 63 mm = 2.98 cm.
    assert round(by_key["small_delay"].expected * 100, 2) == 2.98
    assert by_key["small_delay"].setting["density"] == 0.1
    # A quarter of 2.006 s and half of 15 ms.
    assert round(by_key["ends"].setting["t_s"], 4) == 0.5091


def test_the_figures_the_checks_and_the_model_s_words_give():
    period = e.period_s(EXHIBIT.length_m)
    omega = e.omega_rad_s(EXHIBIT.length_m)
    # The left eye sees the bob in the middle 9.4 mm to the left, the right eye at 0.
    left, right = e.eyes_see_m(EXHIBIT, 0.0)
    assert (round(left * 1000, 1), right) == (-9.4, 0.0)
    # The lines meet at 1.175 of their length to the plane: 2.350 m away, 35.0 cm behind.
    assert round(e.seen_m(EXHIBIT, 0.0)[1] / EXHIBIT.distance_m, 3) == 1.175
    assert round(e.seen_m(EXHIBIT, 0.0)[1], 3) == 2.350
    # Under the light glass, 1.5 ms: the bob moves 0.94 mm.
    light = e.figures(e.Pulfrich(density=0.1))
    assert round(light.delay_s * 1000, 1) == 1.5
    assert round(light.speed_m_s * light.delay_s * 1000, 2) == 0.94
    # The bob turns at the right end after a quarter swing, 0.502 s; 7.5 ms on, held at 0.509 s.
    assert round(period / 4, 3) == 0.502
    assert round(e.lag_s(EXHIBIT) / 2 * 1000, 1) == 7.5
    assert round(period / 4 + e.lag_s(EXHIBIT) / 2, 3) == 0.509
    # The page's pendulum: 1 m long, 2 m away; D/b = 2 m / 63 mm, 32 times.
    assert (EXHIBIT.length_m, EXHIBIT.distance_m, e.EYES_M) == (1.0, 2.0, 0.063)
    assert round(EXHIBIT.distance_m / e.EYES_M) == 32
    # Gravity as the legend gives it, and the speed in the middle as A·ω.
    assert round(e.G, 2) == 9.81
    assert e.figures(EXHIBIT).speed_m_s == pytest.approx(EXHIBIT.amplitude_m * omega)
