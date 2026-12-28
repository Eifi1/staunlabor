"""The two equal balls, one of which does not bounce: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import deadball as checks
from staunlabor.domain.experiments import deadball_figures
from staunlabor.domain.experiments import happy_sad_ball as engine

G0 = 9.80665
PAGE = engine.Setup()
IDEAL = replace(PAGE, live=1.0, dead=0.0)
#: The sliders' ends and some settings between.
GRID = [
    engine.Setup(*values)
    for values in itertools.product(
        (2, 5, 10, 30), (10, 30, 60), (2, 4, 7), (200, 300, 1000), (0.3, 0.8, 1), (0, 0.17, 0.3)
    )
]


def test_the_page_starts_with_the_balls_of_the_sources():
    assert (PAGE.drop_cm, PAGE.ball_g, PAGE.width_cm, PAGE.block_g) == (10.0, 30.0, 4.0, 300.0)
    # BCIT's manual: the maker's 53 and 3 per cent of the height, "almost 70 %" in the demonstration.
    assert f"{math.sqrt(0.53):.2f} {math.sqrt(0.70):.2f} {math.sqrt(0.03):.2f}" == "0.73 0.84 0.17"
    assert math.sqrt(0.53) < PAGE.live < math.sqrt(0.70)
    assert round(math.sqrt(0.03), 2) == PAGE.dead
    assert f"{100 * PAGE.live**2:.0f} {100 * PAGE.dead**2:.0f}" == "64 3"
    # The maker's 1.39 and 1.25 times water's density, and the drawn ball's between them.
    assert pytest.approx(1000 * (1.39 + 1.25) / 2) == engine.DENSITY
    assert (engine.STRING_M, engine.BLOCK_M) == (0.3, 0.2)


def test_the_two_hits_as_the_page_tells_them():
    f = deadball_figures(PAGE)
    assert f"{f.speed_m_s:.1f} {f.before_mns:.0f} {f.strike_cm:.1f} {f.answers_g:.0f}" == "1.4 42 13.9 216"
    assert f"{f.live.push_mns:.0f} {f.dead.push_mns:.0f} {f.push_ratio:.2f} {f.drop_ratio:.1f}" == "66 43 1.54 2.4"
    assert f"{f.live.after_m_s:.2f} {f.dead.after_m_s:.2f}" == "-0.81 -0.04"
    assert (f.live.tips, f.dead.tips) == (True, False)
    assert f"{f.live.needed_cm:.1f} {f.dead.needed_cm:.1f}" == "5.7 13.5"
    assert f"{f.live.ball_pct:.0f} {f.live.block_pct:.0f} {f.live.lost_pct:.0f}" == "34 35 32"
    assert f"{f.dead.ball_pct:.0f} {f.dead.block_pct:.0f} {f.dead.lost_pct:.0f}" == "0 15 85"
    assert f"{f.tip_mj:.1f} {f.tip_rate:.2f}" == "5.8 1.67"


def test_ideal_balls_push_twice_as_hard_and_need_a_quarter_of_the_start():
    f = deadball_figures(IDEAL)
    assert (f.push_ratio, f.drop_ratio) == (2, 4)
    assert f.live.push_mns == pytest.approx(2 * f.dead.push_mns)
    assert f"{f.live.needed_cm:.1f} {f.dead.needed_cm:.1f}" == "4.6 18.5"
    assert f.live.lost_pct == 0


def test_a_heavy_block_needs_a_start_the_strings_do_not_allow():
    # The page's status says so: at 30 cm the balls start level, and that is the most.
    assert engine.DROP_CM[1] == 100 * engine.STRING_M == 30
    heavy = deadball_figures(replace(PAGE, block_g=700.0))
    assert f"{heavy.live.needed_cm:.1f} {heavy.dead.needed_cm:.1f}" == "26.9 63.8"
    heaviest = deadball_figures(engine.Setup(drop_cm=30, ball_g=10, width_cm=7, block_g=1000))
    assert not heaviest.live.tips
    assert min(heaviest.live.needed_cm, heaviest.dead.needed_cm) > 1000


def test_a_dead_ball_a_tenth_heavier_still_loses():
    # Western Washington University: "the sad ball is about 10% more massive".
    heavier = deadball_figures(replace(PAGE, ball_g=33.0)).dead
    assert heavier.push_mns < deadball_figures(PAGE).live.push_mns
    assert not heavier.tips


def test_what_the_dead_ball_still_pushes_would_not_tip_the_block():
    f = deadball_figures(PAGE)
    share = PAGE.ball_g / f.answers_g
    assert f"{100 * share:.0f}" == "14"
    assert f.dead.needed_cm / (1 + share) > PAGE.drop_cm


@pytest.mark.parametrize("setup", GRID)
def test_momentum_energy_and_the_blocks_foot(setup: engine.Setup):
    f = deadball_figures(setup)
    m, big, width = setup.ball_g / 1000, setup.block_g / 1000, setup.width_cm / 100
    inertia = big * (engine.BLOCK_M**2 + width**2) / 3
    # The start's height is the energy; the tipping energy is what lifts the centre over the edge.
    assert f.speed_m_s**2 / (2 * G0) == pytest.approx(setup.drop_cm / 100)
    raised = math.hypot(engine.BLOCK_M, width) / 2 - engine.BLOCK_M / 2
    assert f.tip_mj / 1000 == pytest.approx(big * G0 * raised)
    for own, e in ((f.live, setup.live), (f.dead, setup.dead)):
        assert own.ball_pct + own.block_pct + own.lost_pct == pytest.approx(100)
        # Turning about the foot's edge is kept, and the two part with e of what they met with.
        arm = f.strike_cm / 100
        assert m * own.after_m_s * arm + inertia * own.rate == pytest.approx(m * f.speed_m_s * arm)
        assert own.rate * arm - own.after_m_s == pytest.approx(e * f.speed_m_s, abs=1e-12)
        # The edge feels nothing sideways: the block's own momentum is the push.
        assert big * own.rate * engine.BLOCK_M / 2 == pytest.approx(own.push_mns / 1000)
        assert own.tips == (own.needed_cm < setup.drop_cm)
        # From exactly the needed height the block's energy is the tipping energy.
        assert 0.5 * inertia * own.rate**2 * own.needed_cm / setup.drop_cm == pytest.approx(f.tip_mj / 1000)
    assert f.live.push_mns / f.dead.push_mns == pytest.approx(f.push_ratio)
    assert f.dead.needed_cm / f.live.needed_cm == pytest.approx(f.drop_ratio)
    # The dead ball never tips its block alone.
    assert f.live.tips or not f.dead.tips


@pytest.mark.parametrize("setup", GRID[::7])
def test_the_film_ends_as_the_figures_say(setup: engine.Setup):
    f = deadball_figures(setup)
    for ball, own in (("live", f.live), ("dead", f.dead)):
        shown = engine.film(setup, ball)
        assert len(shown.ball) == len(shown.block) < engine.STEPS
        assert shown.ball[0] == pytest.approx(-math.acos(1 - setup.drop_cm / 100 / engine.STRING_M))
        assert shown.ball[shown.hit] == 0 == max(shown.block[: shown.hit + 1])
        assert shown.block[-1] == (pytest.approx(math.pi / 2) if own.tips else 0)
        # Thrown back, it is caught as high as its speed carries it; otherwise it comes to hang.
        if own.after_m_s < 0:
            risen = engine.STRING_M * (1 - math.cos(shown.ball[-1]))
            assert risen == pytest.approx(own.after_m_s**2 / (2 * G0))
        else:
            assert shown.ball[-1] == 0


def test_the_swing_takes_a_quarter_of_the_pendulums_period():
    # The exact period by the arithmetic-geometric mean.
    a, b = 1.0, math.cos(math.acos(1 - 0.1 / engine.STRING_M) / 2)
    for _ in range(6):
        a, b = (a + b) / 2, math.sqrt(a * b)
    quarter = math.pi / 2 * math.sqrt(engine.STRING_M / G0) / a
    assert engine.film(PAGE, "live").hit * engine.STEP_S == pytest.approx(quarter, abs=engine.STEP_S)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"drop_cm": 30.5}, "2 to 30"),
        ({"ball_g": 9.0}, "10 to 60"),
        ({"width_cm": 8.0}, "2 to 7"),
        ({"block_g": 100.0}, "200 to 1000"),
        ({"live": 1.1}, "0.3 to 1"),
        ({"dead": math.nan}, "0 to 0.3"),
    ],
)
def test_what_the_engine_refuses(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        deadball_figures(replace(PAGE, **change))


def test_a_third_ball_is_refused():
    with pytest.raises(ValueError, match="live or dead"):
        engine.film(PAGE, "sleepy")


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_check_cases_hold(case):
    expected = case.expected()
    assert case.measured() == pytest.approx(expected, rel=case.tolerance)
    values = {"twice": "2.00", "tips": "1.67", "beam": "13.33", "rebound": "61.50", "after": "-0.81", "lost": "85.28"}
    assert f"{expected:.2f}" == values[case.key]
    if case.key == "beam":
        assert f"{case.measured():.2f}" == "13.47"
