"""The washing machine that walks (``spin_dryer.py``): every figure the page's words state, and what the run does."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import spindryer as checks
from staunlabor.domain.experiments import spin_dryer as engine

PAGE = engine.Setup()
BOLTED = replace(PAGE, mount=engine.BOLTED)
DAMPED = replace(PAGE, damping=0.7)


def run(s: engine.Setup, seconds: float, state: engine.State | None = None) -> engine.State:
    return engine.advance(s, state or engine.State(), round(seconds / engine.STEP_S))


def test_half_a_kilogram_pulls_like_274_kg_at_1400_turns():
    f = engine.figures(BOLTED, 1400)
    assert round(f.pull_n) == 2687
    assert round(f.pull_kg) == 274
    assert round(engine.omega_of(1400)) == 147
    assert engine.pull_n(PAGE, 1400) == pytest.approx(4 * engine.pull_n(PAGE, 700))
    assert engine.HOUSING_KG + PAGE.tub_kg == pytest.approx(66.8)
    assert f.lifts
    assert f.force_n / f.weight_n == pytest.approx(4.1, abs=0.05)
    # Above 691 turns the bolted machine would jump, which the model leaves out.
    assert not engine.figures(BOLTED, 691).lifts
    assert engine.figures(BOLTED, 692).lifts


def test_the_feet_hold_188_n_and_a_bolted_machine_slips_from_371_turns():
    f = engine.figures(BOLTED, 300)
    assert round(f.hold_n) == 188
    assert f.slips_from_rpm == 371
    # Wikipedia's early machines, at 300 turns.
    assert round(f.force_n) == 123
    assert not f.slips


def test_no_moment_of_a_turn_needs_more_grip_than_the_held_force():
    hold, weight, mu = engine.hold_n(PAGE), engine.weight_n(PAGE), PAGE.friction
    margins = [
        mu * (weight + hold * math.sin(a / 100)) - hold * abs(math.cos(a / 100)) for a in range(int(200 * math.pi))
    ]
    assert min(margins) == pytest.approx(0, abs=0.01)


def test_on_springs_67_n_arrive_at_1400_turns_and_the_centre_all_but_stands():
    f = engine.figures(PAGE, 1400)
    assert round(f.force_n) == 67
    assert f.slips_from_rpm is None
    assert not f.slips
    assert round(f.centre_mm, 2) == 0.08
    assert round(f.swing_mm, 1) == 3.2
    assert round(engine.figures(BOLTED, 1400).centre_mm, 1) == 3.1
    # The cabinet's force is all that moves the whole tub.
    omega = engine.omega_of(1400)
    assert f.force_n == pytest.approx(PAGE.tub_kg * omega**2 * f.centre_mm / 1000)


def test_in_its_own_time_at_151_turns_the_springs_do_harm():
    f = engine.figures(PAGE, 151)
    assert round(f.own_rpm) == 151
    assert round(f.pull_n) == 31
    assert round(f.force_n) == 159
    assert round(f.swing_mm, 1) == 15.6
    slow, even, fast = (engine.steady(PAGE, rpm).lag for rpm in (75, f.own_rpm, 1400))
    assert slow < 0.2
    assert even == pytest.approx(math.pi / 2)
    assert fast > math.pi - 0.1


def test_a_strong_damper_calms_the_resonance_and_makes_the_fast_spin_walk():
    assert round(engine.figures(DAMPED, 151).force_n) == 38
    assert round(engine.figures(DAMPED, 1400).force_n) == 407
    assert engine.slips_from_rpm(DAMPED) == 641


def test_without_the_concrete_the_drum_circles_almost_three_times_as_wide():
    light = replace(PAGE, tub_kg=PAGE.tub_kg - 25)
    assert round(engine.figures(light, 1400).swing_mm, 1) == 8.6


def test_drying():
    assert round(engine.dryness_g(1400)) == 548
    # The wash stays on the drum's wall all the way round once it is pressed there with its own weight.
    assert engine.dryness_g(59) < 1 < engine.dryness_g(60)
    assert [engine.moisture(n) for n in (1000, 1400, 1600)] == [60, 50, 45]
    assert engine.moisture(1200) == pytest.approx(55)
    assert engine.moisture(999) is None
    # A quarter of the pull at half the speed.
    assert engine.dryness_g(1400) / engine.dryness_g(700) == pytest.approx(4)


def test_the_run_leaves_the_sprung_machine_where_it_is():
    end = run(PAGE, 20)
    assert end.place == 0
    assert end.slid == 0
    assert end.omega == pytest.approx(engine.omega_of(1400))
    assert run(PAGE, 1, end).swing * 1000 == pytest.approx(engine.figures(PAGE, 1400).swing_mm, rel=1e-3)


def test_two_thousand_steps_a_second_and_a_hundred_turns_more():
    assert round(1 / engine.STEP_S) == 2000
    assert run(PAGE, 5).omega == pytest.approx(engine.omega_of(500))


def test_quickly_passed_the_resonance_swings_less_than_at_an_even_speed():
    swing = run(PAGE, 4).swing * 1000
    assert round(swing) == 13
    assert swing < engine.figures(PAGE, 151).swing_mm


def test_the_bolted_machine_walks_the_way_a_wheel_would_roll():
    fast = replace(BOLTED, rpm=600.0)
    begun = run(fast, 8)
    later = run(fast, 10, begun)
    # The drum turns anticlockwise, and such a wheel rolls to the left: 2.8 cm a second.
    assert (begun.place - later.place) * 100 / 10 == pytest.approx(2.8, abs=0.05)
    assert run(replace(BOLTED, rpm=350.0), 10).place == 0


def test_on_springs_two_kilograms_walk_the_wheel_s_way_at_140_turns_and_the_other_at_160():
    def walked(rpm: float) -> float:
        s = replace(PAGE, unbalance_kg=2.0, rpm=rpm)
        begun = run(s, 5)
        return run(s, 5, begun).place - begun.place

    assert walked(140) < -0.05
    assert walked(160) > 0.05


def test_two_kilograms_on_springs_end_the_run_up_a_good_four_centimetres_away():
    end = run(replace(PAGE, unbalance_kg=2.0), 20)
    assert 4 < 100 * end.place < 5
    # At the fast spin the feet still tremble, but the machine gets no further.
    assert run(replace(PAGE, unbalance_kg=2.0), 5, end).place == pytest.approx(end.place, abs=5e-4)


def test_only_a_weak_damper_lets_the_tub_swing_wider_in_its_own_time_than_at_a_fast_spin():
    # The page says so from one and a half times the fast spin's m_u·R/m on.
    fast = 1000 * PAGE.unbalance_kg * engine.DRUM_M / PAGE.tub_kg
    assert engine.figures(PAGE, 151).swing_mm > 1.5 * fast
    assert max(engine.figures(DAMPED, n).swing_mm for n in range(113, 205)) < fast


def test_the_run_slows_down_to_a_lower_speed_and_stops():
    down = run(replace(PAGE, rpm=0.0), 20, run(PAGE, 15))
    assert down.omega == 0
    assert run(PAGE, 0).swing == 0
    assert engine.advance(replace(PAGE, rpm=0.0), down, 1_000).swing < 1e-6


def test_the_forces_of_the_run_are_the_formulas():
    s = replace(DAMPED, rpm=1000.0, friction=0.8)
    state = run(s, 5, engine.State(omega=engine.omega_of(1000)))
    assert math.hypot(*engine._forces(s, state, 0.0)) == pytest.approx(engine.steady(s, 1000).force_n, rel=1e-6)
    assert state.place == 0


def test_every_check_case_holds():
    assert len(checks.CASES) == 6
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    values = {case.key: case.measured() for case in checks.CASES}
    assert [round(values["pull"]), round(values["own"]), round(values["share"])] == [2687, 151, 291]
    assert [round(values["dry"], 1), round(values["swing"], 2), round(values["slip"], 1)] == [715.7, 4.15, 370.6]


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"mount": "glued"}, "bolted or on springs"),
        ({"rpm": 1601.0}, "spin speed"),
        ({"unbalance_kg": -0.1}, "unbalanced wash"),
        ({"stiffness_kn_m": 0.5}, "stiffness"),
        ({"damping": 0.0}, "damping ratio"),
        ({"friction": math.nan}, "friction"),
        ({"tub_kg": 9.0}, "tub's mass"),
    ],
)
def test_a_machine_out_of_bounds_is_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        engine.Setup(**change)  # type: ignore[arg-type]


def test_a_speed_or_a_run_out_of_bounds_is_refused():
    for rpm in (-1, 1601, math.nan):
        with pytest.raises(ValueError, match="1600 times a minute"):
            engine.figures(PAGE, rpm)
    for steps in (-1, 200_001, 1.5, True):
        with pytest.raises(ValueError, match="whole steps"):
            engine.advance(PAGE, engine.State(), steps)  # type: ignore[arg-type]
