"""More balls than hands (``juggling_theorem.py``): every figure the page's prose states, Shannon's theorem over the whole range, the
row's rule against the run that is played out and counted, the balls' ways through the air and the hands, the refusals and the checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import juggling_theorem as engine

pytestmark = pytest.mark.unit

G = 9.80665


def shown(pattern: str, at: float = 0, **changed: float) -> engine.JugglingFigures:
    return engine.figures(engine.Setup(pattern, **changed), at)


def cm(metres: float) -> str:
    return f"{100 * metres:.0f}"


def test_three_balls_go_20_cm_up_and_five_four_times_as_high():
    three, five = shown("3"), shown("5")
    assert three.cycle_s == 0.4 and three.beat_s == 0.2 and three.hold_s == three.empty_s == 0.2
    assert (f"{three.flight_s:.1f}", f"{five.flight_s:.1f}") == ("0.4", "0.8")
    assert (cm(three.height_m), cm(five.height_m)) == ("20", "78")
    assert five.height_m / three.height_m == pytest.approx(4)
    # As fast upwards as downwards: twice the speed.
    assert (f"{three.launch_ms:.1f}", f"{five.launch_ms:.1f}") == ("2.0", "3.9")
    assert [cm(h) for h in five.heights_m] == ["0", "0", "5", "20", "44", "78", "123", "177", "240", "314"]


def test_with_a_ball_held_for_two_thirds_five_go_4_8_times_as_high():
    three, five = shown("3", dwell=2 / 3), shown("5", dwell=2 / 3)
    assert (cm(three.height_m), cm(five.height_m)) == ("14", "66")
    assert f"{five.height_m / three.height_m:.2f}" == "4.84"
    # The longer the hands hold the balls, the larger the ratio.
    ratios = [shown("5", dwell=k / 10).height_m / shown("3", dwell=k / 10).height_m for k in range(1, 10)]
    assert ratios == sorted(ratios)
    # Only balls that are never held would do with less than three times.
    assert f"{(5 / 3) ** 2:.1f}" == "2.8"


def test_at_the_height_of_three_the_hands_must_go_twice_as_fast():
    assert shown("5", rate=5).height_m == pytest.approx(shown("3").height_m)


def test_a_degree_beside_it_lands_5_cm_off_with_five_and_1_4_with_three():
    assert f"{100 * shown('5').aim_m:.1f}" == "5.5"
    assert f"{100 * shown('3').aim_m:.1f}" == "1.4"
    # The throw stepped by hand: tilted by 1°, back at the hand's height.
    five = shown("5")
    v, tilt = five.launch_ms, math.radians(1)
    assert five.aim_m == pytest.approx(v * math.sin(tilt) * 2 * v * math.cos(tilt) / G)


@pytest.mark.parametrize("balls", range(3, 10))
@pytest.mark.parametrize("rate", [1.5, 2.5, 5])
@pytest.mark.parametrize("dwell", [0.3, 0.5, 2 / 3, 0.8])
def test_shannon_s_theorem_holds_for_every_row_of_equal_throws(balls: int, rate: float, dwell: float):
    f = shown(str(balls), rate=rate, dwell=dwell)
    assert (f.flight_s + f.hold_s) * 2 == pytest.approx((f.empty_s + f.hold_s) * balls)
    assert f.height_m == pytest.approx(G * (f.flight_s / 2) ** 2 / 2)
    assert f.launch_ms == pytest.approx(math.sqrt(2 * G * f.height_m))


def test_a_row_works_exactly_if_its_landings_differ_and_then_needs_its_mean_in_balls():
    """Every row of up to three digits, played out from an empty start."""
    for length in (1, 2, 3):
        for digits in itertools.product("0123456789", repeat=length):
            f = shown("".join(digits), at=25)
            if len(set(f.landings)) == length:
                assert f.crash is None
                assert f.balls == f.mean == len(f.now), digits
            else:
                assert f.crash is not None and f.balls is None, digits


def test_the_page_s_rows():
    for row, balls in {"3": 3, "4": 4, "5": 5, "441": 3, "531": 3, "51": 3, "5551": 4, "97531": 5}.items():
        assert shown(row).balls == balls
    # 543 has the mean of 4 and crashes all the same.
    crashed = shown("543", at=20)
    assert crashed.mean == 4 and crashed.landings == [2, 2, 2]
    assert crashed.crash == engine.Crash(5, [0, 1, 2], 4.0)
    assert crashed.end == 4.0
    # 534 is the same three throws in another order.
    assert shown("534").balls == 4
    assert shown("441").landings == [1, 2, 0]
    # 5551: three throws in four as high as with five balls.
    assert shown("5551").height_m == shown("5").height_m
    # A ball that comes when the hand should be empty.
    assert shown("30").crash == engine.Crash(3, [0, 3], 2.0)


def test_the_highest_throw_sets_the_height():
    assert shown("441").height_m == shown("4").height_m
    assert shown("531").height_m == shown("51").height_m == shown("5").height_m
    for low in ("0", "1", "2", "20"):
        f = shown(low)
        assert f.height_m == f.flight_s == f.aim_m == 0


def test_the_balls_fly_from_hand_to_hand_and_never_jump():
    for row in ("3", "4", "5", "441", "531", "51", "45141", "42", "97531", "504"):
        for dwell in (0.3, 0.5, 0.8):
            before = shown(row, dwell=dwell).now
            for step in range(1, 1200):
                now = shown(row, at=step / 100, dwell=dwell).now
                assert [b.ball for b in now] == [b.ball for b in before]
                # Up to 0.01 beats, 2 ms, at 8 m/s at most.
                assert all(math.hypot(a.x_m - b.x_m, a.y_m - b.y_m) < 0.05 for a, b in zip(now, before, strict=True))
                before = now


def test_a_ball_tops_out_halfway_through_its_flight():
    five = shown("5", at=2)
    ball = next(b for b in five.now if b.ball == 0)
    assert ball.flying and ball.y_m == pytest.approx(five.height_m)
    # From the right hand's inside to the left hand's outside.
    assert ball.x_m == pytest.approx((0.15 - 0.4) / 2)


def test_the_ladder_shows_the_throws_round_the_moment():
    f = shown("3", at=100.5)
    assert (f.throws[0].beat, f.throws[-1].beat) == (80, 112)
    assert {t.ball for t in f.throws} == {0, 1, 2}
    assert [t.beat for t in shown("3").throws if t.fresh] == [0, 1, 2]


def test_it_refuses_what_is_no_row_no_rhythm_and_no_moment():
    for row in ("", "12345678", "3a", "٣", "-1"):
        with pytest.raises(ValueError, match="1 to 7 digits"):
            engine.Setup(row)
    for rate in (0.9, 6.1, math.nan):
        with pytest.raises(ValueError, match="1 to 6 times"):
            engine.Setup(rate=rate)
    for dwell in (0.09, 0.91, math.inf):
        with pytest.raises(ValueError, match=r"0\.1 to 0\.9"):
            engine.Setup(dwell=dwell)
    for at in (-0.1, 240.1, math.nan):
        with pytest.raises(ValueError, match="240 beats"):
            shown("3", at=at)


def test_the_checks_say_what_their_words_say():
    found = {r.key: r for r in results("juggling")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{100 * found['two_inches'].measured:.1f}" == "4.9"
    assert f"{100 * found['two_inches'].expected:.1f}" == "5.1"
    assert found["twice"].measured == pytest.approx(2)
    assert f"{found['shannon'].measured:.1f}" == "0.3"
    assert f"{found['higher'].measured:.2f}" == "4.84"
    assert found["three_balls"].measured == found["together"].measured == 3
