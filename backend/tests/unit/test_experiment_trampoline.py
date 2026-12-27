"""Higher with every jump (``trampoline.py``): every figure the page's prose states, the jump's closed forms against the contact stepped
through in time at any moment of the stretch, the row of jumps and its end at the floor, and the refusals.

What was measured on real trampolines stands here as its source prints it.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import trampoline as checks
from staunlabor.domain.experiments import trampoline as engine

pytestmark = pytest.mark.unit

G = 9.80665
PAGE = engine.Jumper()
JUMPERS = [
    PAGE,
    engine.Jumper(110.0, 0.15, 0.0, 0.3, 0.05),
    engine.Jumper(40.0, 0.15, 1.0, 0.0, 4.5),
    engine.Jumper(75.0, 0.1, 0.3, 0.1, 1.0),
    engine.Jumper(75.0, 0.1, 0.8, 0.1, 1.0),
    engine.Jumper(60.0, 0.0, 0.5, 0.15, 2.0),
]


def _cm(metres: float) -> int:
    return round(100 * metres)


def _jumps(jumper: engine.Jumper) -> list[engine.Jump]:
    count = len(engine.figures(jumper, 0).heights_m) - 1
    return [engine.figures(jumper, k).jump for k in range(count)]


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_titles_give_their_figures() -> None:
    page = {case.key: case.measured() for case in checks.CASES}
    titled = ("contact", "flight", "depth", "stretch", "level")
    assert [f"{page[key]:.2f}" for key in titled] == ["0.36", "1.22", "0.75", "2.16", "4.13"]


def test_twenty_jumps_take_the_page_s_jumper_from_30_cm_to_3_m_30() -> None:
    now = engine.figures(PAGE, 20)
    assert (PAGE.mass_kg, PAGE.stretch_m, PAGE.moment, PAGE.loss, PAGE.first_m) == (60.0, 0.07, 0.5, 0.15, 0.3)
    assert len(now.heights_m) == 21 and engine.JUMPS == 20
    assert f"{now.heights_m[-1]:.1f}" == "3.3" and now.body_m == pytest.approx(now.heights_m[-1])
    assert all(b > a for a, b in itertools.pairwise(now.heights_m))
    assert f"{now.level_m:.1f}" == "4.1"
    assert not now.floor
    assert round(sum(j.fall_s + j.before_s + j.after_s + j.rise_s for j in _jumps(PAGE))) == 33


def test_in_the_last_jump_7_cm_of_legs_lift_by_66_cm_and_the_bounce_loses_58() -> None:
    last = engine.figures(PAGE, 20).jump
    assert f"{last.push_weights:.1f}" == "9.0" and f"{last.peak:.1f}" == "9.7"
    assert (_cm(last.lift_m), _cm(last.lost_m)) == (66, 58)
    assert round(last.work_j) == 387
    assert _cm(last.lowest_m) == 101
    assert f"{last.touch_ms:.1f}" == "8.0"


def test_from_2_m_the_moment_makes_54_cm_or_2() -> None:
    lifts = {m: engine.one_jump(replace(PAGE, moment=m), 2.0).lift_m for m in (0.0, 0.5, 1.0)}
    assert {m: _cm(lift) for m, lift in lifts.items()} == {0.0: 2, 0.5: 54, 1.0: 2}
    assert max((k / 100 for k in range(101)), key=lambda m: engine.one_jump(replace(PAGE, moment=m), 2.0).lift_m) == 0.5
    deepest = engine.one_jump(PAGE, 2.0)
    assert f"{deepest.push_weights:.1f}" == "7.4"
    assert _cm(deepest.push_depth_m) == 77 and round(deepest.work_j) == 319
    assert _cm(deepest.next_m) == 216
    # On firm ground the push is the weight, the lift the stretch itself.
    assert round(deepest.lift_m / PAGE.stretch_m) == 8


def test_stiff_legs_and_legs_too_early_come_to_little() -> None:
    assert _cm(engine.figures(replace(PAGE, stretch_m=0.0), 20).heights_m[-1]) == 1
    for moment in (0.0, 1.0):
        assert _cm(engine.figures(replace(PAGE, moment=moment), 20).heights_m[-1]) == 14


def test_the_measured_losses_and_forces_as_the_page_tells_them() -> None:
    # Jaques 2008, table 5.2: the test body's speeds down and up.
    assert [round(100 * (1 - (up / down) ** 2)) for down, up in ((3.99, 3.691), (6.25, 5.662))] == [14, 18]
    # Her gymnast, a man ("the elite male gymnast"): "between 6 and 11 BW"; the accelerometer in Pendrill and Eager's figure 5 "exceeding 9g".
    assert 6 < engine.figures(PAGE, 20).jump.peak < 11
    assert engine.MAT_N_M == 5690.0 and engine.FRAME_M == 1.15


def test_the_weights_pressed_the_mat_46_cm_deep_and_found_it_stiffening() -> None:
    # Qian and others 2020: loads "of 20 to 260 kg"; F = 3.65 y + 1.97 y² + 4.76 y³ and, simplified, 5.69 y - 0.023 (kN, m).
    load = 260 * G / 1000

    def curve(y: float) -> float:
        return 3.65 * y + 1.97 * y**2 + 4.76 * y**3

    deepest = next(cm for cm in range(200) if curve((cm + 0.5) / 100) >= load)
    assert deepest == 46 and _cm((load + 0.023) / 5.69) == 45
    # Stiffer the deeper, within the weights' range already; and the page goes more than twice as deep.
    assert curve(0.46) / 0.46 > 1.4 * curve(0.05) / 0.05
    low = engine.figures(PAGE, 20).jump.lowest_m
    assert low > 2 * 0.46
    assert (f"{curve(low):.1f}", f"{engine.MAT_N_M * low / 1000:.1f}") == ("10.5", "5.7")


def test_the_thesis_180_ms_are_paired_with_its_9_metres_a_second() -> None:
    case = next(case for case in checks.CASES if case.key == "deepest")
    assert round(1000 * case.expected()) == 180
    assert f"{engine.one_jump(replace(PAGE, stretch_m=0.0), 4.13).touch_ms:.1f}" == "9.0"


def _stepped(jumper: engine.Jumper, from_m: float) -> tuple[float, float, float]:
    """The next highest point, the deepest point and the time on the mat, by small steps."""
    k, m, s = engine.MAT_N_M, jumper.mass_kg, jumper.stretch_m
    before = engine.one_jump(jumper, from_m).before_s
    z, v, t, dt, low = 0.0, math.sqrt(2 * G * (from_m + s)), 0.0, 1e-5, 0.0
    stretched = False
    while True:
        if not stretched and t >= before - dt / 2:
            z, stretched = z + s, True
        if stretched and z <= 0 and v <= 0:
            break
        # Leapfrog, which keeps the energy.
        v += (G - k * z / m) * dt / 2
        z += v * dt
        v += (G - k * z / m) * dt / 2
        t, low = t + dt, max(low, z)
    return (1 - jumper.loss) * v * v / (2 * G), low, t


@pytest.mark.parametrize("jumper", JUMPERS)
def test_a_jump_is_the_contact_stepped_through_in_time(jumper) -> None:
    jump = engine.one_jump(jumper, 1.5)
    high, low, on_mat = _stepped(jumper, 1.5)
    assert jump.next_m == pytest.approx(high, rel=2e-3)
    assert jump.lowest_m == pytest.approx(low, rel=1e-3)
    assert jump.before_s + jump.after_s == pytest.approx(on_mat, abs=1e-4)


@pytest.mark.parametrize("jumper", JUMPERS)
def test_the_body_moves_without_a_leap_and_is_deepest_when_it_says(jumper) -> None:
    count = len(engine.figures(jumper, 0).heights_m) - 1
    rows = [engine.figures(jumper, k * count / 4000) for k in range(4001)]
    fastest = max(j.touch_ms + j.leave_ms for j in _jumps(jumper))
    longest = max(j.fall_s + j.before_s + j.after_s + j.rise_s for j in _jumps(jumper))
    for a, b in itertools.pairwise(rows):
        assert abs(b.body_m - a.body_m) <= fastest * longest * count / 4000 + 1e-9
    assert all(r.mat_m <= r.jump.lowest_m + 1e-9 for r in rows)
    jump = engine.figures(jumper, 0).jump
    at = (jump.fall_s + jump.lowest_s) / (jump.fall_s + jump.before_s + jump.after_s + jump.rise_s)
    assert engine.figures(jumper, at + 1e-9).mat_m == pytest.approx(jump.lowest_m, abs=1e-4)


def test_the_row_ends_with_the_jump_that_would_touch_the_floor() -> None:
    strong = replace(PAGE, stretch_m=0.15)
    jumps = _jumps(strong)
    assert len(jumps) == 6
    assert [j.lowest_m > engine.FRAME_M for j in jumps] == [False] * 5 + [True]
    assert engine.figures(strong, 6).floor


@pytest.mark.parametrize("jumper", JUMPERS)
def test_at_the_level_height_gain_and_loss_are_equal(jumper) -> None:
    level = engine.figures(jumper, 0).level_m
    if jumper.loss == 0:
        assert level is None
    else:
        assert engine.one_jump(jumper, level).next_m == pytest.approx(level, abs=1e-12)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"mass_kg": 39.0}, "40 to 110"),
        ({"mass_kg": math.nan}, "40 to 110"),
        ({"stretch_m": 0.21}, "0.2 m"),
        ({"moment": 1.01}, "between touchdown"),
        ({"loss": 0.51}, "half of the energy"),
        ({"first_m": 0.04}, "0.05 to 5 m"),
    ],
)
def test_refuses_a_jumper_out_of_bounds(change, says) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("at", [-0.1, 20.1, math.nan])
def test_refuses_a_moment_outside_the_row(at) -> None:
    with pytest.raises(ValueError, match="between the first highest point"):
        engine.figures(PAGE, at)
