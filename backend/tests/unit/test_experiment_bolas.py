"""The engine of the bola round a post against the physics its page states.

Every figure in the page's sentences is asserted here: the start's 15 m/s, one turn a second, 1.2 m of cord, a post 10 cm
across; 6.9, 11.4 and 18.1 m/s left across the cords, two balls one way and one the other; 0.79, 1.36 and 2.07 s; 3.6 turns;
17 times as many turns a second at the end, 1.5 to 26 for the second ball; 72 % of the time for the first half of the turns;
60 % of the energy, half of it without a spin; a pull of at least four times the weight. The winding against Newton's law
stepped in small times, the slack flight, the refusals, and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bolas_figures
from staunlabor.domain.experiments import bolas_wrap as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
CORNERS = [
    PAGE,
    replace(PAGE, spin_s=0.0),
    replace(PAGE, spin_s=0.0, angle_deg=0.0),
    replace(PAGE, angle_deg=30.0),
    engine.Setup(speed_m_s=5.0, spin_s=4.0, cord_m=1.5, post_m=0.03, angle_deg=120.0),
    engine.Setup(speed_m_s=25.0, spin_s=0.0, cord_m=0.6, post_m=0.15, angle_deg=10.0),
]


def test_the_page_starts_with_half_of_eight_feet_of_cord_and_a_post_ten_centimetres_across():
    assert (PAGE.speed_m_s, PAGE.spin_s, PAGE.cord_m, 2 * PAGE.post_m, PAGE.angle_deg) == (15.0, 1.0, 1.2, 0.1, 75.0)
    assert round(8 * 0.3048 / 2, 1) == PAGE.cord_m
    assert engine.BALL_M == 0.035
    assert 40 / PAGE.speed_m_s * PAGE.spin_s == pytest.approx(2.7, abs=0.05)  # "some three turns on 40 m"


def test_two_balls_go_round_one_way_and_one_the_other():
    f = bolas_figures(PAGE)
    assert [f"{b.across_m_s:.1f}" for b in f.balls] == ["-6.9", "11.4", "18.1"]
    assert (f.left, f.right, f.wound) == (2, 1, 3)
    assert [f"{b.wound_s:.2f}" for b in f.balls] == ["2.07", "1.36", "0.79"]
    assert f"{f.run_s:.1f}" == "2.1" and f"{f.before_s:.2f}" == "0.11"


def test_the_check_tiles_sums_by_hand_hold():
    f = bolas_figures(PAGE)
    free = PAGE.cord_m / f.quicker
    assert (f"{100 * free:.1f}", f"{PAGE.cord_m - free:.3f}") == ("6.9", "1.131")
    assert (f"{2 * math.pi * PAGE.post_m:.3f}", f"{free / PAGE.post_m:.3f}") == ("0.314", "1.375")
    third = f.balls[2]
    assert f"{third.across_m_s * third.wound_s:.3f}" == "14.353"
    assert [f"{math.sin(math.radians(a)) ** 2:.3f}" for a in (75, 195, 315)] == ["0.933", "0.067", "0.500"]
    assert f"{f.balls[1].taut_s:.2f}" == "0.10" and [b.taut_s for b in (f.balls[0], third)] == [0, 0]


def test_every_cord_goes_round_as_often_however_fast_its_ball():
    turns = {round(abs(engine.place(PAGE, k, 3.0).turns), 9) for k in range(3)}
    assert len(turns) == 1 and f"{turns.pop():.1f}" == "3.6"
    assert bolas_figures(replace(PAGE, speed_m_s=25.0)).turns == bolas_figures(PAGE).turns


def test_a_ball_goes_round_seventeen_times_as_often_at_the_end_at_the_same_speed():
    f = bolas_figures(PAGE)
    assert int(f.quicker) == 17
    start = f.balls[1].across_m_s / (2 * math.pi * PAGE.cord_m)
    assert (f"{start:.1f}", f"{start * f.quicker:.0f}") == ("1.5", "26")


def test_the_first_half_of_the_turns_takes_72_percent_of_the_time():
    f = bolas_figures(PAGE)
    assert f"{f.half_time:.0%}" == "72%"
    ball = f.balls[2]
    half = engine.place(PAGE, 2, ball.taut_s + f.half_time * (ball.wound_s - ball.taut_s))
    assert half.turns == pytest.approx(f.turns / 2)


def test_the_cords_leave_60_percent_of_the_energy_and_half_of_it_without_a_spin():
    assert f"{bolas_figures(PAGE).kept:.0%}" == "60%"
    for angle in (0.0, 17.0, 75.0, 120.0):
        assert bolas_figures(replace(PAGE, spin_s=0.0, angle_deg=angle)).kept == pytest.approx(0.5)
        round_, on = 2 * math.pi * PAGE.cord_m, PAGE.speed_m_s
        says = (2 * round_**2 + on**2) / (2 * (round_**2 + on**2))  # the page's formula
        assert bolas_figures(replace(PAGE, angle_deg=angle)).kept == pytest.approx(says)


def test_the_speeds_across_add_up_to_the_spin_s_alone():
    for setup in CORNERS:
        added = sum(engine.ball(setup, k).across_m_s for k in range(3))
        assert added == pytest.approx(3 * 2 * math.pi * setup.spin_s * setup.cord_m, abs=1e-9)


def test_all_go_the_same_way_once_the_balls_turn_faster_than_the_bola_flies():
    for angle in range(0, 121, 5):
        assert bolas_figures(replace(PAGE, spin_s=2.0, angle_deg=angle)).left == 3  # 15.1 m/s round, 15 on
        without = bolas_figures(replace(PAGE, spin_s=0.0, angle_deg=angle))
        assert without.right >= 1 and without.left >= 1
    assert 2 * math.pi * 2.0 * PAGE.cord_m > PAGE.speed_m_s


def test_the_cords_pull_at_least_four_times_the_balls_weight():
    slowest = min(abs(b.across_m_s) for b in bolas_figures(PAGE).balls)
    assert 4 < slowest**2 / PAGE.cord_m / engine.G0 < 4.2
    assert not any(b.sags for b in bolas_figures(PAGE).balls)
    assert f"{math.sqrt(engine.G0 * PAGE.cord_m):.1f}" == "3.4"
    assert any(b.sags for b in bolas_figures(replace(PAGE, speed_m_s=5.0, spin_s=0.0)).balls)


def test_a_ball_goes_nowhere_or_into_the_post_when_nothing_is_left_across_its_cord():
    ahead = bolas_figures(replace(PAGE, spin_s=0.0, angle_deg=0.0))
    assert [b.fate for b in ahead.balls] == ["hangs", "winds", "winds"]
    assert engine.place(replace(PAGE, spin_s=0.0, angle_deg=0.0), 0, 1.0).phase == "rests"
    setup = replace(PAGE, angle_deg=30.0)
    behind = bolas_figures(setup)
    assert [b.fate for b in behind.balls] == ["winds", "strikes", "winds"]
    at = engine.place(setup, 1, 2.0)
    assert math.hypot(at.x, at.y) == pytest.approx(setup.post_m + engine.BALL_M)
    assert (behind.run_s, behind.wound) == (engine.LONGEST_S, 1)


def test_a_slack_ball_flies_straight_and_the_cord_is_taut_again_on_the_same_circle():
    ball = engine.ball(PAGE, 1)
    a, b, c = (engine.place(PAGE, 1, part * ball.taut_s) for part in (0.0, 0.5, 1.0))
    assert (b.x, b.y) == pytest.approx(((a.x + c.x) / 2, (a.y + c.y) / 2))
    assert math.hypot(c.x, c.y) == pytest.approx(math.hypot(PAGE.cord_m, PAGE.post_m))
    assert b.phase == "slack" and math.hypot(b.x, b.y) < PAGE.cord_m


def test_no_ball_ever_jumps_and_its_cord_is_never_longer_than_it_is():
    for setup in CORNERS:
        f = bolas_figures(setup)
        for k, ball in enumerate(f.balls):
            for t in (0.0, ball.taut_s, ball.wound_s or 1.0):
                a, b = engine.place(setup, k, t - 1e-9), engine.place(setup, k, t + 1e-9)
                assert math.hypot(a.x - b.x, a.y - b.y) < 1e-6
            for i in range(60):
                at = engine.place(setup, k, -f.before_s + i / 59 * (f.before_s + f.run_s))
                far = math.hypot(at.x - at.foot_x, at.y - at.foot_y)
                assert far <= math.hypot(setup.cord_m, setup.post_m) + 1e-9
                if at.phase == "winds":
                    assert far == pytest.approx(at.free_m)
    assert math.hypot(0.6, 0.15) / 0.6 < 1.032  # the 3 % the docstring names


@pytest.mark.parametrize("k", [0, 2])
def test_newton_s_law_stepped_in_small_times_winds_a_ball_as_the_engine_does(k):
    """The pull ``v²/s`` along the tangent from the ball to the rim, nothing of the winding put in; both ways round."""
    ball, a = engine.ball(PAGE, k), PAGE.post_m
    way = math.copysign(1, ball.across_m_s)
    p0 = engine.place(PAGE, k, 0.0)
    ux, uy = (p0.x - p0.foot_x) / PAGE.cord_m, (p0.y - p0.foot_y) / PAGE.cord_m
    s = (p0.x, p0.y, -ball.across_m_s * uy, ball.across_m_s * ux)

    def slope(q):
        x, y, vx, vy = q
        far2 = x * x + y * y
        free = math.sqrt(far2 - a * a)
        fx, fy = a * (a * x + way * free * y) / far2, a * (a * y - way * free * x) / far2
        pull = (vx * vx + vy * vy) / free**2
        return vx, vy, pull * (fx - x), pull * (fy - y)

    end, steps = 0.9 * ball.wound_s, 20_000
    dt = end / steps
    for _ in range(steps):
        k1 = slope(s)
        k2 = slope(tuple(p + dt / 2 * q for p, q in zip(s, k1, strict=True)))
        k3 = slope(tuple(p + dt / 2 * q for p, q in zip(s, k2, strict=True)))
        k4 = slope(tuple(p + dt * q for p, q in zip(s, k3, strict=True)))
        s = tuple(p + dt / 6 * (e + 2 * f + 2 * g + h) for p, e, f, g, h in zip(s, k1, k2, k3, k4, strict=True))
    at = engine.place(PAGE, k, end)
    assert (s[0], s[1]) == pytest.approx((at.x, at.y), abs=1e-6)
    assert math.hypot(s[2], s[3]) == pytest.approx(abs(ball.across_m_s), rel=1e-8)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_m_s": 0.0}, "5 to 25 m/s"),
        ({"spin_s": 5.0}, "0 to 4 times"),
        ({"cord_m": 2.0}, "0.6 to 1.5 m"),
        ({"post_m": 0.0}, "3 to 15 cm"),
        ({"angle_deg": math.nan}, "0 to 120 degrees"),
    ],
)
def test_a_setup_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_fourth_ball_and_a_time_that_is_no_number_are_refused():
    with pytest.raises(ValueError, match="0, 1 and 2"):
        engine.ball(PAGE, 3)
    with pytest.raises(ValueError, match="time is a number"):
        engine.place(PAGE, 0, math.nan)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("bolas")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"across": "14.489", "half": "0.500", "slack": "0.102", "kept_speed": "18.146", "turns": "3.601"}
    assert {key: f"{checked[key].expected:.3f}" for key in said} == said
    assert f"{checked['winding_time'].expected:.3f}" == "0.791"
