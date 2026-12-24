"""The boomerang's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the cross of 70 g and 30 cm, its circle of 5.4 m,
1.7 s round; 3.3 N of lift against a weight of 0.7 N, 92 % of it on the upper half, whose tip meets the air
at 38.8 m/s and the lower at 1.2; the 30 turns a second of a perfect circle; the page's throw, 9.2 m away,
overhead after 2.7 s and in reach after 5.8 s, leaning 50 degrees; 12 and 24 m/s, both short of a real one's range; the throws that do not
come back; the averages over the disc against sums; that the lift does no work; the perfect circle flown
without weight and drag; the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import boomerang_figures, boomerang_flight

pytestmark = pytest.mark.unit

#: Wikipedia, "Boomerang": "Most sport boomerangs weigh between 70 and 110 g, have a 250-300 mm wingspan, and a
#: 20-40 m range."
SPORT_RANGE_M = (20, 40)

PAGE = boomerang_flight.Throw()
FREE = boomerang_flight.World(gravity_ms2=0.0, drag=0.0, ahead=0.0)


def test_the_page_s_boomerang_is_a_cross_of_70_g_and_30_cm_thrown_at_20_m_s():
    assert (PAGE.speed_ms, PAGE.spin_rev_s, PAGE.lean_deg, PAGE.climb_deg) == (20.0, 20.0, 10.0, 5.0)
    assert (PAGE.mass_g, PAGE.lift) == (70.0, 0.2)
    assert 2 * boomerang_flight.RADIUS_M == 0.3
    # Two strips across each other, each m/2 and 2a long, about their middle: (m/2)·(2a)²/12 twice.
    assert boomerang_flight.inertia(PAGE) == pytest.approx(2 * 0.035 * 0.3**2 / 12, rel=1e-12)
    assert boomerang_flight.HAND_M == 1.7 and boomerang_flight.STEP_S == 0.005
    # The model's three chosen numbers, as the page states them.
    assert (boomerang_flight.SLOPE, boomerang_flight.DRAG, boomerang_flight.AHEAD) == (0.6, 0.015, 0.04)
    assert f"{1000 * boomerang_flight.AHEAD * boomerang_flight.RADIUS_M:.0f}" == "6"


def test_its_circle_has_a_radius_of_5_4_m_whatever_the_throw():
    f = boomerang_figures(PAGE)
    assert f"{f.radius_m:.1f}" == "5.4" and f"{2 * f.radius_m:.1f}" == "10.8"
    assert f"{2 * math.pi / f.turn_rad_s:.1f}" == "1.7" and f"{math.degrees(f.turn_rad_s):.0f}" == "213"
    for speed in (10.0, 17.0, 30.0):
        for spin in (10.0, 30.0):
            g = boomerang_figures(replace(PAGE, speed_ms=speed, spin_rev_s=spin))
            assert speed / g.turn_rad_s == pytest.approx(f.radius_m, rel=1e-12)
            assert g.radius_m == f.radius_m
    # Twice the mass, twice the circle; twice the lift, half of it; no lift, none.
    assert boomerang_flight.radius_m(replace(PAGE, mass_g=120)) == pytest.approx(
        2 * boomerang_flight.radius_m(replace(PAGE, mass_g=60)), rel=1e-12
    )
    assert boomerang_flight.radius_m(replace(PAGE, lift=0.1)) == pytest.approx(2 * f.radius_m, rel=1e-12)
    stick = boomerang_figures(replace(PAGE, lift=0.0))
    assert stick.radius_m is None and stick.turn_rad_s == stick.lift_n == 0.0


def test_the_upper_half_carries_92_percent_of_the_lift():
    f = boomerang_figures(PAGE)
    assert f"{f.lift_n:.1f}" == "3.3" and f"{f.weight_n:.1f}" == "0.7"
    assert 4.5 < f.lift_n / f.weight_n < 5
    assert f"{f.top_ms:.1f}" == "38.8" and f"{f.bottom_ms:.1f}" == "1.2"
    assert f"{100 * f.top_share:.0f}" == "92"
    halves = [0.0, 0.0]
    for below, start in ((0, 0.0), (1, math.pi)):
        for i in range(400):
            angle = start + math.pi * (i + 0.5) / 400
            for k in range(60):
                r = 0.15 * (k + 0.5) / 60
                halves[below] += (20 * math.sin(angle) + 40 * math.pi * r) ** 2 * r
    assert halves[0] / sum(halves) == pytest.approx(f.top_share, rel=1e-3)


def test_the_disc_s_forces_are_the_sums_over_its_strips():
    c, d, u, w, spin = 0.17, 0.03, 13.0, -2.5, 90.0
    lift = drag = couple = brake = 0.0
    rho, slope, a = 1.225, 0.6, 0.15
    rings, turns = 400, 32
    for k in range(rings):
        r = a * (k + 0.5) / rings
        area = r * (a / rings) * 2 * math.pi / turns
        for i in range(turns):
            s = math.sin(2 * math.pi * i / turns)
            fast = u * s + spin * r
            up = 0.5 * rho * area * (c * fast**2 - slope * w * fast)
            back = 0.5 * rho * area * (d * fast**2 + c * w * fast - slope * w**2)
            lift, drag, couple, brake = lift + up, drag + back * s, couple + up * r * s, brake + back * r
    f = boomerang_flight.loads(c, d, u, w, spin)
    assert (f.lift_n, f.drag_n, f.couple_nm, f.brake_nm) == pytest.approx((lift, drag, couple, brake), rel=1e-4)


def test_without_weight_and_drag_it_flies_the_perfect_circle_with_tips_1_41_times_as_fast():
    f = boomerang_figures(PAGE)
    assert f"{f.circle_spin_rev_s:.0f}" == "30"
    # A little slower than the page's 20 m/s, whose spin would be a hair over the 30 the engine takes.
    spin = boomerang_figures(replace(PAGE, speed_ms=18.0)).circle_spin_rev_s
    throw = replace(PAGE, speed_ms=18.0, spin_rev_s=spin, lean_deg=0.0, climb_deg=0.0)
    assert 2 * math.pi * spin * 0.15 / 18 == pytest.approx(math.sqrt(2), rel=1e-12)
    s = boomerang_flight.start(throw)
    for _ in range(330):
        s = boomerang_flight.step(s, throw, FREE)
        assert math.hypot(s[0], s[1] - f.radius_m) == pytest.approx(f.radius_m, rel=1e-6)
        assert s[2] == pytest.approx(1.7, abs=1e-9)
    # The simplest force bends just that circle: F = m·V²/R.
    assert boomerang_figures(throw).lift_n == pytest.approx(0.07 * 18**2 / f.radius_m, rel=1e-12)


def test_the_lift_does_no_work():
    world = replace(boomerang_flight.EARTH, drag=0.0)
    throw = replace(PAGE, lean_deg=30.0)

    def energy(s: boomerang_flight.State) -> float:
        moving = 0.07 * (s[3] ** 2 + s[4] ** 2 + s[5] ** 2) / 2
        return moving + boomerang_flight.inertia(throw) * s[9] ** 2 / 2 + 0.07 * 9.80665 * s[2]

    s = boomerang_flight.start(throw)
    before = energy(s)
    for _ in range(600):
        s = boomerang_flight.step(s, throw, world)
    assert energy(s) == pytest.approx(before, rel=1e-5)


def test_the_page_s_throw_passes_overhead_and_comes_into_reach_leaning_50_degrees():
    f = boomerang_flight.flight(PAGE)
    end = f.moments[-1]
    assert f.ended == "caught" and f.miss_m < 2 and end.z_m < 2.5
    assert f"{f.farthest_m:.1f}" == "9.2" and f"{f.highest_m:.1f}" == "3.1"
    assert f"{end.t_s:.1f}" == "5.8" and f"{end.lean_deg:.0f}" == "50"
    assert f.moments[0].lean_deg == pytest.approx(10 * math.cos(math.radians(5)), abs=0.05)
    assert f"{end.speed_ms:.0f}" == "6"
    # The first time round it is too high to catch.
    over = min((m for m in f.moments if 1 < m.t_s < 4), key=lambda m: math.hypot(m.x_m, m.y_m))
    assert math.hypot(over.x_m, over.y_m) < 1.5
    assert f"{over.t_s:.1f}" == "2.7" and f"{over.z_m:.1f}" == "3.1"
    # It flies to the left: ahead first, then left, then behind.
    assert f.moments[25].x_m > 0 and f.moments[25].y_m > 0 and f.moments[75].x_m < 0
    # What leans it over: mostly its weight; without the lift ahead of the middle it leans 36 degrees at the
    # moment the page's throw is within reach.
    upright = replace(boomerang_flight.EARTH, ahead=0.0)
    s, t = boomerang_flight.start(PAGE), boomerang_flight.start(PAGE)
    for _ in range(round(end.t_s / boomerang_flight.STEP_S)):
        s, t = boomerang_flight.step(s, PAGE), boomerang_flight.step(t, PAGE, upright)
    assert f"{math.degrees(math.asin(s[8])):.0f}" == "50" and f"{math.degrees(math.asin(t[8])):.0f}" == "36"


def test_twice_as_fast_it_gets_hardly_farther():
    slow, fast = (boomerang_flight.flight(replace(PAGE, speed_ms=v)) for v in (12.0, 24.0))
    assert slow.ended == fast.ended == "caught"
    assert (f"{slow.farthest_m:.0f}", f"{fast.farthest_m:.0f}") == ("10", "11")
    # The page says that real sport boomerangs fly farther than any of these.
    assert SPORT_RANGE_M == (20, 40) and fast.farthest_m < SPORT_RANGE_M[0]


def test_flat_hardly_spinning_or_without_a_wing_s_shape_it_does_not_come_back():
    flat = boomerang_flight.flight(replace(PAGE, lean_deg=90.0))
    assert flat.ended == "landed"
    assert f"{flat.highest_m:.0f}" == "9" and f"{flat.miss_m:.0f}" == "9"
    slack = boomerang_flight.flight(replace(PAGE, spin_rev_s=10.0))
    assert slack.ended == "landed" and f"{slack.miss_m:.0f}" == "7"
    # Too fast to be true, as the page says: without a stall the air spins it up threefold in a third of a second.
    assert f"{max(m.spin_rev_s for m in slack.moments if m.t_s < 0.4):.0f}" == "31"
    stick = boomerang_flight.flight(replace(PAGE, lift=0.0))
    assert stick.ended == "landed" and f"{stick.miss_m:.0f}" == "16"
    assert f"{stick.moments[-1].t_s:.1f}" == "0.9"
    # Without lift it hardly swerves: 2 m to the side.
    assert f"{stick.moments[-1].y_m:.0f}" == "2"
    heavy = boomerang_flight.flight(replace(PAGE, mass_g=120.0))
    assert heavy.ended == "landed" and f"{heavy.miss_m:.0f}" == "13"


def test_a_flight_ends_at_20_seconds_and_stays_finite_at_the_bounds():
    kinds = set()
    for speed in boomerang_flight.SPEED_MS:
        for spin in boomerang_flight.SPIN_REV_S:
            for lean in (0.0, 45.0, 90.0):
                for climb in boomerang_flight.CLIMB_DEG:
                    for mass in boomerang_flight.MASS_G:
                        for lift in boomerang_flight.LIFT:
                            throw = boomerang_flight.Throw(speed, spin, lean, climb, mass, lift)
                            f = boomerang_flight.flight(throw)
                            kinds.add(f.ended)
                            assert f.moments[-1].t_s <= 20.0 and f.farthest_m < 70 and f.highest_m < 30
                            assert all(0 < m.spin_rev_s < 60 and m.speed_ms < 40 for m in f.moments)
    assert kinds == {"caught", "landed", "aloft"}


def test_the_moments_stand_a_fiftieth_of_a_second_apart():
    f = boomerang_flight.flight(PAGE)
    for before, after in zip(f.moments[:-2], f.moments[1:-1], strict=True):
        assert after.t_s - before.t_s == pytest.approx(0.02, abs=1e-12)
    assert 0 < f.moments[-1].t_s - f.moments[-2].t_s <= 0.02 + 1e-12


def test_the_engine_refuses_what_no_one_throws():
    for change, words in (
        ({"speed_ms": 9.0}, "10 to 30 m/s"),
        ({"spin_rev_s": 31.0}, "10 to 30 times"),
        ({"lean_deg": -1.0}, "leans 0 to 90"),
        ({"climb_deg": 21.0}, "0 to 20 degrees"),
        ({"mass_g": math.nan}, "50 to 120 grams"),
        ({"lift": 0.3}, r"0 to 0\.25"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_five_checks_hold_with_the_figures_their_words_state():
    found = results("boomerang")
    assert [r.key for r in found] == ["radius", "any_throw", "lift", "flick", "strips"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.derived for r in found] == [False, False, False, False, True]
    expected = {r.key: r.expected for r in found}
    assert f"{expected['radius']:.3f}" == f"{expected['any_throw']:.3f}" == "5.389"
    assert f"{expected['lift']:.2f}" == "3.27" and f"{expected['flick']:.1f}" == "22.5"
    assert f"{expected['strips']:.1f}" == "13.1"
