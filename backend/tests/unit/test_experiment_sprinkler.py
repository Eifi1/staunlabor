"""The sprinkler in reverse (``reverse_sprinkler.py``): every figure the page's prose states, the steady turning and the
jerk against the balance worked another way, the ends of the sliders, and the refusals."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import sprinkler as checks
from staunlabor.domain.experiments import reverse_sprinkler as engine
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

BLOW = engine.Run()
SUCK = replace(BLOW, mode="suck")
COMMON = 300.0
#: The page's sliders at their ends, with both bearings.
RUNS = [
    engine.Run(mode, flow, arm, friction, offset)
    for mode, flow, arm, friction, offset in itertools.product(
        ("blow", "suck"), (20.0, 200.0), (0.08, 0.15), (1.0, COMMON), (0.0, 0.2)
    )
]


def _rpm(rad_s: float) -> float:
    return rad_s * 60 / (2 * math.pi)


def _at(turned: engine.Track, seconds: float) -> float:
    return _rpm(turned.speed[round(seconds / engine.STEP_S)])


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_start_gives_the_figures_the_page_states() -> None:
    f = engine.figures(BLOW)
    assert (BLOW.flow_ml_s, BLOW.arm_m, BLOW.friction_unm, BLOW.offset_mm) == (100.0, 0.10, 1.0, 0.031)
    assert f"{f.water_ms:.2f}" == "0.99"
    assert f"{f.suction_pa:.0f}" == "989"
    assert f"{f.mouth_mn:.0f}" == "50"
    assert f"{f.jets_unm:.0f}" == "9947"
    assert f"{f.blow_rpm:.1f}" == "40.9"
    assert f"{f.suck_rpm:.2f}" == "0.81"
    assert f"{f.slower:.0f}" == "50"
    assert f"{f.start_rpm:.1f}" == "17.9"
    assert f"{f.jerk_rpm:.1f}" == "11.9"
    assert f"{f.inner_unm:.1f}" == "3.1"
    assert 3000 < f.jets_unm / f.inner_unm < 3300
    assert f"{f.least_ml_s:.0f}" == "57"
    assert engine.figures(SUCK) == f


def test_the_assumed_tube_and_pump_are_the_ones_the_page_names() -> None:
    assert (engine.BORE_M, engine.OUTER_M, engine.TIP_M, engine.DRAG) == (0.008, 0.010, 0.03, 1.15)
    assert (engine.RAMP_S, engine.STEP_S) == (0.5, 0.01)


def test_twice_the_water_pushes_four_times_as_hard() -> None:
    one, two = engine.figures(BLOW), engine.figures(replace(BLOW, flow_ml_s=200.0))
    assert two.jets_unm == pytest.approx(4 * one.jets_unm)
    assert two.inner_unm == pytest.approx(4 * one.inner_unm)


def test_sucking_turns_it_backwards_after_a_jerk_and_stopping_jerks_it_the_other_way() -> None:
    turned = engine.track(SUCK)
    assert _at(turned, 0.5) == pytest.approx(-11.9, abs=0.05)
    # Soon the swing is almost used up; what is left stays.
    assert -2 < _at(turned, 5) < -1
    assert _at(turned, engine.ON_S) == pytest.approx(-engine.figures(SUCK).suck_rpm, rel=0.02)
    assert _at(turned, engine.ON_S + 0.5) > 10
    assert all(v <= 0 for v in turned.speed[: round(engine.ON_S / engine.STEP_S) + 1])


def test_an_ordinary_bearing_lets_it_jerk_and_then_holds_it_but_not_when_it_blows() -> None:
    sucking = engine.track(replace(SUCK, friction_unm=COMMON))
    assert min(sucking.speed) < 0
    assert set(sucking.speed[round(1.5 / engine.STEP_S) : round(engine.ON_S / engine.STEP_S)]) == {0.0}
    f = engine.figures(replace(SUCK, friction_unm=COMMON))
    assert f.slower is None and f.suck_rpm == 0
    assert f.blow_rpm > 40


def test_with_the_inner_jets_head_on_it_comes_to_rest_although_it_sucks() -> None:
    run = replace(SUCK, offset_mm=0.0)
    f = engine.figures(run)
    assert (f.suck_rpm, f.slower, f.least_ml_s) == (0.0, None, None)
    assert f.jerk_rpm > 11
    assert _at(engine.track(run), engine.ON_S) == 0


def test_nothing_is_left_of_a_jerk_the_bearing_is_stronger_than() -> None:
    held = engine.Run("suck", 20.0, 0.10, COMMON)
    assert set(engine.track(held).speed) == {0.0}
    assert engine.figures(held).jerk_rpm == 0
    # A brake as strong as the jets holds the blowing sprinkler too.
    assert engine.figures(engine.Run("blow", 10.0, 0.05, 5000.0)).blow_rpm == 0


@pytest.mark.parametrize("run", RUNS, ids=str)
def test_every_run_the_page_can_set_ends_at_the_steady_turning(run) -> None:
    f, turned = engine.figures(run), engine.track(run)
    last = _at(turned, engine.ON_S)
    steady = f.blow_rpm if run.mode == "blow" else -f.suck_rpm
    # Nearly frictionless, the swing of the start dies down slowly: a turn a minute is allowed there.
    assert last == pytest.approx(steady, abs=1.0)
    # Whatever the setting, blowing never turns it backwards while the pump is on, nor sucking forwards.
    on = turned.speed[: round(engine.ON_S / engine.STEP_S) + 1]
    assert min(on) >= 0 if run.mode == "blow" else max(on) <= 0
    # With the pump on, the blowing sprinkler turns at every setting.
    assert f.blow_rpm > 0


@pytest.mark.parametrize("run", [BLOW, SUCK, replace(SUCK, friction_unm=COMMON)], ids=str)
def test_the_track_is_the_balance_s_own_by_a_finer_and_simpler_integration(run) -> None:
    """Euler's method, two hundred steps in each of the engine's, on the balance written out again."""
    bore, outer = math.pi * 0.004**2, math.pi * 0.005**2
    flow, arm, tip = run.flow_ml_s * 1e-6, run.arm_m, 0.03
    water = flow / (2 * bore)
    tube = 1180 * (outer - bore) + 1000 * bore
    inertia = 2 * ((tube + 1000 * outer) * arm**3 / 3 + tube * (arm**2 * tip + tip**3 / 3))
    drag = 1000 * 1.15 * 0.010 * arm**4 / 4
    friction, h = run.friction_unm * 1e-6, engine.STEP_S / 200
    way = 1 if run.mode == "blow" else -1
    turn, turned = 0.0, engine.track(run)
    for step in range(round(3 / h)):
        share = min(1.0, step * h / 0.5)
        torque = way * 1000 * arm * tip * flow * (2 if step * h < 0.5 else 0) - drag * turn * abs(turn)
        if way > 0:
            torque += 1000 * flow * share * (water * share * arm - turn * (arm**2 + tip**2))
        else:
            torque -= 1000 * flow * water * share**2 * run.offset_mm * 1e-3
        if turn == 0 and abs(torque) <= friction:
            continue
        side = math.copysign(1, turn or torque)
        turn += h * (torque - side * friction) / inertia
        if turn * side < 0:
            turn = 0.0
    assert turned.speed[round(3 / engine.STEP_S)] == pytest.approx(turn, abs=2e-3)


def test_the_angle_is_the_speed_added_up() -> None:
    turned = engine.track(BLOW)
    pairs = itertools.pairwise(turned.speed)
    assert turned.angle[-1] == pytest.approx(sum((a + b) / 2 for a, b in pairs) * engine.STEP_S)
    assert len(turned.speed) == len(turned.angle) == 1 + round((engine.ON_S + engine.AFTER_S) / engine.STEP_S)


@pytest.mark.parametrize(
    ("change", "said"),
    [
        ({"mode": "off"}, "blows or sucks"),
        ({"flow_ml_s": 9.0}, "pump moves"),
        ({"flow_ml_s": 301.0}, "pump moves"),
        ({"flow_ml_s": math.nan}, "pump moves"),
        ({"arm_m": 0.04}, "arm is"),
        ({"arm_m": 0.21}, "arm is"),
        ({"friction_unm": -1.0}, "holds back"),
        ({"friction_unm": 5001.0}, "holds back"),
        ({"offset_mm": -0.1}, "miss the middle"),
        ({"offset_mm": 1.1}, "miss the middle"),
    ],
)
def test_the_engine_refuses_what_is_out_of_bounds(change, said) -> None:
    with pytest.raises(ValueError, match=said):
        replace(BLOW, **change)


def test_the_german_text_states_these_figures() -> None:
    words = words_of("de-CH")["experiments"]["sprinkler"]
    said = " ".join([*words["model"].values(), *words["sweet"].values()]).replace("\u00a0", " ")
    for figure in ("0.99 m/s", "9947 µN·m", "40.9 Um", "17.9 Um", "11.9,", "0.031 mm", "0.81 Um", "3.1 µN·m", "50 mN"):
        assert figure in said, figure
