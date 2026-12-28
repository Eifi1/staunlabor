"""Catching a high ball (``catching_fly_ball.py``, the page ``outfielder``): the ball against its closed form without air, the rule, and
every figure the page's prose states."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import outfielder as checks
from staunlabor.domain.experiments import catching_fly_ball as engine
from staunlabor.domain.experiments.catching_fly_ball import CatchFigures, Step, Throw

RULE = Throw()


def played(throw: Throw) -> tuple[list[engine.Ball], list[Step], CatchFigures]:
    balls = engine.flight(throw)
    steps = engine.run(throw, balls)
    return balls, steps, engine.figures(throw, balls, steps)


def shown(**change: float | str) -> CatchFigures:
    return played(replace(RULE, **change))[2]  # type: ignore[arg-type]


def test_without_air_the_ball_flies_the_parabola() -> None:
    throw = replace(RULE, drag_per_m=0.0)
    balls, _, figures = played(throw)
    side = 22.3 * math.sqrt(0.5)
    for b in balls[:-1]:
        assert b.x == pytest.approx(side * b.t, abs=1e-9)
        assert b.y == pytest.approx(side * b.t - 9.81 * b.t**2 / 2, abs=1e-9)
    assert figures.land_m == pytest.approx(22.3**2 / 9.81, abs=1e-3)
    assert figures.vacuum_m == pytest.approx(22.3**2 / 9.81, abs=1e-9)


def test_the_studys_three_balls_come_down_where_it_says() -> None:
    lands = [round(shown(speed_m_s=v).land_m, 1) for v in (22.3, 24.0, 25.7)]
    assert lands == [40.1, 45.0, 50.0]
    assert [round(shown(speed_m_s=v).flight_s, 1) for v in (22.3, 24.0, 25.7)] == [3.0, 3.2, 3.4]


def test_the_steeper_ball_is_as_long_in_the_air_as_the_study_says_and_a_metre_short() -> None:
    steep = shown(speed_m_s=24.0, angle_deg=64.0)
    assert round(steep.flight_s, 1) == 4.0
    assert round(steep.land_m, 1) == 34.9
    assert round(steep.vacuum_m, 1) == 46.3


def test_half_the_step_moves_the_landing_by_less_than_a_millimetre(monkeypatch: pytest.MonkeyPatch) -> None:
    before = shown()
    monkeypatch.setattr(engine, "STEPS_PER_S", 480)
    after = shown()
    assert after.land_m == pytest.approx(before.land_m, abs=1e-3)
    assert after.miss_m == pytest.approx(before.miss_m, abs=1e-3)


def test_the_rule_keeps_the_images_rate_while_the_legs_suffice() -> None:
    balls, steps, figures = played(RULE)
    # From a second on, up to a quarter of one before the catch.
    rates = [s.rate for b, s in zip(balls, steps, strict=True) if 1.0 <= b.t <= figures.flight_s - 0.25]
    assert all(rate is not None for rate in rates)
    assert max(rates) - min(rates) < 0.002  # type: ignore[type-var, operator]
    assert figures.rate_start == pytest.approx(0.334, abs=5e-4)
    assert figures.rate_end == pytest.approx(0.331, abs=5e-4)


@pytest.mark.parametrize(("speed", "end", "most"), [(22.3, -2.6, 2.6), (24.0, -0.4, 0.4), (25.7, 1.4, 2.1)])
def test_the_rule_brings_the_runner_to_the_ball_still_running(speed: float, end: float, most: float) -> None:
    figures = shown(speed_m_s=speed)
    assert figures.caught
    assert abs(figures.miss_m) < 0.001
    assert round(figures.end_m_s, 1) == end
    assert round(figures.most_m_s, 1) == most


@pytest.mark.parametrize("wait", [0.2, 0.3, 0.5, 0.7, 1.0])
@pytest.mark.parametrize("speed", [22.3, 24.0, 25.7])
def test_any_kept_rate_leads_to_the_ball(wait: float, speed: float) -> None:
    assert abs(shown(speed_m_s=speed, wait_s=wait).miss_m) < 0.01


@pytest.mark.parametrize("drag", [0.0, 0.002, 0.007, 0.012])
def test_the_rule_needs_no_word_about_the_air(drag: float) -> None:
    assert abs(shown(drag_per_m=drag).miss_m) < 0.01


def test_a_longer_look_asks_for_faster_legs() -> None:
    assert round(shown(wait_s=1.0).most_m_s, 1) == 3.5
    assert round(shown(wait_s=1.5).most_m_s, 1) == 6.0
    rates = [shown(wait_s=wait).rate_start for wait in (0.5, 1.0)]
    assert rates == [pytest.approx(0.334, abs=5e-4), pytest.approx(0.306, abs=5e-4)]


def test_the_rule_misses_only_where_the_legs_do_not_suffice() -> None:
    """Every miss of more than a hand's width has the legs at one of their bounds at the end."""
    grid = itertools.product(
        (18.0, 22.0, 26.0, 30.0), (30.0, 45.0, 60.0, 75.0), (0.0, 0.007, 0.02), (2.0, 7.0, 10.0), (0.2, 0.5, 1.5)
    )
    for speed, angle, drag, top, wait in grid:
        throw = Throw(speed, angle, drag, top, wait)
        balls, steps, figures = played(throw)
        if abs(figures.miss_m) < 0.1:
            continue
        gained = abs(steps[-2].u - steps[-12].u) / (balls[-2].t - balls[-12].t)
        at_top = abs(steps[-1].u) > top - 1e-6
        assert at_top or gained > 0.9 * engine.LEGS_M_S2, throw


def test_slow_legs_do_not_reach_a_far_ball() -> None:
    slow = shown(speed_m_s=20.0, top_m_s=3.0)
    assert not slow.caught
    assert slow.miss_m > 0
    assert slow.most_m_s == 3.0


def test_who_stands_still_sees_the_image_slow_down_or_hurry() -> None:
    short, right, over = (played(replace(RULE, speed_m_s=v, runner="stand")) for v in (22.3, 24.0, 25.7))
    assert short[2].rate_end is not None and short[2].rate_end < 0
    # With air the image is not quite even even where the ball comes down.
    assert right[2].rate_start == pytest.approx(0.380, abs=5e-4)
    assert right[2].rate_end == pytest.approx(0.464, abs=5e-4)
    assert right[2].caught
    # Over his head: no image in front of him any more.
    assert over[2].rate_end is None
    assert over[1][-1].image is None
    assert round(short[2].miss_m, 1) == 4.9
    assert round(over[2].miss_m, 1) == -5.0


def test_a_kept_angle_first_sends_him_the_wrong_way() -> None:
    _, steps, figures = played(replace(RULE, runner="angle"))
    assert round(max(s.z for s in steps) - 45, 1) == 7.0
    assert round(figures.miss_m, 1) == 11.9
    # Away from the thrower as he sets off, though the ball comes down in front of him.
    assert steps[150].u > 0


def test_reckoning_without_air_leads_astray_and_is_right_without_it() -> None:
    default = shown(runner="parabola")
    assert round(default.miss_m, 1) == 4.9
    assert round(shown(runner="parabola", speed_m_s=24.0).miss_m, 1) == 6.6
    assert round(shown(runner="parabola", speed_m_s=25.7).miss_m, 1) == 7.3
    assert abs(shown(runner="parabola", drag_per_m=0.0).miss_m) < 0.01
    # The parabola from the start: ten metres further than the ball gets.
    assert round(default.vacuum_m, 1) == 50.7


def test_the_reckoner_hardly_moves_for_the_short_ball() -> None:
    assert shown(runner="parabola").most_m_s < 0.4


def test_the_three_flights_are_still_close_together_after_half_a_second() -> None:
    short, _, over = (engine.flight(replace(RULE, speed_m_s=v))[120] for v in (22.3, 24.0, 25.7))
    assert short.t == pytest.approx(0.5)
    assert over.x - short.x < 1.2
    assert over.y - short.y < 1.2


def test_the_reckoner_gets_there_and_waits() -> None:
    balls, steps, figures = played(replace(RULE, runner="parabola", drag_per_m=0.0))
    there = next(b.t for b, s in zip(balls, steps, strict=True) if abs(s.z - figures.land_m) < 0.05)
    assert there < figures.flight_s - 0.2
    assert abs(figures.end_m_s) < 0.05


def test_chapmans_rate_is_even_where_the_parabola_lands() -> None:
    speed = math.sqrt(9.81 * 45)
    balls, steps, _ = played(Throw(speed, drag_per_m=0.0, runner="stand"))
    for b, s in zip(balls[:-20], steps[:-20], strict=True):
        assert s.rate == pytest.approx(9.81 / (2 * speed * math.sqrt(0.5)), rel=1e-9)
        assert s.image == pytest.approx((s.rate or 0) * b.t, abs=1e-9)
    assert round(speed, 1) == 21.0
    assert round(steps[0].rate or 0, 2) == 0.33


def test_every_check_case_holds() -> None:
    assert len(checks.CASES) == 6
    for case in checks.CASES:
        want, got = case.expected(), case.measured()
        allowed = case.tolerance * abs(want) if want else case.tolerance
        assert abs(got - want) <= allowed, case.key
        Throw(**case.setting)  # type: ignore[arg-type]


@pytest.mark.parametrize(
    "change",
    [
        {"speed_m_s": 17.9},
        {"speed_m_s": math.nan},
        {"angle_deg": 76.0},
        {"drag_per_m": -0.001},
        {"top_m_s": 11.0},
        {"wait_s": 0.1},
        {"runner": "guess"},
    ],
)
def test_what_is_out_of_bounds_is_refused(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError, match=next(iter(change))):
        replace(RULE, **change)  # type: ignore[arg-type]
