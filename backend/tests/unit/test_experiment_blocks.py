"""Two blocks counting π: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: 3, 31, 314,
3141, 31,415 and 314,159 hits at 1, 100, 10⁴, 10⁶, 10⁸ and 10¹⁰ times the mass,
stepped and by ``⌈π/θ⌉ − 1``; the page's 5.71°, 31.52 and π·10 = 31.42; the
first push's 0.990 m/s; the turn near 2 s, the last hit at 3.93 s, the shortest
pause 9.98 ms, the heavy block 4.99 cm from the wall, the light one at 5.00 m/s;
at 10¹⁰ 5.0 µm, 50 km/s and 0.10 ns; the speed changing only the time; the two
whole ``π/θ`` of 1 and 3 with their 3 and 5 hits; every hit on the energy's
circle, two of them turning it by ``2θ``; Galperin's unfolded times; with a loss
31, 32 and 37 hits, the lap's 9.70°, and no end at and below 0.819, 0.980,
0.998 and 0.99998; the exact counts against Galperin's 51 printed digits and
Brown's 10²⁰, the doubles one short at ``100^15``; the refusals; and the checks'
figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import blocks_figures, pi_blocks

pytestmark = pytest.mark.unit

PAGE = pi_blocks.Blocks()
#: The digits Galperin prints for the count (§1, p. 376): the first 51 of π.
GALPERIN_DIGITS = "314159265358979323846264338327950288419716939937510"


def _figures(**set_up: float) -> pi_blocks.BlocksFigures:
    b = pi_blocks.Blocks(**set_up)
    return blocks_figures(b, pi_blocks.run(b))


def test_the_page_s_blocks_meet_a_hundred_times_the_mass_at_half_a_metre_a_second():
    assert PAGE.ratio == 100.0 and PAGE.speed_m_s == 0.5 and PAGE.restitution == 1.0
    assert pi_blocks.LIGHT_AT_M == 0.5 and pi_blocks.GAP_M == 0.5
    f = _figures()
    assert f.hits == f.formula_hits == 31 and f.outcome == "apart"
    assert f"{math.degrees(f.angle_rad):.2f}" == "5.71"
    assert f"{math.pi / f.angle_rad:.2f}" == "31.52"
    assert f"{f.estimate:.2f}" == "31.42"


@pytest.mark.parametrize(
    ("ratio", "hits"),
    [(1.0, 3), (100.0, 31), (1e4, 314), (1e6, 3141), (1e8, 31415), (1e10, 314159)],
)
def test_the_hits_at_every_power_of_a_hundred_are_the_digits_of_pi(ratio: float, hits: int):
    course = pi_blocks.run(pi_blocks.Blocks(ratio=ratio))
    assert len(course.times_s) == hits and course.outcome == "apart"
    assert pi_blocks.formula_hits(ratio) == hits
    assert str(hits) == GALPERIN_DIGITS[: len(str(hits))]


def test_the_stepped_hits_agree_with_the_formula_over_seven_hundred_ratios():
    # Log-spaced from 1 to 10⁸, and odd ones between: the run's tie and the
    # formula's are the same angle, so neither counts a hit the other does not.
    ratios = [10 ** (k / 50) for k in range(401)] + [1 + 997.0 * k for k in range(300)]
    ratios += [3.0, 3.0 * (1 + 1e-7), 3.0 * (1 - 1e-7)]
    for ratio in ratios:
        assert len(pi_blocks.run(pi_blocks.Blocks(ratio=ratio)).times_s) == pi_blocks.formula_hits(ratio), ratio


def test_equal_blocks_and_three_times_the_mass_end_on_a_whole_pi_over_theta():
    # θ = π/4 and π/6: the last state lies on the boundary, the light block at rest.
    assert pi_blocks.angle_rad(1.0) == pytest.approx(math.pi / 4, rel=1e-15)
    assert pi_blocks.angle_rad(3.0) == pytest.approx(math.pi / 6, rel=1e-15)
    one = pi_blocks.run(pi_blocks.Blocks(ratio=1.0))
    assert len(one.times_s) == 3 and one.at_wall == (False, True, False)
    # Equal blocks swap their speeds exactly: the heavy one stops, then leaves at 0.5 m/s.
    assert one.heavy_m_s == (0.0, 0.0, 0.5) and one.light_m_s == (-0.5, 0.5, 0.0)
    three = _figures(ratio=3.0)
    assert three.hits == three.formula_hits == 5
    assert abs(three.light_end_m_s) < 1e-15


def test_the_first_hit_sends_the_light_block_off_at_0_99_m_s():
    course = pi_blocks.run(PAGE)
    assert not course.at_wall[0]
    assert f"{-course.light_m_s[0]:.3f}" == "0.990"
    assert -course.light_m_s[0] == pytest.approx(2 * 100 / 101 * 0.5, rel=1e-15)
    assert course.times_s[0] == pytest.approx(pi_blocks.GAP_M / 0.5, rel=1e-15)


def test_every_hit_lies_on_the_energy_s_circle_and_a_lap_turns_it_by_twice_theta():
    course = pi_blocks.run(PAGE)
    theta = pi_blocks.angle_rad(100.0)
    angles = []
    for u, v in zip(course.light_m_s, course.heavy_m_s, strict=True):
        x, y = math.sqrt(100.0) * v / (math.sqrt(100.0) * 0.5), u / (math.sqrt(100.0) * 0.5)
        assert math.hypot(x, y) == pytest.approx(1.0, abs=1e-12)
        angles.append(math.atan2(y, x))
    # After each wall hit the point has turned 2θ further from the start (−1, 0).
    walls = [a for a, wall in zip(angles, course.at_wall, strict=True) if wall]
    turned = [math.pi - abs(a) for a in walls]
    for k, a in enumerate(turned, start=1):
        assert a == pytest.approx(2 * k * theta, abs=1e-12)
    assert f"{math.degrees(pi_blocks.lap_rad(100.0, 1.0) or 0):.2f}" == "11.42"
    assert pi_blocks.lap_rad(100.0, 1.0) == pytest.approx(2 * theta, rel=1e-12)


def test_the_hits_crowd_in_the_middle_and_the_last_comes_at_3_93_s():
    f = _figures()
    assert f.turn_s is not None and f"{f.turn_s:.2f}" == "1.99"
    # Just before the heavy block alone would have reached the wall.
    assert (pi_blocks.LIGHT_AT_M + pi_blocks.GAP_M) / PAGE.speed_m_s == 2.0 and f.turn_s < 2.0
    assert f"{f.last_s:.2f}" == "3.93"
    assert f"{1000 * f.shortest_s:.2f}" == "9.98"
    assert f"{100 * f.nearest_m:.2f}" == "4.99" and f"{f.fastest_m_s:.2f}" == "5.00"
    # Galperin's bounds: the heavy block within a·√(m/M) of the wall, at least that times cos θ.
    bound = pi_blocks.LIGHT_AT_M * math.sqrt(1 / 100.0)
    assert bound * math.cos(f.angle_rad) <= f.nearest_m <= bound
    assert f.fastest_m_s <= 0.5 * math.sqrt(100.0)
    course = pi_blocks.run(PAGE)
    pauses = [b - a for a, b in zip(course.times_s, course.times_s[1:], strict=False)]
    middle = pauses.index(min(pauses))
    assert 13 <= middle <= 16 and pauses[0] > 10 * min(pauses) and pauses[-1] > 10 * min(pauses)
    # The light block ends behind the heavy one, slower: 0.239 against 0.499 m/s.
    assert f"{f.light_end_m_s:.3f}" == "0.239" and f"{f.heavy_end_m_s:.3f}" == "0.499"
    assert f.kept == pytest.approx(1.0, abs=1e-12)


def test_the_hit_times_follow_galperin_s_unfolded_straight_line():
    course = pi_blocks.run(PAGE)
    theta = pi_blocks.angle_rad(100.0)
    a, b, v0 = pi_blocks.LIGHT_AT_M, pi_blocks.GAP_M, 0.5
    for k, t in enumerate(course.times_s, start=1):
        assert t == pytest.approx((a + b - a * math.tan(theta) / math.tan(k * theta)) / v0, rel=1e-12)


def test_at_ten_to_the_ten_the_heavy_block_comes_within_5_micrometres():
    f = _figures(ratio=1e10)
    assert f.hits == 314159
    assert f"{f.nearest_m * 1e6:.1f}" == "5.0"
    assert f"{f.fastest_m_s / 1000:.0f}" == "50"
    assert f"{f.shortest_s * 1e9:.2f}" == "0.10"
    assert f"{f.last_s:.2f}" == "5.77"


def test_the_push_s_speed_changes_only_the_time():
    slow, quick = _figures(speed_m_s=0.1), _figures(speed_m_s=2.0)
    assert slow.hits == quick.hits == 31
    assert slow.last_s * 0.1 == pytest.approx(quick.last_s * 2.0, rel=1e-12)


def test_a_little_loss_brings_more_hits_not_fewer():
    assert _figures(restitution=0.99).hits == 31
    assert _figures(restitution=0.95).hits == 32
    lossy = _figures(restitution=0.9)
    assert lossy.hits == 37 and f"{100 * lossy.kept:.1f}" == "2.0"
    assert lossy.lap_rad is not None and f"{math.degrees(lossy.lap_rad):.2f}" == "9.70"


def test_at_and_below_the_threshold_the_hits_never_end():
    assert f"{pi_blocks.collapse_restitution(100.0):.3f}" == "0.819"
    assert f"{pi_blocks.collapse_restitution(1e4):.3f}" == "0.980"
    assert f"{pi_blocks.collapse_restitution(1e6):.3f}" == "0.998"
    assert f"{pi_blocks.collapse_restitution(1e10):.5f}" == "0.99998"
    for ratio in (9.0, 100.0, 1e4, 1e6, 1e10):
        e = pi_blocks.collapse_restitution(ratio)
        assert ratio * (1 - e) ** 2 == pytest.approx(4 * e, rel=1e-9)
        assert pi_blocks.collapses(ratio, e * (1 - 1e-9)) and not pi_blocks.collapses(ratio, min(1.0, e * (1 + 1e-9)))
    f = _figures(restitution=0.8)
    assert f.collapses and f.hits is None and f.outcome == "pinched" and f.lap_rad is None
    assert f.nearest_m < pi_blocks.PINCH_M and f.turn_s is None
    # Just above it the hits do end, ever more of them.
    near = _figures(restitution=0.8191)
    assert near.outcome == "apart" and near.hits is not None and near.hits > 900


def test_the_exact_count_holds_galperin_s_digits_and_brown_s_ten_to_the_twenty():
    for n in range(51):
        assert pi_blocks.digits_hits(n) == int(GALPERIN_DIGITS[: n + 1]), n
    assert pi_blocks.digits_hits(10) == 31415926535
    assert pi_blocks.digits_hits(pi_blocks.MOST_DIGITS) > 3 * 10**pi_blocks.MOST_DIGITS


def test_doubles_count_right_to_fourteen_digits_one_short_at_fifteen_and_sixteen():
    for n in range(15):
        assert pi_blocks.doubles_hits(n) == pi_blocks.digits_hits(n), n
    assert pi_blocks.doubles_hits(15) == pi_blocks.digits_hits(15) - 1
    assert pi_blocks.doubles_hits(16) == pi_blocks.digits_hits(16) - 1
    assert pi_blocks.doubles_hits(17) - pi_blocks.digits_hits(17) == -60
    # At 15 the doubles' quotient is a whole number, and ⌈·⌉ − 1 drops one.
    assert math.pi / math.atan(1e-15) == math.floor(math.pi / math.atan(1e-15))


def test_a_run_that_never_ends_stops_at_the_most_hits_counted():
    # Just above the threshold at 10¹⁰ the hits end only after more than the engine steps.
    e = pi_blocks.collapse_restitution(1e10) * (1 + 1e-7)
    course = pi_blocks.run(pi_blocks.Blocks(ratio=1e10, restitution=e))
    assert course.outcome == "beyond" and len(course.times_s) == pi_blocks.MOST_HITS
    f = blocks_figures(pi_blocks.Blocks(ratio=1e10, restitution=e), course)
    assert f.hits is None and not f.collapses


def test_the_engine_refuses_blocks_it_cannot_count():
    with pytest.raises(ValueError, match="1 to 1e"):
        pi_blocks.Blocks(ratio=0.5)
    with pytest.raises(ValueError, match="1 to 1e"):
        pi_blocks.Blocks(ratio=math.inf)
    with pytest.raises(ValueError, match=r"0\.01 to 10 m/s"):
        pi_blocks.Blocks(speed_m_s=0.0)
    with pytest.raises(ValueError, match=r"0\.5 to all"):
        pi_blocks.Blocks(restitution=1.1)
    with pytest.raises(ValueError, match=r"0\.5 to all"):
        pi_blocks.collapses(100.0, math.nan)
    with pytest.raises(ValueError, match="whole N"):
        pi_blocks.digits_hits(-1)
    with pytest.raises(ValueError, match="whole N"):
        pi_blocks.digits_hits(True)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="whole N"):
        pi_blocks.doubles_hits(pi_blocks.MOST_DIGITS + 1)


def test_the_six_checks_hold():
    found = results("blocks")
    assert [r.key for r in found] == ["equal", "hundred", "million", "first_push", "last_hit", "lossy"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("blocks")}
    assert found["equal"].expected == 3.0 and found["hundred"].expected == 31.0
    assert f"{math.pi / math.atan(0.1):.2f}" == "31.52"
    assert found["million"].expected == 3141.0
    assert f"{math.pi / math.atan(1e-3):.2f}" == "3141.59"
    assert f"{found['first_push'].expected:.3f}" == "0.990"
    assert f"{found['last_hit'].expected:.3f}" == "3.926"
    assert f"{math.degrees(31 * math.atan(0.1)):.1f}" == "177.0"
    assert found["lossy"].expected == 37.0 and found["lossy"].setting["restitution"] == 0.9
    for r in found.values():
        assert r.setting["speed_m_s"] == 0.5
