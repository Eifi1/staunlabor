"""The ball in the loop's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
loop of 15 cm and ball of 2 cm, the centre's circle of 14 cm; the least start
35.0 cm for the block (2.5 ρ), 37.8 cm for the solid ball (2.7 ρ), 39.7 cm for
the hollow one (2.83 ρ), 41.4 cm in a right-angled trough (2.9 ρ), 3.06 and 3.43
on rails at 0.8 of the width; the spin's 2/7, 28.6 %, 40 % and 44.4 %; the push
of six, three and naught weights for the block, 4.86 and 2.43 for the ball, the
jump from one on the flat; from the page's 36 cm the leave at 157.6°, 26.9 cm
up, 0.18 s of flight, the landing at 247.3°; under 14 cm back, from 10 cm at
73.4°; Mamola and Dittrich's 58 cm; the run's energy to a few billionths; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import loop_figures
from staunlabor.domain.experiments import loop_the_loop as loop

pytestmark = pytest.mark.unit

PAGE = loop.Loop()
G = loop.G


def _least(**kw: float | str) -> float:
    return loop.least_start_m(loop.Loop(**kw))  # type: ignore[arg-type]


def test_the_page_s_loop_is_15_cm_with_a_2_cm_ball_on_a_band_let_go_at_36_cm():
    assert PAGE.loop_m == 0.15 and PAGE.ball_m == 0.02 and PAGE.gap_m == 0.0
    assert PAGE.body == "solid" and PAGE.start_m == 0.36
    f = loop_figures(PAGE)
    assert f"{100 * f.path_m:.0f}" == "14" and f.lift_m == 0.01


def test_the_least_start_is_2_5_radii_for_the_block_2_7_for_the_ball_2_83_hollow():
    assert f"{100 * _least(body='block'):.1f}" == "35.0" and loop.least_ratio("block", 0.0) == 2.5
    assert f"{100 * _least():.1f}" == "37.8" and loop.least_ratio("solid", 0.0) == pytest.approx(2.7, rel=1e-15)
    assert f"{100 * _least(body='hollow'):.1f}" == "39.7"
    assert f"{loop.least_ratio('hollow', 0.0):.2f}" == "2.83"
    assert loop.least_ratio("hollow", 0.0) == pytest.approx(17 / 6, rel=1e-15)


def test_the_spin_takes_2_7_of_the_solid_ball_s_energy_40_percent_of_the_hollow_one_s():
    solid = loop_figures(PAGE)
    assert solid.spin_share == pytest.approx(2 / 7, rel=1e-15) and f"{100 * solid.spin_share:.1f}" == "28.6"
    hollow = loop_figures(loop.Loop(body="hollow"))
    assert f"{100 * hollow.spin_share:.0f}" == "40"
    assert loop_figures(loop.Loop(body="block")).spin == 0.0


def test_in_a_right_angled_trough_the_ball_rolls_on_r_over_root_2_and_needs_2_9_radii():
    trough = loop.Loop(gap_m=PAGE.ball_m / math.sqrt(2))
    assert f"{1000 * trough.gap_m:.1f}" == "14.1"
    f = loop_figures(trough)
    assert f.lift_m == pytest.approx(PAGE.ball_m / 2 / math.sqrt(2), rel=1e-15)
    assert f.spin == pytest.approx(2 * loop.spin_factor(PAGE), rel=1e-14)
    assert f"{100 * f.spin_share:.1f}" == "44.4"
    assert f.least_ratio == pytest.approx(2.9, rel=1e-14) and f"{100 * f.least_m:.1f}" == "41.4"


def test_on_rails_at_0_8_of_the_width_the_balls_need_3_06_and_3_43_radii():
    assert f"{loop.least_ratio('solid', 0.8):.2f}" == "3.06"
    assert f"{loop.least_ratio('hollow', 0.8):.2f}" == "3.43"
    assert loop.least_ratio("block", 0.8) == 2.5
    # The rails' share and the rolling radius say the same: (r/r_c)² = 1/(1 − share²).
    rails = loop.Loop(gap_m=0.8 * PAGE.ball_m)
    assert loop.spin_factor(rails) == pytest.approx(0.4 * (0.01 / loop.lift_m(rails)) ** 2, rel=1e-14)


def test_from_its_least_start_the_block_is_pushed_six_three_and_naught_weights():
    block = loop.Loop(body="block", start_m=_least(body="block"))
    f = loop_figures(block)
    assert f.foot_g == pytest.approx(6.0, rel=1e-15) and f.least_foot_g == 6.0
    assert f.side_g == pytest.approx(3.0, rel=1e-15) and f.top_g == pytest.approx(0.0, abs=1e-15)
    assert f.outcome == "through" and f.top_m_s == pytest.approx(math.sqrt(G * 0.14), rel=1e-15)
    # On the flat before the loop the push is the weight alone, then it jumps to six.
    track = loop.pieces(block)
    on_flat = track[2].from_m + track[2].length_m / 2
    assert loop.push_g(track, on_flat, 2.0) == 1.0


def test_the_solid_ball_is_slower_there_pushed_4_86_and_2_43_weights():
    f = loop_figures(loop.Loop(start_m=_least()))
    assert f"{f.foot_g:.2f}" == "4.86" and f"{f.side_g:.2f}" == "2.43"
    assert f.foot_g == pytest.approx(2 + 4 / 1.4, rel=1e-14) and f.least_foot_g == pytest.approx(34 / 7, rel=1e-15)


def test_the_push_round_the_circle_is_newton_s_law_with_the_energy():
    """``N/m = v²/ρ + g·cos φ`` with ``v²`` from the energy, the centre's height ``ρ·(1 − cos φ)``."""
    rho, kappa = loop.path_m(PAGE), loop.spin_factor(PAGE)
    for phi in (0.0, 30.0, 90.0, 120.0, 150.0):
        c = math.cos(math.radians(phi))
        v2 = 2 * G * (PAGE.start_m - rho * (1 - c)) / (1 + kappa)
        assert loop.normal_g(PAGE, phi) == pytest.approx((v2 / rho + G * c) / G, rel=1e-13)


def test_from_36_cm_the_solid_ball_leaves_at_157_6_degrees_and_lands_at_247_3():
    f = loop_figures(PAGE)
    assert f.outcome == "falls" and f.top_g is None and f.top_m_s is None
    assert f"{f.leave_deg:.1f}" == "157.6" and f"{100 * f.leave_m:.1f}" == "26.9"
    assert f"{f.flight_s:.2f}" == "0.18" and f"{f.land_deg:.1f}" == "247.3"
    assert loop.normal_g(PAGE, f.leave_deg) == pytest.approx(0.0, abs=1e-13)


def test_the_flight_meets_the_circle_after_four_v_sin_phi_over_g():
    """The flight's point by the stone's law, ``τ = 4·v·sin φ/g``, lies on the circle,
    and every point before it inside."""
    f = loop_figures(PAGE)
    rho, phi = f.path_m, math.radians(f.leave_deg)
    v = math.sqrt(-G * rho * math.cos(phi))
    tau = 4 * v * math.sin(phi) / G
    assert f.flight_s == pytest.approx(tau, rel=1e-14)

    def off_circle(t: float) -> float:
        x = rho * math.sin(phi) + v * math.cos(phi) * t
        y = -rho * math.cos(phi) + v * math.sin(phi) * t - G * t * t / 2
        return math.hypot(x, y) - rho

    assert off_circle(tau) == pytest.approx(0.0, abs=1e-15)
    assert all(off_circle(tau * k / 50) < 0 for k in range(1, 50))
    x = rho * math.sin(phi) + v * math.cos(phi) * tau
    y = rho * (1 - math.cos(phi)) + v * math.sin(phi) * tau - G * tau * tau / 2
    assert math.degrees(math.atan2(x, rho - y)) % 360 == pytest.approx(f.land_deg, rel=1e-14)


def test_a_block_from_twice_the_radius_leaves_where_the_centre_is_rho_plus_2h_over_3():
    block = loop.Loop(body="block", start_m=0.28)
    f = loop_figures(block)
    assert math.cos(math.radians(f.leave_deg)) == pytest.approx(-2 / 3, rel=1e-14)
    assert f"{f.leave_deg:.2f}" == "131.81" and f"{100 * f.leave_m:.1f}" == "23.3"
    assert f.leave_m == pytest.approx((0.14 + 2 * 0.28) / 3, rel=1e-14)


def test_below_the_loop_s_middle_it_rolls_back_from_10_cm_turning_at_73_4_degrees():
    f = loop_figures(loop.Loop(start_m=0.10))
    assert f.outcome == "back" and f.leave_deg is None and f.side_g is None
    assert f"{f.turn_deg:.1f}" == "73.4"
    # The middle is 14 cm up; from there exactly it turns at the side, with no push left.
    middle = loop.Loop(start_m=0.14)
    assert loop.outcome(middle) == "back" and f"{loop.turn_deg(middle):.1f}" == "90.0"


def test_a_start_within_a_millionth_counts_as_through_or_back():
    least, rho = _least(), loop.path_m(PAGE)
    assert loop.outcome(loop.Loop(start_m=least * (1 - 0.5e-6))) == "through"
    assert loop.outcome(loop.Loop(start_m=least * (1 - 2e-6))) == "falls"
    assert loop.outcome(loop.Loop(start_m=rho * (1 + 0.5e-6))) == "back"
    assert loop.outcome(loop.Loop(start_m=rho * (1 + 2e-6))) == "falls"


def test_mamola_and_dittrich_s_58_cm_is_2_9_radii_of_a_20_cm_loop():
    assert f"{100 * 2.9 * 0.2:.0f}" == "58"
    assert loop.least_ratio("solid", 1 / math.sqrt(2)) * 0.2 == pytest.approx(0.58, rel=1e-14)
    # They needed 91 cm: more than half as high again.
    assert 91 / 58 > 1.5


@pytest.mark.parametrize(
    "setup",
    [
        loop.Loop(),
        loop.Loop(body="block"),
        loop.Loop(start_m=0.10),
        loop.Loop(body="hollow", start_m=0.45),
        loop.Loop(gap_m=0.014, start_m=0.6),
    ],
)
def test_the_run_keeps_the_energy_to_a_few_billionths_and_ends_as_the_figures_say(setup: loop.Loop):
    course = loop.run(setup)
    track, kappa = loop.pieces(setup), loop.spin_factor(setup)
    worst = max(
        abs((1 + kappa) * v * v / 2 + G * loop.point(track, s)[1] - G * setup.start_m)
        for s, v in zip(course.s_m, course.v_m_s, strict=True)
    )
    assert worst < 5e-9 * G * setup.start_m
    expected = {"through": "through", "falls": "landed", "back": "back"}[loop.outcome(setup)]
    assert course.end == expected


def test_the_run_leaves_where_the_closed_form_says_and_lands_where_it_says():
    course = loop.run(PAGE)
    f = loop_figures(PAGE)
    assert course.leave_s is not None and course.end_s - course.leave_s == pytest.approx(f.flight_s, rel=1e-6)
    slope = loop.point(loop.pieces(PAGE), course.s_m[-1])[2]
    assert math.degrees(slope) == pytest.approx(f.leave_deg, rel=1e-12)
    landed = loop.moment(PAGE, course, course.end_s)
    assert landed.phase == "landed" and landed.push_g is None
    rho = f.path_m
    assert math.hypot(landed.x_m, landed.y_m - rho) == pytest.approx(rho, rel=1e-8)
    assert math.degrees(math.atan2(landed.x_m, rho - landed.y_m)) % 360 == pytest.approx(f.land_deg, rel=1e-6)
    flying = loop.moment(PAGE, course, (course.leave_s + course.end_s) / 2)
    assert flying.phase == "flight" and flying.slope_rad is None


def test_a_ball_through_runs_off_the_far_flat_one_rolling_back_stops_where_it_started():
    through = loop.run(loop.Loop(start_m=0.40))
    track = loop.pieces(loop.Loop(start_m=0.40))
    assert through.end == "through" and through.leave_s is None
    assert through.s_m[-1] == pytest.approx(track[-1].from_m + track[-1].length_m, abs=1e-9)
    back = loop.run(loop.Loop(start_m=0.10))
    assert back.end == "back" and abs(back.s_m[-1]) < 1e-6 and back.v_m_s[-1] == pytest.approx(0.0, abs=1e-9)
    at_rest = loop.moment(loop.Loop(start_m=0.10), back, back.end_s)
    assert at_rest.y_m == pytest.approx(0.10, abs=1e-6) and at_rest.push_g == pytest.approx(0.5, abs=1e-6)


def test_a_rolling_ball_turns_by_its_way_over_its_rolling_radius_a_block_lies_along_the_slope():
    course = loop.run(PAGE)
    i = len(course.t_s) // 2
    m = loop.moment(PAGE, course, course.t_s[i])
    assert m.turn_rad == pytest.approx(-course.s_m[i] / 0.01, rel=1e-12)
    block = loop.Loop(body="block", start_m=0.40)
    b = loop.moment(block, loop.run(block), 0.0)
    assert b.turn_rad == pytest.approx(-math.radians(loop.RAMP_DEG), rel=1e-15) == b.slope_rad


def test_the_track_is_continuous_and_its_slope_turns_once_round_the_loop():
    track = loop.pieces(PAGE)
    for before, after in itertools.pairwise(track):
        end = before.from_m + before.length_m
        x0, y0, s0, _ = loop.point((before,), end)
        x1, y1, s1, _ = loop.point(track, after.from_m)
        assert (x0, y0) == pytest.approx((x1, y1), abs=1e-12)
        assert math.cos(s0) == pytest.approx(math.cos(s1), abs=1e-12)
    assert loop.point(track, 0.0)[:2] == pytest.approx((track[0].x_m, PAGE.start_m), abs=1e-15)
    top = track[3].from_m + track[3].length_m / 2
    assert loop.point(track, top)[1] == pytest.approx(2 * 0.14, rel=1e-14)


def test_the_engine_refuses_what_no_loop_is():
    with pytest.raises(ValueError, match="5 cm to 1 m"):
        loop.Loop(loop_m=0.04)
    with pytest.raises(ValueError, match="four tenths"):
        loop.Loop(ball_m=0.07)
    with pytest.raises(ValueError, match="nine tenths"):
        loop.Loop(gap_m=0.019)
    with pytest.raises(ValueError, match="solid, hollow, block"):
        loop.Loop(body="cube")
    with pytest.raises(ValueError, match="above its bend"):
        loop.Loop(start_m=0.01)
    with pytest.raises(ValueError, match="above its bend"):
        loop.Loop(start_m=2.5)
    with pytest.raises(ValueError, match="nine tenths"):
        loop.least_ratio("solid", math.nan)


def test_the_six_checks_hold():
    found = results("loop")
    assert [r.key for r in found] == ["block", "solid", "ucsb", "vee", "six_g", "leaves"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("loop")}
    assert f"{100 * found['block'].expected:.1f}" == "35.0" and found["block"].setting["start_m"] == 0.35
    assert f"{100 * found['solid'].expected:.1f}" == "37.8" and found["solid"].setting["start_m"] == 0.378
    ucsb = found["ucsb"]
    assert f"{100 * ucsb.expected:.2f}" == "45.51" and f"{ucsb.expected:.3f}" == "0.455"
    assert f"{1000 * float(ucsb.setting['gap_m']):.1f}" == "23.7" and ucsb.setting["start_m"] == 0.505
    assert f"{100 * (0.505 / ucsb.expected - 1):.0f}" == "11"
    # The source's 0.76 R above the top.
    assert f"{0.5 + 0.2 * 0.025**2 / 0.022**2:.2f}" == "0.76"
    vee = found["vee"]
    assert vee.expected == pytest.approx(2.9, rel=1e-15) and vee.setting["loop_m"] == 0.2
    assert f"{1000 * float(vee.setting['gap_m']):.1f}" == "14.1" and vee.setting["start_m"] == 0.58
    assert found["six_g"].expected == 6.0
    leaves = found["leaves"]
    assert f"{leaves.expected:.2f}" == "131.81" and leaves.setting["start_m"] == pytest.approx(0.28, rel=1e-15)
