"""The bungee jump's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
75 kg jumper on four cords of 20 m, 16.7 kg of rope, 3.2 kN to double its
length; the rope's end after 2.002 s, 17.5 ms before a stone, at 20.3 m/s
against 19.8 and 1.117 g; the lowest point 39.3 m down, 196 % of the rope,
10.7 m above the water, a pull of 3.08 kN, 4.19 weights; the first rebound to
7.4 m under the bridge, hanging at last at 24.6 m, a small bounce of 4.30 s;
without the rope's mass 38.9 m and 4.11; a 100 kg jumper 43.2 m and 3.79, 150 kg
into the water; the same cords cut to 10 m and 40 m, 4.15 and 4.27; the pull
from the stretch alone, 4 at 200 %, 3 at 300 %, 3.39 at Riffi's 244 %; one cord
2.79 weights at 71.3 m; MIT's 200 lb on four cords, 41.48 m, 207 %, 8.5 m left,
3436 N, 3.86 weights, and the same for 150 lb on three and 250 lb on five; a
rope as heavy as its jumper, 1.625 g, 112 ms earlier; Heck et al.'s block,
7.42 g, and their 0.847; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bungee, bungee_figures

from .ode import rk4

pytestmark = pytest.mark.unit

PAGE = bungee.Jump()
G = bungee.G
LB = bungee.LB_KG


def _f(**changes: object) -> bungee.BungeeFigures:
    return bungee_figures(bungee.Jump(**changes))  # type: ignore[arg-type]


def test_the_page_s_jump_is_75_kg_on_four_cords_of_20_m_and_16_7_kg_of_rope():
    assert (PAGE.jumper_kg, PAGE.rope_m, PAGE.cords, PAGE.rope_mass, PAGE.height_m) == (75.0, 20.0, 4, True, 50.0)
    f = bungee_figures(PAGE)
    # A cord: kL 800 N (MIT's example), 14 lb per 100 ft, 0.208 kg a metre.
    assert bungee.CORD_KL_N == 800.0 and f"{bungee.CORD_KG_M:.3f}" == "0.208"
    assert f.stiffness_n == 3200.0 and f.spring_n_m == 160.0
    assert f"{f.rope_kg:.1f}" == "16.7" and f"{f.ratio:.3f}" == "0.222"
    # The rubber's loss on the way back: ζ = 0.1, c = 21.9 N·s/m.
    assert bungee.DAMPING == 0.1 and f"{f.damping_n_s_m:.1f}" == "21.9"


def test_the_rope_s_own_fall_makes_the_jumper_reach_its_end_17_5_ms_before_a_stone_at_1_117_g():
    f = bungee_figures(PAGE)
    assert f"{f.free_s:.3f}" == "2.020" and f"{f.taut_s:.3f}" == "2.002"
    assert f"{1000 * f.earlier_s:.1f}" == "17.5"
    assert f"{f.end_speed_m_s:.1f}" == "20.3" and f"{f.free_speed_m_s:.1f}" == "19.8"
    assert f"{f.end_g:.3f}" == "1.117"
    # The rope's own drop, m·g·L/4, is the jumper's extra kinetic energy at its end.
    extra = 0.5 * PAGE.jumper_kg * (f.end_speed_m_s**2 - f.free_speed_m_s**2)
    assert extra == pytest.approx(f.rope_kg * G * PAGE.rope_m / 4, rel=1e-12)
    # Faster than g all the way down while the rope is slack, and more so the further.
    r = bungee.run(PAGE, 3.0)
    slack = [a for t, a in zip(r.t_s, r.accel_g, strict=True) if 0 < t < f.taut_s]
    assert all(a > 1 for a in slack) and slack == sorted(slack)
    assert r.taut_g == pytest.approx(f.end_g, rel=1e-12)


def test_eq_10_solves_eq_9_and_the_run_s_speed_follows_it():
    """Heck et al.'s eq. 10 differentiated by central differences is eq. 7's
    ``2a``; the stepped run's speed at each sample of the slack fall is eq. 10's."""
    mu, length = bungee.ratio(PAGE), PAGE.rope_m
    for y in (0.5, 5.0, 12.0, 19.5):
        h = 1e-5
        d = (bungee.slack_speed_sq(PAGE, y + h) - bungee.slack_speed_sq(PAGE, y - h)) / (2 * h)
        v2 = bungee.slack_speed_sq(PAGE, y)
        assert d + mu * v2 / (mu * (y - length) - 2 * length) == pytest.approx(2 * G, rel=1e-8)
        assert d / 2 == pytest.approx(bungee.slack_acceleration(PAGE, y, math.sqrt(v2)), rel=1e-8)
    r = bungee.run(PAGE, 2.0)
    for y, v in zip(r.depth_m, r.speed_m_s, strict=True):
        assert v * v == pytest.approx(bungee.slack_speed_sq(PAGE, y), rel=1e-9, abs=1e-12)


def test_eq_12_s_limits_a_stone_without_the_rope_s_mass_and_0_847_for_a_chain_alone():
    light = bungee.Jump(rope_mass=False)
    assert bungee.taut_s(light) == pytest.approx(bungee.free_s(light), rel=1e-14)
    # The chain alone, μ → ∞: √2·∫₀¹ √((1 − s²)/(2 − s²)) ds of √(2L/g), by the midpoint rule.
    n = 200_000
    alone = math.sqrt(2) * sum(math.sqrt((1 - s * s) / (2 - s * s)) for s in ((j + 0.5) / n for j in range(n))) / n
    assert f"{alone:.3f}" == "0.847"
    # The heavier the rope, the earlier, down towards it: the engine's heaviest still above it.
    shares = [
        bungee.taut_s(j) / bungee.free_s(j)
        for j in (PAGE, bungee.Jump(jumper_kg=50.0, rope_m=60.0), bungee.Jump(jumper_kg=20.0, rope_m=100.0, cords=12))
    ]
    assert shares == sorted(shares, reverse=True) and alone < shares[-1] < 1


def test_the_lowest_point_is_39_3_m_down_10_7_m_above_the_water_pulled_with_4_19_weights():
    f = bungee_figures(PAGE)
    assert f"{f.stretch_m:.1f}" == "19.3" and f"{f.lowest_m:.1f}" == "39.3"
    assert f"{100 * f.stretched:.0f}" == "196" and f"{f.clearance_m:.1f}" == "10.7"
    assert f"{f.pull_n / 1000:.2f}" == "3.08" and f"{f.pull_weights:.2f}" == "4.19"
    # The energy balance: the rope's stored energy is the fall's.
    w = PAGE.jumper_kg * G
    stored = 0.5 * f.spring_n_m * f.stretch_m**2
    assert stored == pytest.approx(w * (f.lowest_m + bungee.ratio(PAGE) * PAGE.rope_m / 4), rel=1e-13)


def test_the_run_reaches_that_point_loses_only_on_the_way_up_and_rebounds_to_7_4_m():
    f = bungee_figures(PAGE)
    r = bungee.run(PAGE)
    assert r.lowest_m == pytest.approx(f.lowest_m, rel=1e-12)
    assert r.peak_pull_n == pytest.approx(f.pull_n, rel=1e-12)
    assert r.taut_s == pytest.approx(f.taut_s, rel=1e-12)
    assert r.taut_speed_m_s == pytest.approx(f.end_speed_m_s, rel=1e-12)
    assert r.rebound_m is not None and f"{r.rebound_m:.1f}" == "7.4"
    lows = [v for _, kind, v in r.events if kind == "low"]
    highs = [v for _, kind, v in r.events if kind == "high"]
    assert lows == sorted(lows, reverse=True) and highs == sorted(highs)
    # From the rope's end to the lowest point the energy stays: no loss on the way down.
    k, m = f.spring_n_m, PAGE.jumper_kg
    down = [
        0.5 * m * v * v - m * G * y + 0.5 * k * (y - PAGE.rope_m) ** 2
        for t, y, v in zip(r.t_s, r.depth_m, r.speed_m_s, strict=True)
        if f.taut_s < t < 3.29
    ]
    assert max(down) - min(down) < 1e-7 * m * G * f.lowest_m


def test_the_stepped_run_against_an_independent_runge_kutta_on_the_straight_rope():
    """From the rope's end to the lowest point, ``y'' = g − k·(y − L)/M`` with
    the tests' own integrator at a tenth of a millisecond."""
    f = bungee_figures(PAGE)
    k, m, length = f.spring_n_m, PAGE.jumper_kg, PAGE.rope_m
    r = bungee.run(PAGE, 3.3)
    i = round(3.2 * bungee.SAMPLES_PER_S)
    trace = rk4(lambda _t, s: [s[1], G - k * (s[0] - length) / m], [length, f.end_speed_m_s], 1e-4, r.t_s[i] - f.taut_s)
    assert r.depth_m[i] == pytest.approx(trace.states[0][-1], rel=1e-10)
    assert r.speed_m_s[i] == pytest.approx(trace.states[1][-1], rel=1e-8)


def test_without_the_rope_s_mass_the_fall_is_free_38_9_m_and_4_11_weights():
    f = _f(rope_mass=False)
    assert f.rope_kg == 0.0 and f.end_g == 1.0 and abs(f.earlier_s) < 1e-12
    assert f"{f.lowest_m:.1f}" == "38.9" and f"{f.pull_weights:.2f}" == "4.11"


def test_a_heavier_jumper_falls_further_but_less_than_in_proportion_and_is_jerked_less():
    page, heavy, heaviest = bungee_figures(PAGE), _f(jumper_kg=100.0), _f(jumper_kg=150.0)
    assert f"{heavy.lowest_m:.1f}" == "43.2" and f"{heavy.pull_weights:.2f}" == "3.79"
    assert heavy.stretch_m / page.stretch_m < 100 / 75
    assert f"{heavy.stretch_m / page.stretch_m:.2f}" == "1.21"
    # Fehren et al.'s observation: the heavier, the lower the load.
    assert heaviest.pull_weights < heavy.pull_weights < page.pull_weights
    # 150 kg on four cords meets the water: 50.7 m down from 50 m.
    assert f"{heaviest.lowest_m:.1f}" == "50.7" and heaviest.clearance_m < 0


def test_the_same_cords_cut_longer_pull_about_as_hard_and_exactly_as_hard_without_their_mass():
    short, long = _f(rope_m=10.0), _f(rope_m=40.0, height_m=120.0)
    assert f"{short.pull_weights:.2f}" == "4.15" and f"{long.pull_weights:.2f}" == "4.27"
    assert f"{short.lowest_m:.1f}" == "19.5" and f"{long.lowest_m:.1f}" == "79.2"
    pulls = {_f(rope_m=length, rope_mass=False, height_m=200.0).pull_weights for length in (5.0, 20.0, 37.0, 60.0)}
    assert max(pulls) - min(pulls) < 1e-12


def test_the_pull_follows_from_the_stretch_alone_4_at_200_3_at_300_and_3_39_at_riffi_s_244_percent():
    for jump in (PAGE, bungee.Jump(jumper_kg=100.0), bungee.Jump(cords=1, height_m=100.0)):
        f = bungee_figures(jump)
        assert f.pull_weights == pytest.approx(f.pull_n / (jump.jumper_kg * G), rel=1e-12)
    assert bungee.pull_weights_at(2.0, 0.0) == 4.0 and bungee.pull_weights_at(3.0, 0.0) == 3.0
    # Wikipedia's record: a 249.9 m cord stretched to 610 m.
    assert f"{100 * 610 / 249.9:.0f}" == "244"
    assert f"{bungee.pull_weights_at(610 / 249.9, 0.0):.2f}" == "3.39"


def test_the_head_hangs_1_8_m_below_the_feet_and_meets_the_water_first():
    page, heavy, single = bungee_figures(PAGE), _f(jumper_kg=100.0), _f(cords=1)
    assert bungee.HEAD_M == 1.8
    assert f"{page.head_m:.1f} {page.head_clearance_m:.1f}" == "41.1 8.9"
    assert f"{heavy.head_m:.1f} {single.head_m:.1f}" == "45.0 73.1"
    # A bridge the feet clear by a metre is too low for the head.
    low = _f(height_m=page.lowest_m + 1)
    assert low.clearance_m > 0 > low.head_clearance_m


def test_one_cord_pulls_2_79_weights_but_reaches_71_3_m():
    f = _f(cords=1)
    assert f"{f.pull_weights:.2f}" == "2.79" and f"{f.lowest_m:.1f}" == "71.3"


def test_mit_s_example_200_lb_on_four_cords_stops_41_48_m_down_207_percent_with_3436_n():
    mit = bungee.Jump(jumper_kg=200 * LB, cords=4, rope_mass=False)
    f = bungee_figures(mit)
    assert f"{f.lowest_m:.2f}" == "41.48" and f"{100 * f.stretched:.0f}" == "207"
    assert f"{f.clearance_m:.1f}" == "8.5"
    assert f"{f.pull_n:.0f}" == "3436" and f"{f.pull_weights:.2f}" == "3.86"
    # 150 lb on three cords and 250 lb on five: kL/(m·g) the same, so the same stretch.
    for pounds, cords in ((150, 3), (250, 5)):
        other = _f(jumper_kg=pounds * LB, cords=cords, rope_mass=False)
        assert other.lowest_m == pytest.approx(f.lowest_m, rel=1e-13)


def test_a_rope_as_heavy_as_its_jumper_gives_1_625_g_and_112_ms_and_heck_s_block_7_42_g():
    heavy = bungee.Jump(jumper_kg=50.0, rope_m=60.0, height_m=220.0)
    f = bungee_figures(heavy)
    assert f"{f.rope_kg:.1f}" == "50.0" and f"{f.ratio:.5f}" == "1.00005"
    assert f"{f.end_g:.3f}" == "1.625" and f"{1000 * f.earlier_s:.0f}" == "112"
    assert f"{f.end_speed_m_s:.1f}" == "38.4" and f"{f.free_speed_m_s:.1f}" == "34.3"
    assert f"{f.lowest_m:.1f}" == "107.5"
    # Heck et al.'s students' block, 0.125 kg on a chain of 0.68 kg: μ = 5.44.
    block = bungee.Jump(jumper_kg=20.0, rope_m=5.44 * 20 / (12 * bungee.CORD_KG_M), cords=12)
    assert bungee.ratio(block) == pytest.approx(0.68 / 0.125, rel=1e-12)
    assert f"{bungee.end_g(block):.2f}" == "7.42"


def test_the_jumper_comes_to_hang_where_the_pull_is_the_weight_at_24_6_m():
    f = bungee_figures(PAGE)
    assert f"{f.hang_m:.1f}" == "24.6" and f"{f.period_s:.2f}" == "4.30"
    r = bungee.run(PAGE, bungee.MOST_S)
    assert r.end.depth_m == pytest.approx(f.hang_m, rel=1e-8)
    assert bungee.tension_n(PAGE, r.end) == pytest.approx(PAGE.jumper_kg * G, rel=1e-7)


def test_a_moment_lies_between_its_samples_and_a_step_splits_where_the_rope_is_first_straight():
    r = bungee.run(PAGE, 1.0)
    m = bungee.moment(r, 0.51)
    assert r.depth_m[25] < m.depth_m < r.depth_m[26]
    assert bungee.moment(r, -1.0).depth_m == 0.0 and bungee.moment(r, 9.0).depth_m == r.depth_m[-1]
    f = bungee_figures(PAGE)
    before = bungee.State(t_s=0.0, depth_m=PAGE.rope_m - 0.01, speed_m_s=f.end_speed_m_s, taut=False)
    after, events = bungee.advance(PAGE, before, bungee.STEP_S)
    assert after.taut and [kind for _, kind, _ in events] == ["taut"]
    assert 0 < events[0][0] < bungee.STEP_S


@pytest.mark.parametrize(
    ("changes", "words"),
    [
        ({"jumper_kg": 10.0}, "20 to 200 kg"),
        ({"rope_m": 1.0}, "2 to 100 m long"),
        ({"cords": 0}, "1 to 12 whole cords"),
        ({"cords": 2.5}, "1 to 12 whole cords"),
        ({"cords": True}, "1 to 12 whole cords"),
        ({"rope_mass": 1}, "counted or not"),
        ({"height_m": math.nan}, "5 to 500 m high"),
    ],
)
def test_the_engine_refuses_what_lies_outside_its_bounds(changes: dict[str, object], words: str):
    with pytest.raises(ValueError, match=words):
        bungee.Jump(**changes)  # type: ignore[arg-type]


def test_the_engine_refuses_odd_runs_steps_and_stretches():
    with pytest.raises(ValueError, match="at most 300 s"):
        bungee.run(PAGE, 0.0)
    with pytest.raises(ValueError, match="at most 1 ms"):
        bungee.advance(PAGE, bungee.State(0.0, 0.0, 0.0, False), 0.002)
    with pytest.raises(ValueError, match="slack from the bridge"):
        bungee.slack_speed_sq(PAGE, 21.0)
    with pytest.raises(ValueError, match="longer than it was"):
        bungee.pull_weights_at(1.0, 0.0)
    with pytest.raises(ValueError, match="naught or more"):
        bungee.pull_weights_at(2.0, -0.1)
    with pytest.raises(ValueError, match="finite time"):
        bungee.moment(bungee.run(PAGE, 0.1), math.inf)


def test_the_five_checks_hold():
    found = results("bungee")
    assert [r.key for r in found] == ["mit", "same", "pull", "heavy", "earlier"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("bungee")}
    assert f"{found['mit'].expected:.2f}" == "41.48" and f"{100 * found['mit'].expected / 20:.0f}" == "207"
    assert f"{found['mit'].expected - 20:.2f}" == "21.48"
    assert f"{found['same'].expected:.2f}" == "41.48"
    assert f"{found['pull'].expected:.0f}" == "3436"
    assert f"{found['pull'].expected / (200 * LB * G):.2f}" == "3.86"
    assert f"{found['heavy'].expected:.3f}" == "1.625"
    assert f"{found['earlier'].expected:.4f}" == "2.0021"
    assert f"{1000 * (bungee.free_s(PAGE) - found['earlier'].expected):.1f}" == "17.5"
    assert (
        f"{found['mit'].setting['jumper_kg']:.1f}" == "90.7" and f"{found['same'].setting['jumper_kg']:.1f}" == "68.0"
    )
    assert f"{bungee.free_s(PAGE):.4f}" == "2.0196" and 50 - found["mit"].expected > 8.5
    assert f"{50 - found['mit'].expected:.1f}" == "8.5" and 4 * 800 / 20 == 160
    heavy = bungee.Jump(jumper_kg=50.0, rope_m=60.0, height_m=220.0)
    assert f"{bungee.rope_kg(heavy):.1f}" == "50.0" and f"{bungee.ratio(heavy):.5f}" == "1.00005"
    assert found["mit"].setting["rope_mass"] == "off" and found["heavy"].setting["rope_m"] == 60.0
    assert found["same"].setting["cords"] == 3.0
