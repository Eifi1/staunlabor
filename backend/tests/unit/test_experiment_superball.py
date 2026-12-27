"""The engine of the ball that turns back against the physics its page states.

Every figure in the page's sentences is asserted here: the page's super ball, grip 0.76 and bounciness 0.96 (√0.92 rounded),
back after three bounces with 67 % of its speed; the ideal ball's 43 %, 63 % backwards and 97 % backwards, 3/7, 31/49 and
333/343; the smooth ball out on the other side; the grip of 0.36 from which a ball turns under the table; the friction it
takes, 0.52 and at 30 degrees about 1; the room, the table, the ball and the hand that are assumed. A bounce against angular
momentum and energy, the flight against small steps of time, the refusals, and the checks with what their sources say.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import superball as checks
from staunlabor.domain.experiments import superball_bounce as engine
from staunlabor.domain.experiments import superball_figures, superball_place

pytestmark = pytest.mark.unit

PAGE = engine.Throw()
IDEAL = replace(PAGE, grip=1.0, lift=1.0)
SMOOTH = replace(PAGE, grip=-1.0)


def _parts(throw: engine.Throw) -> list[float]:
    """The speed along the floor on every leg, over the throw's."""
    legs = engine.flight(throw)[0]
    return [leg.v_m_s / legs[0].v_m_s for leg in legs]


def _after_two(grip: float) -> float:
    v, edge = engine.bounce(1.0, 0.0, grip, "floor")
    return engine.bounce(v, edge, grip, "table")[0]


def test_the_page_starts_with_cross_s_super_ball_thrown_without_spin():
    assert (PAGE.speed_m_s, PAGE.angle_deg, PAGE.spin_s, PAGE.grip, PAGE.lift) == (8.0, 45.0, 0.0, 0.76, 0.96)
    assert round(math.sqrt(0.92), 2) == 0.96


def test_the_room_the_table_the_ball_and_the_hand_are_the_page_s():
    assert (engine.GAP_M, engine.TABLE_M, 2 * engine.RADIUS_M, engine.HAND_M) == (0.70, 1.60, 0.05, 0.45)


def test_the_super_ball_comes_back_after_floor_table_and_floor():
    f = superball_figures(PAGE)
    assert (f.outcome, f.bounces) == ("back", 3)
    assert [leg.start for leg in engine.flight(PAGE)[0]] == ["hand", "floor", "table", "floor"]
    assert f"{100 * f.along:.0f}" == "-67" and f"{100 * f.kept:.0f}" == "66"
    # The whole throw takes less than half a second; the ball is below the tabletop at the table's edge.
    assert 0.4 < f.end_s < 0.5 and 0.6 < f.end_height_m < engine.GAP_M - engine.RADIUS_M


def test_the_ideal_ball_goes_43_then_63_backwards_then_97_backwards():
    parts = _parts(IDEAL)
    assert [f"{100 * p:.0f}" for p in parts] == ["100", "43", "-63", "-97"]
    assert parts[1:] == pytest.approx([3 / 7, -31 / 49, -333 / 343])
    assert superball_figures(IDEAL).outcome == "back"


def test_the_smooth_ball_flies_out_on_the_other_side_without_spin():
    f = superball_figures(SMOOTH)
    assert (f.outcome, f.end_spin_s, f.friction) == ("through", 0.0, 0.0)
    assert f.along == 1.0 and f.deepest_m == pytest.approx(engine.TABLE_M)


def test_a_ball_turns_round_under_the_table_from_a_grip_of_about_0_36():
    # 1 − (4/7)·k − (6/49)·k² = 0 with k = 1 + e_x.
    turning = 7 * (math.sqrt(40) - 4) / 12 - 1
    assert f"{turning:.2f}" == "0.36"
    assert _after_two(turning) == pytest.approx(0, abs=1e-12)
    grips = [k / 100 for k in range(-100, 101)]
    assert all((_after_two(grip) < 0) == (grip > turning) for grip in grips)


def test_every_bounce_does_what_the_trick_tells():
    """1. slower, with topspin; 2. the top runs faster than the ball, and it all goes backwards; 3. pushed back once more."""
    for throw in (PAGE, IDEAL):
        _, one, two, three = engine.flight(throw)[0]
        assert 0 < one.v_m_s < throw.speed_m_s * math.cos(math.pi / 4) and one.edge_m_s > 0
        assert one.v_m_s + one.edge_m_s > one.v_m_s
        assert two.v_m_s < 0 and three.v_m_s < two.v_m_s


def test_a_bounce_keeps_the_angular_momentum_about_the_touching_point_and_reverses_its_speed():
    grips = (-1.0, -0.5, 0.0, 0.76, 1.0)
    for v, edge, grip, surface in itertools.product((-3.0, 5.0), (-2.0, 0.0, 7.0), grips, ("floor", "table")):
        side = 1 if surface == "floor" else -1
        v1, edge1 = engine.bounce(v, edge, grip, surface)
        assert v1 + side * 0.4 * edge1 == pytest.approx(v + side * 0.4 * edge)
        assert v1 - side * edge1 == pytest.approx(-grip * (v - side * edge))
        energy, energy1 = v * v + 0.4 * edge * edge, v1 * v1 + 0.4 * edge1 * edge1
        assert energy1 <= energy + 1e-12
        if abs(grip) == 1:
            assert energy1 == pytest.approx(energy)


def test_the_touching_point_needs_a_friction_of_0_52_and_at_30_degrees_of_about_1():
    assert f"{superball_figures(PAGE).friction:.2f}" == "0.52"
    assert f"{superball_figures(replace(PAGE, angle_deg=30.0)).friction:.2f}" == "1.00"


def test_the_flight_is_the_one_small_steps_of_time_find():
    """Newton's law in steps of a microsecond, a bounce wherever the ball meets floor or tabletop."""
    angle, dt = math.radians(PAGE.angle_deg), 1e-6
    x, y, edge, t = 0.0, engine.HAND_M, 0.0, 0.0
    v, up = PAGE.speed_m_s * math.cos(angle), -PAGE.speed_m_s * math.sin(angle)
    while x >= 0:
        x, y, up, t = x + v * dt, y + up * dt, up - engine.GRAVITY * dt, t + dt
        surface = "floor" if y < engine.RADIUS_M and up < 0 else "table" if y > 0.675 and up > 0 else None
        if surface:
            v, edge = engine.bounce(v, edge, PAGE.grip, surface)
            up = -PAGE.lift * up
    f = superball_figures(PAGE)
    assert t == pytest.approx(f.end_s, abs=1e-4)
    assert y == pytest.approx(f.end_height_m, abs=1e-3)


def test_the_ball_is_followed_from_the_hand_to_the_edge_and_no_farther():
    end = superball_figures(PAGE).end_s
    first, last = superball_place(PAGE, -1.0), superball_place(PAGE, end + 1)
    assert (first.x_m, first.y_m, first.turn_rad, first.bounces) == (0.0, 0.45, 0.0, 0)
    assert last == superball_place(PAGE, end) and last.bounces == 3
    assert last.x_m == pytest.approx(0, abs=1e-12)
    for k in range(101):
        at = superball_place(PAGE, end * k / 100)
        assert -1e-9 <= at.x_m <= engine.TABLE_M and engine.RADIUS_M - 1e-9 <= at.y_m <= 0.675 + 1e-9


def test_a_ball_that_rolls_off_every_bounce_stays_under_the_table():
    f = superball_figures(replace(PAGE, grip=0.0))
    assert (f.outcome, f.bounces) == ("stays", engine.MOST_BOUNCES) and engine.MOST_BOUNCES == 12


def test_every_throw_the_sliders_allow_has_figures_and_gains_no_energy():
    ends = itertools.product(
        (4.0, 8.0, 12.0), (30.0, 45.0, 70.0), (-20.0, 0.0, 20.0), (-1.0, 0.0, 0.76, 1.0), (0.6, 1.0)
    )
    for values in ends:
        f = superball_figures(engine.Throw(*values))
        assert f.bounces >= 1 and 0 < f.kept <= 1 + 1e-12 and math.isfinite(f.friction)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_m_s": 3.0}, "4 to 12 m/s"),
        ({"angle_deg": 80.0}, "30 to 70 degrees"),
        ({"spin_s": math.nan}, "at most 20 times"),
        ({"grip": 1.1}, "from -1 to 1"),
        ({"lift": 0.5}, "from 0.6 to 1"),
    ],
)
def test_a_throw_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_time_that_is_no_number_is_refused():
    with pytest.raises(ValueError, match="a number"):
        superball_place(PAGE, math.nan)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("superball")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {
        "grip": "0.760",
        "twice": "2.000",
        "billiard": "-0.633",
        "energy": "1.000",
        "height": "0.920",
        "third": "-0.971",
    }
    assert {key: f"{r.expected:.3f}" for key, r in checked.items()} == said
    assert checked["billiard"].expected == pytest.approx(9 / 49 - 40 / 49)
    assert checked["third"].expected == pytest.approx(-333 / 343)
    assert f"{checked['height'].measured:.4f}" == "0.9216"
    # The map's numbers for a solid ball.
    assert f"{(1 - 0.4) / 1.4:.4f}" == f"{3 / 7:.4f}" and f"{2 * math.sqrt(0.4) / 1.4:.3f}" == "0.904"


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "0.76 in the horizontal direction" in said["grip"] and "−0.51 to +0.24" in said["grip"]
    assert "92% as high as the last" in said["height"]
    assert "floor, the underside of a table, and the floor" in said["third"]
