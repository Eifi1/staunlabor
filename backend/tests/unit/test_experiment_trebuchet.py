"""The falling weight that throws (``trebuchet.py``): the figures its page, its
checks and its docs state, the engine against three machines computed by others,
the energy that stays what it was, and what the engine refuses."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import trebuchet as checks
from staunlabor.domain.experiments import trebuchet as e

PAGE = e.Setup()
M = e.MACHINE

#: Denny's large standard machine as arXiv:2303.01306, table 2, second row computes it: a beam of 12 m and 2 t,
#: the axle at 6.15 m, the weight's arm 0.93 of that height less the short arm.
_LONG = 6.15 / math.cos(math.radians(45.0))
DENNY = e.Machine(_LONG, 12 - _LONG, 0.93 * 6.15 - (12 - _LONG), 2000.0, 45.0)
DENNY_SETUP = e.Setup(weight_kg=10_000.0, ball_kg=100.0, sling_m=7.9, hook_deg=43.7)
#: The laboratory machine of arXiv:2502.19442, table 1, and the ranges its table 3 computes without air.
LAB = e.Machine(0.975, 0.25, 0.515, 4.86, math.degrees(0.55), balance_m=0.465, inertia=1.85)
LAB_RANGES = {0.717: 42.8, 1.011: 32.2}
#: Its measured inner movement gave 37.5 m without air for 717 g; in the field 700 g flew 34.4 ± 1.5 m.
LAB_FIELD_M = 34.4
#: Its section on losses: "a loss of mechanical energy at release for longest range of ≃ 5%".
LAB_LOSS_PERCENT = 5


def _total(s: e.Setup, y: e.State, ball: bool = True) -> float:
    at = e.energies(M, s, y)
    return at.to_fall + at.weight + at.beam + (at.ball if ball else 0.0)


def _best(s: e.Setup) -> e.ThrowFigures:
    """The figures with the hook at its best."""
    return e.figures(M, replace(s, hook_deg=e.best(M, s)[0]))


def _ball_speed(y: e.State) -> float:
    return math.hypot(*e.ball_at(M, PAGE, y)[2:])


def test_the_page_starts_with_a_throw_of_250_metres() -> None:
    f = e.figures(M, PAGE)
    assert round(f.range_m) == 250
    assert round(f.air_range_m) == 228
    assert round(f.speed) == 49
    assert round(3.6 * f.speed) == 176
    assert round(f.climb_deg) == 41
    assert round(f.release_s, 2) == 1.03
    assert round(f.flight_s, 1) == 6.9
    assert round(f.height_m, 1) == 11.5
    assert round(f.fell_m, 1) == 1.5
    assert round(100 * f.efficiency) == 91
    assert round(f.ball_kj, 1) == 65.4
    assert round(e.invested_j(M, PAGE) / 1000, 1) == 71.7
    assert f.best_hook_deg == 60.5
    assert f.best_range_m == pytest.approx(f.range_m, rel=1e-3)


def test_the_machine_is_a_beam_of_five_and_a_half_metres_on_a_four_metre_frame() -> None:
    assert round(M.long_m + M.short_m, 2) == 5.57
    assert round(M.height_m, 1) == 4.1
    assert round(M.hanger_m, 2) == 1.88
    # The weight is about a hundred balls, the long arm five and a half short ones.
    assert round(PAGE.weight_kg / PAGE.ball_kg) == 103
    assert round(M.long_m / M.short_m, 1) == 5.6
    # A stone of 50 kg is 33 cm across.
    assert round(200 * (3 * PAGE.ball_kg / (4 * math.pi * e.STONE)) ** (1 / 3)) == 33


def test_the_weight_is_never_fast_and_nearly_stands_still_as_the_ball_leaves() -> None:
    f = e.figures(M, PAGE)
    assert round(f.weight_top, 1) == 2.8
    assert round(f.weight_speed, 2) == 0.16
    # The ball is 17 times as fast as the weight ever is.
    assert round(f.speed / f.weight_top) == 17


def test_the_energy_goes_over_to_the_ball_in_the_last_three_tenths_of_a_second() -> None:
    moments = e.run(M, PAGE)
    at = e.energies(M, PAGE, next(k for k in moments if k.t >= 0.72).y)
    assert [round(v / 1000) for v in (at.weight, at.beam, at.ball)] == [20, 13, 15]
    end = e.energies(M, PAGE, moments[-1].y)
    assert round(end.weight / 1000, 1) == 0.1
    assert round(end.beam / 1000, 1) == 10.5
    # Nearly all the beam has left is that it stands raised, not that it turns.
    assert end.beam - 0.5 * M.beam_inertia * moments[-1].y[3] ** 2 == pytest.approx(8370, abs=20)
    assert round(end.to_fall / 1000, 1) == 4.3
    assert round(_total(PAGE, moments[0].y) / 1000, 1) == 80.3


def test_the_beams_end_is_at_its_fastest_before_the_ball_leaves_and_the_sling_brakes_it() -> None:
    moments = e.run(M, PAGE)
    tips = [M.long_m * k.y[3] for k in moments]
    fastest = max(range(len(tips)), key=tips.__getitem__)
    assert round(tips[fastest]) == 17
    assert round(moments[fastest].t, 2) == 0.89
    assert round(tips[-1]) == 8
    assert round(e.figures(M, PAGE).pull) == 37
    # 37 times 50 kg weighs as much as 1.8 t.
    assert round(e.figures(M, PAGE).pull * PAGE.ball_kg / 1000, 1) == 1.8


def test_the_ball_slides_for_four_tenths_of_a_second_level_on_the_ground() -> None:
    moments = e.run(M, PAGE)
    lifted = next(k for k in moments if not k.sliding)
    assert round(lifted.t, 2) == 0.41
    for k in moments:
        height = e.ball_at(M, PAGE, k.y)[1]
        assert height == pytest.approx(0.0, abs=1e-9) if k.sliding else height > -1e-9


def _without_sling_m(b: e.Machine, s: e.Setup) -> float:
    """The farthest the same machine throws with the ball lying at the beam's
    end instead of in a sling, let go at the best moment, m."""
    l1, l2, l3, m, big = b.long_m, b.short_m, b.hanger_m, s.ball_kg, s.weight_kg
    farthest = -math.inf

    def rates(_t: float, z: tuple[float, ...]) -> tuple[float, ...]:
        theta, psi, w, u = z
        cd, sd = math.cos(theta - psi), math.sin(theta - psi)
        pa = l2 * cd / l3
        pb = (-l2 * sd * w * w - e.G * math.sin(psi)) / l3
        turning = (big * l2 - b.beam_kg * b.balance - m * l1) * e.G * math.sin(theta)
        turning += big * l2 * l3 * (sd * u * u + cd * pb)
        a = turning / (b.beam_inertia + m * l1 * l1 + big * l2 * (l2 - l3 * cd * pa))
        return (w, u, a, pa * a + pb)

    z: tuple[float, ...] = (math.radians(b.start_deg), 0.0, 0.0, 0.0)
    for _ in range(round(e.MOST_THROW_S / e.STEP_S)):
        z = e.rk4(rates, 0.0, z, e.STEP_S)
        theta, _, w, _ = z
        if theta >= math.pi or w <= 0:
            break
        height = b.height_m - l1 * math.cos(theta)
        reach = -l1 * math.sin(theta) - l1 * math.cos(theta) * w * e.flight_s(height, l1 * math.sin(theta) * w)
        farthest = max(farthest, reach)
    return farthest


def test_without_a_sling_the_same_machine_throws_87_metres() -> None:
    assert round(_without_sling_m(M, PAGE)) == 87


def test_a_lighter_ball_flies_farther_but_takes_less_of_the_energy() -> None:
    light, page, heavy = (_best(replace(PAGE, ball_kg=kg)) for kg in (10.0, 50.0, 100.0))
    assert [round(f.range_m) for f in (light, page, heavy)] == [650, 250, 112]
    assert [round(100 * f.efficiency) for f in (light, page, heavy)] == [47, 91, 88]
    # The air takes far more from the small one.
    assert [round(f.air_range_m) for f in (light, page, heavy)] == [469, 228, 108]
    # With the light ball the weight still moves when the hook lets go.
    assert round(light.weight_speed, 1) == 1.7


def test_the_sling_has_a_best_length_a_little_longer_than_the_pages() -> None:
    ranges = {cm: e.best(M, replace(PAGE, sling_m=cm / 100))[1] for cm in range(300, 601, 25)}
    assert max(ranges, key=ranges.__getitem__) == 475
    assert round(ranges[475]) == 260
    assert (round(ranges[300]), round(ranges[600])) == (157, 235)


def test_a_hook_that_lets_go_too_early_throws_up_or_back_and_too_late_flat() -> None:
    early, late = e.figures(M, replace(PAGE, hook_deg=20.0)), e.figures(M, replace(PAGE, hook_deg=90.0))
    assert (round(early.climb_deg), round(early.range_m)) == (84, 31)
    assert (round(late.climb_deg), round(late.range_m)) == (13, 147)
    assert round(e.figures(M, replace(PAGE, hook_deg=0.0)).range_m) == -91
    # The ball's speed hardly changes from 50 degrees on: it is the direction that counts.
    speeds = [e.figures(M, replace(PAGE, hook_deg=d)).speed for d in (50.0, 90.0)]
    assert [round(v, 1) for v in speeds] == [48.2, 49.3]


def test_a_rough_rule_gives_the_range_to_within_a_tenth() -> None:
    f = e.figures(M, PAGE)
    rule = 2 * f.efficiency * e.invested_j(M, PAGE) / (PAGE.ball_kg * 9.80665)
    assert round(rule) == 267
    assert rule == pytest.approx(f.range_m, rel=0.1)


def test_the_large_standard_machine_comes_out_as_published() -> None:
    f = e.figures(DENNY, DENNY_SETUP)
    # arXiv:2303.01306, table 2 and its text: 425 m, 64 m/s, 48.4 %, 224 kJ, let go at 20.2 m, 380 m with air.
    assert f.range_m == pytest.approx(425, abs=1)
    assert round(f.speed) == 64
    assert round(100 * f.efficiency, 1) == 48.4
    assert round(f.ball_kj) == 224
    assert round(f.height_m, 1) == 20.2
    assert f.air_range_m == pytest.approx(380, rel=0.01)


@pytest.mark.parametrize(("ball_kg", "range_m"), LAB_RANGES.items())
def test_the_laboratory_machine_comes_out_as_published_and_farther_than_it_flew(ball_kg: float, range_m: float) -> None:
    hook, farthest = e.best(LAB, e.Setup(weight_kg=53.9, ball_kg=ball_kg, sling_m=0.87))
    assert round(farthest, 1) == range_m
    f = e.figures(LAB, e.Setup(53.9, ball_kg, 0.87, hook))
    # Table 1's energy, 204 J; the page's "about 40 m" with the air for the ball of 717 g.
    assert round(e.invested_j(LAB, e.Setup(weight_kg=53.9))) == 204
    if ball_kg == 0.717:
        assert round(f.air_range_m) == 40
        assert f.air_range_m > LAB_FIELD_M + 1.5
        # What it lost before the release does not explain all of that.
        assert LAB_LOSS_PERCENT == 5 and (1 - LAB_LOSS_PERCENT / 100) * f.air_range_m > LAB_FIELD_M + 1.5


def test_the_energy_stays_what_it_was_at_every_corner_and_no_sling_goes_slack() -> None:
    for weight_kg in (3000.0, 10_000.0):
        for ball_kg in (10.0, 100.0):
            for sling_m in (3.0, 4.5, 6.0):
                s = e.Setup(weight_kg, ball_kg, sling_m, e.MOST_HOOK_DEG)
                moments = e.run(M, s)
                start = _total(s, moments[0].y)
                assert all(_total(s, k.y) == pytest.approx(start, rel=1e-6) for k in moments[::20])
                assert all(at >= -1e-9 for k in moments[::20] for at in vars(e.energies(M, s, k.y)).values())
                assert min(e.pull_n(M, s, k.y, k.sliding) for k in moments) > 0


def test_the_hook_lets_go_when_the_sling_stands_square_to_it() -> None:
    for hook in (0.0, 45.0, 90.0):
        last = e.run(M, replace(PAGE, hook_deg=hook))[-1]
        assert math.degrees(last.y[2] - last.y[0]) == pytest.approx(hook, abs=1e-3)


def test_the_best_hook_throws_as_far_as_it_says() -> None:
    # With a light weight, a heavy ball and a short sling the sling comes back to angles it has passed.
    for s in (PAGE, e.Setup(3000.0, 75.0, 3.0), e.Setup(10_000.0, 10.0, 3.0), e.Setup(10_000.0, 10.0, 6.0)):
        hook, farthest = e.best(M, s)
        assert e.figures(M, replace(s, hook_deg=hook)).range_m == pytest.approx(farthest, rel=2e-3)
        for other in (hook - 4, min(90.0, hook + 4)):
            assert e.figures(M, replace(s, hook_deg=max(0.0, other))).range_m <= 1.002 * farthest


def test_the_scene_holds_every_path_of_the_ball() -> None:
    # The drawing's window (`trebuchet-views.tsx`): 9 m behind the axle, 9.6 m before it, 15.2 m up.
    for sling_m in (3.0, 6.0):
        for weight_kg, ball_kg in ((3000.0, 100.0), (10_000.0, 10.0)):
            s = e.Setup(weight_kg, ball_kg, sling_m, 90.0)
            for k in e.run(M, s):
                x, y, _, _ = e.ball_at(M, s, k.y)
                assert -8.7 < x < 8.9 and y < 14.9


def test_the_flight_without_air_is_the_parabola_and_with_air_shorter() -> None:
    last = e.run(M, PAGE)[-1].y
    x, height, u, v = e.ball_at(M, PAGE, last)
    # arXiv:2502.19442, (B.1).
    speed, climb = math.hypot(u, v), math.atan2(v, u)
    root = math.sqrt(math.sin(2 * climb) ** 2 + 2 * math.cos(climb) ** 2 * 4 * 9.80665 * height / speed**2)
    assert e.range_m(M, PAGE, last) == pytest.approx(speed**2 / (2 * 9.80665) * (math.sin(2 * climb) + root) + x)
    path = e.air_path(M, PAGE, last)
    assert path[0] == (x, height) and path[-1][1] == 0.0
    assert 0 < path[-1][0] < e.range_m(M, PAGE, last)


def test_the_machine_swings_on_without_losing_energy() -> None:
    last = e.run(M, PAGE)[-1].y
    left = _total(PAGE, last, ball=False)
    assert e.swing(M, PAGE, last, 0.0)[:5] == pytest.approx(last[:5])
    for seconds in (0.0004, 1.0, 7.0):
        assert _total(PAGE, e.swing(M, PAGE, last, seconds), ball=False) == pytest.approx(left, rel=1e-6)
    # In two goes as in one.
    halfway = e.swing(M, PAGE, last, 1.0)
    assert e.swing(M, PAGE, halfway, 1.0) == pytest.approx(e.swing(M, PAGE, last, 2.0), abs=1e-9)


def test_it_refuses_what_is_no_machine_and_what_does_not_throw() -> None:
    with pytest.raises(ValueError, match="short arm"):
        replace(M, short_m=5.0)
    with pytest.raises(ValueError, match="above naught"):
        replace(M, hanger_m=0.0)
    with pytest.raises(ValueError, match="beam starts"):
        replace(M, start_deg=85.0)
    with pytest.raises(ValueError, match="have a mass"):
        replace(PAGE, weight_kg=0.0)
    with pytest.raises(ValueError, match="have a mass"):
        replace(PAGE, ball_kg=math.nan)
    with pytest.raises(ValueError, match="sling is above"):
        replace(PAGE, sling_m=0.0)
    with pytest.raises(ValueError, match="hook stands"):
        replace(PAGE, hook_deg=91.0)
    with pytest.raises(ValueError, match="swings on"):
        e.swing(M, PAGE, e.run(M, PAGE)[-1].y, -1.0)
    with pytest.raises(ValueError, match="does not throw"):
        e.run(M, e.Setup(weight_kg=2000.0, ball_kg=100.0, sling_m=3.0, hook_deg=90.0))
    with pytest.raises(ValueError, match="does not throw"):
        e.run(M, e.Setup(weight_kg=500.0, ball_kg=100.0))


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_holds(case: checks.Case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_checks_expect_what_their_words_say() -> None:
    said = {case.key: case.expected() for case in checks.CASES}
    assert round(said["fall"], 1) == 38.1
    assert round(said["start"], 2) == 3.34
    assert round(said["air"]) == 225
