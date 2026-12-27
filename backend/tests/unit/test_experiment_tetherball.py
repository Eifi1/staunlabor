"""The engine of the cord that winds up against the physics its page states.

Every figure in the page's sentences is asserted here: the page's ball of 270 g on 2.5 m of cord at 5 m/s, a pole 10 cm
across; at half the cord 10 m/s and four times the energy through the tube, 3.4 J to 13.5 J, 10.1 J from the hand, 5 m/s
and the same 3.4 J round the pole; angular momentum 3.38 kept and halved to 1.69; four and two times the turns a second;
the pull 2.7 N to 21.6 N and 5.4 N; 9.4 s, 5.5 and 4.0 times round; the slant of 2 %, 0.04 % and at most 1 % left out. Both
paths against Newton's law stepped in small times, the refusals, and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tether_winding as engine
from staunlabor.domain.experiments import tetherball_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
CORNERS = [
    PAGE,
    engine.Setup(mass_kg=0.05, cord_m=1.0, pole_m=0.1, speed_m_s=6.0, left=0.3),
    engine.Setup(mass_kg=1.0, cord_m=3.0, pole_m=0.02, speed_m_s=2.0, left=0.9),
]


def test_the_page_starts_with_a_volleyball_on_eight_feet_of_cord():
    assert (PAGE.mass_kg, PAGE.cord_m, PAGE.pole_m, PAGE.speed_m_s, PAGE.left) == (0.27, 2.5, 0.05, 5.0, 0.5)
    assert 0.26 <= PAGE.mass_kg <= 0.28 and 8 * 0.3048 < PAGE.cord_m < 10 * 0.3048


def test_at_the_start_the_two_balls_are_alike():
    for setup in CORNERS:
        f = tetherball_figures(setup, setup.cord_m)
        assert f.tube == f.pole and f.work_j == 0


def test_at_half_the_cord_the_pulled_ball_is_twice_as_fast_and_the_wound_one_as_fast_as_before():
    f = tetherball_figures(PAGE, 1.25)
    assert (f.tube.speed_m_s, f.pole.speed_m_s) == (10.0, 5.0)
    assert (f"{f.tube.energy_j:.1f}", f"{f.pole.energy_j:.1f}", f"{f.work_j:.1f}") == ("13.5", "3.4", "10.1")
    assert f.tube.energy_j == pytest.approx(4 * f.pole.energy_j)
    assert (round(f.tube.momentum, 3), round(f.pole.momentum, 4)) == (3.375, 1.6875)


def test_the_turns_a_second_double_round_the_pole_too_and_grow_fourfold_through_the_tube():
    start, half = tetherball_figures(PAGE, 2.5), tetherball_figures(PAGE, 1.25)
    assert half.pole.turns_s == pytest.approx(2 * start.pole.turns_s)
    assert half.tube.turns_s == pytest.approx(4 * start.tube.turns_s)
    assert [f"{b.turns_s:.2f}" for b in (start.pole, half.pole, half.tube)] == ["0.32", "0.64", "1.27"]


def test_the_cord_pulls_eight_times_as_hard_in_the_tube_and_twice_round_the_pole():
    start, half = tetherball_figures(PAGE, 2.5), tetherball_figures(PAGE, 1.25)
    assert [f"{b.pull_n:.1f}" for b in (start.pole, half.tube, half.pole)] == ["2.7", "21.6", "5.4"]
    assert [f"{f.torque_n_m:.3f}" for f in (start, half)] == ["0.135", "0.270"]


def test_the_run_takes_9_4_seconds_and_goes_5_5_and_4_times_round():
    f = tetherball_figures(PAGE, 1.25)
    assert f"{f.end_s:.1f}" == "9.4"
    assert (f"{f.tube.turns:.1f}", f"{f.pole.turns:.1f}") == ("5.5", "4.0")
    assert engine.cord_at(PAGE, 0) == 2.5 and engine.cord_at(PAGE, f.end_s) == 1.25 == engine.cord_at(PAGE, 1000)


def test_the_inward_motion_left_out_adds_0_04_percent_here_and_one_percent_at_most():
    slant = PAGE.pole_m / PAGE.cord_m
    assert (slant, round(slant**2, 6)) == (0.02, 0.0004)
    assert round(math.degrees(math.atan(slant))) == 1  # so far from a right angle
    assert (engine.POLE_M[1] / engine.CORD_M[0]) ** 2 == pytest.approx(0.01)


def test_the_ball_round_the_pole_moves_across_its_cord_and_the_pulled_one_slants_inwards():
    for setup in CORNERS:
        for part in (1.0, 0.95, 0.9):
            for way, slant in (("pole", 0.0), ("tube", setup.pole_m / setup.cord_m)):
                at = engine.place(setup, way, part * setup.cord_m)
                cord = (at.foot_x - at.x, at.foot_y - at.y)
                assert math.hypot(*cord) == pytest.approx(part * setup.cord_m)
                along = (cord[0] * at.along_x + cord[1] * at.along_y) / math.hypot(*cord)
                assert along == pytest.approx(slant / math.hypot(1, slant), abs=1e-12)


@pytest.mark.parametrize("way", engine.WAYS)
def test_the_places_follow_one_another_at_the_speed_the_page_shows(way):
    """The path read off :func:`place` a ten-thousandth of a second apart: its speed and its direction."""
    for setup in CORNERS:
        dt = 1e-4
        for part in (0.2, 0.5, 0.8):
            t = part * engine.end_s(setup)
            a, b = (engine.place(setup, way, engine.cord_at(setup, t + s * dt)) for s in (-1, 1))
            cord = engine.cord_at(setup, t)
            here, ball = engine.place(setup, way, cord), engine.ball(setup, way, cord)
            vx, vy = (b.x - a.x) / (2 * dt), (b.y - a.y) / (2 * dt)
            slant = setup.pole_m / setup.cord_m if way == "tube" else 0.0
            assert math.hypot(vx, vy) == pytest.approx(ball.speed_m_s * math.hypot(1, slant), rel=1e-5)
            assert vx * here.along_x + vy * here.along_y == pytest.approx(math.hypot(vx, vy), rel=1e-8)


def test_the_hand_s_work_is_its_pull_times_the_cord_drawn_in():
    for setup in CORNERS:
        end, steps = setup.cord_m * setup.left, 4000
        width = (setup.cord_m - end) / steps
        work = sum(engine.ball(setup, "tube", end + (k + 0.5) * width).pull_n * width for k in range(steps))
        assert work == pytest.approx(tetherball_figures(setup, end).work_j, rel=1e-5)


def test_a_central_pull_stepped_in_small_times_speeds_the_ball_up_as_the_engine_says():
    """Newton's law for the tube, the pull ``m·(v₀·ℓ₀)²·(1 + (a/ℓ₀)²)/r³`` that draws the cord in as the pole does."""
    cord, slant = PAGE.cord_m, PAGE.pole_m / PAGE.cord_m
    strength = (PAGE.speed_m_s * cord) ** 2 * (1 + slant**2)
    x, y, vx, vy = cord, 0.0, -slant * PAGE.speed_m_s, PAGE.speed_m_s
    steps = 200_000
    dt = engine.end_s(PAGE) / steps
    for _ in range(steps):  # leapfrog
        r4 = (x * x + y * y) ** 2
        vx, vy = vx - strength * x / r4 * dt / 2, vy - strength * y / r4 * dt / 2
        x, y = x + vx * dt, y + vy * dt
        r4 = (x * x + y * y) ** 2
        vx, vy = vx - strength * x / r4 * dt / 2, vy - strength * y / r4 * dt / 2
    at = engine.place(PAGE, "tube", 1.25)
    assert math.hypot(x, y) == pytest.approx(1.25, rel=1e-5)
    assert (x, y) == pytest.approx((at.x, at.y), abs=1e-3)
    assert (x * vy - y * vx) / math.hypot(x, y) == pytest.approx(10.0, rel=1e-5)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"mass_kg": 0.0}, "0.05 to 1 kg"),
        ({"cord_m": 4.0}, "1 to 3 m"),
        ({"pole_m": 0.0}, "2 to 10 cm"),
        ({"speed_m_s": math.nan}, "2 to 6 m/s"),
        ({"left": 1.0}, "0.3 to 0.9"),
    ],
)
def test_a_setup_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_strange_way_a_cord_of_naught_and_a_time_before_the_start_are_refused():
    with pytest.raises(ValueError, match="one of tube, pole"):
        engine.turned(PAGE, "wheel", 1.0)
    for cord in (0.0, 2.6, math.inf):
        with pytest.raises(ValueError, match="more than naught"):
            tetherball_figures(PAGE, cord)
    with pytest.raises(ValueError, match="naught or more"):
        engine.cord_at(PAGE, -1.0)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("tetherball")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"pulled": "9.375", "faster": "4.000", "wound": "3.125", "involute": "1.251", "winding_time": "9.375"}
    assert {key: f"{checked[key].expected:.3f}" for key in said} == said
    assert f"{checked['taken'].expected:.4f}" == "1.6875"
