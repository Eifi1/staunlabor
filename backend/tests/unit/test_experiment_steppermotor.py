"""The motor that counts: every figure the page states, the run against the physics it follows, the refusals."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import stepper_motor as e
from staunlabor.domain.experiments import steppermotor_figures, steppermotor_trace

pytestmark = pytest.mark.unit

PAGE = e.Setup()
REST = e.State()


def ends(setup: e.Setup, steps: int = 200, start: e.State = REST) -> float:
    """Where an order from rest leaves the head, full steps; the pull has drawn it back before."""
    return e.finish(setup, e.order(replace(start, q=start.q - (e.lag(setup) or 0)), steps)).q


def lost(setup: e.Setup) -> int:
    return 200 - round(ends(setup) + (e.lag(setup) or 0))


def test_a_turn_is_200_steps_of_1_8_degrees_and_40_mm():
    assert pytest.approx(360) == e.STEPS * 1.8
    assert e.TURN_MM == 40.0 and pytest.approx(0.2) == e.STEP_MM
    assert steppermotor_figures(e.Setup(drive="half")).part_mm == pytest.approx(0.1)
    assert steppermotor_figures(e.Setup(drive="micro")).part_mm == pytest.approx(0.0125)
    assert pytest.approx((-40, 160, 120)) == (e.RAIL_LOW * e.STEP_MM, e.RAIL_HIGH * e.STEP_MM, e.MOST_COUNT * e.STEP_MM)


def test_at_500_steps_a_second_the_head_stands_where_it_was_counted_to():
    assert PAGE.rate == 500 and steppermotor_figures(PAGE).speed_mm_s == pytest.approx(100)
    for drive in e.PARTS:
        assert ends(e.Setup(drive=drive)) == pytest.approx(200, abs=2e-5)
    there = e.finish(PAGE, e.order(REST, 200))
    assert e.finish(PAGE, e.order(there, -200)).q == pytest.approx(0, abs=2e-5)


def test_both_windings_hold_67_5_newtons_one_47_8():
    f = steppermotor_figures(PAGE)
    assert f"{f.hold_n:.1f} {f.slow_n:.1f}" == "67.5 47.8"
    assert f"{steppermotor_figures(e.Setup(drive='micro')).slow_n:.1f}" == "47.7"
    assert f"{100 * e.strength(e.Setup(drive='micro'), 0.0):.0f}" == "71"
    # Step by step, each come to rest, the head climbs against just under one winding's pull, and not against more.
    for drive in ("full", "half"):
        slow = steppermotor_figures(e.Setup(drive=drive)).slow_n
        assert ends(e.Setup(drive=drive, pull_n=slow - 0.1), 1) > 0
        assert ends(e.Setup(drive=drive, pull_n=slow + 0.1), 1) < -1
    # In sixteenths the head swings at the edge of a shallow hollow: slowly it still climbs against 46 N.
    assert ends(e.Setup(drive="micro", rate=50, pull_n=46), 1) > 0


def test_the_currents_make_the_pull():
    """The two windings' sines added, a quarter period apart, are the one sine the head feels."""
    for drive, parts in e.PARTS.items():
        s = e.Setup(drive=drive)
        for k in range(4 * parts):
            n = k / parts
            a, b = e.currents(s, n)
            assert max(abs(a), abs(b)) <= 1 + 1e-12
            one = e.HOLD_NM / math.sqrt(2) / e.RADIUS_M
            turned = math.pi / 2 * 0.3 + math.pi / 4
            assert e.push_n(s, n, 0.3) == pytest.approx(one * (b * math.cos(turned) - a * math.sin(turned)), abs=1e-9)


def test_the_standing_head_swings_at_176_a_second_slower_when_wide():
    assert f"{steppermotor_figures(PAGE).beat_hz:.0f}" == "176"
    assert f"{steppermotor_figures(e.Setup(mass_kg=0.1)).beat_hz:.0f}" == "240"
    assert f"{steppermotor_figures(e.Setup(mass_kg=1.0)).beat_hz:.0f}" == "109"

    def beat(start: float) -> float:
        state, crossed, ticks = e.State(q=start), [], 0
        while len(crossed) < 2:
            before, state, ticks = state.q, e.advance(PAGE, state, 1), ticks + 1
            if before > 0 >= state.q or before < 0 <= state.q:
                crossed.append(ticks - state.q / (state.q - before))
        return 1 / (2 * (crossed[1] - crossed[0]) * e.TICK_S)

    assert beat(0.01) == pytest.approx(176.1, rel=0.003)
    assert 130 < beat(1.6) < 150


def test_near_the_beat_whole_steps_stumble_and_finer_ones_do_not():
    assert lost(e.Setup(rate=130)) == 4
    for rate in (140, 150, 160):
        assert lost(e.Setup(rate=rate)) > 100
        assert lost(e.Setup(rate=rate)) % 4 == 0
        for drive in ("half", "micro"):
            assert lost(e.Setup(drive=drive, rate=rate)) == 0
    for rate in (50, 100, 120, 250, 500):
        assert lost(e.Setup(rate=rate)) == 0
    # A little further on a single jump is left: "mainly" between 130 and 160.
    assert lost(e.Setup(rate=190)) == 4
    # A ramp does not help: the rate stays there.
    assert lost(e.Setup(rate=140, ramp=True)) > 100


def test_where_it_ends_there_hangs_on_a_billionth_of_a_step():
    s = e.Setup(rate=140)
    assert round(ends(s, start=e.State(q=1e-9))) != round(ends(s))
    # Not so at 130 and at 1250, whose figures the page states.
    for rate, end in ((130, 196), (1250, 16)):
        for nudge in (0.0, 1e-9, 1e-6, 1e-4):
            assert ends(e.Setup(rate=rate), start=e.State(q=nudge)) == pytest.approx(end, abs=2e-5)


def test_from_a_standstill_it_follows_up_to_1200_a_second_with_a_ramp_1500():
    assert lost(e.Setup(rate=1000)) == lost(e.Setup(rate=1200)) == 0
    assert lost(e.Setup(rate=1250)) == 184
    # With whole steps, as the page says; finer ones pull less, and stumble a little sooner.
    assert PAGE.drive == "full"
    for drive, follows, stumbles in (("half", 1150, 1200), ("micro", 1100, 1150)):
        assert lost(e.Setup(drive=drive, rate=follows)) == 0
        assert lost(e.Setup(drive=drive, rate=stumbles)) > 180
    assert lost(e.Setup(rate=1500)) == 192
    assert lost(e.Setup(rate=1500, ramp=True)) == 0
    # The ramp of 2 m/s² tops a single turn at 1414 steps a second.
    assert f"{math.sqrt(e.RAMP * e.STEPS):.0f}" == "1414" and pytest.approx(2000) == e.RAMP * e.STEP_MM
    s, state, top = e.Setup(rate=1500, ramp=True), e.order(REST, 200), 0.0
    while state.done != state.count:
        state = e.advance(s, state, 1)
        top = max(top, state.speed)
    assert top == pytest.approx(1414, rel=0.01)


def test_a_heavier_head_stumbles_sooner():
    assert lost(e.Setup(rate=750, mass_kg=1.0)) == 0
    assert lost(e.Setup(rate=800, mass_kg=1.0)) == 184


def test_a_pull_draws_the_head_back_by_the_sine_and_tears_it_off_when_it_stumbles():
    half = e.Setup(pull_n=e.HOLD_NM / e.RADIUS_M / 2)
    assert f"{half.pull_n:.1f}" == "33.8"
    assert e.lag(half) == pytest.approx(1 / 3)
    assert f"{steppermotor_figures(half).lag_mm:.2f}" == "0.07"
    assert ends(e.Setup(rate=1000, pull_n=10)) == pytest.approx(200 - e.lag(e.Setup(pull_n=10)), abs=2e-5)
    assert ends(e.Setup(rate=1100, pull_n=10)) == e.RAIL_LOW
    # More than one winding holds: nothing to rest in.
    torn = e.Setup(drive="micro", pull_n=50)
    assert steppermotor_figures(torn).lag_mm is None
    assert not e.settled(torn, REST)
    assert ends(torn, 0) == e.RAIL_LOW


def test_the_trick_s_two_runs_part_within_a_hundredth_of_a_second():
    good, bad = (steppermotor_trace(e.Setup(rate=rate), 200, 0.05, 100) for rate in (1000, 1300))
    assert good[-1][0] == bad[-1][0] == pytest.approx(0.05)
    assert all(abs(done - q) < 2 for _, done, q in good)
    assert good[-1][1] == pytest.approx(50) and bad[-1][1] == pytest.approx(65)
    assert bad[-1][2] < 7
    assert next(t for t, done, q in bad if done - q > 4) < 0.01


def test_what_is_left_out_is_small_where_the_page_runs():
    f = steppermotor_figures(PAGE)
    assert f"{f.rise_ms:.1f}" == "0.2" and f"{1000 / e.MOST_RATE:.2f}" == "0.67"
    kg = e.moving_kg(PAGE)
    critical = 2 * math.sqrt(kg * f.hold_n * math.pi / 2 / (e.STEP_MM / 1000))
    assert e.BRAKE_NMS / e.RADIUS_M**2 / critical == pytest.approx(0.05, abs=0.002)


def test_the_run_keeps_its_energy_without_the_braking(monkeypatch):
    monkeypatch.setattr(e, "BRAKE_NMS", 0.0)
    state = e.advance(PAGE, e.State(q=1.0), 20_000)
    step = e.STEP_MM / 1000
    well = e.HOLD_NM / e.RADIUS_M * step * 2 / math.pi
    energy = e.moving_kg(PAGE) * (state.v * step) ** 2 / 2 - well * math.cos(math.pi / 2 * state.q)
    assert energy == pytest.approx(0.0, abs=1e-4 * well)


def test_an_order_stays_within_the_count_and_goes_on_from_where_it_was():
    assert e.order(REST, 1000).count == e.MOST_COUNT and e.order(REST, -1).count == 0
    assert e.field(PAGE, e.order(REST, 1)) == 1.0
    assert e.field(e.Setup(drive="half"), e.order(REST, 1)) == 0.5
    back = e.order(e.State(q=5, count=5, done=5), -5)
    assert e.field(PAGE, back) == 4.0 and e.field(e.Setup(drive="micro"), back) == 5 - 1 / 16
    assert e.missing(PAGE, e.State(q=16.0, count=200, done=200.0)) == 184


def test_it_refuses_what_is_out_of_bounds():
    for change in ({"drive": "quarter"}, {"rate": 49.0}, {"rate": math.nan}, {"rate": 1501.0}, {"mass_kg": 0.09}):
        with pytest.raises(ValueError):
            replace(PAGE, **change)
    for change in ({"mass_kg": 1.1}, {"pull_n": -1.0}, {"pull_n": 61.0}):
        with pytest.raises(ValueError):
            replace(PAGE, **change)
    for ticks in (-1, 1.5, True, e.MOST_TICKS + 1):
        with pytest.raises(ValueError):
            e.advance(PAGE, REST, ticks)
    with pytest.raises(ValueError):
        e.order(REST, 0.5)
    for seconds, points in ((0.0, 10), (21.0, 10), (1.0, 0), (1.0, 1001)):
        with pytest.raises(ValueError):
            e.trace(PAGE, 200, seconds, points)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("steppermotor")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['beat'].expected:.1f}" == "176.1"
    assert f"{found['one_winding'].expected:.1f}" == "47.8"
    assert f"{found['third'].expected:.4f}" == "0.0667"
    assert [found[k].expected for k in ("turn", "sixteenth", "four")] == [360, 12.5, 4]
