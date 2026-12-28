"""The giant swing (``high_bar_giant.py``): every figure the page's prose states, the swing against its own equation of motion stepped in
time, the energy against the work of friction and muscles, and the refusals.

What was measured on real gymnasts (Prassas and Kelley, Kopp and Reid as they tell it, Okamoto and others) stands here as its source
prints it.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import giantswing as checks
from staunlabor.domain.experiments import high_bar_giant as engine
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

G = 9.80665
PAGE = engine.Giant()
STIFF = replace(PAGE, shorten_m=0.0)
#: Okamoto and others: five gymnasts; the energy missing at its least, % of the first handstand's, at 52 % of the time.
FILMED, MISSING_PERCENT = "Five", 24.3
#: Kopp and Reid 1980, as Prassas and Kelley tell it: forward and backward giants, mean greatest force on the bar over the weight.
GAUGES = (3.5, 3.7)


def swing(giant: engine.Giant, moves: list[engine.Move], to_deg: float) -> list[engine.State]:
    states = [engine.start(giant)]
    while states[-1].theta_deg < to_deg and states[-1].squared > 0:
        states.append(engine.advance(giant, moves, states[-1]))
    return states


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_athletes_centre_of_mass_is_1_14_m_from_the_bar() -> None:
    assert (engine.MASS_KG, engine.BAR_KG_M2, engine.CENTRE_KG_M2) == (65.4, 98.5, 13.8)
    assert f"{engine.ARM_M:.2f}" == "1.14"
    assert f"{engine.ARM_M:.3f}" == "1.138"


def test_three_and_a_half_centimetres_make_up_for_the_loss_at_any_speed() -> None:
    assert (PAGE.loss_j, PAGE.shorten_m, engine.MOVE_DEG, engine.MOST_TURNS) == (120.0, 0.05, 60.0, 5)
    for push in (0.3, 1.0, 3.0):
        needed = engine.figures(replace(PAGE, push_ms=push)).needed_m
        assert needed is not None
        assert f"{100 * needed:.1f}" == "3.5"
        assert engine.gain_j(replace(PAGE, push_ms=push, shorten_m=needed)) == pytest.approx(0, abs=1e-4)


def test_what_a_turn_wins_with_five_centimetres() -> None:
    now = engine.figures(PAGE)
    assert f"{now.instant_gain_j:.1f}" == "51.7"
    assert f"{now.gain_j:.1f}" == "48.5"
    assert round(now.gain_j) == 48
    assert round(engine.gain_j(replace(PAGE, bend_deg=30.0))) == 37
    # The loss against what the fall from the handstand to the bottom brings.
    assert round(100 * PAGE.loss_j / (2 * engine.MASS_KG * G * engine.ARM_M)) == 8


def test_both_curves_of_the_trick_are_highest_near_the_bottom_and_the_shallow_one_always_loses() -> None:
    angles = range(-60, 61, 5)
    deep, shallow = (
        [engine.gain_j(replace(PAGE, shorten_m=d, bend_deg=float(at))) for at in angles] for d in (0.05, 0.03)
    )
    for curve in (deep, shallow):
        assert abs(angles[curve.index(max(curve))]) <= 5
    assert min(deep) > 0 > max(shallow)
    # All of it within the chart's -60 to 60 J.
    assert min(shallow) > -60
    assert max(deep) < 60


def test_bent_by_five_centimetres_he_turns_eight_percent_faster() -> None:
    arm = engine.ARM_M - 0.05
    faster = engine.BAR_KG_M2 / (engine.MASS_KG * arm**2 + engine.CENTRE_KG_M2)
    assert round(100 * (faster - 1)) == 8


def test_the_force_on_the_hands_and_what_was_measured() -> None:
    bent, stiff = engine.figures(PAGE), engine.figures(STIFF)
    assert f"{bent.peak_weights:.1f}" == "5.1"
    assert f"{stiff.peak_weights:.1f}" == "4.4"
    assert min(bent.peak_weights, stiff.peak_weights) > max(GAUGES)
    # Faster every turn, the hands hold more: the five turns' peaks. With a bend all lie above the forces worked out from film.
    moves = engine.planned(PAGE)
    states = swing(PAGE, moves, 1800)
    peaks = [
        max(engine.moment(PAGE, moves, s).weights for s in states if 360 * k <= s.theta_deg <= 360 * (k + 1))
        for k in range(engine.MOST_TURNS)
    ]
    assert [f"{peak:.1f}" for peak in peaks] == ["5.1", "5.3", "5.4", "5.6", "5.7"]
    assert min(peaks) > max(checks._PEAKS)
    assert f"{min(checks._PEAKS):.1f} {max(checks._PEAKS):.1f}" == "4.0 4.6"
    assert f"{sum(checks._PEAKS) / 3:.1f}" == "4.3"
    assert f"{sum(checks._LOW_MS) / 3:.1f}" == "6.2"
    assert f"{sum(checks._TOP_MS) / 3:.2f}" == "1.92"
    # The three gymnasts lie further apart than the check allows.
    assert max(checks._PEAKS) / min(checks._PEAKS) - 1 > 0.1


def test_stiff_he_stops_26_degrees_short_and_a_bend_brings_him_round() -> None:
    bent, stiff = engine.figures(PAGE), engine.figures(STIFF)
    assert f"{360 - stiff.end_deg:.1f}" == "25.9"
    assert stiff.end_deg == bent.straight_end_deg
    assert bent.end_deg == 360
    assert f"{bent.time_s:.2f}" == "2.17"


def test_the_page_states_the_papers_figures() -> None:
    page = words_of("en")["experiments"]["giantswing"]
    words = {part: {k: v.replace("\u00a0", " ") for k, v in page[part].items()} for part in ("model", "sweet")}
    forward, backward = GAUGES
    assert f"gave {forward} and {backward} times on average" in words["model"]["force"]
    assert "5.1 times his weight acts on them in the first turn, 5.7 times in the fifth" in words["model"]["force"]
    assert "without a bend 4.4 times" in words["model"]["force"]
    assert "it was 4.0 to 4.6" in words["model"]["force"]
    assert f"{MISSING_PERCENT} % of the energy" in words["model"]["measured"]
    assert words["sweet"]["real"].startswith(f"{FILMED} filmed gymnasts")


@pytest.mark.parametrize("giant", [PAGE, replace(PAGE, shorten_m=0.12, push_ms=2.0, bend_deg=30.0, stretch_deg=-20.0)])
def test_the_swing_is_the_equation_of_motion_stepped_in_time(giant) -> None:
    # dL/dt = m·g·r·sin θ - τ and dθ/dt = L/I(θ), by the midpoint rule.
    moves = engine.planned(giant)

    def rates(theta: float, momentum: float) -> tuple[float, float]:
        arm = engine.moment(giant, moves, engine.State(math.degrees(theta), 1.0, 0.0)).arm_m
        turning = momentum / (engine.MASS_KG * arm * arm + engine.CENTRE_KG_M2)
        return turning, engine.MASS_KG * G * arm * math.sin(theta) - giant.loss_j / (2 * math.pi)

    theta, momentum, t, step = 0.0, math.sqrt(engine.start(giant).squared), 0.0, 1e-3
    while theta < 2 * math.pi:
        first = rates(theta, momentum)
        half = rates(theta + first[0] * step / 2, momentum + first[1] * step / 2)
        before = theta
        theta, momentum, t = theta + half[0] * step, momentum + half[1] * step, t + step
    t -= step * (theta - 2 * math.pi) / (theta - before)
    end = swing(giant, moves, 360)[-1]
    assert end.t_s == pytest.approx(t, abs=2e-3)
    assert math.sqrt(end.squared) == pytest.approx(momentum, rel=2e-3)


def test_without_a_bend_the_energy_falls_by_the_loss_alone() -> None:
    giant = replace(STIFF, push_ms=3.0)
    first, *_, last = swing(giant, [], 720)
    assert engine.moment(giant, [], first).energy_j - engine.moment(giant, [], last).energy_j == pytest.approx(240)


def test_the_force_is_the_centre_of_mass_acceleration_and_gravity() -> None:
    # From the path itself: second differences in time of the centre of mass' place.
    moves = engine.planned(PAGE)
    states = swing(PAGE, moves, 360)
    for k in (400, 660, 700, 760, 900):
        points = []
        for s in states[k - 2 : k + 3 : 2]:
            arm, theta = engine.moment(PAGE, moves, s).arm_m, math.radians(s.theta_deg)
            points.append((s.t_s, arm * math.sin(theta), arm * math.cos(theta)))
        (t0, x0, y0), (t1, x1, y1), (t2, x2, y2) = points
        across, up = (
            2 * ((c - b) / (t2 - t1) - (b - a) / (t1 - t0)) / (t2 - t0) for a, b, c in ((x0, x1, x2), (y0, y1, y2))
        )
        assert engine.moment(PAGE, moves, states[k]).weights == pytest.approx(math.hypot(across, up + G) / G, rel=2e-3)


def test_later_turns_win_what_the_figures_say() -> None:
    moves = engine.planned(PAGE)
    level = [s for s in swing(PAGE, moves, 1800) if s.theta_deg % 360 == 90]
    energies = [engine.moment(PAGE, moves, s).energy_j for s in level]
    assert len(energies) == 5
    for a, b in itertools.pairwise(energies):
        assert b - a == pytest.approx(engine.gain_j(PAGE), rel=1e-6)


def test_the_wrong_way_round_loses_more_than_a_stiff_body() -> None:
    moves: list[engine.Move] = [(0.0, 1), (150.0, 0)]
    assert swing(PAGE, moves, 360)[-1].theta_deg < swing(STIFF, [], 360)[-1].theta_deg


def test_no_bend_within_reach_and_no_loss() -> None:
    assert engine.figures(engine.Giant(0.05, 250.0, 1.0, 60.0, -50.0)).needed_m is None
    assert engine.figures(replace(PAGE, loss_j=0.0)).needed_m == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"shorten_m": 0.13}, "0 to 12 cm"),
        ({"shorten_m": math.nan}, "0 to 12 cm"),
        ({"loss_j": -1.0}, "0 to 250 J"),
        ({"push_ms": 0.2}, "0.3 to 3"),
        ({"bend_deg": 61.0}, "60 degrees before"),
        ({"stretch_deg": -51.0}, "50 degrees before"),
    ],
)
def test_refuses_a_swing_out_of_bounds(change, says) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)
