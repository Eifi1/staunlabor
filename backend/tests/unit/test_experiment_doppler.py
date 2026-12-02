"""Doppler and the sonic boom: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import doppler as d

pytestmark = pytest.mark.unit

C = d.SOUND_M_S
EXHIBIT = d.Pass()
SEVEN_TENTHS = d.Pass(speed_m_s=0.7 * C)
SONIC = d.Pass(speed_m_s=C)
FAST = d.Pass(speed_m_s=1.5 * C)
PASSES = [
    EXHIBIT,
    SEVEN_TENTHS,
    d.Pass(speed_m_s=0.7 * C, distance_m=0.0),
    d.Pass(speed_m_s=0.99 * C, distance_m=5.0, tone_hz=1000.0),
    SONIC,
    FAST,
    d.Pass(speed_m_s=1.5 * C, distance_m=0.0),
    d.Pass(speed_m_s=0.0),
    d.Pass(speed_m_s=2 * C, distance_m=120.0, tone_hz=100.0),
]
TIMES = [-12.0, -3.0, -1.0, -0.4, -0.05, 0.0, 0.01, 0.0435, 0.05, 0.0583, 0.2, 1.0, 4.0, 15.0]


def _by_arrival(p: d.Pass, t: float) -> list[float]:
    """Every emission time whose sound arrives at ``t``, found without the
    engine's quadratic: the arrival time ``τ + r(τ)/c`` scanned over the hour
    before ``t`` (finely over its last second, where the two roots after a cone
    lie close together) and a little after it, each crossing bisected."""
    coarse = [t - 3600 + 0.5 * k for k in range(7199)]
    fine = [t - 1 + 1e-4 * k for k in range(20001)]
    grid = coarse + fine
    found = []
    for lo, hi in itertools.pairwise(grid):
        a, b = d.arrival_s(p, lo) - t, d.arrival_s(p, hi) - t
        if a == 0:
            found.append(lo)
        elif a * b < 0:
            for _ in range(200):
                mid = (lo + hi) / 2
                if (d.arrival_s(p, mid) - t) * a > 0:
                    lo = mid
                else:
                    hi = mid
            found.append((lo + hi) / 2)
    return found


@pytest.mark.parametrize("p", PASSES)
def test_what_is_heard_left_the_horn_when_its_sound_arrives_now(p: d.Pass):
    for t in TIMES:
        sent = d.emitted_s(p, t)
        for tau in sent:
            assert tau <= t
            assert d.arrival_s(p, tau) == pytest.approx(t, abs=1e-12 * max(1.0, abs(t)))
        # The squared equation's other root is never an answer: the scan finds just these.
        assert list(sent) == pytest.approx(_by_arrival(p, t), abs=1e-9)


@pytest.mark.parametrize("p", PASSES)
def test_the_pitch_is_the_spacing_of_the_crests_as_they_arrive(p: d.Pass):
    """Two crests 1/f apart arrive dt apart: the pitch heard is 1/dt, the time
    of arrival differentiated, and that is the angle's f·c/|c − v·cos θ|."""
    for t in TIMES:
        for bit in d.heard(p, t):
            tau = bit.emitted_s
            h = 1e-6 * (1 + abs(tau))
            spacing = (d.arrival_s(p, tau + h) - d.arrival_s(p, tau - h)) / (2 * h)
            assert bit.hz == pytest.approx(p.tone_hz / abs(spacing), rel=1e-5)
            cos_theta = -p.speed_m_s * tau / bit.distance_m
            assert bit.hz == pytest.approx(d.pitch_hz(p, cos_theta), rel=1e-12)
            assert bit.reversed == (spacing < 0)
            assert bit.level == min(1.0, d.NEAR_M / bit.distance_m)


def test_the_exhibits_car_sounds_478_8_hz_coming_and_407_0_hz_going_281_cents_apart():
    f = d.figures(EXHIBIT)
    assert EXHIBIT.speed_m_s * d.KMH_PER_M_S == pytest.approx(100)
    assert round(f.mach, 3) == 0.081
    assert round(f.approach_hz, 1) == 478.8 and not f.approach_reversed
    assert round(f.recede_hz, 1) == 407.0
    assert round(f.ratio, 3) == 1.176
    assert round(f.cents) == 281
    # Heard as the car passes the listener: 442.9 Hz, the horn's own 440 Hz
    # 0.058 s later, when the car is 1.6 m on.
    assert round(f.passing_hz, 1) == 442.9
    assert round(f.own_pitch_s, 3) == 0.058 and round(f.own_pitch_m, 1) == 1.6
    assert f.cone_deg is None and f.boom_s is None and f.boom_m is None


def test_the_figures_are_what_the_listener_hears():
    f = d.figures(EXHIBIT)
    (passing,) = d.heard(EXHIBIT, 0.0)
    assert passing.hz == pytest.approx(f.passing_hz, rel=1e-12)
    (own,) = d.heard(EXHIBIT, f.own_pitch_s)
    assert own.hz == pytest.approx(EXHIBIT.tone_hz, rel=1e-12)
    assert d.position_m(EXHIBIT, f.own_pitch_s) == pytest.approx(f.own_pitch_m)
    # Long before and long after, the pitch tends to the two far ones.
    (early,) = d.heard(EXHIBIT, -3600.0)
    (late,) = d.heard(EXHIBIT, 3600.0)
    assert early.hz == pytest.approx(f.approach_hz, rel=1e-6)
    assert late.hz == pytest.approx(f.recede_hz, rel=1e-6)


def test_at_seven_tenths_of_sound_the_note_ahead_is_3_33_times_and_behind_0_59_times_the_horns():
    f = d.figures(SEVEN_TENTHS)
    assert round(f.approach_hz / 440, 2) == 3.33
    assert round(f.recede_hz / 440, 2) == 0.59
    # As the car passes, still nearly twice the horn's: 1.96 times.
    assert round(f.passing_hz / 440, 2) == 1.96


def test_on_the_road_the_pitch_stays_high_until_the_car_is_there_and_then_jumps_low():
    p = d.Pass(speed_m_s=0.7 * C, distance_m=0.0)
    before = [d.heard(p, t)[0].hz for t in (-0.6, -0.3, -0.01, -1e-6)]
    after = [d.heard(p, t)[0].hz for t in (1e-6, 0.01, 0.3, 0.6)]
    assert before == pytest.approx([440 / 0.3] * 4, rel=1e-12)
    assert after == pytest.approx([440 / 1.7] * 4, rel=1e-12)
    # The instant the car is at the listener has no pitch.
    assert d.heard(p, 0.0) == ()


@pytest.mark.parametrize("p", [EXHIBIT, SEVEN_TENTHS, d.Pass(speed_m_s=0.99 * C, distance_m=5.0)])
def test_below_the_speed_of_sound_the_pitch_falls_all_the_way(p: d.Pass):
    start, end = d.window_s(p)
    pitches = [d.heard(p, start + (end - start) * k / 2000)[0].hz for k in range(2001)]
    assert all(b < a for a, b in itertools.pairwise(pitches))
    assert pitches[0] > p.tone_hz > pitches[-1]


def _drop_s(distance_m: float) -> float:
    """How long the exhibit's car takes, heard from ``distance_m``, to fall from
    three quarters of its drop to a quarter: bisection on the falling pitch."""
    p = d.Pass(distance_m=distance_m)
    f = d.figures(p)

    def when(share: float) -> float:
        target = f.recede_hz + share * (f.approach_hz - f.recede_hz)
        lo, hi = -3600.0, 3600.0
        for _ in range(200):
            mid = (lo + hi) / 2
            if d.heard(p, mid)[0].hz > target:
                lo = mid
            else:
                hi = mid
        return (lo + hi) / 2

    return when(0.25) - when(0.75)


def test_the_drop_is_quick_close_to_the_road_and_slow_far_from_it_in_step_with_the_distance():
    near, middle, far = _drop_s(5.0), _drop_s(20.0), _drop_s(80.0)
    assert middle / near == pytest.approx(4, rel=1e-9)
    assert far / near == pytest.approx(16, rel=1e-9)
    assert round(near, 2) == 0.21 and round(far, 1) == 3.3


def test_at_the_speed_of_sound_nothing_comes_before_the_car_and_the_cone_stands_across_the_road():
    f = d.figures(SONIC)
    assert f.approach_hz is None and f.ratio is None and f.passing_hz is None
    assert f.cone_deg == 90 and f.boom_s == 0 and f.boom_m == 0
    assert f.recede_hz == 220
    assert d.heard(SONIC, 0.0) == () and d.heard(SONIC, -1.0) == ()
    assert len(d.heard(SONIC, 0.01)) == 1


def test_half_again_as_fast_as_sound_the_cone_is_41_8_degrees_and_reaches_the_listener_after_43_ms():
    f = d.figures(FAST)
    assert f.mach == 1.5
    assert round(f.cone_deg, 1) == 41.8
    assert round(f.boom_s * 1000) == 43 and round(f.boom_m, 1) == 22.4
    assert f.approach_reversed and f.approach_hz == pytest.approx(880)
    assert f.recede_hz == pytest.approx(176)
    assert f.ratio is None and f.cents is None and f.passing_hz is None
    # Nothing is heard before the cone; at it, the listener lies on its edge.
    assert d.heard(FAST, f.boom_s * (1 - 1e-9)) == ()
    assert math.degrees(math.atan2(FAST.distance_m, d.position_m(FAST, f.boom_s))) == pytest.approx(f.cone_deg)


def test_after_the_boom_two_notes_arrive_the_one_sent_coming_heard_backwards():
    f = d.figures(FAST)
    for t in (f.boom_s * 1.001, 0.1, 1.0, 100.0):
        coming, going = d.heard(FAST, t)
        assert coming.emitted_s < 0 and coming.reversed
        assert going.emitted_s < t and not going.reversed
    # Just after the cone both are far above the horn, sent from about the
    # point where cos θ = c/v; long after, they tend to the far pitches.
    first = d.heard(FAST, f.boom_s * 1.0001)
    assert all(bit.hz > 10 * 440 for bit in first)
    coming, going = d.heard(FAST, 3600.0)
    assert coming.hz == pytest.approx(f.approach_hz, rel=1e-6)
    assert going.hz == pytest.approx(f.recede_hz, rel=1e-6)


@pytest.mark.parametrize("t", [0.05, 0.1, 0.25])
def test_faster_than_sound_every_front_touches_the_cone_and_slower_every_front_holds_the_car(t: float):
    car = d.position_m(FAST, t)
    drawn = d.fronts(FAST, t, 400.0)
    assert len(drawn) > 20
    for centre, radius in drawn[1:]:
        assert math.degrees(math.asin(radius / (car - centre))) == pytest.approx(d.figures(FAST).cone_deg, abs=1e-9)
    slow = d.Pass(speed_m_s=0.7 * C)
    car = d.position_m(slow, t)
    for centre, radius in d.fronts(slow, t, 400.0):
        assert abs(car - centre) <= radius


def test_the_fronts_come_every_40_ms_the_newest_first_out_to_their_reach():
    drawn = d.fronts(EXHIBIT, 1.0, 100.0)
    radii = [r for _, r in drawn]
    assert radii == sorted(radii)
    assert all(0 <= r <= 100 for r in radii)
    assert [round(b - a, 9) for a, b in itertools.pairwise(radii)] == [round(C * 0.04, 9)] * (len(radii) - 1)
    assert len(drawn) == 8
    # A front's centre is where the car was when it left.
    for centre, radius in drawn:
        assert centre == pytest.approx(d.position_m(EXHIBIT, 1.0 - radius / C))
    with pytest.raises(ValueError):
        d.fronts(EXHIBIT, 1.0, 100.0, every_s=0)
    with pytest.raises(ValueError):
        d.fronts(EXHIBIT, 1.0, -1.0)


def test_a_pass_lasts_while_the_car_is_on_the_road_and_its_last_sound_arrives():
    start, end = d.window_s(EXHIBIT)
    assert d.position_m(EXHIBIT, start) == pytest.approx(-d.ROAD_M)
    assert d.position_m(EXHIBIT, -start) == pytest.approx(d.ROAD_M)
    assert end == pytest.approx(-start + math.hypot(d.ROAD_M, 20) / C)
    assert d.window_s(d.Pass(speed_m_s=0.0))[0] == -d.LONGEST_HALF_S
    assert d.window_s(d.Pass(speed_m_s=1.0))[0] == -d.LONGEST_HALF_S


def test_a_standing_car_sounds_the_horns_own_note():
    still = d.Pass(speed_m_s=0.0)
    for t in TIMES:
        (bit,) = d.heard(still, t)
        assert bit.hz == 440 and not bit.reversed
    f = d.figures(still)
    assert f.approach_hz == f.recede_hz == f.passing_hz == 440 and f.ratio == 1 and f.cents == 0


def test_the_loudness_fades_as_one_over_the_distance_beyond_ten_metres():
    (near,) = d.heard(d.Pass(distance_m=5.0), 0.0)
    assert near.level == 1
    (far,) = d.heard(d.Pass(speed_m_s=0.0, distance_m=40.0), 0.0)
    assert far.level == 0.25


def test_the_engine_refuses_what_no_pass_is():
    for bad in (
        {"speed_m_s": -1.0},
        {"speed_m_s": 2 * C + 1},
        {"tone_hz": 10.0},
        {"tone_hz": 6000.0},
        {"distance_m": -1.0},
        {"distance_m": 501.0},
        {"sound_m_s": 50.0},
    ):
        with pytest.raises(ValueError):
            d.Pass(**bad)
    with pytest.raises(ValueError):
        d.pitch_hz(FAST, 1.2)
    with pytest.raises(ValueError):
        d.pitch_hz(SONIC, 1.0)
    assert d.pitch_hz(EXHIBIT, 0.0) == 440


def test_the_six_check_cases_hold():
    found = checks.results("doppler")
    assert [r.key for r in found] == ["approach", "recede", "ratio", "perpendicular", "cone", "boom"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in found}
    assert round(by_key["approach"].expected, 1) == 1466.7
    assert round(by_key["recede"].expected, 1) == 258.8
    # The cases' settings as their words give them: 240.1 m/s and 514.5 m/s,
    # half a second either side of the car, the cone read at 0.25 s.
    assert by_key["approach"].setting == {"speed_m_s": 240.1, "tone_hz": 440.0, "distance_m": 0.0, "at_s": -0.5}
    assert by_key["recede"].setting["at_s"] == 0.5
    assert by_key["cone"].setting == {"speed_m_s": 514.5, "tone_hz": 440.0, "distance_m": 20.0, "at_s": 0.25}
    assert round(by_key["perpendicular"].setting["at_s"], 3) == 0.058


def test_the_exhibit_is_a_440_hz_horn_20_m_from_the_road_in_air_at_343_m_s():
    assert (EXHIBIT.tone_hz, EXHIBIT.distance_m, EXHIBIT.sound_m_s) == (440.0, 20.0, 343.0)
    assert round(C * d.KMH_PER_M_S, 1) == 1234.8
