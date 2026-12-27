"""Why the room keeps turning: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: a minute at 90° a second, stopped in half a second, 87° a second
felt backwards for 31 s; 15 turns, of which 2.2 are felt forwards and as many back; the liquid's shift of less than half a
degree; 25 s for a ballet dancer's time constant; the short rides and the slow stop of the trick; the head that rests half
of every turn, stepped here; the closed forms against small steps; the refusals; and the checks' figures held to their
words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dizzy_figures
from staunlabor.domain.experiments import semicircular_canals as canals

pytestmark = pytest.mark.unit

PAGE = canals.Spin()


def test_after_a_minute_the_stop_is_felt_as_a_turning_backwards_for_31_seconds():
    f = dizzy_figures(PAGE)
    assert f"{f.after_deg_s:.0f}" == "-87"
    assert f"{f.lasts_s:.0f}" == "31"
    # "almost faded away": a thousandth of the 90 is left before the brake; not felt any more after 31 s of turning.
    assert 0 < f.before_deg_s < 0.002 * PAGE.speed_deg_s
    assert f.unfelt_s is not None and f"{f.unfelt_s:.0f}" == "31"


def test_one_feels_turned_back_as_far_as_forwards():
    f = dizzy_figures(PAGE)
    assert f.turns == pytest.approx(15, rel=1e-12)
    assert f"{f.felt_turns:.1f}" == "2.2"
    angles = [canals.state(PAGE, n / 20).felt_angle_deg for n in range(20 * 400)]
    assert max(angles) / 360 == pytest.approx(f.felt_turns, rel=1e-4)
    # Back at naught: 2.2 forwards are 2.2 back.
    assert abs(angles[-1]) < 1e-9 and min(angles) > -1e-9


def test_the_liquid_shifts_by_less_than_half_a_degree_and_soon_returns():
    f = dizzy_figures(PAGE)
    assert f"{f.shift_deg:.2f}" == "0.42" and f.shift_deg < 0.5
    # Against the turning at the start, with it at the stop.
    assert canals.state(PAGE, canals.RAMP_S).shift_deg < 0 < canals.state(PAGE, 60.5).shift_deg
    assert canals.LIQUID_S == 0.005 and canals.CUPULA_S == 4.2


def test_people_differ():
    dancer = dizzy_figures(replace(PAGE, tau_s=canals.DANCERS_S))
    assert canals.UNTRAINED_S == PAGE.tau_s == 8.89 and canals.DANCERS_S == 7.24
    assert f"{dancer.lasts_s:.0f}" == "25"
    # Within what the study found in single people, 5 to 14.5 s, the feeling is gone within its minute between two steps.
    assert all(dizzy_figures(replace(PAGE, tau_s=tau)).lasts_s < 60 for tau in (5.0, 14.5))
    # The other study's 25.6 s is within the slider: a minute is then too short for the feeling to go.
    assert dizzy_figures(replace(PAGE, tau_s=25.6)).unfelt_s is None


def test_after_the_time_constant_37_percent_of_the_feeling_is_left():
    start, later = (canals.state(PAGE, t).felt_deg_s for t in (61.0, 61.0 + PAGE.tau_s))
    assert f"{100 * later / start:.0f}" == "37"


def test_a_short_ride_leaves_little_and_a_long_one_nearly_all():
    after = {s: -dizzy_figures(replace(PAGE, turn_s=s)).after_deg_s for s in (4.0, 10.0, 30.0)}
    assert {s: f"{v:.0f}" for s, v in after.items()} == {4.0: "32", 10.0: "59", 30.0: "85"}
    assert dizzy_figures(replace(PAGE, turn_s=4.0)).turns == pytest.approx(1)
    longest = [-dizzy_figures(replace(PAGE, turn_s=float(s))).after_deg_s for s in range(1, 121)]
    assert longest == sorted(longest) and longest[-1] < 90


def test_a_slow_stop_is_felt_less():
    f = dizzy_figures(replace(PAGE, brake_s=30.0))
    assert f"{f.after_deg_s:.0f}" == "-26" and f"{f.lasts_s:.0f}" == "20"


def test_the_slowest_ride_with_the_longest_brake_leaves_nothing_to_feel():
    f = dizzy_figures(replace(PAGE, speed_deg_s=10.0, brake_s=60.0))
    assert f.lasts_s == 0 and -canals.FADED_DEG_S < f.after_deg_s < 0


def _whipped(turns: int, tau: float) -> float:
    """The feeling as the head stops after so many turns of 4 s: it rests half of each, then goes round, evenly faster and
    evenly slower, four times as fast as the body at the most."""
    felt = before = 0.0
    dt = 1e-3
    for n in range(1, round(4 * turns / dt) + 1):
        share = 2 * ((n * dt) % 4) / 4 - 1
        speed = 4 * 90 * 2 * min(share, 1 - share) if share > 0 else 0.0
        felt = felt * math.exp(-dt / tau) + speed - before
        before = speed
    return felt


def test_keeping_the_head_still_for_half_of_every_turn_does_not_help_this_canal():
    assert f"{_whipped(10, PAGE.tau_s):.0f}" == "-99"
    # The head turned evenly and stopped dead.
    assert f"{90 * math.expm1(-40 / PAGE.tau_s):.0f}" == "-89"


@pytest.mark.parametrize(
    "spin", [canals.Spin(turn_s=20.0), canals.Spin(turn_s=10.0, brake_s=10.0), canals.Spin(180.0, 1.0, 60.0, 30.0)]
)
def test_the_closed_forms_follow_small_steps(spin: canals.Spin):
    dt, felt, angle = 1e-3, 0.0, 0.0
    ends = spin.turn_s + spin.brake_s + 5
    for n in range(round(ends / dt)):
        now, then = (canals.state(spin, k * dt) for k in (n, n + 1))
        change = then.speed_deg_s - now.speed_deg_s
        # The middle of the step, on both sides: the error falls with the square of the step.
        felt = (felt * (1 - dt / (2 * spin.tau_s)) + change) / (1 + dt / (2 * spin.tau_s))
        angle += dt * (now.speed_deg_s + then.speed_deg_s) / 2
    last = canals.state(spin, ends)
    assert last.felt_deg_s == pytest.approx(felt, rel=1e-6)
    assert last.angle_deg == pytest.approx(angle, rel=1e-9)
    assert last.speed_deg_s == pytest.approx(0, abs=1e-9)


def test_the_engine_refuses_what_it_does_not_model():
    for change, words in (
        ({"speed_deg_s": 9.0}, "chair's speed, °/s, must be 10 to 180"),
        ({"speed_deg_s": math.nan}, "chair's speed"),
        ({"turn_s": 121.0}, "until the brake, s, must be 1 to 120"),
        ({"brake_s": 0.4}, "braking, s, must be 0.5 to 60"),
        ({"tau_s": 31.0}, "time constant, s, must be 2 to 30"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    for t in (-0.1, math.nan, math.inf):
        with pytest.raises(ValueError, match="from the start"):
            canals.state(PAGE, t)


def test_the_checks_agree_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("dizzy")}
    assert list(by_key) == ["untrained", "dancers", "cupula", "mirror", "pendulum", "felt_turns"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    assert f"{by_key['pendulum'].measured:.2f}" == "0.24"
    assert f"{by_key['felt_turns'].measured:.2f}" == "1.59"
    # "a little over a thousandth" each, two allowed.
    assert 0.001 < by_key["pendulum"].deviation < 0.0015
    assert 0.001 < by_key["mirror"].deviation < 0.0015
    # On the slow stop the feeling turns over while the chair still turns.
    slow = canals.Spin(turn_s=10.0, brake_s=10.0)
    assert canals.state(slow, 19.0).speed_deg_s > 0 > canals.state(slow, 19.0).felt_deg_s
