"""The moon walk: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import moon_energies_j_kg, moon_leg_push, moon_stride
from staunlabor.domain.experiments import moon_walk as e

pytestmark = pytest.mark.unit

EARTH = e.Walker()
MOON = e.Walker(gravity_m_s2=e.MOON_G)
MARS = e.Walker(gravity_m_s2=e.MARS_G)
WALKERS = (
    EARTH,
    MOON,
    MARS,
    e.Walker(gravity_m_s2=e.MOON_G, speed_m_s=1.0),
    e.Walker(gravity_m_s2=e.MOON_G, speed_m_s=1.18),
    e.Walker(leg_m=1.1, speed_m_s=2.5, jump_m_s=2.5),
    e.Walker(gravity_m_s2=1.0, leg_m=0.3, speed_m_s=0.05),
    e.Walker(gravity_m_s2=25.0, leg_m=1.3, speed_m_s=5.0, jump_m_s=3.0),
)
ANGLES_RAD = tuple(math.radians(a) for a in (-20.0, -13.0, -4.0, 0.0, 2.5, 11.0, 20.0))


def _at(w: e.Walker, **change: float) -> e.Walker:
    return e.Walker(**{**w.__dict__, **change})


def test_the_froude_number_is_the_arc_s_pull_over_gravity():
    for w in WALKERS:
        # The pull towards the foot the arc needs at its top, v²/L, over g.
        assert e.froude(w) == pytest.approx((w.speed_m_s**2 / w.leg_m) / w.gravity_m_s2, rel=1e-14)


def test_over_the_top_the_leg_pushes_below_the_limit_and_would_have_to_pull_above_it():
    for w in WALKERS:
        limit = e.limit_speed_m_s(w.gravity_m_s2, w.leg_m)
        assert limit == pytest.approx(math.sqrt(w.gravity_m_s2 * w.leg_m), rel=1e-15)
        if 1.01 * limit > 5.0:
            continue
        assert moon_leg_push(_at(w, speed_m_s=limit), 0.0) == pytest.approx(0.0, abs=1e-12)
        assert moon_leg_push(_at(w, speed_m_s=0.99 * limit), 0.0) > 0
        assert moon_leg_push(_at(w, speed_m_s=1.01 * limit), 0.0) < 0


def test_on_the_arc_the_energy_is_kept_and_its_two_kinds_swap():
    for w in WALKERS:
        total = w.speed_m_s**2 / 2 + w.gravity_m_s2 * w.leg_m * (1 - math.cos(e.WALK_SWEEP_RAD))
        for angle in ANGLES_RAD:
            kinetic, potential = moon_energies_j_kg(w, angle)
            assert kinetic + potential == pytest.approx(total, rel=1e-13)
            # The hip as high as the leg's height over the foot, above the step's ends.
            height = w.leg_m * math.cos(angle) - w.leg_m * math.cos(e.WALK_SWEEP_RAD)
            assert potential == pytest.approx(w.gravity_m_s2 * height, rel=1e-12, abs=1e-15)
        # Slowest and highest at the top; what swaps is the rise, g·L·(1 − cos θ₀).
        top_k, top_p = moon_energies_j_kg(w, 0.0)
        end_k, end_p = moon_energies_j_kg(w, e.WALK_SWEEP_RAD)
        assert top_k == pytest.approx(w.speed_m_s**2 / 2, rel=1e-14) and end_p == pytest.approx(0, abs=1e-15)
        assert end_k - top_k == pytest.approx(top_p, rel=1e-12) == e.figures(w).swap_j_kg


def test_a_step_s_time_is_the_arc_crossed_at_the_hip_s_own_speed():
    """Simpson against a reader's own midpoint sum of ``L·dθ/v(θ)``; and, at a
    pace far above what gravity changes, the arc's length over ``v``."""
    n = 20000
    for w in WALKERS:
        h = 2 * e.WALK_SWEEP_RAD / n
        by_hand = sum(h * w.leg_m / e.hip_speed_m_s(w, -e.WALK_SWEEP_RAD + (j + 0.5) * h) for j in range(n))
        assert e.step_time_s(w) == pytest.approx(by_hand, rel=1e-8)
    fast = e.Walker(gravity_m_s2=1.0, leg_m=0.3, speed_m_s=5.0)
    assert e.step_time_s(fast) == pytest.approx(2 * e.WALK_SWEEP_RAD * 0.3 / 5.0, rel=2e-3)


def test_people_change_to_running_as_the_fit_through_the_harness_measurements_says():
    assert e.change_froude(e.G) == pytest.approx(0.42, rel=1e-15)
    for g in (1.3, 2.0, e.MOON_G, e.MARS_G, 5.0, e.G, 20.0):
        assert e.change_froude(g) == pytest.approx(0.42 * (g / e.G) ** -0.42, rel=1e-14)
    # The page's words: 1.1 at a tenth of Earth's gravity, before the cap; 0.9
    # at a sixth; the fit reaches the limit at 0.127 g, 1.24 m/s².
    assert round(0.42 * 0.1**-0.42, 1) == 1.1
    assert round(e.change_froude(e.G / 6), 1) == 0.9
    cap = e.G * (1 / e.CHANGE_C) ** (1 / e.CHANGE_K)
    assert round(cap / e.G, 3) == 0.127 and round(cap, 2) == 1.24
    assert e.change_froude(cap * 0.999) == 1.0 and e.change_froude(cap * 1.001) < 1.0
    assert e.change_froude(1.0) == 1.0


def test_the_page_s_numbers_for_the_three_worlds():
    earth, moon, mars = (e.figures(w) for w in (EARTH, MOON, MARS))
    assert round(earth.change_froude, 2) == 0.42 and round(earth.change_speed_m_s, 2) == 1.93
    assert round(earth.limit_speed_m_s, 2) == 2.97
    assert round(moon.change_froude, 2) == 0.89 and round(moon.change_speed_m_s, 2) == 1.14
    assert round(moon.limit_speed_m_s, 2) == 1.21
    assert round(mars.change_froude, 2) == 0.63 and round(mars.change_speed_m_s, 2) == 1.45
    assert round(mars.limit_speed_m_s, 2) == 1.83
    # A sixth of the gravity (6.05 times less), the limit 2.46 times lower.
    assert round(moon.jump_ratio, 2) == 6.05
    assert round(earth.limit_speed_m_s / moon.limit_speed_m_s, 2) == 2.46


def test_on_the_moon_a_usual_earth_pace_is_past_the_walking_limit():
    slow, fast = e.USUAL_PACE_M_S
    assert (slow, fast) == (1.10, 1.65) and slow <= EARTH.speed_m_s <= fast
    moon = e.figures(MOON)
    assert moon.limit_speed_m_s < EARTH.speed_m_s
    assert round(moon.froude, 2) == 1.34 and moon.gait == "beyond"
    # The change lies just above the slowest usual pace, the limit inside the range.
    assert slow < moon.change_speed_m_s < moon.limit_speed_m_s < fast
    # Earth and Mars walk at it.
    assert e.figures(EARTH).gait == "walk" and round(e.figures(EARTH).froude, 2) == 0.22
    assert e.figures(MARS).gait == "walk"
    # In their suits the astronauts changed at Fr ≈ 0.36: for this leg at 0.72 m/s.
    assert e.SUITED_FROUDE == 0.36
    assert round(math.sqrt(e.SUITED_FROUDE * e.MOON_G * MOON.leg_m), 2) == 0.72


def test_the_gait_follows_the_froude_number():
    assert e.gait(_at(MOON, speed_m_s=1.0)) == "walk"
    assert e.gait(_at(MOON, speed_m_s=1.18)) == "run"
    assert e.gait(MOON) == "beyond"
    assert e.gait(_at(EARTH, speed_m_s=2.0)) == "run"
    for w in WALKERS:
        fr, change = e.froude(w), e.change_froude(w.gravity_m_s2)
        assert e.gait(w) == ("walk" if fr < change else "run" if fr < 1 else "beyond")


def test_a_jump_goes_as_high_and_stays_as_long_as_a_throw_straight_up():
    for w in WALKERS:
        f = e.figures(w)
        v, g = w.jump_m_s, w.gravity_m_s2
        # Up until the speed is spent, v/g, rising v·t − g·t²/2; down as long again.
        up = v / g
        assert f.jump_height_m == pytest.approx(v * up - g * up**2 / 2, rel=1e-14)
        assert f.jump_time_s == pytest.approx(2 * up, rel=1e-15)
        assert f.jump_ratio == pytest.approx(e.G / g, rel=1e-15)
    earth, moon, mars = (e.figures(w) for w in (EARTH, MOON, MARS))
    assert round(earth.jump_height_m * 100) == 11 and round(earth.jump_time_s, 2) == 0.31
    assert round(moon.jump_height_m * 100) == 69 and round(moon.jump_time_s, 2) == 1.85
    assert round(mars.jump_height_m * 100) == 30 and round(mars.jump_time_s, 2) == 0.80
    assert moon.jump_height_m / earth.jump_height_m == pytest.approx(moon.jump_ratio, rel=1e-14)


def test_a_walking_step_its_length_rise_swap_and_mean_pace():
    earth, moon = e.figures(EARTH), e.figures(MOON)
    assert round(earth.step_length_m, 2) == 0.62
    assert round(EARTH.leg_m * (1 - math.cos(e.WALK_SWEEP_RAD)) * 100, 1) == 5.4
    assert round(earth.swap_j_kg, 2) == 0.53 and round(moon.swap_j_kg, 3) == 0.088
    # Faster than v on the way down: the mean pace above the speed over the top.
    assert round(earth.mean_speed_m_s, 2) == 1.48
    # Its horizontal part v(θ)·cos θ is above v at every angle of the step
    # while Fr ≤ 2·cos²θ₀/(1 + cos θ₀) = 0.91.
    cos = math.cos(e.WALK_SWEEP_RAD)
    assert round(2 * cos**2 / (1 + cos), 2) == 0.91
    for w in WALKERS:
        f = e.figures(w)
        assert (f.mean_speed_m_s > w.speed_m_s) == (f.froude < 2 * cos**2 / (1 + cos))
        assert f.mean_speed_m_s == pytest.approx(f.step_length_m / f.step_time_s, rel=1e-15)


def test_at_the_step_s_ends_a_stiff_leg_would_have_to_pull_from_fr_0_82_on():
    flank = 3 * math.cos(e.WALK_SWEEP_RAD) - 2
    assert round(flank, 2) == 0.82
    for w in WALKERS:
        at_end = moon_leg_push(w, e.WALK_SWEEP_RAD)
        assert at_end == pytest.approx(w.gravity_m_s2 * (flank - e.froude(w)), rel=1e-12, abs=1e-12)


def test_the_page_s_run_lifts_off_with_a_light_push():
    earth, moon = moon_stride(_at(EARTH, speed_m_s=2.5)), moon_stride(_at(MOON, speed_m_s=1.18))
    assert earth.gait == moon.gait == "run"
    # A jog's eighth of a second on Earth, a hop of three quarters on the Moon.
    assert round(earth.flight_s, 2) == 0.12 and round(moon.flight_s, 2) == 0.74
    for s, w in ((earth, _at(EARTH, speed_m_s=2.5)), (moon, _at(MOON, speed_m_s=1.18))):
        reach = 2 * w.leg_m * math.sin(e.RUN_SWEEP_RAD)
        assert s.contact_s * w.speed_m_s == pytest.approx(reach, rel=1e-15)
        assert s.length_m == pytest.approx(reach + w.speed_m_s * s.flight_s, rel=1e-15)
        assert s.rise_m == pytest.approx(e.RUN_PUSH_M_S**2 / (2 * w.gravity_m_s2), rel=1e-15)
    walk = moon_stride(EARTH)
    assert walk.gait == "walk" and walk.flight_s == 0 and walk.contact_s == e.step_time_s(EARTH)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"gravity_m_s2": 0.9}, "gravity"),
        ({"gravity_m_s2": 26.0}, "gravity"),
        ({"leg_m": 0.2}, "leg"),
        ({"leg_m": 1.4}, "leg"),
        ({"speed_m_s": 0.0}, "goes"),
        ({"speed_m_s": 5.5}, "goes"),
        ({"speed_m_s": math.nan}, "goes"),
        ({"jump_m_s": 0.05}, "jump"),
        ({"jump_m_s": 3.5}, "jump"),
    ],
)
def test_the_engine_refuses_what_is_no_such_walker(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        e.Walker(**change)


def test_its_checks_hold():
    for result in checks.results("moon"):
        assert result.deviation <= result.tolerance, result.key


def test_the_checks_words_numbers():
    by_key = {r.key: r for r in checks.results("moon")}
    assert by_key["earth"].expected == 2.0 and round(by_key["earth"].measured, 2) == 1.93
    assert round(by_key["moon"].measured, 3) == 0.891
    assert round(by_key["mars"].expected, 2) == 1.45
    assert round(by_key["limit"].expected, 2) == 1.21
    assert round(by_key["jump_height"].expected, 3) == 0.694
    assert round(by_key["jump_time"].expected, 2) == 1.85
