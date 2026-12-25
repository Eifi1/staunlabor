"""Braking until the tank is empty (the page ``moonlanding``): the flight's closed forms against a time loop, the law
that only the time costs, the plan's flights and every figure the page's prose states."""

from __future__ import annotations

import math
import random
from itertools import pairwise

import pytest

from staunlabor.domain.checks.moonlanding import CASES
from staunlabor.domain.experiments import powered_descent as e

PAGE = e.Lander()

#: Apollo 11, in the units of its reports: the time below 500 ft and the mass on landing (TN D-6846; SP-238, table B-I),
#: the fuel and the oxidizer left in the tanks (table 9-XIII), the time of 104 s planned for the automatic landing.
APOLLO_S, AUTOMATIC_S = 148, 104
#: How long the propellant would have lasted at touchdown, s (TN D-6846), and the way forward planned at 500 ft, ft/s (its
#: table I).
APOLLO_LEFT_S = (40, 50)
FORWARD_FT_S = 55
LB_KG, FT_M = 0.45359237, 0.3048
LANDED_KG = 16153.2 * LB_KG
LEFT_KG = (216 + 458) * LB_KG


def _stepped(lander: e.Lander, ignition_m: float, dt: float = 1e-4) -> tuple[float, float, float]:
    """The planned flight by the midpoint rule: speed at the ground, time, propellant left."""
    h, v, fuel, t, mode = lander.height_m, lander.speed_m_s, lander.fuel_kg, 0.0, "off"
    while h > 0:
        if mode == "off" and h <= ignition_m:
            mode = "full"
        if mode == "full" and v <= e.END_M_S:
            # What a step overshoots by would last the whole sinking.
            mode, v = "hold", e.END_M_S
        mass = e.DRY_KG + fuel
        thrust = {"off": 0.0, "full": lander.thrust_kn * 1000, "hold": mass * e.MOON_G}[mode] if fuel > 0 else 0.0
        half = mass - thrust / e.EXHAUST_M_S * dt / 2
        push = e.MOON_G if mode == "hold" and fuel > 0 else thrust / half
        a = e.MOON_G - push
        h, v, t = h - (v + a * dt / 2) * dt, v + a * dt, t + dt
        fuel = max(0.0, fuel - thrust / e.EXHAUST_M_S * dt)
    return v, t, fuel


@pytest.mark.parametrize(
    ("lander", "ignition"),
    [
        (PAGE, 0.0),
        (PAGE, 30.0),
        (PAGE, 60.0),
        (PAGE, 100.0),
        (PAGE, 150.0),
        (e.Lander(500.0, 20.0, 20.0, 1000.0), 420.0),
    ],
)
def test_the_legs_are_the_motion_stepped_through(lander: e.Lander, ignition: float) -> None:
    speed, seconds, fuel = _stepped(lander, ignition)
    flown = e.planned(lander, ignition)
    assert flown.touch_m_s == pytest.approx(speed, abs=5e-3)
    # A step may overshoot a leg's end by its length, and at 1 m/s a millimetre is a millisecond.
    assert flown.flight_s == pytest.approx(seconds, abs=2e-2)
    assert lander.fuel_kg - flown.used_kg == pytest.approx(fuel, abs=5e-2)


def test_the_legs_join_and_end_on_the_ground() -> None:
    for ignition in (0.0, 20.0, 60.0, 120.0, 150.0):
        legs = e.fly(PAGE, ignition)
        assert legs[0].start == e.begin(PAGE)
        for leg, following in pairwise(legs):
            assert leg.start.t_s + leg.lasts_s == pytest.approx(following.start.t_s)
            before = e.moment(PAGE, legs, following.start.t_s - 1e-9)[1]
            assert before.height_m == pytest.approx(following.start.height_m, abs=1e-6)
            assert before.speed_m_s == pytest.approx(following.start.speed_m_s, abs=1e-6)
        engine, end = e.moment(PAGE, legs, math.inf)
        assert engine == legs[-1].engine
        assert end.height_m == pytest.approx(0, abs=1e-9)
    assert [leg.engine for leg in e.fly(PAGE, 100.0)] == ["off", "full", "hold"]
    assert [leg.engine for leg in e.fly(PAGE, 150.0)] == ["full", "hold", "off"]
    assert e.moment(PAGE, e.fly(PAGE, 100.0), -1.0)[1] == e.begin(PAGE)


def test_only_the_time_costs_whatever_the_flight() -> None:
    """The engine's work is ``v₀ − v + g·t`` for the plan and for any flight by hand."""
    dice = random.Random(396)
    for ignition in (0.0, 30.0, 43.4, 100.0, 150.0):
        flown = e.planned(PAGE, ignition)
        assert flown.paid_m_s == pytest.approx(PAGE.speed_m_s - flown.touch_m_s + e.MOON_G * flown.flight_s, abs=1e-9)
    for _ in range(20):
        state, on = e.begin(PAGE), False
        while state.height_m > 0:
            on = on if dice.random() < 0.97 else not on
            state = e.step(PAGE, state, on, 0.05)
        flown = e.landing(PAGE, state)
        assert flown.paid_m_s == pytest.approx(PAGE.speed_m_s - flown.touch_m_s + e.MOON_G * flown.flight_s, abs=1e-7)


def test_nobody_lands_as_gently_on_less_by_switching_at_random() -> None:
    """Meditch: free fall, then full thrust until touchdown is the least. Two thousand flights by hand, none cheaper."""
    dice = random.Random(11)
    least = e.planned(PAGE, e.latest_m(PAGE) or 0.0)
    gentle = 0
    for _ in range(2000):
        # A pilot who lights at a height of his own and then holds a speed of his own by switching.
        light, keep, state = dice.uniform(20, 140), dice.uniform(0.9, 4), e.begin(PAGE)
        while state.height_m > 0:
            state = e.step(PAGE, state, state.height_m < light and state.speed_m_s > keep, 0.1)
        flown = e.landing(PAGE, state)
        if flown.touch_m_s <= e.END_M_S + 0.05:
            gentle += 1
            assert flown.used_kg >= least.used_kg - 0.2
    assert gentle > 50


def test_by_hand_is_the_plan_when_the_hand_does_the_same() -> None:
    legs = e.fly(PAGE, 40.0)
    state = e.begin(PAGE)
    fall = legs[0].lasts_s
    for _ in range(100):
        state = e.step(PAGE, state, False, fall / 100)
    assert state.height_m == pytest.approx(40)
    while state.height_m > 0:
        state = e.step(PAGE, state, True, 0.0167)
    assert state.speed_m_s == pytest.approx(e.planned(PAGE, 40.0).touch_m_s)
    assert e.step(PAGE, state, True, 0.05) is state


def test_by_hand_it_can_rise_and_the_tank_ends_within_a_step() -> None:
    state = e.State(0.0, 50.0, 1.0, 1.0)
    after = e.step(PAGE, state, True, 0.1)
    burning = 1.0 * e.EXHAUST_M_S / 43_600
    assert after.fuel_kg == 0
    assert after.t_s == pytest.approx(0.1)
    assert after.speed_m_s == pytest.approx(1 + e.MOON_G * 0.1 - e.EXHAUST_M_S * math.log(7021 / 7020))
    assert burning < 0.1
    rising = e.step(PAGE, e.State(0.0, 50.0, -3.0, 100.0), False, 0.1)
    assert rising.height_m > 50


def test_the_last_moment() -> None:
    at = e.latest_m(PAGE)
    assert at is not None
    assert round(at, 1) == 43.4
    # Rounded up to the slider's tenth the flight is the same to a tenth of a kilogram.
    best = e.planned(PAGE, math.ceil(at * 10) / 10)
    assert best.touch_m_s == pytest.approx(1)
    assert round(best.used_kg) == 62
    assert round(best.flight_s, 1) == 13.1
    assert round(best.paid_m_s) == 25
    speed = math.sqrt(5**2 + 2 * e.MOON_G * (150 - at))
    assert round(speed, 1) == 19.3
    assert e.braking_m(PAGE, speed) == pytest.approx(at)
    # The engine burns for 4.3 s, after 8.8 s of falling.
    fall, burn, *_ = e.fly(PAGE, at)
    assert (round(fall.lasts_s, 1), round(burn.lasts_s, 1)) == (8.8, 4.3)
    # A touch lower and it is down faster than 1 m/s; from some 43 m down the legs no longer hold.
    assert e.planned(PAGE, at - 0.5).touch_m_s > 1.5
    assert [e.planned(PAGE, h).soft for h in (42.0, 43.0)] == [False, True]


def test_a_second_late_is_a_crash_at_15_m_s() -> None:
    at = e.latest_m(PAGE) or 0.0
    half, whole = (e.planned(PAGE, e.later_m(PAGE, at, late)) for late in (0.5, 1.0))
    assert round(e.later_m(PAGE, at, 1.0)) == 23
    assert round(whole.touch_m_s) == 15
    assert round(whole.touch_m_s * 3.6) == 56
    assert round(half.touch_m_s) == 11
    assert e.later_m(PAGE, 5.0, 3.0) == 0
    assert round(e.planned(PAGE, 0.0).touch_m_s, 1) == 22.6


def test_early_costs_and_the_tank_ends() -> None:
    page = e.planned(PAGE, e.START_IGNITION_M)
    assert (page.soft, round(page.used_kg), round(page.flight_s)) == (True, 350, 86)
    assert page.used_kg / e.planned(PAGE, 43.4).used_kg == pytest.approx(5.6, abs=0.05)
    # From some 112 m up on 400 kg no longer last; lit at once they end 49 m up, and it strikes at 12.6 m/s.
    assert [e.planned(PAGE, h).soft for h in (110.0, 112.0, 113.0)] == [True, True, False]
    legs = e.fly(PAGE, 150.0)
    assert round(legs[-1].start.height_m) == 49
    assert round(e.planned(PAGE, 150.0).touch_m_s, 1) == 12.6
    assert round(legs[-1].start.height_m, 1) == 48.6
    assert round(e.EXHAUST_M_S * math.log(7420 / 7020), 1) == 165.8
    # A second in the air costs 1.6 m/s, about 4 kg.
    assert round(e.MOON_G, 1) == 1.6
    assert round(e.hover_kg_s(PAGE), 1) == 4.0


def test_a_weaker_engine_brakes_earlier_and_burns_more() -> None:
    weak = e.Lander(thrust_kn=20.0)
    at = e.latest_m(weak) or 0.0
    assert round(at) == 95
    assert round(e.planned(weak, at).used_kg) == 82
    # The strongest the page has against the weakest, all else the page's.
    used = [e.planned(k, e.latest_m(k) or 0.0).used_kg for k in (e.Lander(thrust_kn=kn) for kn in (15, 20, 30, 45))]
    assert used == sorted(used, reverse=True)


def test_where_nothing_helps() -> None:
    assert e.latest_m(e.Lander(10.0, 20.0)) is None
    # Too little in the tank for the brake: 50 kg against 20 m/s from 500 m.
    poor = e.Lander(500.0, 20.0, 43.6, 50.0)
    assert e.latest_m(poor) is None
    assert e.braking_m(poor, 40.0) is None
    assert not e.planned(poor, 500.0).soft


def test_the_legs_may_still_hold_where_no_brake_gets_down_to_1_m_s() -> None:
    """The page calls a start hopeless only if no ignition lands softly: every tenth of a metre is tried."""
    low, dry = e.Lander(10.0, 9.5), e.Lander(35.0, 17.0, 43.6, 50.0)
    assert e.latest_m(low) is e.latest_m(dry) is None
    # Too low: only lighting at once helps. Too little in the tank: lit at once it is a crash, a little later it is not.
    assert e.gentlest_m(low) == 10 and round(e.planned(low, 10.0).touch_m_s, 2) == 2.25
    assert not e.planned(dry, 35.0).soft and e.planned(dry, e.gentlest_m(dry)).soft
    for lander in (low, dry, e.Lander(10.0, 20.0), e.Lander(500.0, 20.0, 43.6, 50.0), e.Lander(40.0, 14.0, 15.0, 90.0)):
        at = e.gentlest_m(lander)
        best = e.planned(lander, at).touch_m_s
        tried = [e.planned(lander, k / 10).touch_m_s for k in range(1, int(10 * lander.height_m) + 1)]
        assert min(tried) >= best - 1e-6
    assert not e.planned(e.Lander(10.0, 20.0), 10.0).soft
    assert e.gentlest_m(PAGE) == e.latest_m(PAGE)


def test_apollo_11_beside_the_model() -> None:
    assert round(LANDED_KG) == 7327
    assert round((LANDED_KG - LEFT_KG) / 10) * 10 == e.DRY_KG
    assert round(10 * FT_M, 3) == e.LEGS_M_S
    # The start is Apollo's low gate rounded, 500 ft at 16 ft/s, the thrust the engine's 9800 lb, the end 3 ft/s.
    assert round(500 * FT_M) == 152
    assert round(16 * FT_M, 1) == 4.9
    assert round(9800 * LB_KG * e.G0 / 1000, 1) == PAGE.thrust_kn
    assert round(3 * FT_M, 1) == 0.9
    # The 148 s below 500 ft alone: 240 m/s, for a lander of 7.3 t on landing some 610 kg, ten times the page's least.
    paid = e.MOON_G * APOLLO_S
    assert paid == pytest.approx(240.5)
    burnt = LANDED_KG * (math.exp(paid / e.EXHAUST_M_S) - 1)
    assert round(burnt, -1) == 610
    assert burnt / e.planned(PAGE, 43.4).used_kg == pytest.approx(10, abs=0.2)
    assert APOLLO_S > AUTOMATIC_S
    # The report's 40 to 50 s of hovering fit into what was left in the tanks, which not all could be used.
    assert APOLLO_LEFT_S[1] * LANDED_KG * e.MOON_G / e.EXHAUST_M_S < LEFT_KG
    assert round(FORWARD_FT_S * FT_M) == 17
    # The page's full lander weighs 12 kN on the Moon.
    assert round((e.DRY_KG + PAGE.fuel_kg) * e.MOON_G / 1000) == 12
    assert round(e.EXHAUST_M_S, -1) == 2990


def test_what_the_page_leaves_out_is_small() -> None:
    moon_m = 1_737_400
    assert 1 - (moon_m / (moon_m + 500)) ** 2 < 0.0006


def test_by_hand_the_last_moment_is_a_touch_higher() -> None:
    by_hand = {case.key: case.expected() for case in CASES}
    assert round(by_hand["latest"], 1) == 43.5
    assert (round(by_hand["seconds"]), round(by_hand["margin"]), round(by_hand["rocket"])) == (26, 137, 392)
    # Kept in the hand's reckoning, the mass really drops by just under a hundredth.
    assert 0.008 < e.planned(PAGE, 43.4).used_kg / 7420 < 0.01


def test_the_checks_hold() -> None:
    for case in CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"height_m": 9.0}, "10 to 500 m up"),
        ({"speed_m_s": 0.5}, "1 to 20 m/s"),
        ({"thrust_kn": 14.0}, "15 to 45 kN"),
        ({"fuel_kg": math.nan}, "50 to 1000 kg"),
    ],
)
def test_the_lander_refuses(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        e.Lander(**change)


def test_the_functions_refuse() -> None:
    with pytest.raises(ValueError, match="between the ground"):
        e.fly(PAGE, -1.0)
    with pytest.raises(ValueError, match=r"up to 0\.1 s"):
        e.step(PAGE, e.begin(PAGE), True, 0.2)
    with pytest.raises(ValueError, match="brakes from 1 m/s"):
        e.braking_m(PAGE, 0.5)
    with pytest.raises(ValueError, match="below the start"):
        e.later_m(PAGE, 151.0, 1.0)


def test_the_page_s_figures_are_the_last_moment_a_second_later_and_a_second_in_the_air() -> None:
    f = e.figures(PAGE)
    assert f.latest_m == f.gentlest_m == e.latest_m(PAGE) and f.latest_m is not None
    assert (round(f.latest_m, 1), round(f.second_late_m or 0.0), round(f.second_kg, 1)) == (43.4, 23, 4.0)
    low = e.figures(e.Lander(10.0, 9.5))
    assert (low.latest_m, low.second_late_m, low.gentlest_m) == (None, None, 10.0)
