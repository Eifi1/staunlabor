"""The falling cat's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
cat of 4 kg and 46 cm, halves of 2 kg, 23 cm long and 11.5 cm thick, α = 6/19
= 0.316, 0.00331 and 0.0105 kg·m²; a bend of 60° going once round the body
turns it by 157.8° while the bend goes round in space by 202.2°, Γ = 0.562;
a half turn at 67.3° (ψ₀ = 112.7°), 1.14 rounds at 60°; 7.2° at 10°, 56.3° at
30°, 237.8° at 90°; dropped from 20 inches it lands after 0.322 s, on its feet
22.2° short, the round of 0.3 s taking 44.1 cm of the fall; a round of 0.5 s
lands it at 121.3°, not on its feet, and wants 1.23 m; from 1 m 0.452 s; the
largest angular momentum of a half 0.142 kg·m²/s, along the bend, the halves'
opposite, along the cat's line naught; halves with α = 1 (0.866 times as long
as thick) turn 48.2°, the cone's solid angle, and want 120°; the astronaut's
halves α = 0.154, a half turn at 46.0°, 228.7° at 60°, 55.9° a round and 3.2
rounds at 20°; the turn the same however fast the round; a bend changed in
the middle followed as it comes; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cat_figures, falling_cat

from .ode import rk4

pytestmark = pytest.mark.unit

PAGE = falling_cat.Fall()
G = falling_cat.G


def _f(**changes: object) -> falling_cat.CatFigures:
    return cat_figures(falling_cat.Fall(**changes))  # type: ignore[arg-type]


def _gamma_by_montgomery(alpha: float, bend_deg: float) -> float:
    """``α·s/(c² + α·s²)``, ``s = sin(ψ/2)``, ``c = cos(ψ/2)``, ``ψ = 180° − δ``: his eq. 11."""
    psi = math.radians(180 - bend_deg)
    s, c = math.sin(psi / 2), math.cos(psi / 2)
    return alpha * s / (c * c + alpha * s * s)


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _momenta_by_hand(fall: falling_cat.Fall, t: float, eps: float = 1e-6):
    """Both halves' angular momenta about the centre of mass, from the engine's
    pose differentiated by central differences and the cylinder's moments."""
    big_a, big_c = falling_cat.inertias(fall)
    m = falling_cat.mass_kg(fall) / 2
    poses = [falling_cat.pose(fall, falling_cat.advance(fall, falling_cat.State(), t + d)) for d in (-eps, 0.0, eps)]
    out = []
    for half in ("front", "back"):
        frames, centres = [], []
        for p in poses:
            axis = p.front_axis if half == "front" else tuple(-x for x in p.back_axis)
            legs = p.front_legs if half == "front" else p.back_legs
            side = _cross(legs, axis)
            frames.append([[axis[i], side[i], legs[i]] for i in range(3)])
            centres.append(p.front_centre if half == "front" else p.back_centre)
        before, now, after = frames
        rate = [[(after[i][j] - before[i][j]) / (2 * eps) for j in range(3)] for i in range(3)]
        w = [[sum(rate[i][k] * now[j][k] for k in range(3)) for j in range(3)] for i in range(3)]
        omega = (w[2][1], w[0][2], w[1][0])
        body = [sum(now[k][i] * omega[k] for k in range(3)) for i in range(3)]
        spun = (big_a * body[0], big_c * body[1], big_c * body[2])
        own = [sum(now[i][k] * spun[k] for k in range(3)) for i in range(3)]
        v = tuple((centres[2][i] - centres[0][i]) / (2 * eps) for i in range(3))
        orbit = _cross(centres[1], v)
        out.append(tuple(own[i] + m * orbit[i] for i in range(3)))
    return out


def test_the_page_s_cat_has_halves_twice_as_long_as_thick_and_iwai_s_alpha():
    f = _f()
    assert falling_cat.mass_kg(PAGE) == 4.0 and falling_cat.length_m(PAGE) == 0.46
    assert f"{falling_cat.mass_kg(PAGE) / 2:.0f}" == "2" and f"{100 * falling_cat.length_m(PAGE) / 2:.0f}" == "23"
    assert f"{100 * falling_cat.length_m(PAGE) / 2 / PAGE.slender:.1f}" == "11.5"
    assert f.alpha == pytest.approx(6 / 19, rel=1e-15) and f"{f.alpha:.3f}" == "0.316"
    assert f"{f.axial_kg_m2:.5f}" == "0.00331" and f"{f.transverse_kg_m2:.4f}" == "0.0105"
    assert f.alpha == pytest.approx(f.axial_kg_m2 / f.transverse_kg_m2, rel=1e-14)
    assert falling_cat.alpha(math.sqrt(3) / 2) == pytest.approx(1.0, rel=1e-15)


def test_one_round_at_60_degrees_turns_the_cat_157_8_and_the_bend_202_2_in_space():
    f = _f()
    assert f"{f.share:.3f}" == "0.562" and f"{f.turn_deg:.1f}" == "157.8" and f"{f.space_deg:.1f}" == "202.2"
    assert f.turn_deg + f.space_deg == pytest.approx(360, rel=1e-15)
    assert f.share == pytest.approx(_gamma_by_montgomery(6 / 19, 60), rel=1e-14)
    course = falling_cat.run(PAGE)
    assert course.round_end_s == 0.3 and course.landed_deg == pytest.approx(f.turn_deg, rel=1e-11)
    assert course.space_deg == pytest.approx(f.space_deg, rel=1e-11)


def test_a_bend_of_67_3_degrees_turns_it_over_in_one_round():
    f = _f()
    assert f"{f.flip_bend_deg:.1f}" == "67.3" and f"{180 - f.flip_bend_deg:.1f}" == "112.7"
    flipped = _f(bend_deg=f.flip_bend_deg)
    assert flipped.turn_deg == pytest.approx(180, rel=1e-12) and flipped.share == pytest.approx(0.5, rel=1e-12)
    assert f"{f.rounds_to_flip:.2f}" == "1.14"
    assert _f(bend_deg=0.0).rounds_to_flip is None and _f(bend_deg=0.0).turn_deg == 0


def test_a_small_bend_turns_little_and_too_much_turns_it_past_its_feet():
    assert f"{_f(bend_deg=10.0).turn_deg:.1f}" == "7.2"
    assert f"{_f(bend_deg=30.0).turn_deg:.1f}" == "56.3"
    big = _f(bend_deg=90.0)
    assert f"{big.turn_deg:.1f}" == "237.8" and big.on_feet is False
    turns = [_f(bend_deg=float(b)).turn_deg for b in range(0, 171, 10)]
    assert turns == sorted(turns), "more bend, more turn"


def test_dropped_from_20_inches_it_lands_after_0_322_s_on_its_feet():
    f = _f()
    assert f"{f.land_s:.3f}" == "0.322" and f"{100 * f.round_drop_m:.1f}" == "44.1"
    assert f.on_feet is True and f"{180 - f.landed_deg:.1f}" == "22.2"
    assert f.land_s == pytest.approx(math.sqrt(2 * 20 * 0.0254 / G), rel=1e-15)
    assert f.round_drop_m < falling_cat.DROP_M < _f(round_s=0.33).round_drop_m
    assert f"{_f(drop_m=1.0).land_s:.3f}" == "0.452"
    assert f"{100 * falling_cat.DROP_M:.1f}" == "50.8" and f"{100 * falling_cat.DROP_M:.0f}" == "51"
    assert falling_cat.FEET_DEG == 30 and falling_cat.STEP_S == 1e-3


def test_a_slower_round_is_not_done_when_the_cat_lands():
    slow = _f(round_s=0.5)
    assert f"{slow.landed_deg:.1f}" == "121.3" and slow.on_feet is False
    assert f"{slow.round_drop_m:.2f}" == "1.23"
    course = falling_cat.run(falling_cat.Fall(round_s=0.5))
    assert course.round_end_s is None and course.end.phase < 1
    # The turn when it lands, by hand: (1 − Γ)·ρ(u) a share u = t/T into the round.
    u = slow.land_s / 0.5
    rho = 2 * math.pi * u - math.sin(2 * math.pi * u)
    assert slow.landed_deg == pytest.approx(math.degrees((1 - slow.share) * rho), rel=1e-10)


def test_the_turn_does_not_depend_on_how_fast_the_bend_goes_round():
    quick = falling_cat.run(falling_cat.Fall(body="astronaut", slender=2.0, round_s=0.1))
    slow = falling_cat.run(falling_cat.Fall(body="astronaut", slender=2.0, round_s=5.0))
    assert quick.landed_deg == pytest.approx(slow.landed_deg, rel=1e-11)
    assert quick.landed_deg == pytest.approx(_f().turn_deg, rel=1e-11)


def test_each_half_s_angular_momentum_lies_along_the_bend_and_the_two_cancel():
    f = _f()
    assert f"{f.peak_momentum:.3f}" == "0.142"
    for t in (0.04, 0.11, 0.15, 0.22, 0.29):
        s = falling_cat.advance(PAGE, falling_cat.State(), t)
        engine = falling_cat.momentum(PAGE, s)
        front, back = _momenta_by_hand(PAGE, t)
        scale = math.hypot(*engine)
        assert max(abs(engine[i] - front[i]) for i in range(3)) < 1e-6 * scale
        assert max(abs(front[i] + back[i]) for i in range(3)) < 1e-6 * scale
        assert abs(engine[0]) < 1e-15 * scale, "along the cat's line each half's is naught by itself"
        n = falling_cat.pose(PAGE, s).bend
        assert abs(engine[1] * n[2] - engine[2] * n[1]) < 1e-12, "along the bend"
    middle = falling_cat.momentum(PAGE, falling_cat.advance(PAGE, falling_cat.State(), 0.15))
    assert math.hypot(*middle) == pytest.approx(f.peak_momentum, rel=1e-12)


def test_the_stepped_round_against_an_independent_runge_kutta_on_montgomery_s_connection():
    alpha, gamma = 6 / 19, _gamma_by_montgomery(6 / 19, 60)

    def f(t: float, y: list[float]) -> list[float]:
        u = min(t / 0.3, 1.0)
        return [(1 - gamma) * 2 * math.pi * (1 - math.cos(2 * math.pi * u)) / 0.3]

    trace = rk4(f, [0.0], 1e-4, 0.3)
    assert falling_cat.run(PAGE).landed_deg == pytest.approx(math.degrees(trace.states[0][-1]), rel=1e-10)
    assert alpha == pytest.approx(_f().alpha, rel=1e-15)


def test_a_bend_changed_in_the_middle_of_the_round_is_followed_as_it_comes():
    first = falling_cat.Fall(body="astronaut", slender=2.0)
    half = falling_cat.advance(first, falling_cat.State(), 0.15)
    assert half.phase == pytest.approx(0.5, rel=1e-14)
    second = falling_cat.Fall(body="astronaut", slender=2.0, bend_deg=90.0)
    end = falling_cat.advance(second, half, 0.15)
    expected = (1 - _f(bend_deg=60.0).share) * 180 + (1 - _f(bend_deg=90.0).share) * 180
    assert math.degrees(end.turn_rad) == pytest.approx(expected, rel=1e-10) and end.phase == 1.0
    later = falling_cat.advance(second, end, 0.5)
    assert later.turn_rad == end.turn_rad and later.t_s == pytest.approx(0.8)


def test_halves_with_alpha_1_turn_by_the_solid_angle_of_their_cone():
    sphere = _f(slender=math.sqrt(3) / 2)
    assert f"{math.sqrt(3) / 2:.3f}" == "0.866" and sphere.alpha == pytest.approx(1, rel=1e-15)
    assert f"{sphere.turn_deg:.1f}" == "48.2"
    assert sphere.turn_deg == pytest.approx(360 * (1 - math.cos(math.radians(30))), rel=1e-12)
    assert sphere.flip_bend_deg == pytest.approx(120, rel=1e-12)


def test_the_astronaut_s_thinner_halves_want_less_bend():
    f = _f(body="astronaut", slender=3.0)
    assert f"{f.alpha:.3f}" == "0.154" and f.alpha == pytest.approx(2 / 13, rel=1e-15)
    assert f"{f.flip_bend_deg:.1f}" == "46.0" and f"{f.turn_deg:.1f}" == "228.7"
    small = _f(body="astronaut", slender=3.0, bend_deg=20.0, round_s=2.0)
    assert f"{small.turn_deg:.1f}" == "55.9" and f"{small.rounds_to_flip:.1f}" == "3.2"
    assert f.land_s is None and f.on_feet is None and falling_cat.height_m(falling_cat.Fall(body="astronaut"), 5.0) > 0
    assert falling_cat.mass_kg(falling_cat.Fall(body="astronaut")) == 75.0


def test_montgomery_s_flip_formula_gives_the_engine_s_halving():
    for slender in (0.5, 1.0, 2.0, 3.0, 5.0, 10.0):
        a = falling_cat.alpha(slender)
        s = (a - math.sqrt(1 - a + a * a)) / (a - 1) if a != 1 else 0.5
        assert falling_cat.flip_bend_deg(slender) == pytest.approx(180 - 2 * math.degrees(math.asin(s)), rel=1e-12)


def test_the_pose_keeps_the_halves_middles_on_the_line_and_the_legs_square_to_the_axes():
    s = falling_cat.advance(PAGE, falling_cat.State(), 0.12)
    p = falling_cat.pose(PAGE, s)
    assert p.front_centre[1:] == (0.0, 0.0) and p.back_centre[1:] == (0.0, 0.0)
    for axis, legs in ((p.front_axis, p.front_legs), (p.back_axis, p.back_legs)):
        assert abs(sum(a * b for a, b in zip(axis, legs, strict=True))) < 1e-15
        assert math.hypot(*axis) == pytest.approx(1) and math.hypot(*legs) == pytest.approx(1)
    start = falling_cat.pose(PAGE, falling_cat.State())
    assert start.bend == (0.0, -0.0, 1.0) and start.joint[2] < 0, "bent with its back down, the belly up"
    assert start.front_legs[2] > 0 and start.back_legs[2] > 0, "upside down"
    flipped = falling_cat.Fall(bend_deg=_f().flip_bend_deg)
    end = falling_cat.pose(flipped, falling_cat.run(flipped).end)
    assert end.front_legs[2] < -0.8 and end.back_legs[2] < -0.8, "on its feet"
    assert falling_cat.height_m(PAGE, 1.0) == 0.0 and falling_cat.height_m(PAGE, 0.0) == PAGE.drop_m


@pytest.mark.parametrize(
    ("changes", "words"),
    [
        ({"body": "dog"}, "one of cat, astronaut"),
        ({"slender": 0.1}, "0.25 to 10 times"),
        ({"slender": math.nan}, "0.25 to 10 times"),
        ({"bend_deg": -1.0}, "naught to 170°"),
        ({"bend_deg": 171.0}, "naught to 170°"),
        ({"round_s": 0.01}, "0.05 to 10 s"),
        ({"drop_m": 11.0}, "0.05 to 10 m"),
    ],
)
def test_the_engine_refuses_what_lies_outside_its_bounds(changes: dict[str, object], words: str):
    with pytest.raises(ValueError, match=words):
        falling_cat.Fall(**changes)  # type: ignore[arg-type]


def test_the_engine_refuses_odd_states_steps_and_angles():
    with pytest.raises(ValueError, match="goes forward"):
        falling_cat.advance(PAGE, falling_cat.State(), -0.1)
    with pytest.raises(ValueError, match="goes forward"):
        falling_cat.advance(PAGE, falling_cat.State(), 61.0)
    with pytest.raises(ValueError, match="naught to one"):
        falling_cat.pose(PAGE, falling_cat.State(phase=1.5))
    with pytest.raises(ValueError, match="finite angle"):
        falling_cat.momentum(PAGE, falling_cat.State(turn_rad=math.inf))
    with pytest.raises(ValueError, match="after the release"):
        falling_cat.height_m(PAGE, -1.0)
    with pytest.raises(ValueError, match="above naught"):
        falling_cat.share(0.0, 30.0)
    with pytest.raises(ValueError, match="naught to 180"):
        falling_cat.share(0.5, 181.0)
    with pytest.raises(ValueError, match="naught to one"):
        falling_cat.round_angle(1.01)
    with pytest.raises(ValueError, match="naught to one"):
        falling_cat.round_rate(-0.1, 0.3)
    with pytest.raises(ValueError, match=r"0\.25 to 10 times"):
        falling_cat.alpha(20.0)


def test_the_six_checks_hold():
    found = results("cat")
    assert [r.key for r in found] == ["alpha", "flip", "round", "spheres", "zero", "drop"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("cat")}
    assert found["alpha"].expected == pytest.approx(6 / 19, rel=1e-15) and f"{found['alpha'].expected:.4f}" == "0.3158"
    assert f"{19 / 12:.4f}" == "1.5833"
    assert f"{found['flip'].expected:.2f}" == "67.29" and f"{180 - found['flip'].expected:.2f}" == "112.71"
    assert f"{found['round'].expected:.2f}" == "202.23"
    assert f"{360 - found['round'].expected:.2f}" == "157.77"
    assert f"{found['spheres'].expected:.2f}" == "48.23"
    assert found["zero"].measured < 1e-7
    assert f"{found['drop'].expected:.4f}" == "0.3219" and f"{20 * 0.0254:.3f}" == "0.508"
    assert f"{1000 * (found['drop'].expected - 0.3):.0f}" == "22"
    assert found["spheres"].setting["slender"] == pytest.approx(math.sqrt(3) / 2)
    assert found["flip"].setting["bend_deg"] == pytest.approx(found["flip"].expected, rel=1e-12)
    # The zero case's words: five moments, central differences of 1 µs.
    from staunlabor.domain.checks import cat as cat_checks

    assert len(cat_checks._MOMENTS) == 5 and cat_checks._EPS == 1e-6
    assert f"{360 - found['spheres'].expected:.2f}" == "311.77"
