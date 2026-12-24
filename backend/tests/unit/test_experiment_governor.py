"""The balls that throttle the steam (``centrifugal_governor.py``): the figures
its page, its checks and its docs state, the condition for calm against the live
run, the cubic's roots against the run and against themselves, and what happens
at the stops, without friction and without the governor."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import governor as checks
from staunlabor.domain.experiments import centrifugal_governor as e

PAGE = e.Setup()
#: The trick's two governors after the load has gone up from 50 to 80 %.
GENTLE = replace(PAGE, load=0.8)
EAGER = replace(PAGE, load=0.8, gain=12.0)


def _run(s: e.Setup, y: e.State, seconds: float, every: float = 0.05) -> list[e.State]:
    """The state every ``every`` seconds, the start first."""
    states = [y]
    for _ in range(round(seconds / every)):
        states.append(e.step(s, states[-1], every))
    return states


def _speeds(states: list[e.State]) -> list[float]:
    return [e.rpm(y[2]) for y in states]


def test_the_page_starts_at_50_turns_a_minute_with_the_arms_at_44_degrees() -> None:
    f = e.figures(PAGE)
    assert f.speed_rpm == pytest.approx(50.0)
    assert round(f.angle_deg) == 44
    assert f.lift_cm == pytest.approx(0.0, abs=1e-12)
    assert f.settles and f.fade_s is not None and round(f.fade_s, 1) == 2.4
    # Below 42.3 turns a minute the balls hang.
    assert round(e.LIFT_RPM, 1) == 42.3
    assert e.cos_at(0.999 * e.LIFT_RPM * math.pi / 30) == 1.0
    assert e.cos_at(1.001 * e.LIFT_RPM * math.pi / 30) < 1.0


def test_the_balls_stand_where_gravity_and_the_circling_agree_whatever_they_weigh() -> None:
    # Hand-made: a ball on a circle of radius l·sin φ is pulled in by g·tan φ.
    for load in (0.1, 0.5, 0.9):
        phi, omega = e.settled(load, 3.0)
        assert omega**2 * e.ARM_M * math.sin(phi) == pytest.approx(9.80665 * math.tan(phi))
        assert e.valve(3.0, phi) == pytest.approx(load)


def test_a_heavier_load_leaves_the_engine_slower_and_an_eager_governor_less_so() -> None:
    assert round(e.figures(GENTLE).speed_rpm, 1) == 46.8
    assert round(e.figures(GENTLE).lift_cm) == -10
    assert round(e.figures(EAGER).speed_rpm, 1) == 49.1
    page, eager = e.figures(PAGE), e.figures(EAGER)
    assert (round(page.light_rpm, 1), round(page.heavy_rpm, 1)) == (55.4, 45.9)
    assert (round(eager.light_rpm, 1), round(eager.heavy_rpm, 1)) == (51.2, 48.9)
    assert round(100 * page.droop, 1) == 17.2 and round(100 * eager.droop, 1) == 4.6


def test_the_offset_is_the_slope_of_the_settled_speed() -> None:
    for load, gain in ((0.5, 3.0), (0.8, 12.0), (0.15, 2.0)):
        up, down = e.settled(load + 1e-5, gain)[1], e.settled(load - 1e-5, gain)[1]
        assert e.offset(load, gain) == pytest.approx((down - up) / 2e-5, rel=1e-6)
    assert round(e.figures(PAGE).offset_rpm, 1) == 11.6
    # The condition with the page's numbers: 2/s · 4 s · 0.233 = 1.86, over one.
    assert round(2 * 4 * e.figures(PAGE).offset_rpm / 50, 2) == 1.86
    # And at a gain of 12: 0.47, under one.
    assert round(2 * 4 * e.figures(replace(PAGE, gain=12.0)).offset_rpm / 50, 2) == 0.47


def test_hunting_begins_at_5_6_per_cent_a_centimetre_and_later_with_friction_or_flywheel() -> None:
    f = e.figures(PAGE)
    assert f.gain_edge is not None and round(f.gain_edge, 1) == 5.6
    assert round(e.figures(replace(PAGE, friction=4.0)).gain_edge or 0, 1) == 11.2
    assert round(e.figures(replace(PAGE, spin_up_s=8.0)).gain_edge or 0, 1) == 11.2
    # Under a heavier load it begins sooner, 4.9 at 80 %.
    assert round(e.figures(GENTLE).gain_edge or 0, 1) == 4.9
    # Without friction already the gentlest hunts; with a great deal of both none does.
    assert e.figures(replace(PAGE, friction=0.0)).gain_edge is None
    assert e.figures(replace(PAGE, friction=6.0, spin_up_s=20.0)).gain_edge == e.MOST_GAIN
    # The friction for the eager governor: 4.5 a second, or a flywheel of over 9 s at 2 a second.
    assert round(e.figures(EAGER).friction_needed, 1) == 4.5
    assert not e.figures(replace(EAGER, spin_up_s=9.0)).settles
    assert e.figures(replace(EAGER, spin_up_s=9.1)).settles


def test_the_edge_between_calm_and_hunting_is_vyshnegradskys() -> None:
    for load in (0.1, 0.5, 0.9):
        for gain in (2.0, 5.0, 12.0, 20.0):
            for friction in (0.0, 1.0, 2.5, 6.0):
                s = e.Setup(load=load, gain=gain, friction=friction)
                c, p, q = e.coefficients(s)
                assert e.figures(s).settles == (c * p > q) == (e.modes(s)[0] < 0)


def test_the_modes_solve_the_cubic() -> None:
    for s in (PAGE, GENTLE, EAGER, replace(PAGE, friction=0.0), replace(PAGE, friction=6.0, spin_up_s=20.0)):
        c, p, q = e.coefficients(s)
        rate, swing = e.modes(s)
        root = complex(rate, 2 * math.pi / swing) if swing else complex(rate)
        # The slowest is the pair for all but the well-braked one, whose real root is slowest.
        if abs(((root + c) * root + p) * root + q) > 1e-9:
            root = complex(rate)
        assert abs(((root + c) * root + p) * root + q) < 1e-9


def test_the_cubic_is_the_slope_of_the_live_equations() -> None:
    # The three rates' derivatives at rest, taken numerically: trace, minors and determinant.
    s, y, h = replace(PAGE, load=0.3), e.at_rest(replace(PAGE, load=0.3)), 1e-6

    def rates(i: int, d: float) -> tuple[float, ...]:
        moved = tuple(v + d * (j == i) for j, v in enumerate(y))
        return e._rates(s, 0.0, moved)[:3]

    a = [[(up - down) / (2 * h) for up, down in zip(rates(j, h), rates(j, -h), strict=True)] for j in range(3)]
    trace = a[0][0] + a[1][1] + a[2][2]
    minors = sum(a[i][i] * a[j][j] - a[i][j] * a[j][i] for i, j in ((0, 1), (0, 2), (1, 2)))
    det = (
        a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1])
        - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0])
        + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0])
    )
    assert (-trace, minors, -det) == pytest.approx(e.coefficients(s), rel=1e-6)


@pytest.mark.parametrize("friction", [1.5, 2.0, 4.0])
@pytest.mark.parametrize("load", [0.1, 0.8, 0.9])
def test_a_governor_just_under_the_edge_settles_after_a_great_step_and_one_just_over_hunts(
    friction: float, load: float
) -> None:
    edge = e.gain_edge(replace(PAGE, friction=friction, load=load))
    assert edge is not None
    for share, settles in ((0.85, True), (1.15, False)):
        s = replace(PAGE, friction=friction, load=load, gain=edge * share)
        states = _run(s, e.at_rest(replace(s, load=0.5)), 120.0)
        late = _speeds(states[-200:])
        assert e.figures(s).settles is settles
        assert (max(late) - min(late) < 0.05) is settles
        if settles:
            assert late[-1] == pytest.approx(e.figures(s).speed_rpm, abs=0.05)


def test_the_trick_s_two_runs() -> None:
    start = e.at_rest(PAGE)
    gentle = _run(GENTLE, start, 20.0)
    speeds = _speeds(gentle)
    # Within a tenth of a turn of its new speed after ten seconds, and it stays there.
    assert all(abs(v - 46.8) < 0.1 for v in speeds[200:])
    eager = _run(EAGER, e.at_rest(replace(PAGE, gain=12.0)), 60.0)
    late = eager[-400:]
    assert (round(min(_speeds(late)), 1), round(max(_speeds(late)), 1)) == (46.7, 49.8)
    angles = [math.degrees(y[0]) for y in late]
    assert (round(min(angles)), round(max(angles))) == (33, 46)
    # The valve goes from a quarter open to full, once in 2.0 seconds.
    assert round(min(y[3] for y in late), 2) == 0.23 and max(y[3] for y in late) == 1.0
    fine = _run(EAGER, eager[-1], 24.0, 0.01)
    middle = sum(y[0] for y in fine) / len(fine)
    ups = [i for i, (a, b) in enumerate(pairwise(fine)) if a[0] < middle <= b[0]]
    assert round((ups[-1] - ups[0]) * 0.01 / (len(ups) - 1), 1) == 2.0


def test_without_the_governor_the_speed_runs_away() -> None:
    free = replace(PAGE, regulated=False)
    # The valve left at 50 %, the load 30 %: 2.5 turns a minute more every second, doubled after 20 s.
    y = e.at_rest(PAGE)
    lighter = replace(free, load=0.3)
    assert e.rpm(e.step(lighter, y, 10.0)[2]) == pytest.approx(75.0)
    assert e.rpm(e.step(lighter, y, 19.9)[2]) < 100
    assert e.rpm(e.step(lighter, y, 30.0)[2]) == pytest.approx(e.TOP_RPM)
    # Under a heavier load it stands still after 20 s and does not run backwards.
    assert e.step(replace(free, load=0.7), y, 25.0)[2] == 0.0
    # With the governor the same step costs two and a half turns.
    assert round(e.figures(replace(PAGE, load=0.3)).speed_rpm, 1) == 52.5


def test_the_arms_keep_between_their_stops_and_the_valve_between_its_ends() -> None:
    wild = replace(PAGE, friction=0.0, gain=20.0, spin_up_s=2.0, load=0.9)
    states = _run(wild, e.at_rest(replace(wild, load=0.1)), 60.0)
    angles = [math.degrees(y[0]) for y in states]
    assert min(angles) >= e.LEAST_DEG - 1e-9 and max(angles) <= e.MOST_DEG + 1e-9
    assert all(0 <= y[3] <= 1 and 0 <= e.rpm(y[2]) <= e.TOP_RPM + 1e-9 for y in states)
    # Every resting place lies between the stops.
    for load in (0.1, 0.9):
        assert e.LEAST_DEG < math.degrees(e.settled(load, e.LEAST_GAIN)[0]) < e.MOST_DEG


def test_smaller_steps_change_nothing(monkeypatch: pytest.MonkeyPatch) -> None:
    whole = e.step(EAGER, e.at_rest(PAGE), 10.0)
    monkeypatch.setattr(e, "STEP_S", 0.0005)
    fine = e.step(EAGER, e.at_rest(PAGE), 10.0)
    assert whole[:3] == pytest.approx(fine[:3], abs=2e-3)


def test_the_brake_of_the_hint_takes_nearly_two_thirds_of_a_free_arm_s_speed_in_half_a_second() -> None:
    assert 0.6 < 1 - math.exp(-PAGE.friction * 0.5) < 2 / 3


def test_the_checks_state_these_figures() -> None:
    by_key = {case.key: case.measured() for case in checks.CASES}
    assert round(by_key["angle"], 1) == 44.3
    assert round(by_key["slower"], 2) == 46.83
    assert round(by_key["droop"], 1) == 17.2
    assert round(by_key["edge"], 3) == 1.789
    assert round(by_key["beat"], 3) == 1.717
    assert by_key["runaway"] == pytest.approx(65.0)


def test_what_makes_no_engine_is_refused() -> None:
    for wrong in (
        {"load": 0.05},
        {"load": math.nan},
        {"gain": 1.9},
        {"gain": 21.0},
        {"friction": -0.1},
        {"friction": 6.1},
        {"spin_up_s": 1.0},
        {"spin_up_s": math.nan},
    ):
        with pytest.raises(ValueError):
            replace(PAGE, **wrong)
    for seconds in (-1.0, 601.0, math.nan):
        with pytest.raises(ValueError):
            e.step(PAGE, e.at_rest(PAGE), seconds)
