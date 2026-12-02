"""Unstirring: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import galton
from staunlabor.domain.experiments import unstir as u

pytestmark = pytest.mark.unit

EXHIBIT = u.Couette()
#: The page's slider at its thin end, water's viscosity, glycerine's density kept.
WATER = u.Couette(viscosity_pa_s=u.WATER_PA_S)
HONEY = u.Couette(viscosity_pa_s=u.HONEY_PA_S)


@pytest.fixture(scope="module")
def there_and_back() -> tuple[u.Ink, u.Ink, u.Ink]:
    """The page's drop in glycerine, four turns forward and four back at the
    exhibit's pace, frame by frame: as put in, after four turns, back."""
    start = u.start(EXHIBIT)
    forward = u.run(EXHIBIT, u.cranked(u.TURNS), start)
    back = u.run(EXHIBIT, u.cranked(-u.TURNS), forward)
    return start, forward, back


def test_the_exhibit_is_a_gap_of_15_mm_round_a_cylinder_3_cm_in_radius_full_of_glycerine():
    assert (EXHIBIT.inner_m, EXHIBIT.outer_m) == (0.03, 0.045)
    assert (EXHIBIT.viscosity_pa_s, EXHIBIT.density_kg_m3) == (1.412, 1261.0)
    assert (EXHIBIT.drop_m, EXHIBIT.particles, EXHIBIT.seed) == (0.004, 800, 1960)
    f = u.figures(EXHIBIT)
    assert f.gap_m == pytest.approx(0.015, rel=1e-12)
    assert f.middle_m == pytest.approx(0.0375, rel=1e-12)
    # A turn in four seconds.
    assert math.isclose(u.PACE_RAD_S, math.pi / 2, rel_tol=1e-15)
    assert u.TURNS == 4


def test_the_liquid_turns_with_the_inner_wall_and_stands_still_at_the_outer():
    for rate in (0.3, u.PACE_RAD_S, -2.0):
        assert u.speed_m_s(EXHIBIT, rate, EXHIBIT.inner_m) == pytest.approx(rate * EXHIBIT.inner_m, rel=1e-12)
        assert u.speed_m_s(EXHIBIT, rate, EXHIBIT.outer_m) == pytest.approx(0.0, abs=1e-15)
    assert u.share(EXHIBIT, EXHIBIT.inner_m) == pytest.approx(1.0, rel=1e-15)
    assert u.share(EXHIBIT, EXHIBIT.outer_m) == 0.0


def test_the_profile_solves_the_slow_flow_s_equation_between_the_cylinders():
    """v'' + v'/r − v/r² = 0, the azimuthal Stokes equation, by differences:
    a second way to A·r + B/r that shares nothing with it."""
    h = 1e-5
    for r in (0.032, 0.0375, 0.043):
        v = [u.speed_m_s(EXHIBIT, 1.0, r + k * h) for k in (-1, 0, 1)]
        second = (v[0] - 2 * v[1] + v[2]) / h**2
        first = (v[2] - v[0]) / (2 * h)
        assert second + first / r - v[1] / r**2 == pytest.approx(0.0, abs=1e-4)


def test_each_ring_turns_by_its_own_share_and_four_turns_draw_the_drop_over_two():
    f = u.figures(EXHIBIT)
    # The drop's middle 0.352 of each turn, its inner edge 0.64, its outer 0.14.
    assert round(f.middle_share, 3) == 0.352
    assert round(f.inner_share, 2) == 0.64
    assert round(f.outer_share, 2) == 0.14
    # Four turns: the inner edge goes round 2.57 times, the outer 0.56, two turns apart.
    assert round(u.TURNS * f.inner_share, 2) == 2.57
    assert round(u.TURNS * f.outer_share, 2) == 0.56
    assert round(f.spread_turns, 2) == 2.01
    # The share is the speed over the inner wall's turn: v/(r·Ω).
    for r in (0.031, 0.0375, 0.044):
        assert u.share(EXHIBIT, r) == pytest.approx(u.speed_m_s(EXHIBIT, 1.0, r) / r, rel=1e-12)


def test_glycerine_at_a_turn_in_four_seconds_is_a_slow_flow():
    f = u.figures(EXHIBIT)
    # Re = ρ·Ω·R₁·d/η = 0.63; Taylor's number 0.16, ten thousand times short of 1708.
    assert round(f.reynolds, 2) == 0.63
    assert round(f.taylor, 2) == 0.16
    assert f.taylor < u.TAYLOR_CRITICAL / 10000
    # Not far below 1: turned four times faster, the glycerine leaves the model's range.
    assert u.reynolds(EXHIBIT, 4 * u.PACE_RAD_S) > 1
    # Friction crosses the gap in 0.20 s, a twentieth of a turn's four.
    assert round(f.settle_s, 2) == 0.20
    # The liquid in the drop's middle goes 20.7 mm/s.
    assert round(u.speed_m_s(EXHIBIT, u.PACE_RAD_S, f.middle_m) * 1000, 1) == 20.7


def test_water_is_1400_times_thinner_and_far_from_a_slow_flow():
    assert round(EXHIBIT.viscosity_pa_s / WATER.viscosity_pa_s) == 1410
    f = u.figures(WATER)
    # With glycerine's density, as the page's slider keeps it: Re 890, Taylor's number 320,000.
    assert round(f.reynolds, -1) == 890
    assert round(f.taylor, -4) == 320000
    assert f.taylor > 100 * u.TAYLOR_CRITICAL
    # Honey, the thick end: Re 0.09.
    assert round(u.figures(HONEY).reynolds, 2) == 0.09


def test_the_ink_wanders_six_micrometres_a_minute_in_glycerine_and_a_quarter_millimetre_in_water():
    d = u.diffusivity_m2_s(EXHIBIT)
    assert d == pytest.approx(u.K_B * 293.15 / (6 * math.pi * 1.412 * 0.5e-9), rel=1e-12)
    assert round(d * 1e13, 1) == 3.0
    assert round(u.figures(EXHIBIT).minute_m * 1e6, 1) == 6.0
    assert round(u.figures(WATER).minute_m * 1e3, 2) == 0.23
    assert u.wander_m(EXHIBIT, 0.0) == 0.0
    with pytest.raises(ValueError):
        u.wander_m(EXHIBIT, -1.0)


def test_the_drop_is_put_in_as_an_even_disc_in_the_middle_of_the_gap():
    ink = u.start(EXHIBIT)
    assert len(ink.r_m) == len(ink.theta) == 800
    assert (ink.turned_rad, ink.t_s, ink.state) == (0.0, 0.0, 1960)
    middle = u.middle_m(EXHIBIT)
    xs = [r * math.cos(t) for r, t in zip(ink.r_m, ink.theta, strict=True)]
    ys = [r * math.sin(t) for r, t in zip(ink.r_m, ink.theta, strict=True)]
    far = max(math.hypot(x - middle, y) for x, y in zip(xs, ys, strict=True))
    assert far < EXHIBIT.drop_m
    # Its middle where it should be, to a hundredth of a millimetre.
    assert sum(xs) / len(xs) == pytest.approx(middle, abs=1e-5)
    assert sum(ys) / len(ys) == pytest.approx(0.0, abs=1e-5)
    # Even: half the points within 1/√2 of the radius.
    inside = sum(math.hypot(x - middle, y) < EXHIBIT.drop_m / math.sqrt(2) for x, y in zip(xs, ys, strict=True))
    assert inside == 400


def test_turned_back_without_time_passing_every_point_is_back_exactly_whatever_the_path():
    start = u.start(EXHIBIT)
    slow = [(u.TURNS * 2 * math.pi / 960, 0.0)] * 960
    fast = [(u.TURNS * 2 * math.pi, 0.0)]
    a = u.run(EXHIBIT, slow, start)
    b = u.run(EXHIBIT, fast, start)
    # How fast or in what steps the cylinder turned does not matter: its angle does.
    assert u.apart_m(a, b) < 1e-12
    back = u.run(EXHIBIT, [(-math.pi, 0.0)] * 8, a)
    assert u.apart_m(start, back) < 1e-12
    assert back.turned_rad == pytest.approx(0.0, abs=1e-12)


def test_four_turns_smear_the_drop_and_four_back_bring_it_within_0_15_mm(there_and_back):
    start, forward, back = there_and_back
    # Four turns at the pace take 16 s, there and back 32.
    assert forward.t_s == pytest.approx(16.0, rel=1e-9)
    assert back.t_s == pytest.approx(32.0, rel=1e-9)
    assert forward.turned_rad == pytest.approx(8 * math.pi, rel=1e-12)
    assert back.turned_rad == pytest.approx(0.0, abs=1e-9)
    # Smeared: the points some 6 cm from where they were, root mean square.
    assert u.apart_m(start, forward) > 0.05
    # Back: within 0.15 mm, root mean square.
    assert round(u.apart_m(start, back) * 1000, 2) == 0.15


def test_the_return_s_blur_is_what_diffusion_across_the_shear_makes_of_it(there_and_back):
    """A point that wanders δr across the gap while the cylinder turns gets a
    share s'(r)·δr more or less of each turn. Four turns forward over T and
    back over T leave an angle off by s'(r)·Θ·√(4·D·T/3) on average (the
    integral of a random walk against the turn there and back), Θ = 8π. At
    the drop's middle that is the 0.15 mm the run gives, to a tenth."""
    start, _, back = there_and_back
    r = u.middle_m(EXHIBIT)
    slope = 2 * EXHIBIT.inner_m**2 * EXHIBIT.outer_m**2 / (r**3 * (EXHIBIT.outer_m**2 - EXHIBIT.inner_m**2))
    d = u.diffusivity_m2_s(EXHIBIT)
    estimate = r * slope * 8 * math.pi * math.sqrt(4 * d * 16.0 / 3)
    assert u.apart_m(start, back) == pytest.approx(estimate, rel=0.1)


def test_a_drop_left_alone_wanders_as_root_two_d_t():
    start = u.start(EXHIBIT)
    alone = u.run(EXHIBIT, [(0.0, u.FRAME_S)] * 600, start)
    assert alone.t_s == pytest.approx(10.0, rel=1e-9)
    measured = u.wandered_m(start, alone)
    # Three standard errors of a root mean square over 1600 squares: 5.3 %.
    assert measured == pytest.approx(u.wander_m(EXHIBIT, 10.0), rel=0.053)


def test_a_point_kicked_through_a_wall_bounces_back_into_the_gap():
    assert u.reflect(0.0299, 0.03, 0.045) == pytest.approx(0.0301, rel=1e-12)
    assert u.reflect(0.0452, 0.03, 0.045) == pytest.approx(0.0448, rel=1e-12)
    assert u.reflect(0.04, 0.03, 0.045) == 0.04
    # A kick past the far wall too stops at it.
    assert u.reflect(0.0, 0.03, 0.045) == 0.045
    # Water's ink in a gap of 2 mm, a drop nearly as wide, a long step: points hit the walls and stay in.
    narrow = u.Couette(inner_m=0.03, outer_m=0.032, viscosity_pa_s=u.WATER_PA_S, drop_m=0.00099, particles=200, seed=7)
    ink = u.run(narrow, [(0.1, u.MOST_STEP_S)] * 200)
    assert all(narrow.inner_m <= r <= narrow.outer_m for r in ink.r_m)


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it():
    state = 1874
    drawn = []
    for _ in range(5):
        state, x = u.uniform(state)
        drawn.append(x)
    assert drawn == list(galton.uniforms(1874, 5))


def test_the_crank_turns_whole_frames_at_the_pace_and_the_rest_in_a_shorter_one():
    moves = u.cranked(u.TURNS)
    assert sum(turn for turn, _ in moves) == pytest.approx(8 * math.pi, rel=1e-12)
    assert sum(dt for _, dt in moves) == pytest.approx(16.0, rel=1e-9)
    assert all(0 < dt <= u.FRAME_S + 1e-15 for _, dt in moves)
    back = u.cranked(-0.3, frame_s=0.05)
    assert all(turn < 0 for turn, _ in back)
    assert sum(turn for turn, _ in back) == pytest.approx(-0.6 * math.pi, rel=1e-12)
    assert u.cranked(0.0) == []


def test_the_engine_refuses_what_is_no_exhibit():
    for bad in (
        {"inner_m": 0.05, "outer_m": 0.04},
        {"inner_m": 0.001},
        {"viscosity_pa_s": 0.0},
        {"density_kg_m3": 100.0},
        {"drop_m": 0.008},
        {"particles": 0},
        {"seed": -1},
    ):
        with pytest.raises(ValueError):
            u.Couette(**bad)
    with pytest.raises(ValueError):
        u.step(EXHIBIT, u.start(EXHIBIT), 0.1, 0.2)
    with pytest.raises(ValueError):
        u.speed_m_s(EXHIBIT, 1.0, 0.05)
    with pytest.raises(ValueError):
        u.cranked(1.0, pace_rad_s=0.0)
    other = u.start(u.Couette(particles=10))
    with pytest.raises(ValueError):
        u.apart_m(u.start(EXHIBIT), other)


def test_the_checks_cases_hold_and_say_what_their_words_say():
    results = {r.key: r for r in checks.results("unstir")}
    assert set(results) == {"profile", "reversal", "reynolds", "taylor", "wander"}
    assert all(r.deviation <= r.tolerance for r in results.values())
    assert round(results["profile"].measured, 2) == 20.73
    assert results["reversal"].measured < 1e-9
    assert round(results["reynolds"].measured, 2) == 0.63
    assert round(results["taylor"].measured, 2) == 0.16
    # 2.47 µm expected in ten seconds; the drop's 800 points give 2.51, 1.7 % over.
    assert round(results["wander"].expected, 2) == 2.47
    assert round(results["wander"].measured, 2) == 2.51
    assert round(results["wander"].tolerance * 100, 1) == 5.3
