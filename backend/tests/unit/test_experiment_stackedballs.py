"""The small ball on the big one: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import stackedballs as checks
from staunlabor.domain.experiments import galilean_cannon as engine
from staunlabor.domain.experiments import stackedballs_figures

G0 = 9.80665
PAGE = engine.Setup()
SPRINGY = replace(PAGE, floor_e=1.0, ball_e=1.0)
#: Every pair of bounces and some pairs of balls, the sliders' ends among them.
GRID = [
    engine.Setup(1.5, lower, upper, floor_e, ball_e)
    for lower in (200, 430, 700)
    for upper in (20, 58, 140, 235, 350)
    for floor_e in (0.5, 0.65, 0.77, 0.9, 1.0)
    for ball_e in (0.5, 0.65, 0.75, 0.9, 1.0)
]


def test_the_page_starts_with_a_basketball_and_a_tennis_ball():
    assert (PAGE.drop_m, PAGE.lower_g, PAGE.upper_g, PAGE.floor_e, PAGE.ball_e) == (1.5, 600.0, 58.0, 0.77, 0.75)
    # FIBA's ball: 580 to 620 g, 750 to 770 mm around, back to between 1035 and 1085 mm from 1800.
    assert f"{math.sqrt(1035 / 1800):.2f} {math.sqrt(1085 / 1800):.2f}" == "0.76 0.78"
    assert math.sqrt(1035 / 1800) < PAGE.floor_e < math.sqrt(1085 / 1800)
    assert pytest.approx(0.760 / math.pi, abs=5e-4) == engine.LOWER_ACROSS_M
    # The tennis ball: 56.0 to 59.4 g, from 254 cm back to between 135 and 147 on concrete; the page takes its bounce for the pair's.
    assert math.sqrt(135 / 254) < PAGE.ball_e < math.sqrt(147 / 254)
    assert f"{PAGE.lower_g / PAGE.upper_g:.0f}" == "10"


def test_the_two_hits_as_the_page_tells_them():
    f = stackedballs_figures(PAGE)
    assert f"{f.impact_m_s:.1f} {f.lower_up_m_s:.1f} {f.closing_m_s:.1f}" == "5.4 4.2 9.6"
    assert f"{f.lower_hit_m_s:.1f} {f.upper_hit_m_s - f.lower_hit_m_s:.1f} {f.upper_hit_m_s:.1f}" == "2.7 7.2 9.9"
    assert f"{f.climb_m:.1f} {f.times:.1f} {f.top_m:.1f}" == "5.0 3.3 5.2"
    # The big ball pays: alone it would come back to 0.89 m, now it reaches 0.37 m.
    assert f"{f.alone_m:.2f} {f.lower_climb_m:.2f}" == "0.89 0.37"
    assert f"{f.upper_pct:.0f} {f.lower_pct:.0f} {f.lost_floor_pct + f.lost_balls_pct:.0f}" == "29 23 48"
    assert f"{f.lost_floor_pct:.0f} {f.lost_balls_pct:.0f}" == "37 11"


def test_nine_times_is_the_limit_and_real_bounces_lower_it():
    assert stackedballs_figures(SPRINGY).limit_times == pytest.approx(9, rel=1e-12)
    assert f"{stackedballs_figures(PAGE).limit_times:.1f}" == "4.4"
    # A lower ball a million times as heavy gets there.
    for setup in (PAGE, SPRINGY):
        far = engine.rebound(1e6, setup.floor_e, setup.ball_e).upper_off ** 2
        assert far == pytest.approx(stackedballs_figures(setup).limit_times, rel=1e-5)
    springy = stackedballs_figures(SPRINGY)
    assert f"{springy.times:.1f} {springy.upper_pct:.0f}" == "7.0 62"


def test_one_third_of_the_mass_takes_everything():
    f = stackedballs_figures(replace(SPRINGY, upper_g=200.0))
    assert (f.stop_g, f.times, f.upper_pct) == (pytest.approx(200), pytest.approx(4), pytest.approx(100))
    assert f.lower_climb_m == pytest.approx(0, abs=1e-12)
    # No other mass takes as much, and a lighter ball flies higher with less.
    others = [stackedballs_figures(replace(SPRINGY, upper_g=float(g))) for g in range(20, 351) if g != 200]
    assert max(other.upper_pct for other in others) < 100
    light = stackedballs_figures(replace(SPRINGY, upper_g=20.0))
    assert light.times > 4 and light.upper_pct < 50


def test_the_small_ball_takes_most_at_a_quarter_to_a_third_of_the_big_ones_mass():
    def best(floor_e: float, ball_e: float) -> float:
        return (
            max(
                range(20, 351),
                key=lambda g: stackedballs_figures(engine.Setup(1.5, 700.0, g, floor_e, ball_e)).upper_pct,
            )
            / 700
        )

    assert best(1.0, 1.0) == pytest.approx(1 / 3, abs=0.001)
    assert 1 / 4 < best(0.77, 0.75) < 1 / 3
    # At the sliders' other end a little under a quarter: "roughly", says the page.
    assert best(0.5, 0.5) == pytest.approx(0.227, abs=0.002)


def test_the_mass_that_stops_the_big_ball_stops_it():
    for setup in GRID:
        stop_g = stackedballs_figures(setup).stop_g
        assert engine.UPPER_G[0] < stop_g <= engine.UPPER_G[1] + 1e-9
        stopped = stackedballs_figures(replace(setup, upper_g=min(stop_g, engine.UPPER_G[1])))
        assert stopped.lower_hit_m_s == pytest.approx(0, abs=1e-9)


def test_the_height_of_the_roof():
    assert engine.ROOF_M == 4.0
    assert (
        stackedballs_figures(replace(PAGE, drop_m=1.12)).top_m
        < 4
        < stackedballs_figures(replace(PAGE, drop_m=1.13)).top_m
    )


def test_what_the_air_would_take():
    # R. Cross, "Ball Trajectories": a drag coefficient of 0.55, 0.00342 m² and 1.21 kg/m³ for a tennis ball.
    per_metre = 0.5 * 1.21 * 0.55 * 0.00342 / 0.058
    v = stackedballs_figures(PAGE).upper_off_m_s
    assert f"{math.log(1 + per_metre * v**2 / G0) / (2 * per_metre):.1f}" == "4.6"


@pytest.mark.parametrize("setup", GRID)
def test_no_energy_appears_or_disappears_and_the_balls_fly_apart(setup: engine.Setup):
    f = stackedballs_figures(setup)
    assert f.upper_pct + f.lower_pct + f.lost_floor_pct + f.lost_balls_pct == pytest.approx(100, rel=1e-9)
    assert f.upper_off_m_s >= f.lower_off_m_s - 1e-9 >= -1e-8
    # The first hit: momentum kept, and the balls part with ball_e of what they met with.
    m1, m2 = setup.lower_g, setup.upper_g
    before = m1 * f.lower_up_m_s - m2 * f.impact_m_s
    assert m1 * f.lower_hit_m_s + m2 * f.upper_hit_m_s == pytest.approx(before, abs=1e-6)
    assert f.upper_hit_m_s - f.lower_hit_m_s == pytest.approx(setup.ball_e * f.closing_m_s, rel=1e-9)


def test_equal_balls_without_loss_only_swap_and_come_back_as_they_fell():
    f = stackedballs_figures(replace(SPRINGY, lower_g=300.0, upper_g=300.0))
    assert (f.lower_hit_m_s, f.upper_hit_m_s) == (pytest.approx(-f.impact_m_s), pytest.approx(f.impact_m_s))
    assert f.times == pytest.approx(1) and f.lower_climb_m == pytest.approx(1.5)


def test_the_balls_on_their_way():
    f = stackedballs_figures(PAGE)
    assert engine.heights(PAGE, 0.0) == (1.5, 1.5)
    assert engine.heights(PAGE, f.fall_s) == pytest.approx((0, 0), abs=1e-12)
    lower, upper = engine.heights(PAGE, f.end_s)
    assert upper == pytest.approx(f.climb_m)
    assert engine.heights(PAGE, 60.0) == (lower, upper)
    # The big ball at its own highest point, and lying where the small one took everything.
    top = f.fall_s + f.lower_off_m_s / G0
    assert engine.heights(PAGE, top)[0] == pytest.approx(f.lower_climb_m)
    assert engine.heights(replace(SPRINGY, upper_g=200.0), 1.2)[0] == 0
    # Never through the floor, and never the big one above the small one.
    for setup in GRID:
        end = stackedballs_figures(setup).end_s
        for i in range(101):
            low, high = engine.heights(setup, i / 100 * end)
            assert 0 <= low <= high + 1e-6


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"drop_m": 3.1}, "0.1 to 3"),
        ({"lower_g": 199.0}, "200 to 700"),
        ({"upper_g": 2.7}, "20 to 350"),
        ({"floor_e": 0.4}, "0.5 to 1"),
        ({"ball_e": math.nan}, "0.5 to 1"),
    ],
)
def test_what_the_engine_refuses(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        stackedballs_figures(replace(PAGE, **change))


def test_a_time_before_the_start_is_refused():
    with pytest.raises(ValueError, match="naught or more"):
        engine.heights(PAGE, -0.1)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_check_cases_hold(case):
    expected = case.expected()
    assert case.measured() == pytest.approx(expected, rel=case.tolerance)
    values = {
        "limit": "9.0",
        "elastic": "14.4",
        "losses": "5.7",
        "basketball": "1.1",
        "lost": "11.0",
        "everything": "6.0",
    }
    assert f"{expected:.1f}" == values[case.key]
    if case.key == "basketball":
        assert f"{case.measured():.3f}" == "1.067"
