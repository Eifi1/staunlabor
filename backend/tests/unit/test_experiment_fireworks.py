"""The ball of sparks (`firework_shell.py`): every figure the page and `docs/experiments.md` state is asserted here, and the
model's own checks: without air a ball exact to rounding, with air and no gravity the closed form, a finer step the same place."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.fireworks import CASES
from staunlabor.domain.experiments import firework_shell as e
from staunlabor.domain.experiments.firework_shell import Burst

#: T. Shimizu (1957): the stars' speeds he calculated, m/s, and his constant of the air's pull, kg/m³.
SHIMIZU_M_S = (50, 130)
SHIMIZU_K = 0.366
#: Y. Ooki et al. (2006), table 2: how fast a star's radius burns away, mm/s, blue and silver peony; and conclusion (2).
BLUE_MM_S, SILVER_MM_S = 3.4, 6.0
SKY_OVER_PLATE = 1.6
#: Ooki et al.'s table 4: burning times fired and on a plate, s.
BURNING = (
    (2.272, 1.578),
    (2.932, 1.831),
    (1.26, 0.78),
    (1.468, 0.874),
    (1.932, 1.149),
    (1.9, 1.309),
    (2.42, 1.473),
    (2.944, 1.677),
)


def _shares(burst: Burst) -> tuple[int, int]:
    """How far the nearest and the farthest star lie from half the ball's width, in per cent."""
    f = e.figures(burst)
    return round(100 * (f.near_m / (f.width_m / 2) - 1)), round(100 * (f.far_m / (f.width_m / 2) - 1))


def test_the_pages_burst_is_a_ball_with_air_as_without() -> None:
    f = e.figures(Burst())
    assert (round(f.width_m, 1), round(f.height_m, 1)) == (154.5, 154.5)
    assert round(f.fall_m, 1) == 8.5
    assert round(f.end_m_s) == 23
    free = e.figures(Burst(air=False))
    assert (round(free.width_m, 1), round(free.height_m, 1), round(free.fall_m, 1)) == (368.6, 368.6, 17.7)
    assert free.width_m == pytest.approx(f.free_m)
    assert round(f.free_m / f.width_m, 1) == 2.4


@pytest.mark.parametrize("drift", [0.0, 40.0])
def test_without_air_every_star_is_equally_far_from_the_falling_centre_at_every_moment(drift: float) -> None:
    burst = Burst(drift_m_s=drift, air=False)
    ways = e.stars(burst)
    for j in (6, 30, e.STEPS):
        t = j / e.STEPS * 1.9
        for way in ways:
            x, y, z, _ = way[j]
            assert math.hypot(x - drift * t, y + 4.9 * t * t, z) == pytest.approx(97 * t)


def test_the_speeds_for_the_tables_balls() -> None:
    found = {shell: round(e.fitting_speed(shell)) for shell in e.SHELLS}
    assert found == {"2.5": 28, "4": 60, "5": 97, "6": 101}
    assert all(SHIMIZU_M_S[0] < found[shell] < SHIMIZU_M_S[1] for shell in ("4", "5"))
    assert Burst().speed_m_s == found["5"]
    for shell, speed in found.items():
        width = e.figures(Burst(shell, speed)).width_m
        assert width == pytest.approx(e.SHELLS[shell].ball_m, rel=0.02)


def test_shimizus_pull_is_a_fifth_stronger() -> None:
    assert round(e.AIR_KG_M3 * e.DRAG / 2, 3) == 0.301
    assert round(SHIMIZU_K / (e.AIR_KG_M3 * e.DRAG / 2), 2) == 1.21


def test_half_the_width_is_there_after_0_6_of_1_9_s() -> None:
    widths = e.growth(e.rim(Burst()))
    first = next(j for j, width in enumerate(widths) if width >= widths[-1] / 2)
    assert round(first / e.STEPS * 1.9, 1) == 0.6
    assert widths[0] == 0
    assert widths == sorted(widths)


def test_the_air_evens_out_unequal_speeds() -> None:
    assert _shares(Burst(scatter=0.3, air=False)) == (-30, 30)
    assert _shares(Burst(scatter=0.3)) == (-19, 14)
    f = e.figures(Burst(scatter=0.3))
    assert (round(f.near_m), round(f.far_m)) == (63, 88)


def test_a_shell_still_flying_moves_the_ball_and_the_air_dents_a_slow_one() -> None:
    free = e.figures(Burst(drift_m_s=30, air=False))
    assert (round(free.width_m, 1), round(free.height_m, 1), round(free.drift_m)) == (368.6, 368.6, 57)
    held = e.figures(Burst(drift_m_s=30))
    assert (round(held.width_m), round(held.height_m), round(held.drift_m)) == (151, 153, 13)
    slow = e.figures(Burst("2.5", 28, 0, 40))
    assert (round(slow.width_m), round(slow.height_m)) == (33, 45)


def test_the_bang_from_300_m_comes_0_9_s_late() -> None:
    assert round(300 / 343, 1) == 0.9


def test_the_burning_times_of_the_source() -> None:
    assert round(sum(sky / plate for sky, plate in BURNING) / len(BURNING), 1) == SKY_OVER_PLATE
    assert {shell.burn_s for shell in e.SHELLS.values()} <= {sky for sky, _ in BURNING}
    assert BLUE_MM_S < SILVER_MM_S


def _shrinking_reach(shell: str, speed: float, steps: int = 20_000) -> float:
    """How far a star gets whose radius goes evenly to nothing: its k grows as one over what is left."""
    s = e.SHELLS[shell]
    k = e.drag_per_m(s.star_g, s.star_mm)
    v, x, h = speed, 0.0, s.burn_s / steps
    for i in range(steps):
        v -= h * k / (1 - (i + 0.5) / steps) * v * v
        x += h * v
    return x


def test_a_star_that_burns_down_would_make_the_ball_a_sixth_smaller() -> None:
    k = e.drag_per_m(2.753, 15.19)
    held = math.log1p(k * 97 * 1.9) / k
    assert 1 / 7 < 1 - _shrinking_reach("5", 97.0) / held < 1 / 5.5


def test_stars_that_burn_down_would_have_to_start_28_to_48_per_cent_faster() -> None:
    needed = {}
    for shell, s in e.SHELLS.items():
        low, high = 10.0, 300.0
        for _ in range(16):
            middle = (low + high) / 2
            low, high = (middle, high) if _shrinking_reach(shell, middle) < s.ball_m / 2 else (low, middle)
        needed[shell] = low
    more = [round(100 * (needed[shell] / e.fitting_speed(shell) - 1)) for shell in e.SHELLS]
    assert (min(more), max(more)) == (28, 48)
    assert round(needed["5"]) == 141 > SHIMIZU_M_S[1]


def test_without_gravity_the_steps_give_the_closed_form(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(e, "G_M_S2", 0.0)
    for shell, speed in (("2.5", 150.0), ("5", 97.0), ("6", 10.0)):
        s = e.SHELLS[shell]
        k = e.drag_per_m(s.star_g, s.star_mm)
        x, y, _, end = e.fly(k, (speed, 0.0, 0.0), s.burn_s)[-1]
        assert x == pytest.approx(math.log1p(k * speed * s.burn_s) / k, rel=1e-4)
        assert (y, end) == (0, pytest.approx(speed / (1 + k * speed * s.burn_s), rel=1e-4))


def test_a_finer_step_ends_in_the_same_place(monkeypatch: pytest.MonkeyPatch) -> None:
    coarse = e.figures(Burst("2.5", 150, 0, 40))
    monkeypatch.setattr(e, "STEPS", 600)
    fine = e.figures(Burst("2.5", 150, 0, 40))
    assert (coarse.width_m, coarse.fall_m) == pytest.approx((fine.width_m, fine.fall_m), abs=0.02)


def test_the_stars_start_evenly_over_all_directions() -> None:
    starts = [way[1][:3] for way in e.stars(Burst(air=False))]
    drop = 4.9 * (1.9 / e.STEPS) ** 2
    middle = [sum(p[axis] for p in starts) / e.STARS for axis in range(3)]
    reach = 97 * 1.9 / e.STEPS
    assert abs(middle[0]) < 0.01 * reach
    assert abs(middle[2]) < 0.01 * reach
    assert middle[1] == pytest.approx(-drop)


@pytest.mark.parametrize(
    "change",
    [{"shell": "3"}, {"speed_m_s": 9}, {"speed_m_s": math.nan}, {"scatter": 0.6}, {"drift_m_s": -1}],
)
def test_it_refuses_what_lies_outside_the_controls(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError, match="is"):
        e.stars(replace(Burst(), **change))
    with pytest.raises(ValueError, match="is"):
        e.rim(replace(Burst(), **change))


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_each_check_holds_within_its_tolerance(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
