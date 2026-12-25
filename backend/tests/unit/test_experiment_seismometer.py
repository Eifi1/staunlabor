"""The mass that stays put: every figure the page's prose states, the exact steps against the settled formulas and
against a floor finely resolved, and what the engine refuses."""

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import seismograph as engine
from staunlabor.domain.experiments.seismograph import Moment, Setup

PAGE = Setup()


def _written(setup: Setup, seconds: float, target_mm: float = 0.0) -> list[float]:
    now, out = Moment(), [0.0]
    for _ in range(round(seconds / engine.STEP_S)):
        now = engine.advance(setup, now, 1, target_mm)
        out.append(now.written_mm)
    return out


def _turns(line: list[float]) -> list[float]:
    return [b for a, b, c in zip(line, line[1:], line[2:], strict=False) if (b - a) * (c - b) < 0]


def test_the_pen_writes_the_fast_floor_true_and_the_mass_moves_a_seventh_of_it() -> None:
    f = engine.figures(PAGE)
    assert f.written_mm == pytest.approx(5.0, abs=0.001)
    assert f.mass_mm == pytest.approx(0.70, abs=0.005)
    assert f.mass_mm / 5 == pytest.approx(0.14, abs=0.001)
    assert f.floor_m_s2 == pytest.approx(0.79, abs=0.005)


def test_a_floor_of_ten_seconds_takes_the_mass_along_and_leaves_a_quarter_on_the_paper() -> None:
    f = engine.figures(replace(PAGE, ground_s=10.0))
    assert f.written_mm == pytest.approx(1.2, abs=0.05)
    assert f.paper == pytest.approx(0.24, abs=0.005)
    assert f.mass_mm == pytest.approx(5.9, abs=0.05)


def test_at_its_own_period_a_hardly_damped_mass_writes_ten_times_the_floor() -> None:
    at_own = replace(PAGE, ground_s=5.0)
    assert engine.figures(replace(at_own, damping=0.05)).paper == pytest.approx(10, rel=1e-9)
    assert engine.figures(replace(at_own, damping=0.2)).written_mm == pytest.approx(12.5, rel=1e-9)
    # With 0.7 it is 0.71 there, and nowhere more than a thousandth too much.
    assert engine.figures(at_own).paper == pytest.approx(0.71, abs=0.005)
    assert max(engine.response(0.05 * k, 5.0, 0.7).paper for k in range(4, 201)) < 1.001


def test_a_swing_as_large_as_the_floors_can_still_be_another_way() -> None:
    """The size within 5 %, yet the pen up to 1.4 and 2 times the floor's way off it: the page's status ``late``."""
    for ground_s, damping, off in ((5.0, 0.5, 1.41), (7.0, 0.05, 2.03)):
        settled = engine.response(ground_s, 5.0, damping)
        assert settled.paper == pytest.approx(1, abs=0.05)
        assert settled.mass == pytest.approx(off, abs=0.005)


def test_too_much_on_the_paper_needs_less_than_1_over_root_2_of_damping() -> None:
    for damping in (math.sqrt(0.5), 0.8, 1.0, 1.5):
        assert max(engine.response(0.05 * k, 5.0, damping).paper for k in range(4, 201)) <= 1 + 1e-12


def test_less_damping_keeps_the_mass_stiller_but_lets_it_swing_on() -> None:
    loose = engine.figures(replace(PAGE, damping=0.05))
    assert loose.mass_mm == pytest.approx(0.07, abs=0.005)
    assert loose.next_swing == pytest.approx(0.85, abs=0.005)
    assert engine.figures(PAGE).next_swing == pytest.approx(0.046, abs=0.0005)
    assert engine.figures(replace(PAGE, damping=1.0)).next_swing == 0


def test_a_jerk_is_written_and_then_forgotten() -> None:
    line = _written(Setup(shake="hand"), 12, 5.0)
    turns = _turns(line)
    assert turns[0] == pytest.approx(4.8, abs=0.05)
    assert turns[1] == pytest.approx(-1.05, abs=0.005)
    assert abs(turns[2] / turns[1]) == pytest.approx(0.046, abs=0.0005)
    # From 4.2 s on the pen is within a hundredth of the jerk of its zero line, though the floor stays 5 mm higher.
    late = line[round(4.2 / engine.STEP_S) :]
    assert max(abs(v) for v in late) < 0.05


def test_five_times_faster_the_paper_is_the_way_five_times_slower_the_acceleration() -> None:
    fast, slow = engine.response(1.0, 5.0, 0.7), engine.response(5.0, 1.0, 0.7)
    assert (fast.paper, slow.push) == (pytest.approx(1, abs=1e-12), pytest.approx(1, abs=1e-12))
    assert (fast.push, slow.paper) == (pytest.approx(0.04, abs=1e-12), pytest.approx(0.04, abs=1e-12))
    for r in (0.1, 0.3, 1.0, 4.0):
        assert engine.response(1, r, 0.7).paper == pytest.approx(engine.response(1, 1 / r, 0.7).push, rel=1e-12)


def test_the_string_for_twenty_seconds_is_a_hundred_metres_and_the_gate_leans_a_fifth_of_a_degree() -> None:
    assert engine.figures(PAGE).string_m == pytest.approx(6.2, abs=0.05)
    hundred = engine.figures(replace(PAGE, own_s=10.0)).string_m * 4
    assert hundred == pytest.approx(100, rel=0.01)
    # T₀ = 2π√(ℓ/(g·sin α)): 0.3 m as slow as the hundred.
    assert math.degrees(math.asin(0.3 / hundred)) == pytest.approx(0.2, abs=0.05)


@pytest.mark.parametrize("damping", [0.2, 0.7, 1.0, 1.5])
@pytest.mark.parametrize("ground_s", [0.2, 1.0, 5.0])
def test_the_steps_settle_to_the_formula(damping: float, ground_s: float) -> None:
    setup = Setup(ground_s=ground_s, damping=damping)
    now, most, way = engine.advance(setup, Moment(), 40_000), 0.0, 0.0
    for _ in range(round(ground_s / engine.STEP_S)):
        now = engine.advance(setup, now, 1)
        most, way = max(most, now.written_mm), max(way, now.floor_mm - now.written_mm)
    # Straight lines for a sine: at the fastest floor (2π·0.002/0.2)²/12, under a thousandth.
    assert most == pytest.approx(engine.figures(setup).written_mm, rel=1e-3)
    assert way == pytest.approx(engine.figures(setup).mass_mm, rel=2e-3)


@pytest.mark.parametrize("damping", [0.05, 0.7, 1.0, 1.5])
def test_a_jerk_follows_the_equation_solved_by_its_two_roots(damping: float) -> None:
    """The floor at 100 mm/s for 0.05 s, then still: ``z`` is the answer to two kinks of the floor's speed, each
    ``v·(e^(at) − e^(bt))/(a − b)`` with the equation's roots ``a`` and ``b``."""
    h, omega = (damping if damping != 1 else 1 + 1e-7), 2 * math.pi / 5
    a = omega * (-h + cmath.sqrt(h * h - 1))
    b = omega * (-h - cmath.sqrt(h * h - 1))

    def kink(t: float) -> float:
        return 0.0 if t <= 0 else ((cmath.exp(a * t) - cmath.exp(b * t)) / (a - b)).real

    setup = Setup(shake="hand", damping=damping)
    for t in (0.02, 0.05, 0.5, 3.0, 11.0):
        now = engine.advance(setup, Moment(), round(t / engine.STEP_S), 5.0)
        assert now.written_mm == pytest.approx(100 * (kink(t) - kink(t - 0.05)), abs=1e-6)


def test_steps_in_one_go_and_in_parts_are_the_same_and_a_still_floor_stays_still() -> None:
    for setup in (PAGE, Setup(shake="hand")):
        whole = engine.advance(setup, Moment(), 900, 3.0)
        assert engine.advance(setup, engine.advance(setup, Moment(), 333, 3.0), 567, 3.0) == whole
    assert engine.advance(Setup(shake="hand"), Moment(), 500) == Moment(steps=500)


def test_the_engine_refuses_what_the_page_cannot_ask() -> None:
    for wrong in (
        {"shake": "quake"},
        {"ground_s": 0.1},
        {"ground_s": 11.0},
        {"amplitude_mm": 0.5},
        {"own_s": 0.4},
        {"damping": 0.0},
        {"damping": math.nan},
    ):
        with pytest.raises(ValueError, match=r"the floor|the mass|the damping"):
            replace(PAGE, **wrong)
    for steps in (-1, engine.MOST_STEPS + 1, True):
        with pytest.raises(ValueError, match="whole steps"):
            engine.advance(PAGE, Moment(), steps)
    for target in (10.5, math.nan):
        with pytest.raises(ValueError, match="at most 10 mm"):
            engine.advance(Setup(shake="hand"), Moment(), 1, target)


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("seismometer")}
    assert list(found) == ["fast", "mass", "corner", "slow", "halfwave", "string"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [k for k, r in found.items() if r.derived] == ["mass"]
    assert f"{found['slow'].expected:.5f}" == "0.00395" and f"{found['halfwave'].expected:.3f}" == "0.043"
